import type { GameModeDefinition } from './types';

/**
 * Central registry of Voice Flash game modes.
 * Add new modes here and plug in their mode component in App.tsx.
 */
export const GAME_MODES: GameModeDefinition[] = [
  {
    id: 'flash-anzan',
    title: 'フラッシュ暗算',
    englishTitle: 'SHOUT ANZAN',
    tagline: 'リズムで光る数字を合計して叫べ！',
    description:
      'ビープ音に合わせてフラッシュ表示される数字を暗算し、合計を声に出して即答！スピードボーナスとコンボでハイスコアを狙おう。',
    badge: 'MODE A',
    accentFrom: 'from-cyan-400',
    accentTo: 'to-blue-600',
    emoji: '⚡',
    available: true,
  },
  {
    id: 'prefecture-flash',
    title: '都道府県ボイスフラッシュ',
    englishTitle: 'PREFECTURE FLASH',
    tagline: 'シルエットから即答！ご当地スピードクイズ',
    description:
      '0秒シルエット → 1.5秒名産品 → 3.0秒ヒントと段階的に開放！早く叫ぶほど高得点＆ご当地豆知識が飛び出す！',
    badge: 'MODE B',
    accentFrom: 'from-fuchsia-500',
    accentTo: 'to-orange-500',
    emoji: '🗾',
    available: true,
  },
  {
    id: 'rock-paper-scissors',
    title: '後出しジャンケン',
    englishTitle: 'LATE JANKEN',
    tagline: '「勝って！」「負けて！」に声で即反応',
    description: '指示に合わせてグー・チョキ・パーを声で瞬時に出す脳トレモード。',
    badge: 'COMING SOON',
    accentFrom: 'from-emerald-400',
    accentTo: 'to-teal-600',
    emoji: '✊',
    available: false,
  },
  {
    id: 'color-trap',
    title: 'カラー・トラップ',
    englishTitle: 'STROOP TRAP',
    tagline: '文字に騙されるな！インクの色を叫べ',
    description: 'ストループ効果で脳がバグる！表示文字ではなく「色」を即答するパーティーモード。',
    badge: 'COMING SOON',
    accentFrom: 'from-amber-400',
    accentTo: 'to-rose-500',
    emoji: '🎨',
    available: false,
  },
  {
    id: 'instant-english',
    title: '瞬間英単語',
    englishTitle: 'FLASH ENGLISH',
    tagline: '日本語フラッシュを英語で即シャウト',
    description: '日本語のお題を見て英単語を声で返すスピーキング瞬発力トレーニング。',
    badge: 'COMING SOON',
    accentFrom: 'from-violet-400',
    accentTo: 'to-indigo-600',
    emoji: '🔤',
    available: false,
  },
];
