import { useCallback } from 'react';
import {
  useSpeechRecognition,
  type SpeechResultPayload,
} from './useSpeechRecognition';
import { useVoiceVolume } from './useVoiceVolume';

export interface UseVoiceInputOptions {
  onSpeechResult?: (payload: SpeechResultPayload) => void;
}

/**
 * Unified voice input hook combining:
 * - Web Speech API (instant interim recognition in ja-JP)
 * - Web Audio API (real-time decibel & volume meter)
 */
export function useVoiceInput(options: UseVoiceInputOptions = {}) {
  const volume = useVoiceVolume();
  const speech = useSpeechRecognition({
    lang: 'ja-JP',
    onResult: options.onSpeechResult,
  });

  const { startMic, stopMic } = volume;
  const { start: startSpeech, stop: stopSpeech, isSupported } = speech;

  const startAll = useCallback(async () => {
    const micOk = await startMic();
    if (isSupported) {
      startSpeech();
    }
    return micOk;
  }, [isSupported, startMic, startSpeech]);

  const stopAll = useCallback(() => {
    stopSpeech();
    stopMic();
  }, [stopMic, stopSpeech]);

  const activeTranscript = speech.interimTranscript || speech.transcript;

  return {
    volume,
    speech,
    activeTranscript,
    startAll,
    stopAll,
  };
}
