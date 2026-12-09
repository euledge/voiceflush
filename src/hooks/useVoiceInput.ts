import { useCallback } from 'react';
import { unlockSharedAudioContext } from '../utils/audioContext';
import { isIOS, isIOSNonSafari } from '../utils/browserSupport';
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
 * iOS WebKit handling:
 * - Unlocks the shared AudioContext synchronously inside the user gesture.
 * - On iOS Safari (where webkitSpeechRecognition is supported), starts speech
 *   recognition synchronously and skips simultaneous getUserMedia to prevent
 *   AVAudioSession hardware mic contention.
 * - On iOS Chrome / third-party browsers (where Web Speech API is unavailable),
 *   runs getUserMedia volume monitoring on the shared AudioContext.
 */
export function useVoiceInput(options: UseVoiceInputOptions = {}) {
  const volume = useVoiceVolume();
  const speech = useSpeechRecognition({
    lang: 'ja-JP',
    onResult: options.onSpeechResult,
  });

  const { startMic, stopMic } = volume;
  const { start: startSpeech, stop: stopSpeech, isSupported } = speech;
  const ios = isIOS();
  const iosNonSafari = isIOSNonSafari();
  const iosSpeechPriority = ios && isSupported;

  const startAll = useCallback(async () => {
    // Must happen synchronously within click/tap gesture for iOS WebKit
    unlockSharedAudioContext();

    if (iosSpeechPriority) {
      // On iOS Safari, start SpeechRecognition synchronously within the tap gesture
      // and avoid opening getUserMedia simultaneously (which steals the mic session).
      startSpeech();
      return true;
    }

    const micOk = await startMic();
    if (isSupported) {
      startSpeech();
    }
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
