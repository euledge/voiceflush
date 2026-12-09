import { useCallback } from 'react';
import { unlockSharedAudioContext } from '../utils/audioContext';
import { isIOSNonSafari, isSafari } from '../utils/browserSupport';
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
 *
 * Safari (iOS & macOS) handling:
 * - Starts SpeechRecognition synchronously inside the click/tap gesture BEFORE any await.
 * - Skips simultaneous getUserMedia & AudioContext activation when SpeechRecognition
 *   is supported on Safari to prevent AVAudioSession / hardware mic contention.
 */
export function useVoiceInput(options: UseVoiceInputOptions = {}) {
  const volume = useVoiceVolume();
  const speech = useSpeechRecognition({
    lang: 'ja-JP',
    onResult: options.onSpeechResult,
  });

  const { startMic, stopMic } = volume;
  const { start: startSpeech, stop: stopSpeech, isSupported } = speech;
  const safari = isSafari();
  const iosNonSafari = isIOSNonSafari();
  const iosSpeechPriority = safari && isSupported;

  const startAll = useCallback(async () => {
    // Unlock shared AudioContext synchronously inside user tap so SFX work on Safari/iOS
    unlockSharedAudioContext();

    if (iosSpeechPriority) {
      // On Safari (iOS & macOS), start SpeechRecognition synchronously within
      // the user gesture and avoid opening getUserMedia simultaneously,
      // which causes hardware mic contention with SpeechRecognition.
      startSpeech();
      return true;
    }

    if (isSupported) {
      startSpeech();
    }
    const micOk = await startMic();
    return micOk;
  }, [iosSpeechPriority, isSupported, startMic, startSpeech]);

  const stopAll = useCallback(() => {
    stopSpeech();
    stopMic();
  }, [stopMic, stopSpeech]);

  const activeTranscript = speech.interimTranscript || speech.transcript;

  return {
    volume,
    speech,
    activeTranscript,
    iosNonSafari,
    iosSpeechPriority,
    startAll,
    stopAll,
  };
}
