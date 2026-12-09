import { useCallback, useMemo } from 'react';
import { getSharedAudioContext } from '../utils/audioContext';
import { isIOS, isIOSNonSafari } from '../utils/browserSupport';

export interface UseSoundEffectsOptions {
  /**
   * When true, skips Web Audio oscillator playback on iOS Safari so that
   * AVAudioSession does not interrupt active webkitSpeechRecognition sessions.
   */
  suppressOnIosSpeech?: boolean;
}

/**
 * Lightweight Web Audio API sound synthesizer for variety-show / rhythm-game feedback.
 * Requires no external audio assets.
 * Uses the shared AudioContext to avoid iOS WebKit multi-context conflicts with mic input.
 */
export function useSoundEffects(options: UseSoundEffectsOptions = {}) {
  const { suppressOnIosSpeech = false } = options;
  const isMutedForIosSpeech =
    suppressOnIosSpeech && isIOS() && !isIOSNonSafari();

  const getContext = useCallback((): AudioContext | null => {
    if (isMutedForIosSpeech) return null;
    return getSharedAudioContext();
  }, [isMutedForIosSpeech]);

  const playTone = useCallback(
    (
      freq: number,
      duration: number,
      type: OscillatorType = 'sine',
      gainPeak = 0.18,
      delay = 0
    ) => {
      const ctx = getContext();
      if (!ctx) return;

      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc.stop(start + duration + 0.02);
    },
    [getContext]
  );

  const playCountdownTick = useCallback(
    (isGo = false) => {
      if (isGo) {
        playTone(880, 0.14, 'triangle', 0.22, 0);
        playTone(1318.5, 0.24, 'triangle', 0.22, 0.08);
      } else {
        playTone(523.25, 0.12, 'triangle', 0.18, 0);
      }
    },
    [playTone]
  );

  const playFlashBeep = useCallback(
    (stepIndex: number) => {
      // Rhythmic ascending pentatonic feel
      const scale = [440, 493.88, 554.37, 659.25, 739.99, 880, 987.77];
      const freq = scale[stepIndex % scale.length];
      playTone(freq, 0.11, 'square', 0.1, 0);
    },
    [playTone]
  );

  const playCorrect = useCallback(
    (combo = 1) => {
      const boost = Math.min(combo - 1, 6) * 35;
      playTone(587.33 + boost, 0.12, 'triangle', 0.22, 0);
      playTone(880 + boost, 0.14, 'triangle', 0.24, 0.07);
      playTone(1174.66 + boost, 0.26, 'sine', 0.24, 0.14);
    },
    [playTone]
  );

  const playWrong = useCallback(() => {
    playTone(220, 0.18, 'sawtooth', 0.14, 0);
    playTone(165, 0.28, 'sawtooth', 0.14, 0.14);
  }, [playTone]);

  const playHintPop = useCallback(() => {
    playTone(660, 0.08, 'sine', 0.12, 0);
    playTone(990, 0.1, 'sine', 0.1, 0.05);
  }, [playTone]);

  const playClick = useCallback(() => {
    playTone(720, 0.05, 'triangle', 0.1, 0);
  }, [playTone]);

  const playFanfare = useCallback(() => {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      playTone(n, idx === notes.length - 1 ? 0.45 : 0.14, 'triangle', 0.2, idx * 0.09);
    });
  }, [playTone]);

  return useMemo(
    () => ({
      playCountdownTick,
      playFlashBeep,
      playCorrect,
      playWrong,
      playHintPop,
      playClick,
      playFanfare,
    }),
    [
      playClick,
      playCorrect,
      playCountdownTick,
      playFanfare,
      playFlashBeep,
      playHintPop,
      playWrong,
    ]
  );
}
