import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '../types/chat';
import { useSettingsStore } from '../../store/useSettingsStore';
import {
  getSpeechRecognitionConstructor,
  loadSavedVoiceLanguage,
  mapSpeechError,
  saveVoiceLanguage,
  VOICE_LANGUAGE_OPTIONS,
  type SpeechRecognitionErrorEventLike,
  type SpeechRecognitionEventLike,
  type SpeechRecognitionInstance,
  type VoiceLanguageCode,
} from './useVoiceInput';
import { detectResponseLanguage, extractIncrementalSpeech } from '../services/speechText';
import { ttsEngine, type TTSVoiceInfo } from '../services/ttsEngine';

export type VoiceConversationState =
  | 'off'
  | 'listening'
  | 'processing'
  | 'speaking'
  | 'idle';

interface UseVoiceConversationOptions {
  conversationId?: string;
  messages: ChatMessage[];
  isStreaming: boolean;
  onSendMessage: (text: string) => Promise<void> | void;
  onStopGeneration: (conversationId: string) => void;
}

const SILENCE_AUTOSEND_MS = 1150;
const AUTO_RESUME_DELAY_MS = 350;
const MAX_CONSECUTIVE_NO_SPEECH = 2;

export function useVoiceConversation({
  conversationId,
  messages,
  isStreaming,
  onSendMessage,
  onStopGeneration,
}: UseVoiceConversationOptions) {
  const { settings, updateVoice } = useSettingsStore();

  const speechRecognitionSupported = Boolean(getSpeechRecognitionConstructor());
  const speechSynthesisSupported = ttsEngine.isSupported();

  const [voiceModeActive, setVoiceModeActive] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [manualDraft, setManualDraft] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [language, setLanguageState] = useState<VoiceLanguageCode>(loadSavedVoiceLanguage);

  const [availableVoices, setAvailableVoices] = useState<TTSVoiceInfo[]>(() =>
    ttsEngine.getAvailableVoices()
  );
  const [isSpeaking, setIsSpeaking] = useState(() => ttsEngine.isSpeaking());
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(() =>
    ttsEngine.getActiveMessageId()
  );

  // Refs for clean async callbacks without stale closures
  const voiceModeActiveRef = useRef(voiceModeActive);
  const isStreamingRef = useRef(isStreaming);
  const conversationIdRef = useRef(conversationId);
  const languageRef = useRef(language);
  const autoSendRef = useRef(settings.voice.autoSend);
  const autoResumeRef = useRef(settings.voice.autoResume);
  const speakCodeBlocksRef = useRef(settings.voice.speakCodeBlocks);
  const mutedRef = useRef(settings.voice.muted);
  const onSendMessageRef = useRef(onSendMessage);
  const onStopGenerationRef = useRef(onStopGeneration);

  voiceModeActiveRef.current = voiceModeActive;
  isStreamingRef.current = isStreaming;
  conversationIdRef.current = conversationId;
  languageRef.current = language;
  autoSendRef.current = settings.voice.autoSend;
  autoResumeRef.current = settings.voice.autoResume;
  speakCodeBlocksRef.current = settings.voice.speakCodeBlocks;
  mutedRef.current = settings.voice.muted;
  onSendMessageRef.current = onSendMessage;
  onStopGenerationRef.current = onStopGeneration;

  // Speech recognition session refs
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const skipEndCommitRef = useRef(false);
  const manualPauseRef = useRef(false);
  const userPausedRef = useRef(false);
  const permissionDeniedRef = useRef(false);
  const submittingRef = useRef(false);
  const sessionFinalRef = useRef('');
  const sessionInterimRef = useRef('');
  const noSpeechCountRef = useRef(0);
  const lastRecognitionErrorRef = useRef<string | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const resumeTimerRef = useRef<number | null>(null);

  // Incremental TTS tracking refs
  const trackedMsgIdRef = useRef<string | null>(null);
  const finalizedMsgIdRef = useRef<string | null>(null);
  const cursorRef = useRef(0);
  const emittedAnySpeechRef = useRef(false);
  const voiceModeEnteredAtRef = useRef(0);
  const prevConvIdRef = useRef<string | undefined>(conversationId);
  const prevIsStreamingRef = useRef(isStreaming);

  const clearTimers = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  }, []);

  const abortRecognition = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    const rec = recognitionRef.current;
    if (rec) {
      skipEndCommitRef.current = true;
      manualPauseRef.current = true;
      recognitionRef.current = null;
      try {
        rec.abort();
      } catch {
        // Ignore abort errors
      }
    }
    sessionFinalRef.current = '';
    sessionInterimRef.current = '';
    setIsListening(false);
  }, []);

  const submitTranscript = useCallback(
    async (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned || submittingRef.current || isStreamingRef.current) {
        return;
      }
      submittingRef.current = true;
      clearTimers();
      abortRecognition();
      setLiveTranscript('');
      setManualDraft('');
      setVoiceError(null);

      try {
        await onSendMessageRef.current(cleaned);
      } finally {
        submittingRef.current = false;
      }
    },
    [abortRecognition, clearTimers]
  );

  const startRecognition = useCallback((overrideLang?: VoiceLanguageCode) => {
    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setVoiceError(
        'Voice input is not supported in this browser. Use Chrome, Edge, or Safari, or switch to regular chat.'
      );
      setIsListening(false);
      return;
    }

    if (isStreamingRef.current || ttsEngine.isSpeaking()) {
      return;
    }

    // Ensure no overlapping recognition sessions
    if (recognitionRef.current) {
      skipEndCommitRef.current = true;
      manualPauseRef.current = true;
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }

    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }

    skipEndCommitRef.current = false;
    manualPauseRef.current = false;
    sessionFinalRef.current = '';
    sessionInterimRef.current = '';
    lastRecognitionErrorRef.current = null;
    setLiveTranscript('');

    const recognition = new RecognitionCtor();
    const isAndroid =
      typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);

    recognition.lang = overrideLang ?? languageRef.current;
    recognition.continuous = !isAndroid;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setVoiceError(null);
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      if (skipEndCommitRef.current) return;
      noSpeechCountRef.current = 0;

      const finalParts: string[] = [];
      const interimParts: string[] = [];

      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0]?.transcript ?? '';
        if (!text) continue;
        if (result.isFinal) {
          const trimmed = text.trim();
          if (trimmed && finalParts[finalParts.length - 1] !== trimmed) {
            finalParts.push(trimmed);
          }
        } else {
          interimParts.push(text.trim());
        }
      }

      const finalText = finalParts.join(' ').trim();
      const interimText = interimParts.join(' ').trim();
      sessionFinalRef.current = finalText;
      sessionInterimRef.current = interimText;

      const combined = [finalText, interimText].filter(Boolean).join(' ');
      setLiveTranscript(combined);

      if (!autoSendRef.current) {
        setManualDraft(combined);
        return;
      }

      if (silenceTimerRef.current !== null) {
        window.clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }

      if (finalText && !interimText) {
        silenceTimerRef.current = window.setTimeout(() => {
          silenceTimerRef.current = null;
          if (!voiceModeActiveRef.current || !autoSendRef.current) return;
          const pending = sessionFinalRef.current.trim();
          if (pending) {
            void submitTranscript(pending);
          }
        }, SILENCE_AUTOSEND_MS);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      lastRecognitionErrorRef.current = event.error;
      if (event.error === 'aborted' && manualPauseRef.current) {
        return;
      }

      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        permissionDeniedRef.current = true;
        userPausedRef.current = true;
      }

      if (event.error === 'no-speech') {
        noSpeechCountRef.current += 1;
        if (noSpeechCountRef.current <= MAX_CONSECUTIVE_NO_SPEECH) {
          return;
        }
        userPausedRef.current = true;
      }

      setVoiceError(mapSpeechError(event.error));
      setIsListening(false);
    };

    recognition.onend = () => {
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
      setIsListening(false);

      if (skipEndCommitRef.current || manualPauseRef.current) {
        return;
      }

      if (silenceTimerRef.current !== null) {
        window.clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }

      const captured = [sessionFinalRef.current, sessionInterimRef.current]
        .filter(Boolean)
        .join(' ')
        .trim();

      sessionFinalRef.current = '';
      sessionInterimRef.current = '';

      if (captured) {
        if (autoSendRef.current && voiceModeActiveRef.current) {
          void submitTranscript(captured);
          return;
        }
        setManualDraft(captured);
        setLiveTranscript(captured);
        userPausedRef.current = true;
        return;
      }

      // Restart transparently on short Android/desktop no-speech timeouts when active
      if (
        voiceModeActiveRef.current &&
        !userPausedRef.current &&
        !permissionDeniedRef.current &&
        !isStreamingRef.current &&
        !ttsEngine.isSpeaking() &&
        lastRecognitionErrorRef.current === 'no-speech' &&
        noSpeechCountRef.current <= MAX_CONSECUTIVE_NO_SPEECH
      ) {
        resumeTimerRef.current = window.setTimeout(() => {
          resumeTimerRef.current = null;
          if (
            voiceModeActiveRef.current &&
            !userPausedRef.current &&
            !permissionDeniedRef.current &&
            !isStreamingRef.current &&
            !ttsEngine.isSpeaking()
          ) {
            startRecognition();
          }
        }, 200);
      }
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (err) {
      recognitionRef.current = null;
      setIsListening(false);
      setVoiceError(
        err instanceof Error && err.message
          ? `Could not start voice recognition: ${err.message}`
          : 'Could not start voice recognition. Tap the microphone to retry.'
      );
    }
  }, [submitTranscript]);

  const scheduleAutoResumeIfIdle = useCallback(() => {
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }

    if (
      !voiceModeActiveRef.current ||
      !autoResumeRef.current ||
      userPausedRef.current ||
      permissionDeniedRef.current ||
      !speechRecognitionSupported
    ) {
      return;
    }

    resumeTimerRef.current = window.setTimeout(() => {
      resumeTimerRef.current = null;
      if (
        voiceModeActiveRef.current &&
        autoResumeRef.current &&
        !userPausedRef.current &&
        !permissionDeniedRef.current &&
        !isStreamingRef.current &&
        !ttsEngine.isSpeaking() &&
        !recognitionRef.current
      ) {
        startRecognition();
      }
    }, AUTO_RESUME_DELAY_MS);
  }, [speechRecognitionSupported, startRecognition]);

  // Keep ttsEngine aligned with persisted voice settings
  useEffect(() => {
    ttsEngine.configure({
      muted: settings.voice.muted,
      rate: settings.voice.speechRate,
      preferredVoiceURI: settings.voice.preferredVoiceURI,
    });
  }, [
    settings.voice.muted,
    settings.voice.speechRate,
    settings.voice.preferredVoiceURI,
  ]);

  // Subscribe to ttsEngine voices, speaking state, and queue-idle turn-taking event
  useEffect(() => {
    const unsubVoices = ttsEngine.subscribeVoices(setAvailableVoices);
    const unsubState = ttsEngine.subscribeState(() => {
      setIsSpeaking(ttsEngine.isSpeaking());
      setSpeakingMessageId(ttsEngine.getActiveMessageId());
    });
    const unsubIdle = ttsEngine.subscribeIdle(() => {
      if (voiceModeActiveRef.current && !isStreamingRef.current) {
        scheduleAutoResumeIfIdle();
      }
    });

    return () => {
      unsubVoices();
      unsubState();
      unsubIdle();
    };
  }, [scheduleAutoResumeIfIdle]);

  // Echo prevention: never leave SpeechRecognition active while streaming or speaking
  useEffect(() => {
    if ((isStreaming || isSpeaking) && recognitionRef.current) {
      abortRecognition();
    }
  }, [abortRecognition, isSpeaking, isStreaming]);

  // Reset tracked assistant message cursor when switching to another thread
  useEffect(() => {
    const prevId = prevConvIdRef.current;
    prevConvIdRef.current = conversationId;

    const transitionedBetweenThreads =
      (prevId !== undefined && conversationId !== prevId) ||
      (prevId === undefined && conversationId !== undefined && !isStreaming);

    if (transitionedBetweenThreads) {
      ttsEngine.stop();
      let lastAssistant: ChatMessage | undefined;
      for (let i = messages.length - 1; i >= 0; i--) {
        if (messages[i].role === 'assistant') {
          lastAssistant = messages[i];
          break;
        }
      }
      trackedMsgIdRef.current = lastAssistant?.id ?? null;
      finalizedMsgIdRef.current =
        lastAssistant && lastAssistant.status !== 'streaming' ? lastAssistant.id : null;
      cursorRef.current = lastAssistant?.content.length ?? 0;
      emittedAnySpeechRef.current = true;
    }
  }, [conversationId, isStreaming, messages]);

  // Progressive simultaneous text + speech pipeline for active assistant response
  useEffect(() => {
    if (!voiceModeActive) return;

    let lastAssistant: ChatMessage | undefined;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant') {
        lastAssistant = messages[i];
        break;
      }
    }
    if (!lastAssistant) return;

    if (lastAssistant.id !== trackedMsgIdRef.current) {
      const msgCreatedMs = Date.parse(lastAssistant.createdAt);
      const isFreshResponse =
        lastAssistant.status === 'streaming' ||
        (Number.isFinite(msgCreatedMs) && msgCreatedMs >= voiceModeEnteredAtRef.current - 500);

      if (!isFreshResponse) {
        trackedMsgIdRef.current = lastAssistant.id;
        finalizedMsgIdRef.current = lastAssistant.id;
        cursorRef.current = lastAssistant.content.length;
        emittedAnySpeechRef.current = true;
        return;
      }

      trackedMsgIdRef.current = lastAssistant.id;
      finalizedMsgIdRef.current = null;
      cursorRef.current = 0;
      emittedAnySpeechRef.current = false;
      ttsEngine.setActiveMessageId(lastAssistant.id);
    }

    if (lastAssistant.status === 'streaming') {
      if (lastAssistant.content.length > cursorRef.current) {
        const { sentences, nextCursor } = extractIncrementalSpeech(
          lastAssistant.content,
          cursorRef.current,
          false,
          {
            speakCodeBlocks: settings.voice.speakCodeBlocks,
            minChars: emittedAnySpeechRef.current ? 75 : 22,
          }
        );
        if (nextCursor > cursorRef.current) {
          cursorRef.current = nextCursor;
        }
        if (sentences.length > 0 && !settings.voice.muted) {
          emittedAnySpeechRef.current = true;
          const responseLang = detectResponseLanguage(sentences.join(' '), language);
          ttsEngine.enqueue(sentences, responseLang);
        }
      }
      return;
    }

    if (
      (lastAssistant.status === 'complete' || lastAssistant.status === 'stopped') &&
      finalizedMsgIdRef.current !== lastAssistant.id
    ) {
      finalizedMsgIdRef.current = lastAssistant.id;
      const { sentences, nextCursor } = extractIncrementalSpeech(
        lastAssistant.content,
        cursorRef.current,
        true,
        { speakCodeBlocks: settings.voice.speakCodeBlocks }
      );
      cursorRef.current = nextCursor;

      if (sentences.length > 0 && !settings.voice.muted) {
        emittedAnySpeechRef.current = true;
        const responseLang = detectResponseLanguage(sentences.join(' '), language);
        ttsEngine.enqueue(sentences, responseLang);
      } else if (
        !emittedAnySpeechRef.current &&
        lastAssistant.status === 'complete' &&
        !settings.voice.muted &&
        !settings.voice.speakCodeBlocks &&
        /```/.test(lastAssistant.content)
      ) {
        emittedAnySpeechRef.current = true;
        ttsEngine.enqueue(["I've shared the code in the chat."], 'en-US');
      } else if (!ttsEngine.isSpeaking()) {
        scheduleAutoResumeIfIdle();
      }
      return;
    }

    if (lastAssistant.status === 'error' && finalizedMsgIdRef.current !== lastAssistant.id) {
      finalizedMsgIdRef.current = lastAssistant.id;
      ttsEngine.setActiveMessageId(null);
    }
  }, [
    language,
    messages,
    scheduleAutoResumeIfIdle,
    settings.voice.muted,
    settings.voice.speakCodeBlocks,
    voiceModeActive,
  ]);

  // If streaming ends while muted or TTS unsupported, resume listening cleanly
  useEffect(() => {
    const wasStreaming = prevIsStreamingRef.current;
    prevIsStreamingRef.current = isStreaming;

    if (wasStreaming && !isStreaming && voiceModeActive && !ttsEngine.isSpeaking()) {
      let lastAssistant: ChatMessage | undefined;
      for (let i = messages.length - 1; i >= 0; i--) {
        if (messages[i].role === 'assistant') {
          lastAssistant = messages[i];
          break;
        }
      }
      if (!lastAssistant || lastAssistant.status !== 'error') {
        scheduleAutoResumeIfIdle();
      }
    }
  }, [isStreaming, messages, scheduleAutoResumeIfIdle, voiceModeActive]);

  // Clean unmount teardown
  useEffect(() => {
    return () => {
      clearTimers();
      if (recognitionRef.current) {
        skipEndCommitRef.current = true;
        manualPauseRef.current = true;
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
        recognitionRef.current = null;
      }
      ttsEngine.stop();
    };
  }, [clearTimers]);

  const enterVoiceMode = useCallback(() => {
    clearTimers();
    ttsEngine.stop();
    ttsEngine.unlockFromUserGesture();

    // Mark current last assistant message as already seen so we don't read old history
    let lastAssistant: ChatMessage | undefined;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant') {
        lastAssistant = messages[i];
        break;
      }
    }
    trackedMsgIdRef.current = lastAssistant?.id ?? null;
    finalizedMsgIdRef.current =
      lastAssistant && lastAssistant.status !== 'streaming' ? lastAssistant.id : null;
    cursorRef.current = lastAssistant?.content.length ?? 0;
    emittedAnySpeechRef.current = true;
    voiceModeEnteredAtRef.current = Date.now();

    userPausedRef.current = false;
    permissionDeniedRef.current = false;
    noSpeechCountRef.current = 0;
    setVoiceError(null);
    setLiveTranscript('');
    setManualDraft('');
    setVoiceModeActive(true);
    voiceModeActiveRef.current = true;

    if (!speechRecognitionSupported) {
      setVoiceError(
        'Live microphone speech recognition is unavailable in this browser. NEXUS can still read responses aloud in Chrome, Edge, or Safari.'
      );
      return;
    }

    if (!isStreamingRef.current) {
      startRecognition();
    }
  }, [clearTimers, messages, speechRecognitionSupported, startRecognition]);

  const exitVoiceMode = useCallback(() => {
    clearTimers();
    abortRecognition();
    ttsEngine.stop();
    userPausedRef.current = false;
    setVoiceModeActive(false);
    voiceModeActiveRef.current = false;
    setLiveTranscript('');
    setManualDraft('');
    setVoiceError(null);
  }, [abortRecognition, clearTimers]);

  const interruptAndStop = useCallback(() => {
    clearTimers();
    userPausedRef.current = true;
    ttsEngine.stop();
    if (isStreamingRef.current && conversationIdRef.current) {
      onStopGenerationRef.current(conversationIdRef.current);
    }
    abortRecognition();
  }, [abortRecognition, clearTimers]);

  const toggleMic = useCallback(() => {
    clearTimers();
    ttsEngine.unlockFromUserGesture();

    // Tapping mic while NEXUS is speaking or generating interrupts it and listens immediately
    if (isStreamingRef.current || ttsEngine.isSpeaking()) {
      ttsEngine.stop();
      if (isStreamingRef.current && conversationIdRef.current) {
        onStopGenerationRef.current(conversationIdRef.current);
      }
      userPausedRef.current = false;
      permissionDeniedRef.current = false;
      noSpeechCountRef.current = 0;
      setVoiceError(null);
      startRecognition();
      return;
    }

    if (isListening) {
      userPausedRef.current = true;
      const pendingText = [sessionFinalRef.current, sessionInterimRef.current]
        .filter(Boolean)
        .join(' ')
        .trim();
      abortRecognition();
      if (!autoSendRef.current && pendingText) {
        setManualDraft(pendingText);
        setLiveTranscript(pendingText);
      }
      return;
    }

    userPausedRef.current = false;
    permissionDeniedRef.current = false;
    noSpeechCountRef.current = 0;
    setVoiceError(null);
    startRecognition();
  }, [abortRecognition, clearTimers, isListening, startRecognition]);

  const submitManualDraft = useCallback(() => {
    ttsEngine.unlockFromUserGesture();
    const candidate = (manualDraft || liveTranscript).trim();
    if (!candidate) return;
    userPausedRef.current = false;
    void submitTranscript(candidate);
  }, [liveTranscript, manualDraft, submitTranscript]);

  const changeLanguage = useCallback(
    (nextLang: VoiceLanguageCode) => {
      setLanguageState(nextLang);
      saveVoiceLanguage(nextLang);
      languageRef.current = nextLang;
      if (voiceModeActiveRef.current && isListening) {
        startRecognition(nextLang);
      }
    },
    [isListening, startRecognition]
  );

  const toggleMute = useCallback(() => {
    const nextMuted = !mutedRef.current;
    updateVoice({ muted: nextMuted });
    ttsEngine.configure({ muted: nextMuted });
    if (!nextMuted) {
      ttsEngine.unlockFromUserGesture();
    }
  }, [updateVoice]);

  const replayMessage = useCallback(
    (messageId: string, content: string) => {
      if (ttsEngine.getActiveMessageId() === messageId && ttsEngine.isSpeaking()) {
        ttsEngine.stop();
        return;
      }

      clearTimers();
      if (isListening) {
        userPausedRef.current = true;
        abortRecognition();
      }

      if (mutedRef.current) {
        updateVoice({ muted: false });
        ttsEngine.configure({ muted: false });
      }

      ttsEngine.stop();
      ttsEngine.unlockFromUserGesture();
      ttsEngine.setActiveMessageId(messageId);

      const { sentences } = extractIncrementalSpeech(content, 0, true, {
        speakCodeBlocks: speakCodeBlocksRef.current,
      });

      if (sentences.length > 0) {
        const lang = detectResponseLanguage(sentences.join(' '), languageRef.current);
        ttsEngine.enqueue(sentences, lang);
      } else if (/```/.test(content) && !speakCodeBlocksRef.current) {
        ttsEngine.enqueue(['This response contains code blocks shown in the chat.'], 'en-US');
      } else {
        ttsEngine.setActiveMessageId(null);
      }
    },
    [abortRecognition, clearTimers, isListening, updateVoice]
  );

  const dismissError = useCallback(() => {
    setVoiceError(null);
  }, []);

  const voiceState: VoiceConversationState = !voiceModeActive
    ? 'off'
    : isSpeaking
    ? 'speaking'
    : isStreaming
    ? 'processing'
    : isListening
    ? 'listening'
    : 'idle';

  const currentLanguageOption =
    VOICE_LANGUAGE_OPTIONS.find((opt) => opt.code === language) ??
    VOICE_LANGUAGE_OPTIONS[0];

  return {
    voiceModeActive,
    voiceState,
    isListening,
    isSpeaking,
    speakingMessageId,
    liveTranscript,
    manualDraft,
    setManualDraft,
    voiceError,
    dismissError,
    language,
    currentLanguageOption,
    availableVoices,
    speechRecognitionSupported,
    speechSynthesisSupported,
    enterVoiceMode,
    exitVoiceMode,
    toggleMic,
    interruptAndStop,
    submitManualDraft,
    changeLanguage,
    toggleMute,
    replayMessage,
  };
}
