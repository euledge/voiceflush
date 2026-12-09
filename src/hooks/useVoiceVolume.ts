import { useCallback, useEffect, useRef, useState } from 'react';
import { unlockSharedAudioContext } from '../utils/audioContext';

export type MicPermissionState = 'idle' | 'requesting' | 'granted' | 'denied' | 'unsupported';

export interface VoiceVolumeState {
  /** Normalized volume level 0..100 */
  volume: number;
  /** Estimated decibel level (-60..0 dB) */
  decibels: number;
  /** True when voice exceeds speaking threshold */
  isSpeaking: boolean;
  /** Peak volume observed during current session */
  peakVolume: number;
  /** Whether microphone analyser is actively running */
  isActive: boolean;
  permissionState: MicPermissionState;
  error: string | null;
  startMic: () => Promise<boolean>;
  stopMic: () => void;
  resetPeak: () => void;
}

const SPEAKING_THRESHOLD = 18;

/**
 * Real-time microphone volume (decibel + normalized 0..100) hook using Web Audio API.
 */
export function useVoiceVolume(): VoiceVolumeState {
  const [volume, setVolume] = useState(0);
  const [decibels, setDecibels] = useState(-60);
  const [peakVolume, setPeakVolume] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [permissionState, setPermissionState] = useState<MicPermissionState>('idle');
  const [error, setError] = useState<string | null>(null);

  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const smoothVolRef = useRef(0);

  const stopMic = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      sourceRef.current = null;
    }
    if (analyserRef.current) {
      try {
        analyserRef.current.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      analyserRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    smoothVolRef.current = 0;
    setIsActive(false);
    setVolume(0);
    setDecibels(-60);
  }, []);

  const startMic = useCallback(async (): Promise<boolean> => {
    // Synchronously unlock/resume shared AudioContext within the user gesture
    const unlockedCtx = unlockSharedAudioContext();

    if (isActive && streamRef.current) return true;

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setPermissionState('unsupported');
      setError('このブラウザはマイク入力（MediaDevices API）に対応していません。');
      return false;
    }

    setPermissionState('requesting');
    setError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const audioCtx = unlockedCtx ?? unlockSharedAudioContext();
      if (!audioCtx) {
        setPermissionState('unsupported');
        setError('このブラウザはWeb Audio APIに対応していません。');
        stopMic();
        return false;
      }

      if ((audioCtx.state as string) !== 'running') {
        void audioCtx.resume().catch(() => {});
      }

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.4;
      source.connect(analyser);
      sourceRef.current = source;
      analyserRef.current = analyser;

      const timeData = new Uint8Array(analyser.fftSize);
      setPermissionState('granted');
      setIsActive(true);

      const tick = () => {
        const node = analyserRef.current;
        if (!node) return;

        node.getByteTimeDomainData(timeData);

        let sumSquares = 0;
        for (let i = 0; i < timeData.length; i++) {
          const centered = (timeData[i] - 128) / 128;
          sumSquares += centered * centered;
        }
        const rms = Math.sqrt(sumSquares / timeData.length);
        // Convert RMS to dB, clamped to [-60, 0]
        const rawDb = rms > 0.0001 ? 20 * Math.log10(rms) : -60;
        const clampedDb = Math.max(-60, Math.min(0, rawDb));

        // Map [-52, -8] dB -> [0, 100] for punchy visual response
        const normalized = Math.max(
          0,
          Math.min(100, ((clampedDb + 52) / 44) * 100)
        );

        // Smooth decay so meter feels lively and readable
        smoothVolRef.current =
          normalized > smoothVolRef.current
            ? normalized
            : smoothVolRef.current * 0.84 + normalized * 0.16;

        const roundedVol = Math.round(smoothVolRef.current);
        setVolume(roundedVol);
        setDecibels(Math.round(clampedDb));
        setPeakVolume((prev) => (roundedVol > prev ? roundedVol : prev));

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
      return true;
    } catch (err) {
      const msg =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'マイクの使用が拒否されました。ブラウザの許可設定を確認してください。'
          : 'マイクの起動に失敗しました。接続状態を確認するか、代替入力をご利用ください。';
      setPermissionState('denied');
      setError(msg);
      stopMic();
      return false;
    }
  }, [isActive, stopMic]);

  const resetPeak = useCallback(() => {
    setPeakVolume(0);
  }, []);

  useEffect(() => {
    return () => {
      stopMic();
    };
  }, [stopMic]);

  return {
    volume,
    decibels,
    isSpeaking: volume >= SPEAKING_THRESHOLD,
    peakVolume,
    isActive,
    permissionState,
    error,
    startMic,
    stopMic,
    resetPeak,
  };
}
