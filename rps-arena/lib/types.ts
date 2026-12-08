export type Move = 'rock' | 'paper' | 'scissors';

export type GameMode =
  | 'quick'
  | 'bo3'
  | 'bo5'
  | 'survival'
  | 'multiplayer'
  | 'practice';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type RoundOutcome = 'win' | 'lose' | 'draw';

export type RankTier =
  | 'Bronze'
  | 'Silver'
  | 'Gold'
  | 'Platinum'
  | 'Diamond'
  | 'Grandmaster';

export interface AchievementDef {
  id: string;
  code: string;
  name: string;
  description: string;
  xpReward: number;
  icon: string;
  tier: 'common' | 'rare' | 'epic' | 'legendary';
}

export interface UserAchievement {
  achievementId: string;
  unlockedAt: string;
}

export interface MatchRoundRecord {
  roundNumber: number;
  playerMove: Move;
  opponentMove: Move;
  outcome: RoundOutcome;
}

export interface MatchRecord {
  id: string;
  userId: string;
  mode: GameMode;
  difficulty?: Difficulty;
  opponentName: string;
  playerScore: number;
  opponentScore: number;
  outcome: RoundOutcome;
  xpEarned: number;
  ratingDelta: number;
  perfectWin: boolean;
  survivalStreak?: number;
  rounds: MatchRoundRecord[];
  createdAt: string;
}

export interface PlayerStats {
  totalMatches: number;
  wins: number;
  losses: number;
  draws: number;
  currentStreak: number;
  bestStreak: number;
  bestSurvivalStreak: number;
  rating: number;
  xp: number;
  level: number;
  rank: RankTier;
}

export interface PublicUser {
  id: string;
  username: string;
  email: string;
  avatar: string;
  bio: string;
  createdAt: string;
  stats: PlayerStats;
  achievements: UserAchievement[];
}

export interface LeaderboardRow {
  rankPosition: number;
  userId: string;
  username: string;
  avatar: string;
  tier: RankTier;
  level: number;
  wins: number;
  losses: number;
  draws: number;
  totalMatches: number;
  winRate: number;
  rating: number;
  bestStreak: number;
  currentStreak: number;
}
