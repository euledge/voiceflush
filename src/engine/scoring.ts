import type { GameSessionResult, PlayableModeId, RoundRecord } from './types';

export interface ScoreBreakdown {
  total: number;
  base: number;
  speedBonus: number;
  comboBonus: number;
  shoutBonus: number;
  shoutLabel: string | null;
  isFever: boolean;
}

export function evaluateShoutBonus(peakVolume: number): {
  points: number;
  label: string | null;
  isMega: boolean;
} {
  if (peakVolume >= 72) {
    return { points: 300, label: '🔊 メガシャウト!! +300', isMega: true };
  }
  if (peakVolume >= 42) {
    return { points: 150, label: '📢 ナイスボイス! +150', isMega: false };
  }
  return { points: 0, label: null, isMega: false };
}

export function calculateSpeedScore(
  baseScore: number,
  reactionMs: number,
  maxTimeMs: number,
  nextCombo: number,
  peakVolume = 0
): ScoreBreakdown {
  const clamped = Math.max(0, Math.min(maxTimeMs, reactionMs));
  const speedRatio = 1 - clamped / maxTimeMs;
  const speedBonus = Math.round(baseScore * 1.2 * speedRatio);
  const comboBonus = nextCombo > 1 ? (nextCombo - 1) * 150 : 0;
  const shout = evaluateShoutBonus(peakVolume);
  const isFever = nextCombo >= 3;

  const subtotal = baseScore + speedBonus + comboBonus + shout.points;
  const total = isFever ? Math.round(subtotal * 1.5) : subtotal;

  return {
    base: baseScore,
    speedBonus,
    comboBonus,
    shoutBonus: shout.points,
    shoutLabel: shout.label,
    isFever,
    total,
  };
}

export interface RankInfo {
  grade: 'S+' | 'S' | 'A' | 'B' | 'C';
  title: string;
  colorClass: string;
}

export function evaluateRank(
  correctCount: number,
  totalRounds: number,
  avgReactionSec: number | null
): RankInfo {
  const accuracy = totalRounds > 0 ? correctCount / totalRounds : 0;

  if (accuracy >= 0.95 && avgReactionSec !== null && avgReactionSec <= 1.8) {
    return {
      grade: 'S+',
      title: '音速のシャウトマスター！',
      colorClass: 'from-yellow-300 via-amber-400 to-fuchsia-500',
    };
  }
  if (accuracy >= 0.8) {
    return {
      grade: 'S',
      title: 'キレキレの超反応ブレイン！',
      colorClass: 'from-cyan-300 via-sky-400 to-indigo-500',
    };
  }
  if (accuracy >= 0.6) {
    return {
      grade: 'A',
      title: 'ナイスボイス＆好リズム！',
      colorClass: 'from-emerald-300 to-teal-500',
    };
  }
  if (accuracy >= 0.4) {
    return {
      grade: 'B',
      title: 'あと一歩！声量上げていこう！',
      colorClass: 'from-orange-300 to-pink-500',
    };
  }
  return {
    grade: 'C',
    title: 'ウォーミングアップ完了！再挑戦！',
    colorClass: 'from-slate-300 to-slate-500',
  };
}

export function buildSessionResult(params: {
  modeId: PlayableModeId;
  modeTitle: string;
  subtitle: string;
  bestScoreKey: string;
  rounds: RoundRecord[];
  maxCombo: number;
  isNewRecord?: boolean;
  newlyUnlockedPrefIds?: string[];
}): GameSessionResult {
  const {
    modeId,
    modeTitle,
    subtitle,
    bestScoreKey,
    rounds,
    maxCombo,
    isNewRecord,
    newlyUnlockedPrefIds,
  } = params;
  const correctRounds = rounds.filter((r) => r.isCorrect);
  const totalScore = rounds.reduce((acc, r) => acc + r.scoreEarned, 0);

  const validReactions = correctRounds
    .map((r) => r.reactionTimeMs)
    .filter((ms): ms is number => ms !== null);

  const averageReactionSec =
    validReactions.length > 0
      ? Number(
          (
            validReactions.reduce((sum, ms) => sum + ms, 0) /
            validReactions.length /
            1000
          ).toFixed(2)
        )
      : null;

  return {
    modeId,
    modeTitle,
    subtitle,
    bestScoreKey,
    totalScore,
    correctCount: correctRounds.length,
    totalRounds: rounds.length,
    maxCombo,
    averageReactionSec,
    rounds,
    isNewRecord,
    newlyUnlockedPrefIds,
  };
}
