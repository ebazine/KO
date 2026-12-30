import {getDifficultyConfig} from './difficulty';
import {
  getTotalSkillRanks,
  getUsedTechniquePoints,
  type BoxerSkills,
} from './skills';
import type {BoxerStats, DifficultyTier, FightResult, PlayerProgress, StageId} from './types';

export const STAGE_ORDER: StageId[] = [
  'block',
  'subsector',
  'district',
  'state',
  'country',
  'regional',
  'world',
];

export const WINS_PER_STAGE_TO_UNLOCK = 3;
export const BASE_STAT_VALUE = 3;
export const MAX_STAT_VALUE = 20;
export const STARTING_BONUS_POOL = 12;
export const POINTS_PER_LEVEL = 3;
export const POINTS_PER_STAGE_UNLOCK = 2;

export function getStageIndex(stageId: StageId): number {
  const idx = STAGE_ORDER.indexOf(stageId);
  return idx >= 0 ? idx : 0;
}

export function xpForNextLevel(level: number): number {
  const l = Math.max(1, level);
  return Math.round(90 + (l - 1) * 55 + Math.pow(l - 1, 1.32) * 18);
}

export interface LevelInfo {
  level: number;
  xpIntoLevel: number;
  xpNeeded: number;
  progressRatio: number;
  totalXp: number;
}

export function computeLevelInfo(totalXp: number): LevelInfo {
  let xp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (level < 50) {
    const need = xpForNextLevel(level);
    if (xp < need) {
      return {
        level,
        xpIntoLevel: xp,
        xpNeeded: need,
        progressRatio: need > 0 ? Math.min(1, xp / need) : 1,
        totalXp: Math.max(0, Math.floor(totalXp)),
      };
    }
    xp -= need;
    level += 1;
  }
  return {
    level: 50,
    xpIntoLevel: 0,
    xpNeeded: xpForNextLevel(50),
    progressRatio: 1,
    totalXp: Math.max(0, Math.floor(totalXp)),
  };
}

export function countWinsInStage(
  stageId: StageId,
  progress: PlayerProgress,
  stageOpponentIds: string[],
): number {
  return stageOpponentIds.filter((id) => (progress.records[id]?.wins ?? 0) > 0).length;
}

export function getUnlockedStageCount(
  progress: PlayerProgress,
  getIdsForStage: (stage: StageId) => string[],
): number {
  let unlocked = 1; // Block is always unlocked
  for (let i = 0; i < STAGE_ORDER.length - 1; i++) {
    const sid = STAGE_ORDER[i];
    const wins = countWinsInStage(sid, progress, getIdsForStage(sid));
    if (wins >= WINS_PER_STAGE_TO_UNLOCK) {
      unlocked = i + 2;
    } else {
      break;
    }
  }
  return unlocked;
}

export function isStageUnlocked(
  stageId: StageId,
  progress: PlayerProgress,
  getIdsForStage: (stage: StageId) => string[],
): boolean {
  const idx = getStageIndex(stageId);
  return idx < getUnlockedStageCount(progress, getIdsForStage);
}

export function getTotalAttributePool(
  progress: PlayerProgress,
  getIdsForStage: (stage: StageId) => string[],
): number {
  const {level} = computeLevelInfo(progress.totalXp ?? 0);
  const unlockedStages = getUnlockedStageCount(progress, getIdsForStage);
  return (
    STARTING_BONUS_POOL +
    (level - 1) * POINTS_PER_LEVEL +
    Math.max(0, unlockedStages - 1) * POINTS_PER_STAGE_UNLOCK
  );
}

export function getUsedAttributePoints(
  stats: BoxerStats,
  skills?: Partial<BoxerSkills> | null,
): number {
  const statPts =
    Math.max(0, stats.power - BASE_STAT_VALUE) +
    Math.max(0, stats.speed - BASE_STAT_VALUE) +
    Math.max(0, stats.stamina - BASE_STAT_VALUE) +
    Math.max(0, stats.chin - BASE_STAT_VALUE) +
    Math.max(0, stats.guard - BASE_STAT_VALUE) +
    Math.max(0, stats.reflex - BASE_STAT_VALUE);
  return statPts + getUsedTechniquePoints(skills);
}

export function getUnspentAttributePoints(
  stats: BoxerStats,
  progress: PlayerProgress,
  getIdsForStage: (stage: StageId) => string[],
  skills?: Partial<BoxerSkills> | null,
): number {
  return Math.max(
    0,
    getTotalAttributePool(progress, getIdsForStage) - getUsedAttributePoints(stats, skills),
  );
}

export function getOverallRating(
  stats: BoxerStats,
  skills?: Partial<BoxerSkills> | null,
): number {
  const total = stats.power + stats.speed + stats.stamina + stats.chin + stats.guard + stats.reflex;
  const techBonus = Math.round(getTotalSkillRanks(skills) * 1.4);
  return Math.round((total / 6) * 10) + techBonus;
}

const STAGE_BASE_XP: Record<StageId, number> = {
  block: 65,
  subsector: 95,
  district: 135,
  state: 185,
  country: 245,
  regional: 325,
  world: 440,
};

const GRADE_XP_BONUS: Record<'S' | 'A' | 'B' | 'C', number> = {
  S: 65,
  A: 42,
  B: 22,
  C: 8,
};

export function calculateFightXp(
  stageId: StageId,
  difficultyTier: DifficultyTier,
  result: FightResult,
  isFirstWin: boolean,
): number {
  const diff = getDifficultyConfig(difficultyTier);
  if (!result.victory) {
    // Reward fighting spirit & learning even on a loss
    const grit = Math.round(24 + result.countersLanded * 3 + result.bossKnockdowns * 14);
    return Math.min(85, Math.max(20, grit));
  }
  const base = STAGE_BASE_XP[stageId] ?? 65;
  const koBonus =
    result.method === 'ULTRA KO'
      ? 85
      : result.method === 'KO' || result.method === 'TKO'
        ? 40
        : 12;
  const gradeBonus = GRADE_XP_BONUS[result.grade] ?? 10;
  const skillBonus = result.countersLanded * 5 + result.combosCompleted * 12;
  const firstBonus = isFirstWin ? 1.45 : 1;
  return Math.round((base + koBonus + gradeBonus + skillBonus) * diff.scoreMul * firstBonus);
}

const STAGE_BASE_PURSE: Record<StageId, number> = {
  block: 190,
  subsector: 280,
  district: 420,
  state: 620,
  country: 880,
  regional: 1240,
  world: 1850,
};

export function calculateFightPurse(
  stageId: StageId,
  difficultyTier: DifficultyTier,
  result: FightResult,
  isFirstWin: boolean,
): number {
  const diff = getDifficultyConfig(difficultyTier);
  if (result.method === 'DQ') {
    // Commission fines you on disqualification! Only tiny show purse.
    return 40;
  }
  if (!result.victory) {
    const showFee = Math.round((STAGE_BASE_PURSE[stageId] ?? 190) * 0.28 + result.bossKnockdowns * 35);
    return Math.max(60, showFee);
  }
  const base = STAGE_BASE_PURSE[stageId] ?? 190;
  const koBonus =
    result.method === 'ULTRA KO'
      ? 240
      : result.method === 'KO' || result.method === 'TKO'
        ? 110
        : 45;
  const gradeBonus = result.grade === 'S' ? 130 : result.grade === 'A' ? 80 : result.grade === 'B' ? 40 : 15;
  const firstBonus = isFirstWin ? 1.35 : 1;
  return Math.round((base + koBonus + gradeBonus) * diff.scoreMul * firstBonus);
}

export function getJourneyTitle(
  progress: PlayerProgress,
  getIdsForStage: (stage: StageId) => string[],
  worldChampDefeated: boolean,
): string {
  if (worldChampDefeated || progress.journeyCompleted) {
    return 'Undisputed World Champion';
  }
  const unlocked = getUnlockedStageCount(progress, getIdsForStage);
  switch (unlocked) {
    case 1:
      return 'Block Prospect';
    case 2:
      return 'Sub-sector Contender';
    case 3:
      return 'District Challenger';
    case 4:
      return 'State Title Hunter';
    case 5:
      return 'National Ranked Fighter';
    case 6:
      return 'Continental Qualifier';
    default:
      return 'World Title Finalist';
  }
}
