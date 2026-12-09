export type PlayableModeId = 'flash-anzan' | 'prefecture-flash';

export type FutureModeId =
  | 'rock-paper-scissors'
  | 'color-trap'
  | 'instant-english';

export type GameModeId = PlayableModeId | FutureModeId;

export interface GameModeDefinition {
  id: GameModeId;
  title: string;
  englishTitle: string;
  tagline: string;
  description: string;
  badge: string;
  accentFrom: string;
  accentTo: string;
  emoji: string;
  available: boolean;
}

export interface RoundRecord {
  roundNumber: number;
  promptSummary: string;
  correctAnswer: string;
  userAnswer: string | null;
  isCorrect: boolean;
  /** Milliseconds from answer phase start until correct match (null if wrong/timeout) */
  reactionTimeMs: number | null;
  scoreEarned: number;
  note?: string;
}

export interface GameSessionResult {
  modeId: PlayableModeId;
  modeTitle: string;
  subtitle: string;
  /** Storage key for best score tracking */
  bestScoreKey: string;
  totalScore: number;
  correctCount: number;
  totalRounds: number;
  maxCombo: number;
  /** Average reaction time in seconds across correct rounds (null if 0 correct) */
  averageReactionSec: number | null;
  rounds: RoundRecord[];
  /** True if this session beat the saved best score */
  isNewRecord?: boolean;
  /** Newly collected prefecture IDs in this session */
  newlyUnlockedPrefIds?: string[];
}

export interface FeedbackPopupData {
  id: number;
  headline: string;
  subtext?: string;
  badgeText?: string;
  variant: 'correct' | 'wrong' | 'combo';
}
