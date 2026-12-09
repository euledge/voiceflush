export interface PrefectureStampRecord {
  count: number;
  bestReactionMs: number | null;
  firstCollectedAt: string;
}

export interface BestScoreRecord {
  score: number;
  maxCombo: number;
  updatedAt: string;
}

export interface VoiceFlashSaveData {
  furiganaEnabled: boolean;
  totalCorrect: number;
  collectedPrefectures: Record<string, PrefectureStampRecord>;
  bestScores: Record<string, BestScoreRecord>;
}

const STORAGE_KEY = 'voice-flash-save-v1';

const DEFAULT_SAVE: VoiceFlashSaveData = {
  furiganaEnabled: true,
  totalCorrect: 0,
  collectedPrefectures: {},
  bestScores: {},
};

export function loadSaveData(): VoiceFlashSaveData {
  if (typeof window === 'undefined') return DEFAULT_SAVE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SAVE;
    const parsed = JSON.parse(raw) as Partial<VoiceFlashSaveData>;
    return {
      furiganaEnabled:
        typeof parsed.furiganaEnabled === 'boolean'
          ? parsed.furiganaEnabled
          : true,
      totalCorrect:
        typeof parsed.totalCorrect === 'number' ? parsed.totalCorrect : 0,
      collectedPrefectures: parsed.collectedPrefectures ?? {},
      bestScores: parsed.bestScores ?? {},
    };
  } catch {
    return DEFAULT_SAVE;
  }
}

export function writeSaveData(data: VoiceFlashSaveData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota/private-mode errors
  }
}

export function recordPrefectureUnlock(
  prefId: string,
  reactionMs: number | null
): { data: VoiceFlashSaveData; isNew: boolean } {
  const data = loadSaveData();
  const existing = data.collectedPrefectures[prefId];
  const isNew = !existing;

  const bestReactionMs =
    reactionMs === null
      ? existing?.bestReactionMs ?? null
      : existing?.bestReactionMs != null
        ? Math.min(existing.bestReactionMs, reactionMs)
        : reactionMs;

  const next: VoiceFlashSaveData = {
    ...data,
    totalCorrect: data.totalCorrect + 1,
    collectedPrefectures: {
      ...data.collectedPrefectures,
      [prefId]: {
        count: (existing?.count ?? 0) + 1,
        bestReactionMs,
        firstCollectedAt: existing?.firstCollectedAt ?? new Date().toISOString(),
      },
    },
  };

  writeSaveData(next);
  return { data: next, isNew };
}

export function recordSessionProgress(params: {
  modeKey: string;
  score: number;
  maxCombo: number;
  correctCount: number;
  /** If prefecture mode already incremented per-round, set false */
  addCorrectToTotal?: boolean;
}): { data: VoiceFlashSaveData; isNewRecord: boolean } {
  const { modeKey, score, maxCombo, correctCount, addCorrectToTotal = true } =
    params;
  const data = loadSaveData();
  const prev = data.bestScores[modeKey];
  const isNewRecord = score > 0 && (!prev || score > prev.score);

  const next: VoiceFlashSaveData = {
    ...data,
    totalCorrect: addCorrectToTotal
      ? data.totalCorrect + correctCount
      : data.totalCorrect,
    bestScores: isNewRecord
      ? {
          ...data.bestScores,
          [modeKey]: {
            score,
            maxCombo,
            updatedAt: new Date().toISOString(),
          },
        }
      : data.bestScores,
  };

  writeSaveData(next);
  return { data: next, isNewRecord };
}

export interface PlayerTitleInfo {
  level: number;
  title: string;
  emoji: string;
  nextTarget: number | null;
}

export function getPlayerTitle(totalCorrect: number): PlayerTitleInfo {
  if (totalCorrect >= 50) {
    return { level: 5, title: 'でんせつのシャウトおう', emoji: '👑', nextTarget: null };
  }
  if (totalCorrect >= 30) {
    return { level: 4, title: 'おんそくボイスマスター', emoji: '⚡', nextTarget: 50 };
  }
  if (totalCorrect >= 15) {
    return { level: 3, title: 'シャウトヒーロー', emoji: '🦸', nextTarget: 30 };
  }
  if (totalCorrect >= 5) {
    return { level: 2, title: 'げんきなチャレンジャー', emoji: '🌟', nextTarget: 15 };
  }
  return { level: 1, title: 'こえのたまご', emoji: '🐣', nextTarget: 5 };
}
