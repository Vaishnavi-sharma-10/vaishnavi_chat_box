import { useCallback, useEffect, useRef, useState } from 'react';

export type VoiceLanguageCode = 'en-US' | 'hi-IN' | 'en-IN';

export interface VoiceLanguageOption {
  code: VoiceLanguageCode;
  label: string;
  shortLabel: string;
  description: string;
}

export const VOICE_LANGUAGE_OPTIONS: VoiceLanguageOption[] = [
  {
    code: 'en-US',
    label: 'English',
    shortLabel: 'EN',
    description: 'Standard English speech recognition',
  },
  {
    code: 'hi-IN',
    label: 'Hindi (हिन्दी)',
    shortLabel: 'HI',
    description: 'Hindi speech recognition',
  },
  {
    code: 'en-IN',
    label: 'Hinglish',
    shortLabel: 'Hinglish',
    description: 'English & Hinglish (Latin script)',
  },
];

const VOICE_LANG_STORAGE_KEY = 'nexus_voice_lang_v1';

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

export interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

export interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

export interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: ((ev: Event) => void) | null;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: ((ev: Event) => void) | null;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

export function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function loadSavedVoiceLanguage(): VoiceLanguageCode {
  try {
    const saved = localStorage.getItem(VOICE_LANG_STORAGE_KEY);
    if (saved === 'en-US' || saved === 'hi-IN' || saved === 'en-IN') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'en-US';
}

export function saveVoiceLanguage(nextLang: VoiceLanguageCode): void {
  try {
    localStorage.setItem(VOICE_LANG_STORAGE_KEY, nextLang);
  } catch {
    // Ignore storage errors
  }
}

function composeText(base: string, finalText: string, interimText: string): string {
  const dictated = [finalText.trim(), interimText.trim()].filter(Boolean).join(' ');
  if (!dictated) return base;
  if (!base) return dictated;
  const needsSpace = !/\s$/.test(base);
  return `${base}${needsSpace ? ' ' : ''}${dictated}`;
}

export function mapSpeechError(errorCode: string): string {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission denied. Allow microphone access in your browser settings to use voice input.';
    case 'audio-capture':
      return 'No microphone was found. Check that your microphone is connected and enabled.';
    case 'no-speech':
      return 'No speech was detected. Try speaking closer to your microphone.';
    case 'network':
      return 'Voice recognition needs an active network connection in this browser. You can still type your message.';
    case 'language-not-supported':
      return 'The selected speech language is not supported by this browser. Try switching to English or Hindi.';
    default:
      return 'Voice recognition stopped unexpectedly. Please try again or type your message.';
  }
}

interface UseVoiceInputOptions {
  value: string;
  onChange: (nextValue: string) => void;
}

export function useVoiceInput({ value, onChange }: UseVoiceInputOptions) {
  const isSupported = Boolean(getSpeechRecognitionConstructor());

  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [language, setLanguageState] = useState<VoiceLanguageCode>(loadSavedVoiceLanguage);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const onChangeRef = useRef(onChange);
  const valueRef = useRef(value);
  const baseTextRef = useRef('');
  const committedFinalRef = useRef('');
  const sessionFinalRef = useRef('');
  const manualStopRef = useRef(false);
  const skipOnEndUpdateRef = useRef(false);

  onChangeRef.current = onChange;
  valueRef.current = value;

  const setLanguage = useCallback((nextLang: VoiceLanguageCode) => {
    setLanguageState(nextLang);
    saveVoiceLanguage(nextLang);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const stopListening = useCallback(() => {
    manualStopRef.current = true;
    skipOnEndUpdateRef.current = false;
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // Ignore if already stopped
      }
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const cancelListening = useCallback(() => {
    manualStopRef.current = true;
    skipOnEndUpdateRef.current = true;
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.abort();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    sessionFinalRef.current = '';
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const startListening = useCallback(
    (overrideLang?: VoiceLanguageCode) => {
      const RecognitionCtor = getSpeechRecognitionConstructor();
      if (!RecognitionCtor) {
        setError(
          'Voice input is not supported in this browser. Try Chrome, Edge, or Safari, or type your message below.'
        );
        return;
      }

      // Clean up any existing session without firing stale onend text updates
      if (recognitionRef.current) {
        manualStopRef.current = true;
        skipOnEndUpdateRef.current = true;
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
        recognitionRef.current = null;
      }

      setError(null);
      setInterimTranscript('');
      manualStopRef.current = false;
      skipOnEndUpdateRef.current = false;
      baseTextRef.current = valueRef.current;
      committedFinalRef.current = '';
      sessionFinalRef.current = '';

      const recognition = new RecognitionCtor();
      const isAndroid =
        typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);

      recognition.lang = overrideLang ?? language;
      // On Android Chrome, continuous=true often duplicates earlier segments;
      // single-utterance mode with clean final commit avoids duplication while desktop keeps continuous dictation.
      recognition.continuous = !isAndroid;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        if (skipOnEndUpdateRef.current) return;
        const finalParts: string[] = [];
        const interimParts: string[] = [];

        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? '';
          if (!text) continue;
          if (result.isFinal) {
            const trimmed = text.trim();
            // Guard against browsers emitting duplicate adjacent final segments
            if (trimmed && finalParts[finalParts.length - 1] !== trimmed) {
              finalParts.push(trimmed);
            }
          } else {
            interimParts.push(text);
          }
        }

        const sessionFinal = finalParts.join(' ');
        const sessionInterim = interimParts.join(' ');
        sessionFinalRef.current = sessionFinal;

        const combinedFinal = [committedFinalRef.current, sessionFinal]
          .filter(Boolean)
          .join(' ');

        setInterimTranscript(sessionInterim);
        onChangeRef.current(
          composeText(baseTextRef.current, combinedFinal, sessionInterim)
        );
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error === 'aborted' && manualStopRef.current) {
          return;
        }
        setError(mapSpeechError(event.error));
        setIsListening(false);
        setInterimTranscript('');
      };

      recognition.onend = () => {
        if (!skipOnEndUpdateRef.current) {
          if (sessionFinalRef.current) {
            committedFinalRef.current = [
              committedFinalRef.current,
              sessionFinalRef.current,
            ]
              .filter(Boolean)
              .join(' ');
            sessionFinalRef.current = '';
          }
          onChangeRef.current(
            composeText(baseTextRef.current, committedFinalRef.current, '')
          );
        }
        setInterimTranscript('');
        setIsListening(false);
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null;
        }
      };

      recognitionRef.current = recognition;

      try {
        recognition.start();
      } catch (err) {
        recognitionRef.current = null;
        setIsListening(false);
        setError(
          err instanceof Error && err.message
            ? `Could not start voice input: ${err.message}`
            : 'Could not start voice input. Please try again.'
        );
      }
    },
    [language]
  );

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  // Abort cleanly on unmount
  useEffect(() => {
    return () => {
      manualStopRef.current = true;
      skipOnEndUpdateRef.current = true;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const currentLanguageOption =
    VOICE_LANGUAGE_OPTIONS.find((opt) => opt.code === language) ??
    VOICE_LANGUAGE_OPTIONS[0];

  return {
    isSupported,
    isListening,
    interimTranscript,
    error,
    language,
    currentLanguageOption,
    setLanguage,
    startListening,
    stopListening,
    cancelListening,
    toggleListening,
    clearError,
  };
}
