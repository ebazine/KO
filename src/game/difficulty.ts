import type {DifficultyTier} from './types';

export interface DifficultyConfig {
  id: DifficultyTier;
  label: string;
  shortLabel: string;
  description: string;
  accentColor: string;
  hpMul: number;
  damageMul: number;
  windupMul: number;
  delayMul: number;
  guardMul: number;
  dodgeMul: number;
  feintMul: number;
  scoreMul: number;
  heroDamageTakenMul: number;
}

export const DIFFICULTY_TIERS: DifficultyConfig[] = [
  {
    id: 'easy',
    label: 'Easy',
    shortLabel: 'Easy',
    description: 'Wider tells and lighter swings for learning combos.',
    accentColor: '#059669',
    hpMul: 0.88,
    damageMul: 0.78,
    windupMul: 1.18,
    delayMul: 1.24,
    guardMul: 0.78,
    dodgeMul: 0.65,
    feintMul: 0.5,
    scoreMul: 0.8,
    heroDamageTakenMul: 0.78,
  },
  {
    id: 'normal',
    label: 'Normal',
    shortLabel: 'Normal',
    description: 'Balanced defense, real guards, and sharp counter windows.',
    accentColor: '#2563EB',
    hpMul: 1.12,
    damageMul: 1.15,
    windupMul: 0.94,
    delayMul: 0.94,
    guardMul: 1.08,
    dodgeMul: 1.08,
    feintMul: 1.05,
    scoreMul: 1.0,
    heroDamageTakenMul: 1.12,
  },
  {
    id: 'hard',
    label: 'Hard',
    shortLabel: 'Hard',
    description: 'Aggressive bosses, faster swings, tight dodging and blocking.',
    accentColor: '#F59E0B',
    hpMul: 1.42,
    damageMul: 1.48,
    windupMul: 0.8,
    delayMul: 0.76,
    guardMul: 1.26,
    dodgeMul: 1.38,
    feintMul: 1.4,
    scoreMul: 1.35,
    heroDamageTakenMul: 1.42,
  },
  {
    id: 'very-hard',
    label: 'Very Hard',
    shortLabel: 'Very Hard',
    description: 'Brutal reaction speed, heavy feints, relentless counter pressure.',
    accentColor: '#EA580C',
    hpMul: 1.78,
    damageMul: 1.85,
    windupMul: 0.68,
    delayMul: 0.62,
    guardMul: 1.44,
    dodgeMul: 1.65,
    feintMul: 1.75,
    scoreMul: 1.8,
    heroDamageTakenMul: 1.78,
  },
  {
    id: 'impossible',
    label: 'Impossible',
    shortLabel: 'Impossible',
    description: 'Lightning reflexes, iron defense, and devastating one-mistake power.',
    accentColor: '#DC2626',
    hpMul: 2.2,
    damageMul: 2.35,
    windupMul: 0.56,
    delayMul: 0.48,
    guardMul: 1.62,
    dodgeMul: 1.95,
    feintMul: 2.15,
    scoreMul: 2.5,
    heroDamageTakenMul: 2.2,
  },
];

export function getDifficultyConfig(tier: DifficultyTier): DifficultyConfig {
  return DIFFICULTY_TIERS.find((d) => d.id === tier) ?? DIFFICULTY_TIERS[1];
}

export function getOpponentTierLabel(diff: 1 | 2 | 3 | 4 | 5): string {
  switch (diff) {
    case 1:
      return 'Easy';
    case 2:
      return 'Normal';
    case 3:
      return 'Hard';
    case 4:
      return 'Very Hard';
    case 5:
      return 'Impossible';
  }
}
