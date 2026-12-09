import { useCallback, useEffect, useRef, useState } from 'react';
import { isIOSNonSafari, isSafari } from '../utils/browserSupport';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onresult:
    | ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEventLike) => void)
    | null;
  onerror:
    | ((this: SpeechRecognitionInstance, ev: SpeechRecognitionErrorEventLike) => void)
    | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  // Third-party browsers on iOS (Chrome, Firefox, Edge, etc.) run inside WKWebView
  // where Apple restricts Web Speech API; treat them as unsupported.
  if (isIOSNonSafari()) return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export interface SpeechResultPayload {
  /** Combined current utterance (final + interim) */
  transcript: string;
  /** All alternative transcripts from latest recognition result */
  alternatives: string[];
  isFinal: boolean;
}

export interface UseSpeechRecognitionOptions {
  lang?: string;
  /**
   * Low-latency synchronous callback fired on EVERY interim and final result.
   * Ideal for instant answer matching without waiting for React state batching.
   */
  onResult?: (payload: SpeechResultPayload) => void;
}

export interface UseSpeechRecognitionReturn {
  isSupported: boolean;
  isListening: boolean;
  transcript: string;
  interimTranscript: string;
  error: string | null;
  start: () => void;
  stop: () => void;
  resetTranscript: () => void;
}

/**
 * Low-latency Japanese Web Speech API hook (`interimResults: true`, `continuous: true`).
 * Automatically restarts if Chrome ends continuous recognition during silence.
 */
export function useSpeechRecognition(
  options: UseSpeechRecognitionOptions = {}
): UseSpeechRecognitionReturn {
  const { lang = 'ja-JP', onResult } = options;
  const isSupported = getSpeechRecognitionCtor() !== null;

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const shouldListenRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);
  const quickEndCountRef = useRef(0);
  const sessionStartedAtRef = useRef(0);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  const clearRestartTimer = useCallback(() => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    shouldListenRef.current = false;
    clearRestartTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore if already stopped
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, [clearRestartTimer]);

  const startInternal = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError(
        isIOSNonSafari()
          ? 'iPhoneのChrome等では音声認識に対応していません。Safariで開くか、代替入力をご利用ください。'
          : 'このブラウザはWeb Speech APIに対応していません（PCはChrome / Edge、iPhoneはSafari推奨）。'
      );
      return;
    }

    // Clean up existing instance before spawning a new one
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch {
        // Ignore
      }
    }

    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;

    recognition.onstart = () => {
      sessionStartedAtRef.current = Date.now();
      setIsListening(true);
      setError(null);
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      quickEndCountRef.current = 0;
      let latestFinal = '';
      let latestInterim = '';
      const alternatives: string[] = [];

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const primary = res[0]?.transcript ?? '';
        for (let a = 0; a < res.length; a++) {
          const altText = res[a]?.transcript?.trim();
          if (altText) alternatives.push(altText);
        }
        if (res.isFinal) {
          latestFinal += primary;
        } else {
          latestInterim += primary;
        }
      }

      const combined = (latestFinal + latestInterim).trim();
      if (latestFinal) {
        setTranscript(latestFinal.trim());
      }
      setInterimTranscript(latestInterim.trim());

      if (combined && onResultRef.current) {
        onResultRef.current({
          transcript: combined,
          alternatives: alternatives.length > 0 ? alternatives : [combined],
          isFinal: latestInterim.length === 0 && latestFinal.length > 0,
        });
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (event.error === 'no-speech' || event.error === 'aborted') {
        // Benign in continuous mode
        return;
      }
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        shouldListenRef.current = false;
        setError('音声認識のマイク権限が許可されていません。代替入力をご利用ください。');
        setIsListening(false);
        return;
      }
      if (event.error === 'network') {
        shouldListenRef.current = false;
        setError(
          '音声認識サーバーに接続できません（networkエラー）。IDE内蔵ブラウザ等ではWeb Speech APIが制限される場合があります。Google Chrome / Microsoft Edge で直接開くか、ゲーム中の「代替入力」をご利用ください。'
        );
        setIsListening(false);
        return;
      }
      if (event.error === 'audio-capture') {
        shouldListenRef.current = false;
        setError('マイクが見つかりませんでした。OSのマイク設定をご確認ください。');
        setIsListening(false);
        return;
      }
      setError(`音声認識エラー: ${event.error}`);
    };

    recognition.onend = () => {
      setIsListening(false);
      if (!shouldListenRef.current) return;

      const livedMs = Date.now() - sessionStartedAtRef.current;
      // On Safari, background restarts without a user gesture fail immediately and
      // cause an infinite abort/restart loop. Stop auto-restarting after 1 quick end
      // so the UI can cleanly offer a one-tap resume button.
      if (isSafari()) {
        if (livedMs < 1200) {
          quickEndCountRef.current += 1;
        } else {
          quickEndCountRef.current = 0;
        }
        if (quickEndCountRef.current >= 2) {
          shouldListenRef.current = false;
          return;
        }
      }

      clearRestartTimer();
      restartTimerRef.current = window.setTimeout(() => {
        if (shouldListenRef.current) {
          startInternal();
        }
      }, 150);
    };

    recognitionRef.current = recognition;
    try {
      sessionStartedAtRef.current = Date.now();
      recognition.start();
    } catch {
      if (isSafari()) {
        // Don't loop on Safari if start() was rejected outside a user gesture
        shouldListenRef.current = false;
        setIsListening(false);
        return;
      }
      clearRestartTimer();
      restartTimerRef.current = window.setTimeout(() => {
        if (shouldListenRef.current) {
          startInternal();
        }
      }, 200);
    }
  }, [clearRestartTimer, lang]);

  const start = useCallback(() => {
    clearRestartTimer();
    quickEndCountRef.current = 0;
    shouldListenRef.current = true;
    setError(null);
    startInternal();
  }, [clearRestartTimer, startInternal]);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
  }, []);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    isSupported,
    isListening,
    transcript,
    interimTranscript,
    error,
    start,
    stop,
    resetTranscript,
  };
}
