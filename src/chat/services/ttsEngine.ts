export interface TTSVoiceInfo {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
}

export interface TTSSpeakOptions {
  lang?: 'hi-IN' | 'en-IN' | 'en-US';
  rate?: number;
  preferredVoiceURI?: string;
}

interface QueuedUtterance {
  text: string;
  lang: 'hi-IN' | 'en-IN' | 'en-US';
}

const NEURAL_VOICE_HINTS = [
  'natural',
  'neural',
  'online',
  'wavenet',
  'studio',
  'enhanced',
  'premium',
];

const HIGH_QUALITY_VOICE_HINTS = [
  'google',
  'siri',
  'samantha',
  'daniel',
  'karen',
  'moira',
  'rishi',
  'lekha',
  'swara',
  'neerja',
  'aria',
  'jenny',
  'guy',
  'ava',
  'allison',
  'serena',
  'kiyara',
];

const ROBOTIC_VOICE_HINTS = [
  'espeak',
  'compact',
  'festival',
  'mbrola',
  'albert',
  'bad news',
  'bahh',
  'bells',
  'boing',
  'bubbles',
  'cellos',
  'deranged',
  'fred',
  'good news',
  'hysterical',
  'junior',
  'kathy',
  'organ',
  'princess',
  'ralph',
  'superstar',
  'trinoids',
  'whisper',
  'wobble',
  'jester',
  'eddy',
  'flo',
  'grandma',
  'grandpa',
  'reed',
  'rocko',
  'sandy',
  'shelley',
];

const MAX_COALESCED_UTTERANCE_CHARS = 240;

function scoreVoice(
  voice: SpeechSynthesisVoice,
  targetLang: 'hi-IN' | 'en-IN' | 'en-US'
): number {
  const vLang = (voice.lang || '').toLowerCase();
  const vName = (voice.name || '').toLowerCase();
  const targetLower = targetLang.toLowerCase();
  const baseTarget = targetLower.split('-')[0];

  let score = 0;

  if (vLang === targetLower) {
    score += 100;
  } else if (vLang.startsWith(`${baseTarget}-`) || vLang === baseTarget) {
    score += 65;
    if (targetLang === 'en-IN' && vLang.includes('in')) score += 28;
    // Slight preference for US/UK/IN over regional novelty accents for English
    if (targetLang === 'en-US' && (vLang === 'en-gb' || vLang === 'en-au')) score += 10;
  } else {
    return -100;
  }

  for (const hint of NEURAL_VOICE_HINTS) {
    if (vName.includes(hint)) {
      score += 55;
      break;
    }
  }

  for (const hint of HIGH_QUALITY_VOICE_HINTS) {
    if (vName.includes(hint)) {
      score += 30;
      break;
    }
  }

  if (!voice.localService && (vName.includes('google') || vName.includes('online') || vName.includes('natural'))) {
    score += 12;
  }

  for (const bad of ROBOTIC_VOICE_HINTS) {
    if (vName.includes(bad)) {
      score -= 80;
      break;
    }
  }

  if (voice.default) {
    score += 6;
  }

  return score;
}

export function selectBestVoice(
  voices: SpeechSynthesisVoice[],
  targetLang: 'hi-IN' | 'en-IN' | 'en-US',
  preferredVoiceURI?: string
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;

  if (preferredVoiceURI) {
    const preferred = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (preferred) {
      const prefBase = preferred.lang.toLowerCase().split('-')[0];
      const targetBase = targetLang.toLowerCase().split('-')[0];
      // Only override explicit preference when Hindi Devanagari requires a Hindi voice
      if (prefBase === targetBase || targetLang !== 'hi-IN') {
        return preferred;
      }
    }
  }

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -Infinity;

  for (const v of voices) {
    const s = scoreVoice(v, targetLang);
    if (s > bestScore) {
      bestScore = s;
      best = v;
    }
  }

  if (best && bestScore > 0) return best;

  // Fallback to any English voice if hi-IN has no installed voice on device
  if (targetLang === 'hi-IN') {
    return (
      voices.find((v) => v.lang.toLowerCase().startsWith('en-in')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
      voices[0] ||
      null
    );
  }

  return voices.find((v) => v.lang.toLowerCase().startsWith('en')) || voices[0] || null;
}

class BrowserTTSEngine {
  private queue: QueuedUtterance[] = [];
  private isUtteranceActive = false;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private epoch = 0;
  private muted = false;
  private rate = 1.08;
  private preferredVoiceURI = '';
  private activeMessageId: string | null = null;
  private voices: SpeechSynthesisVoice[] = [];
  private unlocked = false;
  private lastCancelAt = 0;
  private cancelResumeTimer: number | null = null;
  private watchdogTimer: number | null = null;

  private voiceListeners = new Set<(voices: TTSVoiceInfo[]) => void>();
  private stateListeners = new Set<() => void>();
  private idleListeners = new Set<() => void>();

  constructor() {
    if (this.isSupported()) {
      this.refreshVoices();
      try {
        window.speechSynthesis.addEventListener?.('voiceschanged', this.handleVoicesChanged);
      } catch {
        window.speechSynthesis.onvoiceschanged = this.handleVoicesChanged;
      }
    }
  }

  private handleVoicesChanged = () => {
    this.refreshVoices();
    const list = this.getAvailableVoices();
    this.voiceListeners.forEach((cb) => cb(list));
  };

  private refreshVoices() {
    if (!this.isSupported()) return;
    try {
      this.voices = window.speechSynthesis.getVoices() || [];
    } catch {
      this.voices = [];
    }
  }

  isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    );
  }

  getAvailableVoices(): TTSVoiceInfo[] {
    if (this.voices.length === 0) this.refreshVoices();
    return this.voices
      .filter((v) => {
        const l = v.lang.toLowerCase();
        return l.startsWith('en') || l.startsWith('hi');
      })
      .map((v) => ({
        voiceURI: v.voiceURI,
        name: v.name,
        lang: v.lang,
        localService: v.localService,
      }));
  }

  subscribeVoices(cb: (voices: TTSVoiceInfo[]) => void): () => void {
    this.voiceListeners.add(cb);
    cb(this.getAvailableVoices());
    return () => {
      this.voiceListeners.delete(cb);
    };
  }

  subscribeState(cb: () => void): () => void {
    this.stateListeners.add(cb);
    return () => {
      this.stateListeners.delete(cb);
    };
  }

  subscribeIdle(cb: () => void): () => void {
    this.idleListeners.add(cb);
    return () => {
      this.idleListeners.delete(cb);
    };
  }

  private emitState() {
    this.stateListeners.forEach((cb) => cb());
  }

  private emitIdleIfDone() {
    if (!this.isUtteranceActive && this.queue.length === 0) {
      this.idleListeners.forEach((cb) => cb());
    }
  }

  private clearTimers() {
    if (this.cancelResumeTimer !== null) {
      window.clearTimeout(this.cancelResumeTimer);
      this.cancelResumeTimer = null;
    }
    if (this.watchdogTimer !== null) {
      window.clearTimeout(this.watchdogTimer);
      this.watchdogTimer = null;
    }
  }

  isSpeaking(): boolean {
    return this.isUtteranceActive || this.queue.length > 0;
  }

  getActiveMessageId(): string | null {
    return this.activeMessageId;
  }

  setActiveMessageId(messageId: string | null) {
    if (this.activeMessageId !== messageId) {
      this.activeMessageId = messageId;
      this.emitState();
    }
  }

  configure(options: { muted?: boolean; rate?: number; preferredVoiceURI?: string }) {
    if (typeof options.rate === 'number' && Number.isFinite(options.rate)) {
      this.rate = Math.min(2.0, Math.max(0.6, options.rate));
    }
    if (typeof options.preferredVoiceURI === 'string') {
      this.preferredVoiceURI = options.preferredVoiceURI;
    }
    if (typeof options.muted === 'boolean' && options.muted !== this.muted) {
      this.muted = options.muted;
      if (this.muted) {
        this.stop();
      } else {
        this.emitState();
      }
    }
  }

  /**
   * Unlocks speechSynthesis inside a user-initiated click/tap on mobile Safari/Chrome
   * without disrupting active playback or triggering Chromium's cancel+speak bug.
   */
  unlockFromUserGesture() {
    if (!this.isSupported()) return;
    this.refreshVoices();

    if (this.unlocked || this.isUtteranceActive) return;
    this.unlocked = true;

    const isMobile =
      typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    if (!isMobile) return;

    try {
      const primer = new SpeechSynthesisUtterance(' ');
      primer.volume = 0;
      window.speechSynthesis.speak(primer);
    } catch {
      // Ignore mobile unlock errors
    }
  }

  enqueue(sentences: string[], lang: 'hi-IN' | 'en-IN' | 'en-US' = 'en-US') {
    if (!this.isSupported() || this.muted || sentences.length === 0) {
      return;
    }

    for (const raw of sentences) {
      const clean = raw.trim();
      if (!clean) continue;

      // Deduplicate against trailing queued item if identical
      const last = this.queue[this.queue.length - 1];
      if (last && last.text === clean) continue;

      this.queue.push({ text: clean, lang });
    }

    if (!this.isUtteranceActive && this.cancelResumeTimer === null) {
      this.pumpQueue();
    } else {
      this.emitState();
    }
  }

  /**
   * Coalesces consecutive queued sentences of the same language into a natural
   * breath-sized block (~240 chars) so OS prosody flows smoothly without robotic gaps.
   */
  private popNextBatch(): QueuedUtterance | null {
    const first = this.queue.shift();
    if (!first) return null;

    let combinedText = first.text;
    while (this.queue.length > 0) {
      const peek = this.queue[0];
      if (peek.lang !== first.lang) break;
      if (combinedText.length + 1 + peek.text.length > MAX_COALESCED_UTTERANCE_CHARS) {
        break;
      }
      this.queue.shift();
      combinedText = `${combinedText} ${peek.text}`;
    }

    return { text: combinedText, lang: first.lang };
  }

  private pumpQueue() {
    this.clearTimers();

    if (!this.isSupported() || this.muted) {
      this.queue = [];
      this.isUtteranceActive = false;
      this.currentUtterance = null;
      this.emitState();
      this.emitIdleIfDone();
      return;
    }

    const next = this.popNextBatch();
    if (!next) {
      this.isUtteranceActive = false;
      this.currentUtterance = null;
      this.activeMessageId = null;
      this.emitState();
      this.emitIdleIfDone();
      return;
    }

    const currentEpoch = this.epoch;
    this.isUtteranceActive = true;
    this.emitState();

    const speakNow = () => {
      if (currentEpoch !== this.epoch || this.muted) return;

      if (this.voices.length === 0) {
        this.refreshVoices();
      }

      const utterance = new SpeechSynthesisUtterance(next.text);
      // Retain strong reference to prevent Chromium GC dropping onend during speech
      this.currentUtterance = utterance;

      const voice = selectBestVoice(this.voices, next.lang, this.preferredVoiceURI);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = next.lang;
      }

      // Slightly tune rate so Hindi remains clear while English feels brisk and conversational
      utterance.rate = next.lang === 'hi-IN' ? Math.min(this.rate, 1.06) : this.rate;
      utterance.pitch = 1.0;

      let settled = false;
      const advance = () => {
        if (settled || currentEpoch !== this.epoch) return;
        settled = true;
        if (this.watchdogTimer !== null) {
          window.clearTimeout(this.watchdogTimer);
          this.watchdogTimer = null;
        }
        this.currentUtterance = null;
        this.isUtteranceActive = false;
        this.pumpQueue();
      };

      utterance.onend = advance;
      utterance.onerror = advance;

      // Failsafe watchdog only if browser drops onend silently
      const maxExpectedMs = Math.max(12000, Math.round((next.text.length * 145) / utterance.rate));
      this.watchdogTimer = window.setTimeout(advance, maxExpectedMs);

      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
        window.speechSynthesis.speak(utterance);
      } catch {
        advance();
      }
    };

    // Guard against Chromium dropping speak() called in the exact same tick as cancel()
    const sinceCancel = Date.now() - this.lastCancelAt;
    if (sinceCancel < 60) {
      this.cancelResumeTimer = window.setTimeout(() => {
        this.cancelResumeTimer = null;
        speakNow();
      }, 60 - sinceCancel);
    } else {
      speakNow();
    }
  }

  stop() {
    this.epoch++;
    this.clearTimers();
    this.queue = [];
    this.currentUtterance = null;
    const wasBusy =
      this.isUtteranceActive ||
      (this.isSupported() &&
        (window.speechSynthesis.speaking || window.speechSynthesis.pending));
    this.isUtteranceActive = false;
    this.activeMessageId = null;

    if (this.isSupported() && wasBusy) {
      try {
        this.lastCancelAt = Date.now();
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
    }
    this.emitState();
  }
}

export const ttsEngine = new BrowserTTSEngine();
