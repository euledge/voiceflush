import { X, Award, Lock, Clock } from 'lucide-react';
import { PREFECTURES } from '../data/prefectures';
import type { PrefectureStampRecord } from '../utils/storage';
import { Ruby } from './Ruby';

interface PrefectureBookModalProps {
  collected: Record<string, PrefectureStampRecord>;
  highlightIds?: string[];
  onClose: () => void;
}

export function PrefectureBookModal({
  collected,
  highlightIds = [],
  onClose,
}: PrefectureBookModalProps) {
  const unlockedCount = PREFECTURES.filter((p) => Boolean(collected[p.id])).length;
  const totalCount = PREFECTURES.length;
  const progressPct = Math.round((unlockedCount / totalCount) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative max-h-[88vh] w-full max-w-4xl overflow-hidden rounded-3xl border border-white/20 bg-slate-900 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-fuchsia-600/25 via-indigo-600/25 to-cyan-600/25 px-6 py-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-yellow-300" />
              <h2 className="text-xl sm:text-2xl font-black text-white">
                <Ruby text="都道府県" reading="とどうふけん" />
                スタンプずかん
              </h2>
            </div>
            <p className="text-xs text-slate-300">
              <Ruby text="正解" reading="せいかい" />
              するとスタンプがふえるよ！ぜんぶあつめてマスターをめざそう！
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20 cursor-pointer transition-colors"
            aria-label="とじる"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="border-b border-white/10 bg-slate-950/60 px-6 py-3.5">
          <div className="flex items-center justify-between text-xs font-extrabold mb-1.5">
            <span className="text-cyan-300">
              あつめたスタンプ：{unlockedCount} / {totalCount}
            </span>
            <span className="font-num text-yellow-300">{progressPct}%</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-yellow-300 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Stamp Grid */}
        <div className="overflow-y-auto p-5 sm:p-6">
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {PREFECTURES.map((pref) => {
              const record = collected[pref.id];
              const isUnlocked = Boolean(record);
              const isHighlighted = highlightIds.includes(pref.id);

              return (
                <div
                  key={pref.id}
                  className={`relative overflow-hidden rounded-2xl border p-4 transition-all ${
                    isUnlocked
                      ? isHighlighted
                        ? 'border-yellow-300 bg-gradient-to-br from-fuchsia-500/20 to-amber-500/15 shadow-[0_0_24px_rgba(253,224,71,0.3)]'
                        : 'border-white/15 bg-slate-950/75'
                      : 'border-white/8 bg-slate-950/40 opacity-65'
                  }`}
                >
                  {isHighlighted && (
                    <span className="absolute right-2.5 top-2.5 rounded-full bg-yellow-300 px-2 py-0.5 text-[10px] font-black text-slate-950">
                      NEW GET!
                    </span>
                  )}

                  <div className="flex items-center gap-3">
                    {/* Mini silhouette badge */}
                    <div
                      className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border ${
                        isUnlocked
                          ? 'border-white/20 bg-slate-900'
                          : 'border-white/10 bg-slate-900/60'
                      }`}
                    >
                      <svg viewBox="0 0 200 200" className="h-13 w-13">
                        <path
                          d={pref.svgPath}
                          fill={isUnlocked ? pref.accentColor : '#334155'}
                          stroke={isUnlocked ? '#ffffff' : '#64748b'}
                          strokeWidth={4}
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>

                    <div className="min-w-0 flex-1">
                      {isUnlocked ? (
                        <>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xl">{pref.icon}</span>
                            <span className="text-base font-black text-white truncate">
                              {pref.name}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-bold">
                            <span className="rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-emerald-300">
                              GET ×{record.count}
                            </span>
                            {record.bestReactionMs !== null && (
                              <span className="inline-flex items-center gap-0.5 text-cyan-300 font-num">
                                <Clock className="h-3 w-3" />
                                {(record.bestReactionMs / 1000).toFixed(2)}s
                              </span>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="space-y-1">
                          <div className="flex items-center gap-1 text-sm font-black text-slate-400">
                            <Lock className="h-3.5 w-3.5" />
                            ？？？
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {pref.region}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {isUnlocked && (
                    <p className="mt-3 border-t border-white/10 pt-2.5 text-xs leading-relaxed text-slate-300">
                      💡 {pref.trivia}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
