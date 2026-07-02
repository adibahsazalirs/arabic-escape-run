export type WordCategory = 'ism' | "fi'l" | 'harf';

export interface ArabicWord {
  id: string;
  arabic: string;
  english: string;
  transliteration: string;
  category: WordCategory;
  clue: string;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export type GameState = 'menu' | 'tutorial' | 'playing' | 'paused' | 'gameover' | 'level_select';

export interface GameStats {
  score: number;
  highScore: number;
  streak: number;
  multiplier: number;
  hearts: number;
  coins: number;
  distance: number;
  level: number;
}

export interface ActivePowerUps {
  shield: boolean; // Protects from one collision
  boost: boolean;  // High speed and auto-collect correct gates
  double: boolean; // 2x score multiplier
  slow: boolean;   // Slows down game speed
  shieldDuration: number;
  boostDuration: number;
  doubleDuration: number;
  slowDuration: number;
}

export interface MistakeLog {
  id: string;
  arabic: string;
  english: string;
  category: WordCategory;
  userSelected: WordCategory;
  time: string;
}

export interface GameModule {
  id: string;
  name: string;
  description: string;
  difficulty: string;
  categories: WordCategory[];
  words: string[]; // List of Word IDs
}
