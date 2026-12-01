import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Check,
  ChevronDown,
  Languages,
  Loader2,
  Mic,
  MicOff,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useSettingsStore } from '../../store/useSettingsStore';
import {
  VOICE_LANGUAGE_OPTIONS,
  type VoiceLanguageCode,
  type VoiceLanguageOption,
} from '../hooks/useVoiceInput';
import type { VoiceConversationState } from '../hooks/useVoiceConversation';
import type { TTSVoiceInfo } from '../services/ttsEngine';

interface VoiceModeBarProps {
  voiceState: VoiceConversationState;
  isListening: boolean;
  isSpeaking: boolean;
  isStreaming: boolean;
  liveTranscript: string;
  manualDraft: string;
  onManualDraftChange: (next: string) => void;
  voiceError: string | null;
  onDismissError: () => void;
  language: VoiceLanguageCode;
  currentLanguageOption: VoiceLanguageOption;
  availableVoices: TTSVoiceInfo[];
  speechRecognitionSupported: boolean;
  speechSynthesisSupported: boolean;
  onToggleMic: () => void;
  onInterruptAndStop: () => void;
  onSubmitManualDraft: () => void;
  onChangeLanguage: (lang: VoiceLanguageCode) => void;
  onToggleMute: () => void;
  onExitVoiceMode: () => void;
}

const SPEED_OPTIONS = [0.95, 1.08, 1.2, 1.35] as const;

function StatusWaveform({ mode }: { mode: 'listening' | 'speaking' }) {
  const colorClass = mode === 'speaking' ? 'bg-accent' : 'bg-ice';
  return (
    <span className="inline-flex items-end gap-0.5 h-3.5 shrink-0" aria-hidden="true">
      <span className={`w-0.5 h-2 rounded-full ${colorClass} animate-pulse`} />
      <span
        className={`w-0.5 h-3.5 rounded-full ${colorClass} animate-pulse`}
        style={{ animationDelay: '120ms' }}
      />
      <span
        className={`w-0.5 h-2.5 rounded-full ${colorClass} animate-pulse`}
        style={{ animationDelay: '240ms' }}
      />
      <span
        className={`w-0.5 h-3 rounded-full ${colorClass} animate-pulse`}
        style={{ animationDelay: '360ms' }}
      />
    </span>
  );
}

export function VoiceModeBar({
  voiceState,
  isListening,
  isSpeaking,
  isStreaming,
  liveTranscript,
  manualDraft,
  onManualDraftChange,
  voiceError,
  onDismissError,
  language,
  currentLanguageOption,
  availableVoices,
  speechRecognitionSupported,
  speechSynthesisSupported,
  onToggleMic,
  onInterruptAndStop,
  onSubmitManualDraft,
  onChangeLanguage,
  onToggleMute,
  onExitVoiceMode,
}: VoiceModeBarProps) {
  const { settings, updateVoice } = useSettingsStore();
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const settingsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!langMenuOpen && !settingsOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (langMenuRef.current && !langMenuRef.current.contains(target)) {
        setLangMenuOpen(false);
      }
      if (settingsRef.current && !settingsRef.current.contains(target)) {
        setSettingsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLangMenuOpen(false);
        setSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [langMenuOpen, settingsOpen]);

  const statusLabel = (() => {
    if (voiceState === 'speaking') {
      return isStreaming ? 'Speaking while responding…' : 'NEXUS AI is speaking…';
    }
    if (voiceState === 'processing') {
      return 'Thinking…';
    }
    if (voiceState === 'listening') {
      return settings.voice.autoSend
        ? `Listening (${currentLanguageOption.shortLabel}) — speak naturally`
        : `Listening (${currentLanguageOption.shortLabel}) — review before sending`;
    }
    if (!speechRecognitionSupported) {
      return 'Voice output active (microphone input unsupported in this browser)';
    }
    return 'Paused — tap microphone to speak';
  })();

  const manualCandidate = manualDraft.trim();

  return (
    <div
      role="region"
      aria-label="Voice Conversation Mode"
      className={`rounded-xl border bg-surface shadow-lg transition-all ${
        voiceState === 'listening'
          ? 'border-ice/60 shadow-[0_0_24px_-6px_rgba(94,234,212,0.28)]'
          : voiceState === 'speaking'
          ? 'border-accent shadow-[0_0_24px_-6px_rgba(157,123,255,0.35)]'
          : 'border-line-strong'
      }`}
    >
      {/* Top Status Strip */}
      <div className="flex items-center justify-between gap-3 border-b border-line px-3.5 py-2.5 bg-surface-dim rounded-t-xl">
        <div className="flex items-center gap-2.5 min-w-0">
          {voiceState === 'speaking' ? (
            <StatusWaveform mode="speaking" />
          ) : voiceState === 'listening' ? (
            <StatusWaveform mode="listening" />
          ) : voiceState === 'processing' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-accent shrink-0" />
          ) : (
            <span className="h-2 w-2 rounded-full bg-ink-subtle shrink-0" />
          )}

          <span className="text-xs font-medium text-ink truncate" aria-live="polite">
            {statusLabel}
          </span>

          {settings.voice.muted && (
            <span className="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-muted shrink-0">
              Muted
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onExitVoiceMode}
          aria-label="Exit voice conversation mode"
          className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted hover:border-line-strong hover:text-ink transition-colors shrink-0"
        >
          <X className="h-3.5 w-3.5" />
          <span>Exit Voice</span>
        </button>
      </div>

      {/* Error / Browser Compatibility Banner */}
      {voiceError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2.5 border-b border-line bg-danger/10 px-3.5 py-2 text-xs text-danger"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span className="leading-snug">{voiceError}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss voice notice"
            className="rounded p-0.5 opacity-75 hover:opacity-100 shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Live Transcript or Manual Review Input */}
      <div className="px-3.5 py-3">
        {!settings.voice.autoSend ? (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={manualDraft}
              onChange={(e) => onManualDraftChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && manualCandidate && !isStreaming) {
                  e.preventDefault();
                  onSubmitManualDraft();
                }
              }}
              placeholder={
                isListening
                  ? 'Listening… your words will appear here to review or edit'
                  : 'Speak or edit your transcript, then tap Send…'
              }
              aria-label="Voice transcript draft"
              className="flex-1 min-w-0 rounded-lg border border-line bg-surface-dim px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
            <button
              type="button"
              disabled={!manualCandidate || isStreaming}
              onClick={onSubmitManualDraft}
              aria-label="Send voice transcript"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent-deep px-3.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed transition-opacity shrink-0"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              <span>Send</span>
            </button>
          </div>
        ) : (
          <div className="min-h-[2.25rem] flex items-center text-sm">
            {liveTranscript ? (
              <p className="text-ink leading-relaxed break-words">{liveTranscript}</p>
            ) : voiceState === 'speaking' ? (
              <p className="text-ink-muted text-xs">
                Tap the microphone to interrupt and speak, or Stop to silence playback.
              </p>
            ) : voiceState === 'processing' ? (
              <p className="text-ink-muted text-xs">
                Generating NEXUS AI response…
              </p>
            ) : voiceState === 'listening' ? (
              <p className="text-ink-subtle text-xs">
                Speak naturally — NEXUS will send automatically when you pause.
              </p>
            ) : (
              <p className="text-ink-subtle text-xs">
                Tap the microphone button below to start speaking.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Responsive Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 px-3 py-2.5">
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Language Selector */}
          <div className="relative" ref={langMenuRef}>
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                setLangMenuOpen((open) => !open);
              }}
              aria-label={`Voice language: ${currentLanguageOption.label}`}
              aria-expanded={langMenuOpen}
              aria-haspopup="listbox"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface-dim px-2.5 text-xs font-medium text-ink-muted hover:border-line-strong hover:text-ink transition-colors whitespace-nowrap"
            >
              <Languages className="h-3.5 w-3.5 text-ink-subtle shrink-0" />
              <span>{currentLanguageOption.shortLabel}</span>
              <ChevronDown className="h-3 w-3 text-ink-subtle shrink-0" />
            </button>

            {langMenuOpen && (
              <div
                role="listbox"
                aria-label="Select voice conversation language"
                className="absolute bottom-full left-0 mb-2 w-56 rounded-xl border border-line-strong bg-surface p-1.5 shadow-xl z-30"
              >
                <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-ink-subtle">
                  Conversation Language
                </div>
                {VOICE_LANGUAGE_OPTIONS.map((opt) => {
                  const selected = opt.code === language;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        setLangMenuOpen(false);
                        onChangeLanguage(opt.code);
                      }}
                      className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                        selected
                          ? 'bg-surface-high text-ink'
                          : 'text-ink-muted hover:bg-surface-dim hover:text-ink'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium">{opt.label}</div>
                        <div className="text-[10px] text-ink-subtle truncate">
                          {opt.description}
                        </div>
                      </div>
                      {selected && <Check className="h-3.5 w-3.5 text-accent shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mute / Unmute Speech Output */}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={settings.voice.muted ? 'Unmute NEXUS voice' : 'Mute NEXUS voice'}
            aria-pressed={settings.voice.muted}
            title={settings.voice.muted ? 'Unmute voice output' : 'Mute voice output'}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
              settings.voice.muted
                ? 'border-warning/50 bg-warning/10 text-warning'
                : 'border-line bg-surface-dim text-ink-muted hover:border-line-strong hover:text-ink'
            }`}
          >
            {settings.voice.muted ? (
              <VolumeX className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className="hidden sm:inline">
              {settings.voice.muted ? 'Muted' : 'Audio'}
            </span>
          </button>

          {/* Voice Settings Popover */}
          <div className="relative" ref={settingsRef}>
            <button
              type="button"
              onClick={() => {
                setLangMenuOpen(false);
                setSettingsOpen((open) => !open);
              }}
              aria-label="Voice conversation settings"
              aria-expanded={settingsOpen}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface-dim px-2.5 text-xs font-medium text-ink-muted hover:border-line-strong hover:text-ink transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Voice Settings</span>
            </button>

            {settingsOpen && (
              <div className="absolute bottom-full -left-24 sm:left-0 mb-2 w-72 max-w-[calc(100vw-2rem)] sm:w-80 rounded-xl border border-line-strong bg-surface p-3.5 shadow-xl z-30 space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">Voice Settings</span>
                  <span className="font-mono text-[10px] text-ink-subtle">
                    Device Speech
                  </span>
                </div>

                {/* Auto-send toggle */}
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <div className="text-xs font-medium text-ink">Auto-send after speaking</div>
                    <div className="text-[11px] text-ink-subtle">
                      Turn off to edit before sending
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.voice.autoSend}
                    onChange={(e) => updateVoice({ autoSend: e.target.checked })}
                    className="h-4 w-4 accent-[var(--nx-accent-deep)] rounded cursor-pointer"
                  />
                </label>

                {/* Auto-resume toggle */}
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <div className="text-xs font-medium text-ink">Auto-listen after reply</div>
                    <div className="text-[11px] text-ink-subtle">
                      Continue turn-taking hands-free
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.voice.autoResume}
                    onChange={(e) => updateVoice({ autoResume: e.target.checked })}
                    className="h-4 w-4 accent-[var(--nx-accent-deep)] rounded cursor-pointer"
                  />
                </label>

                {/* Skip code blocks toggle */}
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <div className="text-xs font-medium text-ink">Skip reading code blocks</div>
                    <div className="text-[11px] text-ink-subtle">
                      Keep code visual in chat
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={!settings.voice.speakCodeBlocks}
                    onChange={(e) => updateVoice({ speakCodeBlocks: !e.target.checked })}
                    className="h-4 w-4 accent-[var(--nx-accent-deep)] rounded cursor-pointer"
                  />
                </label>

                {/* Speech Rate */}
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-ink">Speaking Speed</div>
                  <div className="grid grid-cols-4 gap-1 rounded-lg border border-line bg-surface-dim p-0.5">
                    {SPEED_OPTIONS.map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => updateVoice({ speechRate: rate })}
                        className={`rounded-md py-1 font-mono text-[11px] transition-colors ${
                          Math.abs(settings.voice.speechRate - rate) < 0.02
                            ? 'bg-surface-high text-ink font-medium'
                            : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>
                </div>

                {/* Preferred Device Voice */}
                {speechSynthesisSupported && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="voice-mode-select"
                      className="block text-xs font-medium text-ink"
                    >
                      Device Voice
                    </label>
                    <select
                      id="voice-mode-select"
                      value={settings.voice.preferredVoiceURI}
                      onChange={(e) => updateVoice({ preferredVoiceURI: e.target.value })}
                      className="w-full rounded-lg border border-line bg-surface-dim px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                    >
                      <option value="">Automatic (Best for language)</option>
                      {availableVoices.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Primary Controls: Stop/Interrupt & Mic */}
        <div className="flex items-center gap-2 shrink-0">
          {(isSpeaking || isStreaming) && (
            <button
              type="button"
              onClick={onInterruptAndStop}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-strong bg-surface-high px-3 text-xs font-medium text-ink hover:bg-surface-highest transition-colors whitespace-nowrap"
            >
              <Square className="h-3 w-3 fill-current text-danger" />
              <span>Stop</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMic}
            disabled={!speechRecognitionSupported && !isSpeaking && !isStreaming}
            aria-label={
              isSpeaking || isStreaming
                ? 'Interrupt and speak'
                : isListening
                ? 'Pause listening'
                : 'Start listening'
            }
            aria-pressed={isListening}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap ${
              isListening
                ? 'bg-danger/15 border border-danger/60 text-danger ring-2 ring-danger/20'
                : isSpeaking || isStreaming
                ? 'bg-surface-high border border-line-strong text-ink hover:border-accent'
                : 'bg-accent-deep text-white hover:opacity-90'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="h-3.5 w-3.5 animate-pulse" />
                <span>Pause</span>
              </>
            ) : isSpeaking || isStreaming ? (
              <>
                <Mic className="h-3.5 w-3.5 text-accent" />
                <span>Interrupt</span>
              </>
            ) : (
              <>
                <Mic className="h-3.5 w-3.5" />
                <span>Speak</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
