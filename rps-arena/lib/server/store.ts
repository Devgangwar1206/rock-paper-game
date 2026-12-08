import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  AchievementDef,
  LeaderboardRow,
  MatchRecord,
  PublicUser,
  RankTier,
  UserAchievement,
} from '@/lib/types';

export const ACHIEVEMENTS_CATALOG: AchievementDef[] = [
  {
    id: 'ach_first_victory',
    code: 'FIRST_VICTORY',
    name: 'First Victory',
    description: 'Win your first competitive match in RPS ARENA.',
    xpReward: 100,
    icon: 'Trophy',
    tier: 'common',
  },
  {
    id: 'ach_unstoppable',
    code: 'UNSTOPPABLE',
    name: 'Unstoppable',
    description: 'Achieve a 5-match consecutive winning streak.',
    xpReward: 350,
    icon: 'Flame',
    tier: 'rare',
  },
  {
    id: 'ach_champion',
    code: 'CHAMPION',
    name: 'Arena Champion',
    description: 'Reach 50 total competitive match victories.',
    xpReward: 1000,
    icon: 'Crown',
    tier: 'legendary',
  },
  {
    id: 'ach_survivor',
    code: 'SURVIVOR',
    name: 'Iron Survivor',
    description: 'Win 10 rounds in a single Survival Mode run.',
    xpReward: 500,
    icon: 'Shield',
    tier: 'epic',
  },
  {
    id: 'ach_perfect_player',
    code: 'PERFECT_PLAYER',
    name: 'Perfect Sweep',
    description: 'Win a Best of 3 or Best of 5 match without losing a round.',
    xpReward: 300,
    icon: 'Target',
    tier: 'rare',
  },
  {
    id: 'ach_tactician',
    code: 'TACTICIAN',
    name: 'Grand Tactician',
    description: 'Defeat the Hard AI predictor in a Best of 5 match.',
    xpReward: 400,
    icon: 'Cpu',
    tier: 'epic',
  },
];

export interface StoredUser extends PublicUser {
  passwordHash?: string;
}

interface DatabaseSchema {
  users: StoredUser[];
  matches: MatchRecord[];
}

const DATA_DIR = path.join(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'rps-arena.json');
const DEFAULT_PLAYER_AVATAR = '/images/player_boy_avatar_1796729335119.jpg';

export function computeRankTier(rating: number): RankTier {
  if (rating >= 2100) return 'Grandmaster';
  if (rating >= 1800) return 'Diamond';
  if (rating >= 1550) return 'Platinum';
  if (rating >= 1300) return 'Gold';
  if (rating >= 1100) return 'Silver';
  return 'Bronze';
}

export function computeLevelFromXp(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(xp / 120)) + 1);
}

const SEED_PROFILES = [
  { username: 'KaelenVex', rating: 2285, wins: 148, losses: 38, draws: 14, streak: 9, bestStreak: 16, survival: 18, xp: 14800 },
  { username: 'NoraCipher', rating: 2190, wins: 132, losses: 41, draws: 12, streak: 4, bestStreak: 14, survival: 15, xp: 12900 },
  { username: 'SorenApex', rating: 2115, wins: 118, losses: 46, draws: 9, streak: 6, bestStreak: 12, survival: 14, xp: 11400 },
  { username: 'ValkyrieZero', rating: 2040, wins: 105, losses: 44, draws: 11, streak: 3, bestStreak: 11, survival: 12, xp: 10200 },
  { username: 'DravenPulse', rating: 1960, wins: 96, losses: 49, draws: 15, streak: 2, bestStreak: 10, survival: 11, xp: 9400 },
  { username: 'LyraKestrel', rating: 1895, wins: 89, losses: 50, draws: 8, streak: 5, bestStreak: 9, survival: 13, xp: 8700 },
  { username: 'TarekVolt', rating: 1825, wins: 78, losses: 45, draws: 10, streak: 1, bestStreak: 8, survival: 9, xp: 7600 },
  { username: 'MinaFlux', rating: 1760, wins: 71, losses: 44, draws: 9, streak: 4, bestStreak: 8, survival: 10, xp: 6900 },
  { username: 'OrionSlate', rating: 1695, wins: 64, losses: 42, draws: 7, streak: 0, bestStreak: 7, survival: 8, xp: 6100 },
  { username: 'CyrusMorrow', rating: 1630, wins: 59, losses: 41, draws: 12, streak: 2, bestStreak: 7, survival: 9, xp: 5600 },
  { username: 'ElenaStrike', rating: 1570, wins: 52, losses: 39, draws: 6, streak: 3, bestStreak: 6, survival: 7, xp: 4900 },
  { username: 'ZaneVector', rating: 1495, wins: 44, losses: 37, draws: 8, streak: 1, bestStreak: 6, survival: 7, xp: 4100 },
  { username: 'AriaRift', rating: 1420, wins: 38, losses: 35, draws: 5, streak: 2, bestStreak: 5, survival: 6, xp: 3500 },
  { username: 'DevonKage', rating: 1350, wins: 31, losses: 30, draws: 6, streak: 0, bestStreak: 5, survival: 5, xp: 2900 },
  { username: 'TaliaByte', rating: 1265, wins: 25, losses: 28, draws: 4, streak: 1, bestStreak: 4, survival: 5, xp: 2300 },
  { username: 'MarcusNeon', rating: 1185, wins: 19, losses: 24, draws: 5, streak: 2, bestStreak: 4, survival: 4, xp: 1800 },
];

function createSeedDatabase(): DatabaseSchema {
  const now = Date.now();
  const users: StoredUser[] = SEED_PROFILES.map((p, idx) => {
    const total = p.wins + p.losses + p.draws;
    const achievements: UserAchievement[] = [];
    if (p.wins >= 1) achievements.push({ achievementId: 'ach_first_victory', unlockedAt: new Date(now - 86400000 * 20).toISOString() });
    if (p.bestStreak >= 5) achievements.push({ achievementId: 'ach_unstoppable', unlockedAt: new Date(now - 86400000 * 14).toISOString() });
    if (p.wins >= 50) achievements.push({ achievementId: 'ach_champion', unlockedAt: new Date(now - 86400000 * 7).toISOString() });
    if (p.survival >= 10) achievements.push({ achievementId: 'ach_survivor', unlockedAt: new Date(now - 86400000 * 5).toISOString() });
    if (idx < 8) achievements.push({ achievementId: 'ach_perfect_player', unlockedAt: new Date(now - 86400000 * 3).toISOString() });
    if (idx < 4) achievements.push({ achievementId: 'ach_tactician', unlockedAt: new Date(now - 86400000 * 2).toISOString() });

    return {
      id: `usr_seed_${idx + 1}`,
      username: p.username,
      email: `${p.username.toLowerCase()}@rpsarena.gg`,
      avatar: DEFAULT_PLAYER_AVATAR,
      bio: `Competitive strategist · ${computeRankTier(p.rating)} Division`,
      createdAt: new Date(now - 86400000 * (45 - idx)).toISOString(),
      stats: {
        totalMatches: total,
        wins: p.wins,
        losses: p.losses,
        draws: p.draws,
        currentStreak: p.streak,
        bestStreak: p.bestStreak,
        bestSurvivalStreak: p.survival,
        rating: p.rating,
        xp: p.xp,
        level: computeLevelFromXp(p.xp),
        rank: computeRankTier(p.rating),
      },
      achievements,
    };
  });

  const demoUser: StoredUser = {
    id: 'usr_demo_player',
    username: 'NovaStriker',
    email: 'player@rpsarena.gg',
    avatar: DEFAULT_PLAYER_AVATAR,
    bio: 'Precision tactical player climbing toward Diamond tier.',
    createdAt: new Date(now - 86400000 * 18).toISOString(),
    stats: {
      totalMatches: 42,
      wins: 27,
      losses: 12,
      draws: 3,
      currentStreak: 3,
      bestStreak: 6,
      bestSurvivalStreak: 8,
      rating: 1585,
      xp: 3840,
      level: computeLevelFromXp(3840),
      rank: computeRankTier(1585),
    },
    achievements: [
      { achievementId: 'ach_first_victory', unlockedAt: new Date(now - 86400000 * 17).toISOString() },
      { achievementId: 'ach_unstoppable', unlockedAt: new Date(now - 86400000 * 9).toISOString() },
      { achievementId: 'ach_perfect_player', unlockedAt: new Date(now - 86400000 * 4).toISOString() },
    ],
  };

  users.splice(10, 0, demoUser);

  const sampleMatches: MatchRecord[] = [];
  users.forEach((u, i) => {
    sampleMatches.push({
      id: `mat_seed_u_${i}_a`,
      userId: u.id,
      mode: 'bo3',
      difficulty: 'hard',
      opponentName: 'Ranked Challenger',
      playerScore: 2,
      opponentScore: 1,
      outcome: 'win',
      xpEarned: 150,
      ratingDelta: 22,
      perfectWin: false,
      rounds: [],
      createdAt: new Date(now - 1000 * 60 * 60 * (i % 18 + 1)).toISOString(),
    });
  });

  return {
    users,
    matches: sampleMatches,
  };
}

function loadDb(): DatabaseSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      const seed = createSeedDatabase();
      fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2), 'utf8');
      return seed;
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw) as DatabaseSchema;
  } catch {
    return createSeedDatabase();
  }
}

function saveDb(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf8');
}

export function sanitizeUser(user: StoredUser): PublicUser {
  const { passwordHash: _ignored, ...pub } = user;
  void _ignored;
  return pub;
}

export function recordSimpleRoundForPlayer(params: {
  playerName: string;
  outcome: 'win' | 'lose' | 'draw';
  difficulty: 'easy' | 'medium' | 'hard';
}): PublicUser {
  const db = loadDb();
  const cleanName = params.playerName.trim().slice(0, 24) || 'Player 1';
  let user = db.users.find(
    (u) => u.username.toLowerCase() === cleanName.toLowerCase()
  );

  if (!user) {
    user = {
      id: `usr_${crypto.randomUUID().slice(0, 12)}`,
      username: cleanName,
      email: `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'player'}@rpsarena.local`,
      avatar: DEFAULT_PLAYER_AVATAR,
      bio: 'Arena Player',
      createdAt: new Date().toISOString(),
      stats: {
        totalMatches: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        currentStreak: 0,
        bestStreak: 0,
        bestSurvivalStreak: 0,
        rating: 1000,
        xp: 0,
        level: 1,
        rank: computeRankTier(1000),
      },
      achievements: [],
    };
    db.users.push(user);
  }

  const diffMult = params.difficulty === 'hard' ? 15 : params.difficulty === 'medium' ? 12 : 10;
  user.stats.totalMatches += 1;

  if (params.outcome === 'win') {
    user.stats.wins += 1;
    user.stats.currentStreak += 1;
    user.stats.bestStreak = Math.max(user.stats.bestStreak, user.stats.currentStreak);
    user.stats.rating += diffMult;
    user.stats.xp += 25;
  } else if (params.outcome === 'lose') {
    user.stats.losses += 1;
    user.stats.currentStreak = 0;
    user.stats.rating = Math.max(500, user.stats.rating - 5);
    user.stats.xp += 5;
  } else {
    user.stats.draws += 1;
    user.stats.rating += 3;
    user.stats.xp += 10;
  }

  user.stats.level = computeLevelFromXp(user.stats.xp);
  user.stats.rank = computeRankTier(user.stats.rating);
  saveDb(db);
  return sanitizeUser(user);
}

export function getLeaderboard(params: {
  timeframe: 'daily' | 'weekly' | 'all-time';
  page: number;
  pageSize: number;
  search?: string;
}): {
  rows: LeaderboardRow[];
  total: number;
  page: number;
  totalPages: number;
} {
  const db = loadDb();
  const now = Date.now();
  const cutoff =
    params.timeframe === 'daily'
      ? now - 1000 * 60 * 60 * 24
      : params.timeframe === 'weekly'
      ? now - 1000 * 60 * 60 * 24 * 7
      : 0;

  let rows: LeaderboardRow[] = db.users.map((u) => {
    if (params.timeframe === 'all-time') {
      const winRate =
        u.stats.totalMatches > 0
          ? Math.round((u.stats.wins / u.stats.totalMatches) * 1000) / 10
          : 0;
      return {
        rankPosition: 0,
        userId: u.id,
        username: u.username,
        avatar: u.avatar,
        tier: u.stats.rank,
        level: u.stats.level,
        wins: u.stats.wins,
        losses: u.stats.losses,
        draws: u.stats.draws,
        totalMatches: u.stats.totalMatches,
        winRate,
        rating: u.stats.rating,
        bestStreak: u.stats.bestStreak,
        currentStreak: u.stats.currentStreak,
      };
    }

    const recentMatches = db.matches.filter(
      (m) => m.userId === u.id && new Date(m.createdAt).getTime() >= cutoff
    );
    const periodWins = recentMatches.filter((m) => m.outcome === 'win').length;
    const periodLosses = recentMatches.filter((m) => m.outcome === 'lose').length;
    const periodDraws = recentMatches.filter((m) => m.outcome === 'draw').length;
    const periodTotal = recentMatches.length;
    const periodWinRate =
      periodTotal > 0 ? Math.round((periodWins / periodTotal) * 1000) / 10 : 0;

    return {
      rankPosition: 0,
      userId: u.id,
      username: u.username,
      avatar: u.avatar,
      tier: u.stats.rank,
      level: u.stats.level,
      wins: periodWins,
      losses: periodLosses,
      draws: periodDraws,
      totalMatches: periodTotal,
      winRate: periodWinRate,
      rating: u.stats.rating,
      bestStreak: u.stats.bestStreak,
      currentStreak: u.stats.currentStreak,
    };
  });

  if (params.timeframe !== 'all-time') {
    rows = rows.filter((r) => r.totalMatches > 0);
  }

  rows.sort((a, b) => {
    if (params.timeframe === 'all-time') {
      return b.rating - a.rating || b.wins - a.wins;
    }
    return b.wins - a.wins || b.rating - a.rating;
  });

  rows = rows.map((r, i) => ({ ...r, rankPosition: i + 1 }));

  if (params.search && params.search.trim()) {
    const q = params.search.trim().toLowerCase();
    rows = rows.filter((r) => r.username.toLowerCase().includes(q));
  }

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / params.pageSize));
  const safePage = Math.min(Math.max(1, params.page), totalPages);
  const start = (safePage - 1) * params.pageSize;

  return {
    rows: rows.slice(start, start + params.pageSize),
    total,
    page: safePage,
    totalPages,
  };
}
