import {
  DEFAULT_EQUIPPED_GEAR,
  DEFAULT_OWNED_GEAR,
  STARTING_CASH,
} from './gear';
import {
  POINTS_PER_LEVEL,
  POINTS_PER_STAGE_UNLOCK,
  calculateFightPurse,
  calculateFightXp,
  computeLevelInfo,
  getUnlockedStageCount,
  STAGE_ORDER,
} from './progression';
import {DEFAULT_BOXER, getOpponentById, getOpponentIdsForStage} from './roster';
import {normalizeScoutEntry, type OpponentScoutEntry} from './scouting';
import {normalizeSkills} from './skills';
import type {BoxerProfile, FightResult, PlayerProgress, StageId} from './types';

const BOXER_KEY = 'iron_ink_ko_boxer_v2';
const PROGRESS_KEY = 'iron_ink_ko_progress_v2';

const DEFAULT_PROGRESS: PlayerProgress = {
  records: {},
  totalWins: 0,
  totalLosses: 0,
  totalKnockdowns: 0,
  totalXp: 0,
  cash: STARTING_CASH,
  ownedGear: [...DEFAULT_OWNED_GEAR],
  equippedGear: {...DEFAULT_EQUIPPED_GEAR, cheats: []},
  muted: false,
  reducedMotion:
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true,
  difficultyTier: 'normal',
  journeyCompleted: false,
  trainingCompleted: false,
  scoutNotes: {},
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
        guard: parsed.stats?.guard ?? DEFAULT_BOXER.stats.guard,
        reflex: parsed.stats?.reflex ?? DEFAULT_BOXER.stats.reflex,
      },
      skills: normalizeSkills(parsed.skills),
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
      totalXp: typeof parsed.totalXp === 'number' ? parsed.totalXp : 0,
      cash: typeof parsed.cash === 'number' ? parsed.cash : STARTING_CASH,
      ownedGear: Array.isArray(parsed.ownedGear)
        ? Array.from(new Set([...DEFAULT_OWNED_GEAR, ...parsed.ownedGear]))
        : [...DEFAULT_OWNED_GEAR],
      equippedGear: parsed.equippedGear
        ? {
            gloves: parsed.equippedGear.gloves ?? DEFAULT_EQUIPPED_GEAR.gloves,
            apparel: parsed.equippedGear.apparel ?? DEFAULT_EQUIPPED_GEAR.apparel,
            protection: parsed.equippedGear.protection ?? DEFAULT_EQUIPPED_GEAR.protection,
            cheats: Array.isArray(parsed.equippedGear.cheats)
              ? parsed.equippedGear.cheats
              : [],
          }
        : {...DEFAULT_EQUIPPED_GEAR, cheats: []},
      records: parsed.records ?? {},
      scoutNotes: (() => {
        const out: Record<string, OpponentScoutEntry> = {};
        if (parsed.scoutNotes && typeof parsed.scoutNotes === 'object') {
          for (const [id, entry] of Object.entries(parsed.scoutNotes)) {
            out[id] = normalizeScoutEntry(id, entry);
          }
        }
        return out;
      })(),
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
): {
  nextProgress: PlayerProgress;
  isNewBest: boolean;
  xpGained: number;
  cashEarned: number;
  leveledUp: boolean;
  newLevel: number;
  pointsGained: number;
  stageUnlocked: StageId | null;
  journeyCompletedNow: boolean;
} {
  const prev = progress.records[result.opponentId] ?? {
    wins: 0,
    losses: 0,
    bestKoMs: null,
    bestGrade: null,
    bestCombo: 0,
  };

  const opp = getOpponentById(result.opponentId);
  const isFirstWin = result.victory && prev.wins === 0;
  const xpGained = calculateFightXp(opp.stage, progress.difficultyTier, result, isFirstWin);
  const cashEarned = calculateFightPurse(opp.stage, progress.difficultyTier, result, isFirstWin);

  const prevLevel = computeLevelInfo(progress.totalXp ?? 0).level;
  const prevUnlockedCount = getUnlockedStageCount(progress, getOpponentIdsForStage);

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

  const nextXp = (progress.totalXp ?? 0) + xpGained;
  const nextLevel = computeLevelInfo(nextXp).level;
  const leveledUp = nextLevel > prevLevel;

  const isWorldFinalWin = result.victory && opp.id === 'wld-dmitri-kuznetsov';
  const journeyCompletedNow = !progress.journeyCompleted && isWorldFinalWin;

  const nextProgress: PlayerProgress = {
    ...progress,
    totalWins: progress.totalWins + (result.victory ? 1 : 0),
    totalLosses: progress.totalLosses + (result.victory ? 0 : 1),
    totalKnockdowns: progress.totalKnockdowns + result.bossKnockdowns,
    totalXp: nextXp,
    cash: (typeof progress.cash === 'number' ? progress.cash : STARTING_CASH) + cashEarned,
    journeyCompleted: progress.journeyCompleted || isWorldFinalWin,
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

  const nextUnlockedCount = getUnlockedStageCount(nextProgress, getOpponentIdsForStage);
  const stagesNewlyUnlocked = Math.max(0, nextUnlockedCount - prevUnlockedCount);
  const stageUnlocked =
    stagesNewlyUnlocked > 0 ? STAGE_ORDER[Math.min(STAGE_ORDER.length - 1, nextUnlockedCount - 1)] : null;
  const pointsGained =
    Math.max(0, nextLevel - prevLevel) * POINTS_PER_LEVEL +
    stagesNewlyUnlocked * POINTS_PER_STAGE_UNLOCK;

  saveProgress(nextProgress);
  return {
    nextProgress,
    isNewBest,
    xpGained,
    cashEarned,
    leveledUp,
    newLevel: nextLevel,
    pointsGained,
    stageUnlocked,
    journeyCompletedNow,
  };
}

export function formatKoTime(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}
