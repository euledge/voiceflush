import { useEffect, useState } from 'react';
import {
  RotateCcw,
  Home,
  Trophy,
  Gauge,
  CheckCircle2,
  Flame,
  Award,
  Sparkles,
} from 'lucide-react';
import type { GameSessionResult } from '../engine/types';
import { evaluateRank } from '../engine/scoring';
import { useSoundEffects } from '../hooks/useSoundEffects';
import type { VoiceFlashSaveData } from '../utils/storage';
import { PREFECTURES } from '../data/prefectures';
import { PrefectureBookModal } from './PrefectureBookModal';
import { ConfettiBurst } from './ConfettiBurst';
import { Ruby } from './Ruby';

interface ResultScreenProps {
  result: GameSessionResult;
  saveData: VoiceFlashSaveData;
  onRetry: () => void;
  onBackToTop: () => void;
}

export function ResultScreen({
  result,
  saveData,
  onRetry,
  onBackToTop,
}: ResultScreenProps) {
  const { playFanfare } = useSoundEffects();
  const [bookOpen, setBookOpen] = useState(false);
  const [burstId, setBurstId] = useState(0);

  useEffect(() => {
    playFanfare();
    if (result.isNewRecord || result.correctCount === result.totalRounds) {
      setBurstId(Date.now());
    }
  }, [playFanfare, result.correctCount, result.isNewRecord, result.totalRounds]);

  const rank = evaluateRank(
    result.correctCount,
    result.totalRounds,
    result.averageReactionSec
  );

  const newlyUnlocked = (result.newlyUnlockedPrefIds ?? [])
    .map((id) => PREFECTURES.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="min-h-screen bg-arcade-grid px-4 py-8 sm:px-6">
      <ConfettiBurst burstId={burstId} intensity="mega" />

      {bookOpen && (
        <PrefectureBookModal
          collected={saveData.collectedPrefectures}
          highlightIds={result.newlyUnlockedPrefIds}
          onClose={() => setBookOpen(false)}
        />
      )}

      <div className="mx-auto max-w-3xl space-y-6">
        {/* Top Banner */}
        <div className="rounded-3xl border border-white/15 bg-slate-900/85 p-6 sm:p-8 text-center shadow-2xl backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <p className="text-xs font-extrabold tracking-widest text-cyan-300 uppercase">
              RESULT — {result.modeTitle}（{result.subtitle}）
            </p>
            {result.isNewRecord && (
              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-yellow-300 to-amber-400 px-3 py-0.5 text-xs font-black text-slate-950 shadow-[0_0_16px_rgba(253,224,71,0.7)]">
                <Sparkles className="h-3.5 w-3.5" />
                NEW RECORD!!
              </span>
            )}
          </div>

          <div className="mt-4 flex flex-col items-center justify-center gap-3">
            <div
              className={`animate-pop-in flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br ${rank.colorClass} shadow-[0_0_40px_rgba(232,121,249,0.45)]`}
            >
              <span className="font-num text-5xl font-black text-slate-950">
                {rank.grade}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
              {rank.title}
            </h1>
          </div>

          {/* Newly Unlocked Prefecture Stamps Banner */}
          {newlyUnlocked.length > 0 && (
            <div className="mt-5 rounded-2xl border border-yellow-300/40 bg-gradient-to-r from-fuchsia-500/20 via-amber-400/15 to-cyan-500/20 p-4">
              <div className="flex flex-wrap items-center justify-center gap-2 text-sm font-black text-yellow-300">
                <Award className="h-5 w-5" />
                <span>
                  あたらしいスタンプを {newlyUnlocked.length} こ GET したよ！
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap justify-center gap-2">
                {newlyUnlocked.map((pref) => (
                  <span
                    key={pref.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/75 px-3 py-1 text-xs font-black text-white"
                  >
                    <span>{pref.icon}</span>
                    {pref.name}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setBookOpen(true)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-yellow-300 px-4 py-1.5 text-xs font-black text-slate-950 hover:bg-yellow-200 cursor-pointer transition-colors"
              >
                <Award className="h-4 w-4" />
                スタンプずかんを見る
              </button>
            </div>
          )}

          {/* 4 Key Metrics */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-slate-950/75 p-4">
              <div className="flex items-center justify-center gap-1 text-xs font-bold text-amber-300">
                <Trophy className="h-3.5 w-3.5" />
                スコア
              </div>
              <div className="font-num mt-1 text-2xl sm:text-3xl font-black text-white">
                {result.totalScore.toLocaleString()}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-950/75 p-4">
              <div className="flex items-center justify-center gap-1 text-xs font-bold text-cyan-300">
                <Gauge className="h-3.5 w-3.5" />
                <Ruby text="反応" reading="はんのう" />
                スピード
              </div>
              <div className="font-num mt-1 text-2xl sm:text-3xl font-black text-white">
                {result.averageReactionSec !== null
                  ? `${result.averageReactionSec.toFixed(2)}s`
                  : '--'}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-950/75 p-4">
              <div className="flex items-center justify-center gap-1 text-xs font-bold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <Ruby text="正解" reading="せいかい" />
                すう
              </div>
              <div className="font-num mt-1 text-2xl sm:text-3xl font-black text-white">
                {result.correctCount}
                <span className="text-base text-slate-400">
                  /{result.totalRounds}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-950/75 p-4">
              <div className="flex items-center justify-center gap-1 text-xs font-bold text-fuchsia-300">
                <Flame className="h-3.5 w-3.5" />
                <Ruby text="最大" reading="さいだい" />
                コンボ
              </div>
              <div className="font-num mt-1 text-2xl sm:text-3xl font-black text-white">
                {result.maxCombo}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-7 flex flex-col sm:flex-row justify-center gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-fuchsia-500 px-7 py-3.5 text-base font-black text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.4)] hover:scale-[1.02] active:scale-[0.98] transition-transform cursor-pointer"
            >
              <RotateCcw className="h-5 w-5" />
              もういっかいチャレンジ
            </button>
            {result.modeId === 'prefecture-flash' && newlyUnlocked.length === 0 && (
              <button
                type="button"
                onClick={() => setBookOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-fuchsia-400/40 bg-fuchsia-500/15 px-6 py-3.5 text-base font-extrabold text-fuchsia-100 hover:bg-fuchsia-500/25 transition-colors cursor-pointer"
              >
                <Award className="h-5 w-5 text-yellow-300" />
                スタンプずかん
              </button>
            )}
            <button
              type="button"
              onClick={onBackToTop}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-7 py-3.5 text-base font-extrabold text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Home className="h-5 w-5" />
              モードえらびにもどる
            </button>
          </div>
        </div>

        {/* Round Breakdown */}
        <div className="rounded-3xl border border-white/15 bg-slate-900/75 p-5 sm:p-6 backdrop-blur-lg">
          <h2 className="text-sm font-extrabold tracking-wider text-slate-300 uppercase mb-3">
            ラウンドのきろく
          </h2>
          <div className="space-y-2">
            {result.rounds.map((r) => (
              <div
                key={r.roundNumber}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-sm ${
                  r.isCorrect
                    ? 'border-emerald-400/25 bg-emerald-500/10'
                    : 'border-rose-400/25 bg-rose-500/10'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-num flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-950/70 text-xs font-black text-slate-300">
                    Q{r.roundNumber}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">
                      {r.promptSummary}
                    </div>
                    <div className="text-xs text-slate-300">
                      <Ruby text="正解" reading="せいかい" />:{' '}
                      <span className="font-extrabold text-cyan-300">
                        {r.correctAnswer}
                      </span>
                      {r.userAnswer && (
                        <span className="ml-2 text-slate-400">
                          (こたえ: {r.userAnswer})
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 font-num">
                  {r.reactionTimeMs !== null && (
                    <span className="rounded-full bg-slate-950/60 px-2.5 py-0.5 text-xs font-bold text-cyan-300">
                      {(r.reactionTimeMs / 1000).toFixed(2)}s
                    </span>
                  )}
                  <span
                    className={`font-black ${
                      r.isCorrect ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {r.isCorrect ? `+${r.scoreEarned}` : 'MISS'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
