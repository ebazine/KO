import {DEFAULT_BOXER} from './roster';
import type {BoxerProfile, FightResult, PlayerProgress} from './types';

const BOXER_KEY = 'iron_ink_ko_boxer_v1';
const PROGRESS_KEY = 'iron_ink_ko_progress_v1';

const DEFAULT_PROGRESS: PlayerProgress = {
  records: {},
  totalWins: 0,
  totalLosses: 0,
  totalKnockdowns: 0,
  muted: false,
  reducedMotion:
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true,
  difficultyTier: 'normal',
};

export function loadBoxer(): BoxerProfile {
  try {
    const raw = localStorage.getItem(BOXER_KEY);
    if (!raw) return DEFAULT_BOXER;
    const parsed = JSON.parse(raw) as Partial<BoxerProfile>;
    return {
      ...DEFAULT_BOXER,
      ...parsed,
      stats: {
        ...DEFAULT_BOXER.stats,
        ...(parsed.stats ?? {}),
      },
    };
  } catch {
    return DEFAULT_BOXER;
  }
}

export function saveBoxer(boxer: BoxerProfile): void {
  try {
    localStorage.setItem(BOXER_KEY, JSON.stringify(boxer));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      records: parsed.records ?? {},
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

const GRADE_RANK: Record<'S' | 'A' | 'B' | 'C', number> = {
  S: 4,
  A: 3,
  B: 2,
  C: 1,
};

export function applyFightResult(
  progress: PlayerProgress,
  result: FightResult,
): {nextProgress: PlayerProgress; isNewBest: boolean} {
  const prev = progress.records[result.opponentId] ?? {
    wins: 0,
    losses: 0,
    bestKoMs: null,
    bestGrade: null,
    bestCombo: 0,
  };

  let isNewBest = false;
  let bestKoMs = prev.bestKoMs;
  let bestGrade = prev.bestGrade;
  const bestCombo = Math.max(prev.bestCombo ?? 0, result.maxCombo ?? 0);

  if (result.victory) {
    if (bestKoMs === null || result.elapsedMs < bestKoMs) {
      bestKoMs = result.elapsedMs;
      isNewBest = true;
    }
    if (!bestGrade || GRADE_RANK[result.grade] > GRADE_RANK[bestGrade]) {
      bestGrade = result.grade;
    }
  }

  const nextProgress: PlayerProgress = {
    ...progress,
    totalWins: progress.totalWins + (result.victory ? 1 : 0),
    totalLosses: progress.totalLosses + (result.victory ? 0 : 1),
    totalKnockdowns: progress.totalKnockdowns + result.bossKnockdowns,
    records: {
      ...progress.records,
      [result.opponentId]: {
        wins: prev.wins + (result.victory ? 1 : 0),
        losses: prev.losses + (result.victory ? 0 : 1),
        bestKoMs,
        bestGrade,
        bestCombo,
      },
    },
  };

  saveProgress(nextProgress);
  return {nextProgress, isNewBest};
}

export function formatKoTime(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}
