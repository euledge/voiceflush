import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Flame,
  Mic,
  Play,
  Zap,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  ANZAN_PRESETS,
  generateAnzanQuestion,
  type AnzanDifficultyPreset,
  type AnzanQuestion,
} from '../data/flashAnzanConfig';
import { buildSessionResult, calculateSpeedScore } from '../engine/scoring';
import type {
  FeedbackPopupData,
  GameSessionResult,
  RoundRecord,
} from '../engine/types';
import type { SpeechResultPayload } from '../hooks/useSpeechRecognition';
import { useSoundEffects } from '../hooks/useSoundEffects';
import { useVoiceInput } from '../hooks/useVoiceInput';
import { matchesNumberAnswer } from '../utils/japaneseNormalizer';
import { recordSessionProgress } from '../utils/storage';
import { ConfettiBurst } from './ConfettiBurst';
import { FallbackInput } from './FallbackInput';
import { FeedbackPopup } from './FeedbackPopup';
import { Ruby } from './Ruby';
import { VoiceFrameGlow } from './VoiceFrameGlow';
import { VolumeGauge } from './VolumeGauge';

type AnzanPhase =
  | 'setup'
  | 'countdown'
  | 'flashing'
  | 'answering'
  | 'round-result';

interface FlashAnzanGameProps {
  onBack: () => void;
  onFinish: (result: GameSessionResult) => void;
}

const PRAISE_WORDS = ['BINGO!', 'かみそくアンサー！', 'ナイス暗算！', 'かんぺきシャウト！'];

export function FlashAnzanGame({ onBack, onFinish }: FlashAnzanGameProps) {
  const [preset, setPreset] = useState<AnzanDifficultyPreset>(ANZAN_PRESETS[0]);
  const [phase, setPhase] = useState<AnzanPhase>('setup');
  const [roundIndex, setRoundIndex] = useState(0);
  const [countdownVal, setCountdownVal] = useState(3);
  const [question, setQuestion] = useState<AnzanQuestion | null>(null);
  const [flashIndex, setFlashIndex] = useState(-1);
  const [showNumber, setShowNumber] = useState(false);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [rounds, setRounds] = useState<RoundRecord[]>([]);
  const [lastRound, setLastRound] = useState<RoundRecord | null>(null);
  const [timeLeftMs, setTimeLeftMs] = useState(0);
  const [popup, setPopup] = useState<FeedbackPopupData | null>(null);
  const [confettiState, setConfettiState] = useState<{
    id: number;
    intensity: 'normal' | 'mega';
  }>({ id: 0, intensity: 'normal' });
  const [shakeKey, setShakeKey] = useState(0);

  const sfx = useSoundEffects();

  // Refs for low-latency synchronous voice judgment
  const phaseRef = useRef<AnzanPhase>('setup');
  const questionRef = useRef<AnzanQuestion | null>(null);
  const roundLockedRef = useRef(false);
  const answerStartRef = useRef(0);
  const answerPeakVolRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const roundsRef = useRef<RoundRecord[]>([]);
  const roundIndexRef = useRef(0);
  const presetRef = useRef(preset);
  const timersRef = useRef<number[]>([]);

  phaseRef.current = phase;
  questionRef.current = question;
  comboRef.current = combo;
  maxComboRef.current = maxCombo;
  roundsRef.current = rounds;
  roundIndexRef.current = roundIndex;
  presetRef.current = preset;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const showPopup = useCallback((data: Omit<FeedbackPopupData, 'id'>) => {
    const id = Date.now() + Math.random();
    setPopup({ ...data, id });
    window.setTimeout(() => {
      setPopup((curr) => (curr?.id === id ? null : curr));
    }, 1600);
  }, []);

  const finishRoundRef = useRef<
    (isCorrect: boolean, userAnswer: string | null) => void
  >(() => {});

  const handleSpeechResult = useCallback((payload: SpeechResultPayload) => {
    if (phaseRef.current !== 'answering' || roundLockedRef.current) return;
    const q = questionRef.current;
    if (!q) return;

    const candidates = [payload.transcript, ...payload.alternatives];
    for (const text of candidates) {
      if (matchesNumberAnswer(text, q.sum)) {
        finishRoundRef.current(true, text.trim());
        return;
      }
    }
  }, []);

  const {
    volume,
    speech,
    activeTranscript,
    iosNonSafari,
    iosSpeechPriority,
    startAll,
    stopAll,
  } = useVoiceInput({
    onSpeechResult: handleSpeechResult,
  });

  // Track peak shout volume during answering phase
  useEffect(() => {
    if (phase === 'answering' && volume.volume > answerPeakVolRef.current) {
      answerPeakVolRef.current = volume.volume;
    }
  }, [phase, volume.volume]);

  const startRound = useCallback(
    (nextIdx: number, activePreset: AnzanDifficultyPreset) => {
      clearTimers();
      roundLockedRef.current = false;
      answerPeakVolRef.current = 0;
      speech.resetTranscript();

      const nextQ = generateAnzanQuestion(activePreset);
      setQuestion(nextQ);
      setRoundIndex(nextIdx);
      setFlashIndex(-1);
      setShowNumber(false);
      setLastRound(null);
      setPhase('countdown');
      setCountdownVal(3);
      sfx.playCountdownTick(false);

      scheduleTimer(() => {
        setCountdownVal(2);
        sfx.playCountdownTick(false);
      }, 650);

      scheduleTimer(() => {
        setCountdownVal(1);
        sfx.playCountdownTick(false);
      }, 1300);

      scheduleTimer(() => {
        setPhase('flashing');
        sfx.playCountdownTick(true);

        const stepUnit = activePreset.displayMs + activePreset.gapMs;
        nextQ.numbers.forEach((_, idx) => {
          const startDelay = 250 + idx * stepUnit;
          scheduleTimer(() => {
            setFlashIndex(idx);
            setShowNumber(true);
            sfx.playFlashBeep(idx);
          }, startDelay);

          scheduleTimer(() => {
            setShowNumber(false);
          }, startDelay + activePreset.displayMs);
        });

        const answerDelay = 250 + nextQ.numbers.length * stepUnit + 80;
        scheduleTimer(() => {
          speech.resetTranscript();
          answerPeakVolRef.current = 0;
          answerStartRef.current = performance.now();
          setTimeLeftMs(activePreset.answerTimeMs);
          setPhase('answering');
        }, answerDelay);
      }, 1950);
    },
    [clearTimers, scheduleTimer, sfx, speech]
  );

  const advanceOrComplete = useCallback(() => {
    clearTimers();
    const currentPreset = presetRef.current;
    const nextIdx = roundIndexRef.current + 1;
    if (nextIdx >= currentPreset.totalRounds) {
      stopAll();
      const bestScoreKey = `flash-anzan:${currentPreset.id}`;
      const finalScore = roundsRef.current.reduce(
        (acc, r) => acc + r.scoreEarned,
        0
      );
      const correctCount = roundsRef.current.filter((r) => r.isCorrect).length;
      const { isNewRecord } = recordSessionProgress({
        modeKey: bestScoreKey,
        score: finalScore,
        maxCombo: maxComboRef.current,
        correctCount,
      });

      onFinish(
        buildSessionResult({
          modeId: 'flash-anzan',
          modeTitle: 'フラッシュ暗算',
          subtitle: `${currentPreset.label}・${currentPreset.summary}`,
          bestScoreKey,
          rounds: roundsRef.current,
          maxCombo: maxComboRef.current,
          isNewRecord,
        })
      );
    } else {
      startRound(nextIdx, currentPreset);
    }
  }, [clearTimers, onFinish, startRound, stopAll]);

  finishRoundRef.current = (isCorrect: boolean, userAnswer: string | null) => {
    if (roundLockedRef.current) return;
    roundLockedRef.current = true;
    clearTimers();

    const q = questionRef.current;
    const currentPreset = presetRef.current;
    if (!q) return;

    const reactionMs = isCorrect
      ? Math.max(80, Math.round(performance.now() - answerStartRef.current))
      : null;

    let earned = 0;
    let nextCombo = 0;

    if (isCorrect && reactionMs !== null) {
      nextCombo = comboRef.current + 1;
      const breakdown = calculateSpeedScore(
        currentPreset.baseScore,
        reactionMs,
        currentPreset.answerTimeMs,
        nextCombo,
        answerPeakVolRef.current
      );
      earned = breakdown.total;
      const nextMax = Math.max(maxComboRef.current, nextCombo);
      setCombo(nextCombo);
      setMaxCombo(nextMax);
      setScore((s) => s + earned);
      sfx.playCorrect(nextCombo);

      const isMega = breakdown.shoutBonus >= 300 || breakdown.isFever;
      setConfettiState({ id: Date.now(), intensity: isMega ? 'mega' : 'normal' });
      if (breakdown.shoutBonus >= 300) {
        setShakeKey((k) => k + 1);
      }

      const badges: string[] = [];
      if (breakdown.isFever) badges.push('🔥 FEVER ×1.5');
      if (breakdown.shoutLabel) badges.push(breakdown.shoutLabel);

      const praise =
        nextCombo >= 3
          ? `${nextCombo} COMBO!!`
          : PRAISE_WORDS[roundIndexRef.current % PRAISE_WORDS.length];
      showPopup({
        headline: praise,
        badgeText: badges.length > 0 ? badges.join(' ／ ') : undefined,
        subtext: `+${earned.toLocaleString()} pts (${(reactionMs / 1000).toFixed(2)}s)`,
        variant: isMega ? 'combo' : 'correct',
      });
    } else {
      setCombo(0);
      sfx.playWrong();
      showPopup({
        headline: userAnswer ? 'おしい！' : 'TIME UP!',
        subtext: `こたえは ${q.sum}`,
        variant: 'wrong',
      });
    }

    const record: RoundRecord = {
      roundNumber: roundIndexRef.current + 1,
      promptSummary: q.numbers.join(' + '),
      correctAnswer: String(q.sum),
      userAnswer,
      isCorrect,
      reactionTimeMs: reactionMs,
      scoreEarned: earned,
    };

    const nextRounds = [...roundsRef.current, record];
    roundsRef.current = nextRounds;
    setRounds(nextRounds);
    setLastRound(record);
    setPhase('round-result');

    scheduleTimer(() => {
      advanceOrComplete();
    }, 2200);
  };

  // Answer countdown timer
  useEffect(() => {
    if (phase !== 'answering') return;
    const interval = window.setInterval(() => {
      const elapsed = performance.now() - answerStartRef.current;
      const remaining = Math.max(0, presetRef.current.answerTimeMs - elapsed);
      setTimeLeftMs(remaining);
      if (remaining <= 0) {
        window.clearInterval(interval);
        finishRoundRef.current(false, null);
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [phase]);

  const stopAllRef = useRef(stopAll);
  stopAllRef.current = stopAll;

  useEffect(() => {
    return () => {
      clearTimers();
      stopAllRef.current();
    };
  }, [clearTimers]);

  const handleStartGame = async () => {
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setRounds([]);
    roundsRef.current = [];
    // Call startAll() synchronously first inside user tap before any SFX
    const startPromise = startAll();
    sfx.playClick();
    await startPromise;
    startRound(0, preset);
  };

  const handleFallbackSubmit = (val: string) => {
    if (phase !== 'answering' || !question) return;
    const ok = matchesNumberAnswer(val, question.sum);
    finishRoundRef.current(ok, val);
  };

  const handleQuit = () => {
    clearTimers();
    stopAll();
    onBack();
  };

  const timerRatio =
    preset.answerTimeMs > 0 ? Math.max(0, timeLeftMs / preset.answerTimeMs) : 0;
  const isFever = combo >= 3;

  return (
    <div
      key={shakeKey}
      className={`relative min-h-screen bg-arcade-grid px-4 py-5 sm:px-6 ${
        shakeKey > 0 ? 'animate-mega-shake' : ''
      }`}
    >
      <VoiceFrameGlow
        volume={volume.volume}
        isSpeaking={volume.isSpeaking}
        accent={isFever ? 'fuchsia' : 'cyan'}
      />
      <ConfettiBurst
        burstId={confettiState.id}
        intensity={confettiState.intensity}
      />
      <FeedbackPopup popup={popup} />

      <div className="mx-auto max-w-4xl space-y-5">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleQuit}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-900/80 px-4 py-2 text-xs font-extrabold text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            トップへ
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {phase !== 'setup' && (
              <>
                <div className="rounded-full border border-cyan-400/30 bg-cyan-500/15 px-3.5 py-1.5 text-xs font-black text-cyan-200 font-num">
                  Q {roundIndex + 1} / {preset.totalRounds}
                </div>
                <div className="rounded-full border border-amber-400/30 bg-amber-500/15 px-3.5 py-1.5 text-xs font-black text-amber-200 font-num">
                  SCORE {score.toLocaleString()}
                </div>
                {combo >= 2 && (
                  <div className="flex items-center gap-1 rounded-full bg-gradient-to-r from-fuchsia-500 to-amber-400 px-3 py-1.5 text-xs font-black text-slate-950 font-num">
                    <Flame className="h-3.5 w-3.5 fill-slate-950" />
                    {isFever ? `FEVER ×1.5 (${combo})` : `${combo} COMBO`}
                  </div>
                )}
              </>
            )}
            {iosSpeechPriority ? (
              <button
                type="button"
                onClick={() => {
                  void startAll();
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-black transition-colors cursor-pointer ${
                  speech.isListening
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-amber-400/50 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
                {speech.isListening ? '音声認識 ON' : 'マイク再開'}
              </button>
            ) : (
              <VolumeGauge
                volume={volume.volume}
                decibels={volume.decibels}
                isSpeaking={volume.isSpeaking}
                isActive={volume.isActive}
                compact
              />
            )}
          </div>
        </header>

        {/* SETUP SCREEN */}
        {phase === 'setup' && (
          <div className="mx-auto max-w-3xl rounded-3xl border border-white/15 bg-slate-900/80 p-6 sm:p-8 shadow-2xl backdrop-blur-xl space-y-6">
            <div className="text-center space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/20 border border-cyan-400/40 px-3.5 py-1 text-xs font-black text-cyan-200">
                <Zap className="h-3.5 w-3.5" />
                MODE A — SHOUT ANZAN
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-black text-white">
                フラッシュ<Ruby text="暗算" reading="あんざん" />
              </h1>
              <p className="text-sm text-slate-300">
                リズムにあわせて光る<Ruby text="数字" reading="すうじ" />をたしざん！おおきな声でこたえをさけぼう！
              </p>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-extrabold tracking-widest text-slate-400 uppercase">
                むずかしさをえらぼう
              </div>
              <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
                {ANZAN_PRESETS.map((p) => {
                  const selected = p.id === preset.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        sfx.playClick();
                        setPreset(p);
                      }}
                      className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-cyan-400 bg-cyan-500/15 shadow-[0_0_24px_rgba(34,211,238,0.28)] scale-[1.02]'
                          : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                      }`}
                    >
                      <span
                        className={`inline-block rounded-full bg-gradient-to-r ${p.accentGradient} px-2.5 py-0.5 text-[10px] font-black text-slate-950`}
                      >
                        {p.badge}
                      </span>
                      <div className="mt-2 text-xl font-black text-white">
                        <Ruby text={p.label} reading={p.reading} />
                      </div>
                      <div className="mt-1 text-xs font-bold text-slate-300">
                        {p.summary}
                      </div>
                      <div className="mt-2 text-[11px] text-slate-400">
                        全{p.totalRounds}もん / 基本{p.baseScore}pt
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {iosNonSafari && (
              <div className="flex items-start gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/15 px-4 py-3 text-xs text-amber-100">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
                <span>
                  iPhone の Chrome 等では音声認識が使えません。声で回答するには{' '}
                  <strong className="text-white underline">Safari</strong>{' '}
                  で開いてください（このまま右下の代替入力で遊ぶこともできます）。
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleStartGame}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-fuchsia-500 py-4 text-lg font-black text-slate-950 shadow-[0_0_32px_rgba(34,211,238,0.45)] hover:scale-[1.01] active:scale-[0.99] transition-transform cursor-pointer"
            >
              <Play className="h-5 w-5 fill-slate-950" />
              ゲームスタート！
            </button>
          </div>
        )}

        {/* GAME STAGE */}
        {phase !== 'setup' && (
          <div
            className={`relative flex min-h-[430px] flex-col items-center justify-center rounded-3xl border p-6 sm:p-10 shadow-2xl backdrop-blur-xl transition-all ${
              isFever
                ? 'border-yellow-300/60 bg-gradient-to-b from-fuchsia-950/75 via-slate-900/85 to-indigo-950/85 shadow-[0_0_45px_rgba(232,121,249,0.3)]'
                : 'border-white/15 bg-slate-900/80'
            }`}
          >
            {/* Progress dots during flashing */}
            {question && (phase === 'flashing' || phase === 'answering') && (
              <div className="absolute top-5 flex items-center gap-2">
                {question.numbers.map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-2.5 rounded-full transition-all duration-150 ${
                      phase === 'answering' || idx < flashIndex
                        ? 'w-6 bg-cyan-400'
                        : idx === flashIndex
                          ? 'w-8 bg-yellow-300 shadow-[0_0_12px_rgba(253,224,71,0.9)]'
                          : 'w-2.5 bg-white/15'
                    }`}
                  />
                ))}
              </div>
            )}

            {/* COUNTDOWN */}
            {phase === 'countdown' && (
              <div className="text-center space-y-3">
                <p className="text-sm font-extrabold tracking-widest text-cyan-300 uppercase">
                  GET READY!
                </p>
                <div
                  key={countdownVal}
                  className="animate-pop-in font-num text-8xl sm:text-9xl font-black text-yellow-300 drop-shadow-[0_0_30px_rgba(253,224,71,0.65)]"
                >
                  {countdownVal}
                </div>
              </div>
            )}

            {/* FLASHING NUMBERS */}
            {phase === 'flashing' && (
              <div className="flex h-48 items-center justify-center">
                {showNumber && question && flashIndex >= 0 ? (
                  <div
                    key={`${roundIndex}-${flashIndex}`}
                    className="animate-flash-num font-num text-[7rem] sm:text-[9.5rem] leading-none font-black bg-gradient-to-b from-white via-cyan-100 to-cyan-400 bg-clip-text text-transparent drop-shadow-[0_0_35px_rgba(34,211,238,0.6)]"
                  >
                    {question.numbers[flashIndex]}
                  </div>
                ) : (
                  <div className="h-4 w-4 rounded-full bg-white/15" />
                )}
              </div>
            )}

            {/* ANSWERING */}
            {phase === 'answering' && (
              <div className="w-full max-w-lg text-center space-y-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/50 px-4 py-1 text-xs font-black text-fuchsia-200 animate-pulse">
                    SHOUT THE ANSWER!（おおきな声でボーナス！）
                  </div>
                  <h2 className="font-display text-4xl sm:text-5xl font-black text-white">
                    ぜんぶでいくつ？
                  </h2>
                </div>

                {/* Timer Bar */}
                <div className="space-y-1.5">
                  <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-950/90 border border-white/10">
                    <div
                      className={`h-full rounded-full transition-all duration-75 ${
                        timerRatio > 0.4
                          ? 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                          : 'bg-gradient-to-r from-amber-400 to-rose-500'
                      }`}
                      style={{ width: `${timerRatio * 100}%` }}
                    />
                  </div>
                  <div className="font-num text-xs font-bold text-slate-400">
                    のこり {(timeLeftMs / 1000).toFixed(1)} びょう
                  </div>
                </div>

                {/* Live Voice Recognition Box */}
                <div className="rounded-2xl border border-white/15 bg-slate-950/75 px-5 py-4 space-y-3">
                  <div className="flex items-center justify-center gap-2 text-[11px] font-bold tracking-wider text-cyan-300 uppercase">
                    {speech.isSupported ? (
                      speech.isListening ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-300">
                          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                          マイク<Ruby text="認識" reading="にんしき" />ちゅう（ききとりOK！）
                        </span>
                      ) : (
                        <span className="text-amber-300">
                          マイクがいちじていし中（下のボタンをタップ！）
                        </span>
                      )
                    ) : (
                      <span>音声認識 非対応ブラウザ</span>
                    )}
                  </div>

                  {speech.isSupported && !speech.isListening && (
                    <button
                      type="button"
                      onClick={() => {
                        speech.start();
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-fuchsia-500 to-cyan-400 py-3.5 text-base font-black text-slate-950 shadow-[0_0_24px_rgba(232,121,249,0.55)] active:scale-[0.98] transition-transform cursor-pointer"
                    >
                      <Mic className="h-5 w-5" />
                      タップしてこえでこたえる！
                    </button>
                  )}

                  <div className="min-h-[2rem] text-xl font-black text-white">
                    {activeTranscript ? (
                      `「${activeTranscript}」`
                    ) : !speech.isSupported ? (
                      <span className="text-amber-200 text-xs font-bold">
                        {iosNonSafari
                          ? 'iPhoneのChromeは音声認識非対応です。右下の代替入力かSafariをご利用ください。'
                          : 'このブラウザは音声認識非対応です。右下の代替入力で回答してください。'}
                      </span>
                    ) : speech.error ? (
                      <span className="text-amber-200 text-xs font-bold">
                        {speech.error}
                      </span>
                    ) : (
                      <span className="text-slate-500 text-base">
                        こえにだしてこたえてね！
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ROUND RESULT */}
            {phase === 'round-result' && lastRound && question && (
              <div className="text-center space-y-4 animate-pop-in">
                <div className="flex justify-center">
                  {lastRound.isCorrect ? (
                    <CheckCircle2 className="h-16 w-16 text-emerald-400 drop-shadow-[0_0_20px_rgba(52,211,153,0.7)]" />
                  ) : (
                    <XCircle className="h-16 w-16 text-rose-400 drop-shadow-[0_0_20px_rgba(244,63,94,0.7)]" />
                  )}
                </div>

                <div className="font-num text-xl sm:text-2xl font-extrabold text-slate-300">
                  {question.numbers.join(' + ')} ={' '}
                  <span className="text-4xl sm:text-5xl font-black text-yellow-300">
                    {question.sum}
                  </span>
                </div>

                {lastRound.isCorrect && lastRound.reactionTimeMs !== null && (
                  <div className="font-num text-sm font-bold text-emerald-300">
                    スピード {(lastRound.reactionTimeMs / 1000).toFixed(2)}びょう ／ +
                    {lastRound.scoreEarned.toLocaleString()} pts
                  </div>
                )}

                <button
                  type="button"
                  onClick={advanceOrComplete}
                  className="mt-2 rounded-xl border border-white/20 bg-white/10 px-5 py-2 text-xs font-extrabold text-white hover:bg-white/20 cursor-pointer transition-colors"
                >
                  {roundIndex + 1 >= preset.totalRounds
                    ? 'リザルトをみる'
                    : 'つぎのもんだいへ →'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Corner fallback / debug input */}
      {phase !== 'setup' && (
        <FallbackInput
          placeholder="すうじをいれてEnter（例: 12）"
          inputMode="numeric"
          disabled={phase !== 'answering'}
          onSubmitAnswer={handleFallbackSubmit}
        />
      )}
    </div>
  );
}
