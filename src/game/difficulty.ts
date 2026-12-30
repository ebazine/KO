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
  comboChanceMul: number;
  adaptGuardMul: number;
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
    hpMul: 0.9,
    damageMul: 0.82,
    windupMul: 1.15,
    delayMul: 1.18,
    guardMul: 0.82,
    dodgeMul: 0.72,
    feintMul: 0.52,
    comboChanceMul: 0.45,
    adaptGuardMul: 0.75,
    scoreMul: 0.8,
    heroDamageTakenMul: 0.82,
  },
  {
    id: 'normal',
    label: 'Normal',
    shortLabel: 'Normal',
    description: 'Tight boxing, 2-hit combos, real guards, and sharp counter windows.',
    accentColor: '#2563EB',
    hpMul: 1.16,
    damageMul: 1.22,
    windupMul: 0.89,
    delayMul: 0.86,
    guardMul: 1.16,
    dodgeMul: 1.16,
    feintMul: 1.14,
    comboChanceMul: 0.92,
    adaptGuardMul: 1.1,
    scoreMul: 1.0,
    heroDamageTakenMul: 1.2,
  },
  {
    id: 'hard',
    label: 'Hard',
    shortLabel: 'Hard',
    description: 'Aggressive boxers, snappy flurries, tight dodging and punishing counters.',
    accentColor: '#F59E0B',
    hpMul: 1.48,
    damageMul: 1.56,
    windupMul: 0.76,
    delayMul: 0.69,
    guardMul: 1.34,
    dodgeMul: 1.46,
    feintMul: 1.48,
    comboChanceMul: 1.28,
    adaptGuardMul: 1.32,
    scoreMul: 1.35,
    heroDamageTakenMul: 1.52,
  },
  {
    id: 'very-hard',
    label: 'Very Hard',
    shortLabel: 'Very Hard',
    description: 'Brutal reaction speed, heavy feints, relentless 3-punch pressure.',
    accentColor: '#EA580C',
    hpMul: 1.86,
    damageMul: 1.96,
    windupMul: 0.65,
    delayMul: 0.56,
    guardMul: 1.52,
    dodgeMul: 1.74,
    feintMul: 1.82,
    comboChanceMul: 1.55,
    adaptGuardMul: 1.55,
    scoreMul: 1.8,
    heroDamageTakenMul: 1.88,
  },
  {
    id: 'impossible',
    label: 'Impossible',
    shortLabel: 'Impossible',
    description: 'World-class reflexes, razor defense, and devastating combo pressure.',
    accentColor: '#DC2626',
    hpMul: 2.32,
    damageMul: 2.48,
    windupMul: 0.54,
    delayMul: 0.44,
    guardMul: 1.72,
    dodgeMul: 2.05,
    feintMul: 2.22,
    comboChanceMul: 1.8,
    adaptGuardMul: 1.8,
    scoreMul: 2.5,
    heroDamageTakenMul: 2.35,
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
