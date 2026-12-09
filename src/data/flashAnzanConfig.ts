export type AnzanDifficultyId = 'starter' | 'beginner' | 'intermediate' | 'advanced';

export interface AnzanDifficultyPreset {
  id: AnzanDifficultyId;
  label: string;
  reading: string;
  badge: string;
  summary: string;
  count: number;
  minVal: number;
  maxVal: number;
  /** Duration each number is shown (ms) */
  displayMs: number;
  /** Blank gap between numbers (ms) so consecutive flashes feel rhythmic */
  gapMs: number;
  /** Time allowed to shout the answer (ms) */
  answerTimeMs: number;
  totalRounds: number;
  baseScore: number;
  accentGradient: string;
}

export const ANZAN_PRESETS: AnzanDifficultyPreset[] = [
  {
    id: 'starter',
    label: '入門',
    reading: 'にゅうもん',
    badge: 'KIDS',
    summary: '1けた × 2こ（ゆっくり）',
    count: 2,
    minVal: 1,
    maxVal: 5,
    displayMs: 950,
    gapMs: 220,
    answerTimeMs: 8000,
    totalRounds: 5,
    baseScore: 400,
    accentGradient: 'from-lime-300 to-emerald-400',
  },
  {
    id: 'beginner',
    label: '初級',
    reading: 'しょきゅう',
    badge: 'EASY',
    summary: '1けた × 3こ（ちょうどいい）',
    count: 3,
    minVal: 1,
    maxVal: 9,
    displayMs: 760,
    gapMs: 180,
    answerTimeMs: 7500,
    totalRounds: 5,
    baseScore: 500,
    accentGradient: 'from-emerald-400 to-cyan-500',
  },
  {
    id: 'intermediate',
    label: '中級',
    reading: 'ちゅうきゅう',
    badge: 'NORMAL',
    summary: '1〜2けた × 5こ（リズム勝負）',
    count: 5,
    minVal: 3,
    maxVal: 25,
    displayMs: 650,
    gapMs: 160,
    answerTimeMs: 8000,
    totalRounds: 5,
    baseScore: 800,
    accentGradient: 'from-amber-400 to-orange-500',
  },
  {
    id: 'advanced',
    label: '上級',
    reading: 'じょうきゅう',
    badge: 'HARD',
    summary: '2けた × 7こ（ちょう高速）',
    count: 7,
    minVal: 10,
    maxVal: 49,
    displayMs: 560,
    gapMs: 140,
    answerTimeMs: 9000,
    totalRounds: 5,
    baseScore: 1200,
    accentGradient: 'from-fuchsia-500 to-rose-600',
  },
];

export interface AnzanQuestion {
  numbers: number[];
  sum: number;
}

export function generateAnzanQuestion(
  preset: AnzanDifficultyPreset
): AnzanQuestion {
  const numbers: number[] = [];
  for (let i = 0; i < preset.count; i++) {
    let val =
      Math.floor(Math.random() * (preset.maxVal - preset.minVal + 1)) +
      preset.minVal;
    // Avoid identical back-to-back numbers for clear visual rhythm
    if (i > 0 && val === numbers[i - 1]) {
      val = val < preset.maxVal ? val + 1 : preset.minVal;
    }
    numbers.push(val);
  }
  const sum = numbers.reduce((acc, n) => acc + n, 0);
  return { numbers, sum };
}
