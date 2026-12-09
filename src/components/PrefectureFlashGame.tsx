import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Flame,
  Mic,
  Play,
  MapPin,
  Sparkles,
  CheckCircle2,
  XCircle,
  Lightbulb,
  Award,
} from 'lucide-react';
import {
  PREFECTURES,
  shufflePrefectures,
  type PrefectureItem,
} from '../data/prefectures';
import { buildSessionResult, calculateSpeedScore } from '../engine/scoring';
import type {
  FeedbackPopupData,
  GameSessionResult,
  RoundRecord,
} from '../engine/types';
import type { SpeechResultPayload } from '../hooks/useSpeechRecognition';
import { useSoundEffects } from '../hooks/useSoundEffects';
import { useVoiceInput } from '../hooks/useVoiceInput';
import { matchesPrefectureAnswer } from '../utils/japaneseNormalizer';
import {
  recordPrefectureUnlock,
  recordSessionProgress,
} from '../utils/storage';
import { ConfettiBurst } from './ConfettiBurst';
import { FallbackInput } from './FallbackInput';
import { FeedbackPopup } from './FeedbackPopup';
import { Ruby } from './Ruby';
import { VoiceFrameGlow } from './VoiceFrameGlow';
import { VolumeGauge } from './VolumeGauge';

type PrefPhase = 'setup' | 'countdown' | 'answering' | 'round-result';

const ANSWER_TIME_MS = 9000;
const ICON_REVEAL_MS = 1500;
const HINT_REVEAL_MS = 3000;
const BASE_SCORE = 1000;

interface PrefectureFlashGameProps {
  onBack: () => void;
  onFinish: (result: GameSessionResult) => void;
}

export function PrefectureFlashGame({
  onBack,
  onFinish,
}: PrefectureFlashGameProps) {
  const [roundCount, setRoundCount] = useState<5 | 10>(5);
  const [phase, setPhase] = useState<PrefPhase>('setup');
  const [deck, setDeck] = useState<PrefectureItem[]>([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [countdownVal, setCountdownVal] = useState(3);
  const [elapsedMs, setElapsedMs] = useState(0);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [rounds, setRounds] = useState<RoundRecord[]>([]);
  const [lastRound, setLastRound] = useState<RoundRecord | null>(null);
  const [lastWasNewStamp, setLastWasNewStamp] = useState(false);
  const [popup, setPopup] = useState<FeedbackPopupData | null>(null);
  const [confettiState, setConfettiState] = useState<{
    id: number;
    intensity: 'normal' | 'mega';
  }>({ id: 0, intensity: 'normal' });
  const [shakeKey, setShakeKey] = useState(0);

  const sfx = useSoundEffects();

  const phaseRef = useRef<PrefPhase>('setup');
  const deckRef = useRef<PrefectureItem[]>([]);
  const roundIndexRef = useRef(0);
  const roundLockedRef = useRef(false);
  const answerStartRef = useRef(0);
  const answerPeakVolRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const roundsRef = useRef<RoundRecord[]>([]);
  const newlyUnlockedRef = useRef<string[]>([]);
  const timersRef = useRef<number[]>([]);
  const hintStageRef = useRef(0);

  phaseRef.current = phase;
  deckRef.current = deck;
  roundIndexRef.current = roundIndex;
  comboRef.current = combo;
  maxComboRef.current = maxCombo;
  roundsRef.current = rounds;

  const currentPref = deck[roundIndex] ?? null;

  const quickChoices = useMemo(() => {
    if (!currentPref) return [];
    const distractors = PREFECTURES.filter((p) => p.id !== currentPref.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((p) => p.name);
    return [currentPref.name, ...distractors].sort(() => Math.random() - 0.5);
  }, [currentPref]);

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
    }, 1700);
  }, []);

  const finishRoundRef = useRef<
    (isCorrect: boolean, userAnswer: string | null) => void
  >(() => {});

  const handleSpeechResult = useCallback((payload: SpeechResultPayload) => {
    if (phaseRef.current !== 'answering' || roundLockedRef.current) return;
    const pref = deckRef.current[roundIndexRef.current];
    if (!pref) return;

    const candidates = [payload.transcript, ...payload.alternatives];
    for (const text of candidates) {
      if (matchesPrefectureAnswer(text, pref.acceptWords)) {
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
    (nextIdx: number) => {
      clearTimers();
      roundLockedRef.current = false;
      hintStageRef.current = 0;
      answerPeakVolRef.current = 0;
      speech.resetTranscript();

      setRoundIndex(nextIdx);
      setElapsedMs(0);
      setLastRound(null);
      setLastWasNewStamp(false);
      setPhase('countdown');
      setCountdownVal(3);
      sfx.playCountdownTick(false);

      scheduleTimer(() => {
        setCountdownVal(2);
        sfx.playCountdownTick(false);
      }, 550);

      scheduleTimer(() => {
        setCountdownVal(1);
        sfx.playCountdownTick(false);
      }, 1100);

      scheduleTimer(() => {
        sfx.playCountdownTick(true);
        speech.resetTranscript();
        answerPeakVolRef.current = 0;
        answerStartRef.current = performance.now();
        setElapsedMs(0);
        setPhase('answering');
      }, 1650);
    },
    [clearTimers, scheduleTimer, sfx, speech]
  );

  const advanceOrComplete = useCallback(() => {
    clearTimers();
    const nextIdx = roundIndexRef.current + 1;
    if (nextIdx >= deckRef.current.length) {
      stopAll();
      const bestScoreKey = `prefecture-flash:${deckRef.current.length}`;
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
        addCorrectToTotal: false, // already counted in recordPrefectureUnlock
      });

      onFinish(
        buildSessionResult({
          modeId: 'prefecture-flash',
          modeTitle: '都道府県ボイスフラッシュ',
          subtitle: `全${deckRef.current.length}問`,
          bestScoreKey,
          rounds: roundsRef.current,
          maxCombo: maxComboRef.current,
          isNewRecord,
          newlyUnlockedPrefIds: [...newlyUnlockedRef.current],
        })
      );
    } else {
      startRound(nextIdx);
    }
  }, [clearTimers, onFinish, startRound, stopAll]);

  finishRoundRef.current = (isCorrect: boolean, userAnswer: string | null) => {
    if (roundLockedRef.current) return;
    roundLockedRef.current = true;
    clearTimers();

    const pref = deckRef.current[roundIndexRef.current];
    if (!pref) return;

    const reactionMs = isCorrect
      ? Math.max(80, Math.round(performance.now() - answerStartRef.current))
      : null;

    let earned = 0;
    let nextCombo = 0;

    if (isCorrect && reactionMs !== null) {
      nextCombo = comboRef.current + 1;
      const breakdown = calculateSpeedScore(
        BASE_SCORE,
        reactionMs,
        ANSWER_TIME_MS,
        nextCombo,
        answerPeakVolRef.current
      );
      earned = breakdown.total;
      const nextMax = Math.max(maxComboRef.current, nextCombo);
      setCombo(nextCombo);
      setMaxCombo(nextMax);
      setScore((s) => s + earned);
      sfx.playCorrect(nextCombo);

      // Save prefecture stamp unlock
      const { isNew } = recordPrefectureUnlock(pref.id, reactionMs);
      setLastWasNewStamp(isNew);
      if (isNew && !newlyUnlockedRef.current.includes(pref.id)) {
        newlyUnlockedRef.current.push(pref.id);
      }

      const isMega = breakdown.shoutBonus >= 300 || breakdown.isFever;
      setConfettiState({ id: Date.now(), intensity: isMega ? 'mega' : 'normal' });
      if (breakdown.shoutBonus >= 300) {
        setShakeKey((k) => k + 1);
      }

      const badges: string[] = [];
      if (isNew) badges.push('🏅 NEWスタンプGET!');
      if (breakdown.isFever) badges.push('🔥 FEVER ×1.5');
      if (breakdown.shoutLabel) badges.push(breakdown.shoutLabel);

      showPopup({
        headline: pref.dialectPraise,
        badgeText: badges.length > 0 ? badges.join(' ／ ') : undefined,
        subtext:
          nextCombo >= 2
            ? `${nextCombo} COMBO! +${earned.toLocaleString()} pts (${(reactionMs / 1000).toFixed(2)}s)`
            : `BINGO! +${earned.toLocaleString()} pts (${(reactionMs / 1000).toFixed(2)}s)`,
        variant: isMega ? 'combo' : 'correct',
      });
    } else {
      setCombo(0);
      setLastWasNewStamp(false);
      sfx.playWrong();
      showPopup({
        headline: userAnswer ? 'ドンマイ！' : 'TIME UP!',
        subtext: `こたえは「${pref.name}」`,
        variant: 'wrong',
      });
    }

    const record: RoundRecord = {
      roundNumber: roundIndexRef.current + 1,
      promptSummary: `${pref.icon} ${pref.region}のシルエット`,
      correctAnswer: pref.name,
      userAnswer,
      isCorrect,
      reactionTimeMs: reactionMs,
      scoreEarned: earned,
      note: pref.trivia,
    };

    const nextRounds = [...roundsRef.current, record];
    roundsRef.current = nextRounds;
    setRounds(nextRounds);
    setLastRound(record);
    setPhase('round-result');

    scheduleTimer(() => {
      advanceOrComplete();
    }, 3400);
  };

  // Progressive hint & countdown loop during answering phase
  useEffect(() => {
    if (phase !== 'answering') return;

    const interval = window.setInterval(() => {
      const elapsed = performance.now() - answerStartRef.current;
      setElapsedMs(elapsed);

      if (elapsed >= ICON_REVEAL_MS && hintStageRef.current < 1) {
        hintStageRef.current = 1;
        sfx.playHintPop();
      }
      if (elapsed >= HINT_REVEAL_MS && hintStageRef.current < 2) {
        hintStageRef.current = 2;
        sfx.playHintPop();
      }
      if (elapsed >= ANSWER_TIME_MS) {
        window.clearInterval(interval);
        finishRoundRef.current(false, null);
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [phase, sfx]);

  const stopAllRef = useRef(stopAll);
  stopAllRef.current = stopAll;

  useEffect(() => {
    return () => {
      clearTimers();
      stopAllRef.current();
    };
  }, [clearTimers]);

  const handleStartGame = async () => {
    const newDeck = shufflePrefectures(roundCount);
    setDeck(newDeck);
    deckRef.current = newDeck;
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setRounds([]);
    roundsRef.current = [];
    newlyUnlockedRef.current = [];
    // Call startAll() synchronously first inside user tap before any SFX
    const startPromise = startAll();
    sfx.playClick();
    await startPromise;
    startRound(0);
  };

  const handleFallbackSubmit = (val: string) => {
    if (phase !== 'answering' || !currentPref) return;
    const ok = matchesPrefectureAnswer(val, currentPref.acceptWords);
    finishRoundRef.current(ok, val);
  };

  const handleQuit = () => {
    clearTimers();
    stopAll();
    onBack();
  };

  const showIconHint = elapsedMs >= ICON_REVEAL_MS || phase === 'round-result';
  const showTextHint = elapsedMs >= HINT_REVEAL_MS || phase === 'round-result';
  const remainingRatio = Math.max(0, 1 - elapsedMs / ANSWER_TIME_MS);
  const isFever = combo >= 3;

  const speedStageLabel =
    elapsedMs < ICON_REVEAL_MS
      ? '⚡ シルエットそくとうボーナス MAX!'
      : elapsedMs < HINT_REVEAL_MS
        ? '🔥 めいさんヒントかいほう中'
        : '💡 テキストヒントかいほう中';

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
        accent="fuchsia"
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
                <div className="rounded-full border border-fuchsia-400/30 bg-fuchsia-500/15 px-3.5 py-1.5 text-xs font-black text-fuchsia-200 font-num">
                  Q {roundIndex + 1} / {deck.length}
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

        {/* SETUP */}
        {phase === 'setup' && (
          <div className="mx-auto max-w-2xl rounded-3xl border border-white/15 bg-slate-900/80 p-6 sm:p-8 shadow-2xl backdrop-blur-xl space-y-6">
            <div className="text-center space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/40 px-3.5 py-1 text-xs font-black text-fuchsia-200">
                <MapPin className="h-3.5 w-3.5" />
                MODE B — PREFECTURE FLASH
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-black text-white">
                <Ruby text="都道府県" reading="とどうふけん" />
                ボイスフラッシュ
              </h1>
              <p className="text-sm text-slate-300">
                シルエットを見て<Ruby text="都道府県" reading="とどうふけん" />の名まえをさけぼう！
                <Ruby text="正解" reading="せいかい" />するとスタンプずかんにたまるよ！
              </p>
            </div>

            {/* Progressive Hint Timeline Preview */}
            <div className="grid gap-2.5 sm:grid-cols-3 text-center">
              <div className="rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-3.5">
                <div className="font-num text-xs font-black text-cyan-300">
                  0.0びょう〜
                </div>
                <div className="mt-1 text-sm font-extrabold text-white">
                  シルエットとうじょう
                </div>
                <div className="text-[11px] text-slate-400">
                  スピードボーナスさいだい！
                </div>
              </div>
              <div className="rounded-2xl border border-fuchsia-400/25 bg-fuchsia-500/10 p-3.5">
                <div className="font-num text-xs font-black text-fuchsia-300">
                  1.5びょう〜
                </div>
                <div className="mt-1 text-sm font-extrabold text-white">
                  <Ruby text="名産" reading="めいさん" />アイコンついか
                </div>
                <div className="text-[11px] text-slate-400">
                  ごとうちグルメや名しょ！
                </div>
              </div>
              <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3.5">
                <div className="font-num text-xs font-black text-amber-300">
                  3.0びょう〜
                </div>
                <div className="mt-1 text-sm font-extrabold text-white">
                  テキストヒントついか
                </div>
                <div className="text-[11px] text-slate-400">
                  とくちょうをおしえるよ！
                </div>
              </div>
            </div>

            {/* Round count selector */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold tracking-widest text-slate-400 uppercase">
                もんだいすうをえらぼう
              </div>
              <div className="grid grid-cols-2 gap-3">
                {([5, 10] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => {
                      sfx.playClick();
                      setRoundCount(cnt);
                    }}
                    className={`rounded-2xl border py-3.5 font-black transition-all cursor-pointer ${
                      roundCount === cnt
                        ? 'border-fuchsia-400 bg-fuchsia-500/20 text-white shadow-[0_0_20px_rgba(217,70,239,0.3)]'
                        : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <span className="font-num text-xl">{cnt}</span> もんコース
                  </button>
                ))}
              </div>
            </div>

            {iosNonSafari && (
              <div className="flex items-start gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/15 px-4 py-3 text-xs text-amber-100">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
                <span>
                  iPhone の Chrome 等では音声認識が使えません。声で回答するには{' '}
                  <strong className="text-white underline">Safari</strong>{' '}
                  で開いてください（このまま右下の代替入力・4択ボタンで遊ぶこともできます）。
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleStartGame}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 py-4 text-lg font-black text-slate-950 shadow-[0_0_32px_rgba(232,121,249,0.45)] hover:scale-[1.01] active:scale-[0.99] transition-transform cursor-pointer"
            >
              <Play className="h-5 w-5 fill-slate-950" />
              ゲームスタート！
            </button>
          </div>
        )}

        {/* GAME STAGE */}
        {phase !== 'setup' && currentPref && (
          <div
            className={`relative flex min-h-[460px] flex-col items-center justify-center rounded-3xl border p-6 sm:p-8 shadow-2xl backdrop-blur-xl transition-all ${
              isFever
                ? 'border-yellow-300/60 bg-gradient-to-b from-fuchsia-950/75 via-slate-900/85 to-indigo-950/85 shadow-[0_0_45px_rgba(232,121,249,0.3)]'
                : 'border-white/15 bg-slate-900/80'
            }`}
          >
            {/* COUNTDOWN */}
            {phase === 'countdown' && (
              <div className="text-center space-y-3">
                <p className="text-sm font-extrabold tracking-widest text-fuchsia-300 uppercase">
                  NEXT PREFECTURE!
                </p>
                <div
                  key={countdownVal}
                  className="animate-pop-in font-num text-8xl sm:text-9xl font-black text-yellow-300 drop-shadow-[0_0_30px_rgba(253,224,71,0.65)]"
                >
                  {countdownVal}
                </div>
              </div>
            )}

            {/* ANSWERING OR ROUND RESULT */}
            {(phase === 'answering' || phase === 'round-result') && (
              <div className="w-full max-w-2xl space-y-5">
                {/* Speed bonus bar */}
                {phase === 'answering' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-extrabold">
                      <span className="text-yellow-300">{speedStageLabel}</span>
                      <span className="font-num text-slate-300">
                        {Math.max(0, (ANSWER_TIME_MS - elapsedMs) / 1000).toFixed(1)}s
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-950 border border-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 via-amber-400 to-cyan-400 transition-all duration-75"
                        style={{ width: `${remainingRatio * 100}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Silhouette + Progressive Hints */}
                <div className="grid gap-6 md:grid-cols-2 items-center">
                  {/* Left: Glowing SVG Silhouette */}
                  <div className="relative flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-slate-950/75 p-5">
                    <svg
                      viewBox="0 0 200 200"
                      className="h-48 w-48 sm:h-56 sm:w-56 animate-float-slow"
                      style={{
                        filter: `drop-shadow(0 0 18px ${currentPref.accentColor}99)`,
                      }}
                    >
                      <path
                        d={currentPref.svgPath}
                        fill={currentPref.accentColor}
                        fillOpacity={0.85}
                        stroke="#ffffff"
                        strokeWidth={3}
                        strokeLinejoin="round"
                      />
                    </svg>
                    {phase === 'round-result' && (
                      <div className="mt-2 flex items-center gap-2">
                        <span className="font-display text-2xl font-black text-white">
                          {currentPref.name}
                        </span>
                        {lastWasNewStamp && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-yellow-300 px-2.5 py-0.5 text-[10px] font-black text-slate-950">
                            <Award className="h-3 w-3" />
                            NEW!
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Right: Progressive Hints / Result Trivia */}
                  <div className="space-y-3">
                    {/* Stage 2: Icon Hint (1.5s) */}
                    <div
                      className={`rounded-2xl border p-4 transition-all duration-300 ${
                        showIconHint
                          ? 'border-fuchsia-400/40 bg-fuchsia-500/15 opacity-100 translate-y-0'
                          : 'border-white/5 bg-slate-950/40 opacity-40'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-black text-fuchsia-300 uppercase">
                        <span className="flex items-center gap-1">
                          <Sparkles className="h-3.5 w-3.5" />
                          HINT 1 — <Ruby text="名産" reading="めいさん" />・シンボル
                        </span>
                        <span className="font-num">1.5s</span>
                      </div>
                      {showIconHint ? (
                        <div className="mt-2 flex items-center gap-3 animate-pop-in">
                          <span className="text-4xl">{currentPref.icon}</span>
                          <span className="text-base font-black text-white">
                            {currentPref.iconLabel}
                          </span>
                        </div>
                      ) : (
                        <div className="mt-2 text-xs font-bold text-slate-500">
                          まもなくオープン…
                        </div>
                      )}
                    </div>

                    {/* Stage 3: Text Hint (3.0s) */}
                    <div
                      className={`rounded-2xl border p-4 transition-all duration-300 ${
                        showTextHint
                          ? 'border-amber-400/40 bg-amber-500/15 opacity-100 translate-y-0'
                          : 'border-white/5 bg-slate-950/40 opacity-40'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-black text-amber-300 uppercase">
                        <span className="flex items-center gap-1">
                          <Lightbulb className="h-3.5 w-3.5" />
                          HINT 2 — テキストヒント
                        </span>
                        <span className="font-num">3.0s</span>
                      </div>
                      {showTextHint ? (
                        <p className="mt-2 text-sm font-bold leading-relaxed text-white">
                          {currentPref.hint}
                        </p>
                      ) : (
                        <div className="mt-2 text-xs font-bold text-slate-500">
                          3.0びょうでオープン…
                        </div>
                      )}
                    </div>

                    {/* Live Speech Readout during answering */}
                    {phase === 'answering' && (
                      <div className="rounded-2xl border border-white/15 bg-slate-950/80 px-4 py-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-[10px] font-bold tracking-wider uppercase">
                          {speech.isSupported ? (
                            speech.isListening ? (
                              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                                ききとり中（おおきな声でボーナス！）
                              </span>
                            ) : (
                              <span className="text-amber-300">
                                マイク一時停止中（下のボタンをタップ！）
                              </span>
                            )
                          ) : (
                            <span className="text-cyan-300">音声認識 非対応ブラウザ</span>
                          )}
                        </div>

                        {speech.isSupported && !speech.isListening && (
                          <button
                            type="button"
                            onClick={() => {
                              speech.start();
                            }}
                            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-fuchsia-500 to-cyan-400 py-3 text-sm font-black text-slate-950 shadow-[0_0_20px_rgba(232,121,249,0.5)] active:scale-[0.98] transition-transform cursor-pointer"
                          >
                            <Mic className="h-4 w-4" />
                            タップしてこえでこたえる！
                          </button>
                        )}

                        <div className="min-h-[1.75rem] text-lg font-black text-white">
                          {activeTranscript ? (
                            <span className="block truncate">「{activeTranscript}」</span>
                          ) : !speech.isSupported ? (
                            <span className="text-xs font-bold text-amber-200">
                              {iosNonSafari
                                ? 'iPhoneのChromeは音声認識非対応です。右下の代替入力かSafariをご利用ください。'
                                : 'このブラウザは音声認識非対応です。右下の代替入力で回答してください。'}
                            </span>
                          ) : speech.error ? (
                            <span className="text-xs font-bold text-amber-200">
                              {speech.error}
                            </span>
                          ) : (
                            <span className="text-sm text-slate-500">
                              <Ruby text="都道府県" reading="とどうふけん" />
                              の名まえをさけんでね！
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Trivia Card on Round Result */}
                    {phase === 'round-result' && lastRound && (
                      <div
                        className={`rounded-2xl border p-4 space-y-2 animate-pop-in ${
                          lastRound.isCorrect
                            ? 'border-emerald-400/40 bg-emerald-500/15'
                            : 'border-rose-400/40 bg-rose-500/15'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 font-black text-white">
                            {lastRound.isCorrect ? (
                              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                            ) : (
                              <XCircle className="h-5 w-5 text-rose-400" />
                            )}
                            <span>
                              {lastRound.isCorrect
                                ? currentPref.dialectPraise
                                : `こたえ：${currentPref.name}`}
                            </span>
                          </div>
                          {lastRound.isCorrect && (
                            <span className="font-num text-xs font-black text-emerald-300">
                              +{lastRound.scoreEarned.toLocaleString()} pts
                            </span>
                          )}
                        </div>
                        <p className="text-xs leading-relaxed text-slate-200">
                          💡 {currentPref.trivia}
                        </p>
                        <button
                          type="button"
                          onClick={advanceOrComplete}
                          className="mt-1 rounded-xl border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-white/20 cursor-pointer transition-colors"
                        >
                          {roundIndex + 1 >= deck.length
                            ? 'リザルトをみる'
                            : 'つぎのもんだいへ →'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Corner fallback / debug input */}
      {phase !== 'setup' && (
        <FallbackInput
          placeholder="とどうふけんを入力（例: 大阪）"
          disabled={phase !== 'answering'}
          quickChoices={phase === 'answering' ? quickChoices : undefined}
          onSubmitAnswer={handleFallbackSubmit}
        />
      )}
    </div>
  );
}
