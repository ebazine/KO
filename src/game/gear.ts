import type {StageId} from './types';

export type GearCategory = 'gloves' | 'apparel' | 'protection' | 'cheat';

export type CheatId =
  | 'metal_cup'
  | 'glove_weights'
  | 'glove_spikes'
  | 'super_lube'
  | 'smelling_salts'
  | 'bungee_boots'
  | 'rigged_whistle';

export type GearId =
  | 'gloves_stock'
  | 'gloves_horsehair'
  | 'gloves_velocity'
  | 'gloves_titan'
  | 'apparel_stock'
  | 'apparel_silk'
  | 'apparel_aeromesh'
  | 'apparel_gold'
  | 'prot_stock'
  | 'prot_mouthguard'
  | 'prot_kevlar'
  | CheatId;

export interface GearEffects {
  powerMul?: number; // e.g., 1.12 = +12% punch damage
  speedMul?: number; // e.g., 1.16 = +16% faster punch & dodge speed
  staminaMaxBonus?: number; // flat stamina bar units
  staminaRegenMul?: number;
  staminaCostMul?: number; // e.g., 0.9 = -10% stamina per punch
  hpMaxBonus?: number; // flat HP units
  guardMitigationMul?: number; // e.g., 0.85 = 15% less chip on block
  guardCrushMul?: number; // e.g., 1.25 = +25% guard break pressure
  stunResistMul?: number; // e.g., 0.8 = shorter hero hurt stagger
  bleedPerSec?: number; // HP/sec cut bleed from spiked gloves
  glanceDodgeChance?: number; // Super Lube: chance incoming punch slips harmlessly off body
  dodgeWindowBonus?: number; // Bungee Boots: extra slip/dodge duration
  metalCup?: boolean; // Reflects boss low blows with CLANG!
  smellingSalts?: boolean; // Auto-revive once per round when fatigued or downed
  riggedWhistle?: boolean; // Bluff whistle briefly freezes boss guard on big hits
  refSuspicionPerBout?: number; // 0..100 heat contributed toward ref inspections
}

export interface GearItem {
  id: GearId;
  category: GearCategory;
  name: string;
  shortTag: string;
  price: number;
  isIllegal: boolean;
  description: string;
  perkLabel: string;
  riskLabel?: string;
  accentColor: string;
  effects: GearEffects;
}

export interface EquippedGear {
  gloves: GearId;
  apparel: GearId;
  protection: GearId;
  cheats: CheatId[];
}

export const DEFAULT_EQUIPPED_GEAR: EquippedGear = {
  gloves: 'gloves_stock',
  apparel: 'apparel_stock',
  protection: 'prot_stock',
  cheats: [],
};

export const DEFAULT_OWNED_GEAR: GearId[] = [
  'gloves_stock',
  'apparel_stock',
  'prot_stock',
];

export const MAX_ACTIVE_CHEATS = 3;
export const STARTING_CASH = 450;

export const GEAR_CATALOG: GearItem[] = [
  // ── Legal Pro Gloves ──────────────────────────────────────────────────────
  {
    id: 'gloves_stock',
    category: 'gloves',
    name: 'House Vinyl Mitts',
    shortTag: 'Standard',
    price: 0,
    isIllegal: false,
    description: 'Beat-up gym loaners taped at the wrist. Gets you in the ring.',
    perkLabel: 'Baseline stats',
    accentColor: '#94A3B8',
    effects: {},
  },
  {
    id: 'gloves_horsehair',
    category: 'gloves',
    name: 'Pro Horsehair 8oz',
    shortTag: 'Puncher',
    price: 300,
    isIllegal: false,
    description: 'Old-school puncher padding that snaps harder on every clean hook.',
    perkLabel: '+10% Power · +5% Speed',
    accentColor: '#DC2626',
    effects: {powerMul: 1.1, speedMul: 1.05},
  },
  {
    id: 'gloves_velocity',
    category: 'gloves',
    name: 'Carbon-Gel Velocity',
    shortTag: 'Combo',
    price: 820,
    isIllegal: false,
    description: 'Feather-light shock foam engineered for rapid alternating combinations.',
    perkLabel: '+14% Power · +12% Speed · -12% STA cost',
    accentColor: '#0284C7',
    effects: {powerMul: 1.14, speedMul: 1.12, staminaCostMul: 0.88},
  },
  {
    id: 'gloves_titan',
    category: 'gloves',
    name: 'Champion 10oz Titan',
    shortTag: 'Elite',
    price: 1650,
    isIllegal: false,
    description: 'Hand-stitched title-bout leather tuned to crack high guards.',
    perkLabel: '+22% Power · +20% Guard Crush · +8% Speed',
    accentColor: '#F59E0B',
    effects: {powerMul: 1.22, guardCrushMul: 1.2, speedMul: 1.08},
  },

  // ── Legal Apparel / Boots (Lighter clothes = faster speed!) ──────────────
  {
    id: 'apparel_stock',
    category: 'apparel',
    name: 'Cotton Gym Trunks',
    shortTag: 'Standard',
    price: 0,
    isIllegal: false,
    description: 'Heavy soaked cotton trunks and canvas high-tops.',
    perkLabel: 'Baseline speed',
    accentColor: '#94A3B8',
    effects: {},
  },
  {
    id: 'apparel_silk',
    category: 'apparel',
    name: 'Feather Silk Kit',
    shortTag: 'Light',
    price: 280,
    isIllegal: false,
    description: 'Ultra-light satin trunks & split-sole boots for razor-quick slips.',
    perkLabel: '+14% Speed · +10% Stamina Regen',
    accentColor: '#06B6D4',
    effects: {speedMul: 1.14, staminaRegenMul: 1.1},
  },
  {
    id: 'apparel_aeromesh',
    category: 'apparel',
    name: 'Aero-Mesh Pro Set',
    shortTag: 'Breathable',
    price: 760,
    isIllegal: false,
    description: 'Vented competition kit keeps you cool across deep championship rounds.',
    perkLabel: '+20% Speed · +22% Stamina Regen · +2 STA',
    accentColor: '#10B981',
    effects: {speedMul: 1.2, staminaRegenMul: 1.22, staminaMaxBonus: 2},
  },
  {
    id: 'apparel_gold',
    category: 'apparel',
    name: 'Gold Title Kit',
    shortTag: 'Champion',
    price: 1580,
    isIllegal: false,
    description: 'Custom Italian silk trunks and carbon sprint boots built for icons.',
    perkLabel: '+28% Speed · +3 STA · -12% Block Chip',
    accentColor: '#F59E0B',
    effects: {speedMul: 1.28, staminaMaxBonus: 3, staminaRegenMul: 1.28, guardMitigationMul: 0.88},
  },

  // ── Legal Protection ─────────────────────────────────────────────────────
  {
    id: 'prot_stock',
    category: 'protection',
    name: 'Standard Foam Cup',
    shortTag: 'Standard',
    price: 0,
    isIllegal: false,
    description: 'Commission-minimum mouthguard and elastic foul protector.',
    perkLabel: 'Baseline chin',
    accentColor: '#94A3B8',
    effects: {},
  },
  {
    id: 'prot_mouthguard',
    category: 'protection',
    name: 'Pro Gel Guard & Wraps',
    shortTag: 'Tough',
    price: 340,
    isIllegal: false,
    description: 'Custom boil-fit gel mouthpiece and tight gauze wraps absorb heavy shocks.',
    perkLabel: '+18 Max HP · -18% Stun Duration',
    accentColor: '#16A34A',
    effects: {hpMaxBonus: 18, stunResistMul: 0.82},
  },
  {
    id: 'prot_kevlar',
    category: 'protection',
    name: 'Kevlar-Weave Pro Belt',
    shortTag: 'Armored',
    price: 920,
    isIllegal: false,
    description: 'High-impact ballistic rib and chin padding favored by iron-jaw legends.',
    perkLabel: '+32 Max HP · -20% Block Chip · -25% Stun',
    accentColor: '#6366F1',
    effects: {hpMaxBonus: 32, guardMitigationMul: 0.8, stunResistMul: 0.75},
  },

  // ── Back-Alley Cheating Gear (Risk vs. Reward vs. The Referee!) ──────────
  {
    id: 'metal_cup',
    category: 'cheat',
    name: 'Metal Groin Protector',
    shortTag: 'Cheat · Iron',
    price: 460,
    isIllegal: true,
    description: 'Solid forged steel plate disguised under trunks. Any opponent low blow bounces off with a CLANG!',
    perkLabel: 'Blocks boss low blows · Hurts their hand!',
    riskLabel: 'Low ref heat (+10%)',
    accentColor: '#CBD5E1',
    effects: {metalCup: true, hpMaxBonus: 10, refSuspicionPerBout: 10},
  },
  {
    id: 'super_lube',
    category: 'cheat',
    name: 'Super Body Lube',
    shortTag: 'Cheat · Slip',
    price: 520,
    isIllegal: true,
    description: 'Coat shoulders & chest in industrial grease so punches literally skid right off your skin.',
    perkLabel: '22% Auto-Glance Dodge · +12% STA Regen',
    riskLabel: 'Medium ref heat (+22%)',
    accentColor: '#38BDF8',
    effects: {glanceDodgeChance: 0.22, staminaRegenMul: 1.12, refSuspicionPerBout: 22},
  },
  {
    id: 'smelling_salts',
    category: 'cheat',
    name: 'Pocket Smelling Salts',
    shortTag: 'Cheat · Revive',
    price: 420,
    isIllegal: true,
    description: 'Illegal ammonia vial taped inside the waistband. Snaps you back to full wind once per round.',
    perkLabel: '1×/Rd Auto-Revive at 0 STA + Faster Rise',
    riskLabel: 'Low ref heat (+14%)',
    accentColor: '#4ADE80',
    effects: {smellingSalts: true, refSuspicionPerBout: 14},
  },
  {
    id: 'glove_weights',
    category: 'cheat',
    name: 'Loaded Glove Weights',
    shortTag: 'Cheat · Heavy',
    price: 680,
    isIllegal: true,
    description: 'Plaster-of-Paris & lead plates hidden under the wrist wraps. Bone-crushing thuds!',
    perkLabel: '+32% Power · +40% Guard Crush',
    riskLabel: 'Med-High heat (+28%) · +22% STA cost',
    accentColor: '#F59E0B',
    effects: {powerMul: 1.32, guardCrushMul: 1.4, staminaCostMul: 1.22, refSuspicionPerBout: 28},
  },
  {
    id: 'bungee_boots',
    category: 'cheat',
    name: 'Spring-Loaded Boots',
    shortTag: 'Cheat · Bounce',
    price: 720,
    isIllegal: true,
    description: 'Tiny coiled steel springs wedged in the heels give freakish slip snaps & counter speed.',
    perkLabel: '+18% Speed · +26% Dodge Window',
    riskLabel: 'Medium ref heat (+20%)',
    accentColor: '#A855F7',
    effects: {speedMul: 1.18, dodgeWindowBonus: 0.11, refSuspicionPerBout: 20},
  },
  {
    id: 'rigged_whistle',
    category: 'cheat',
    name: 'Decoy Corner Whistle',
    shortTag: 'Cheat · Trick',
    price: 490,
    isIllegal: true,
    description: 'Blow a fake ref whistle on charged hits to freeze your opponent into dropping his guard!',
    perkLabel: 'Charged blows can briefly freeze foe',
    riskLabel: 'High ref heat (+32%)',
    accentColor: '#FB7185',
    effects: {riggedWhistle: true, refSuspicionPerBout: 32},
  },
  {
    id: 'glove_spikes',
    category: 'cheat',
    name: 'Micro-Spiked Gloves',
    shortTag: 'Cheat · Brutal',
    price: 940,
    isIllegal: true,
    description: 'Razor-tiny brass studs along the knuckle line tear cuts that keep draining opponent HP!',
    perkLabel: '+24% Power · Bleed Cut DoT (HP/sec)',
    riskLabel: 'Very High ref heat (+38%)',
    accentColor: '#EF4444',
    effects: {powerMul: 1.24, bleedPerSec: 3.4, guardCrushMul: 1.18, refSuspicionPerBout: 38},
  },
];

export function getGearById(id: GearId): GearItem {
  return GEAR_CATALOG.find((g) => g.id === id) ?? GEAR_CATALOG[0];
}

export interface ComputedGearMods {
  powerMul: number;
  speedMul: number;
  staminaMaxBonus: number;
  staminaRegenMul: number;
  staminaCostMul: number;
  hpMaxBonus: number;
  guardMitigationMul: number;
  guardCrushMul: number;
  stunResistMul: number;
  bleedPerSec: number;
  glanceDodgeChance: number;
  dodgeWindowBonus: number;
  metalCup: boolean;
  smellingSalts: boolean;
  riggedWhistle: boolean;
  hasSpikes: boolean;
  hasWeights: boolean;
  hasSuperLube: boolean;
  refSuspicion: number; // 0..100
  activeCheatCount: number;
  apparelAccent: string;
}

export function computeBoxerGearModifiers(equipped?: EquippedGear | null): ComputedGearMods {
  const eq = equipped ?? DEFAULT_EQUIPPED_GEAR;
  const activeIds: GearId[] = [eq.gloves, eq.apparel, eq.protection, ...(eq.cheats ?? [])];
  const mods: ComputedGearMods = {
    powerMul: 1,
    speedMul: 1,
    staminaMaxBonus: 0,
    staminaRegenMul: 1,
    staminaCostMul: 1,
    hpMaxBonus: 0,
    guardMitigationMul: 1,
    guardCrushMul: 1,
    stunResistMul: 1,
    bleedPerSec: 0,
    glanceDodgeChance: 0,
    dodgeWindowBonus: 0,
    metalCup: false,
    smellingSalts: false,
    riggedWhistle: false,
    hasSpikes: eq.cheats?.includes('glove_spikes') ?? false,
    hasWeights: eq.cheats?.includes('glove_weights') ?? false,
    hasSuperLube: eq.cheats?.includes('super_lube') ?? false,
    refSuspicion: 0,
    activeCheatCount: eq.cheats?.length ?? 0,
    apparelAccent: getGearById(eq.apparel).accentColor,
  };

  for (const id of activeIds) {
    const item = getGearById(id);
    const fx = item.effects;
    if (fx.powerMul) mods.powerMul *= fx.powerMul;
    if (fx.speedMul) mods.speedMul *= fx.speedMul;
    if (fx.staminaMaxBonus) mods.staminaMaxBonus += fx.staminaMaxBonus;
    if (fx.staminaRegenMul) mods.staminaRegenMul *= fx.staminaRegenMul;
    if (fx.staminaCostMul) mods.staminaCostMul *= fx.staminaCostMul;
    if (fx.hpMaxBonus) mods.hpMaxBonus += fx.hpMaxBonus;
    if (fx.guardMitigationMul) mods.guardMitigationMul *= fx.guardMitigationMul;
    if (fx.guardCrushMul) mods.guardCrushMul *= fx.guardCrushMul;
    if (fx.stunResistMul) mods.stunResistMul *= fx.stunResistMul;
    if (fx.bleedPerSec) mods.bleedPerSec += fx.bleedPerSec;
    if (fx.glanceDodgeChance) mods.glanceDodgeChance = Math.min(0.45, mods.glanceDodgeChance + fx.glanceDodgeChance);
    if (fx.dodgeWindowBonus) mods.dodgeWindowBonus += fx.dodgeWindowBonus;
    if (fx.metalCup) mods.metalCup = true;
    if (fx.smellingSalts) mods.smellingSalts = true;
    if (fx.riggedWhistle) mods.riggedWhistle = true;
    if (fx.refSuspicionPerBout) mods.refSuspicion += fx.refSuspicionPerBout;
  }

  mods.refSuspicion = Math.min(100, mods.refSuspicion);
  return mods;
}

/** Official 20-second Round System scaled by bout stage level! */
export const ROUND_DURATION_SEC = 20;

export interface BoutRoundConfig {
  maxRounds: number;
  roundDurationSec: number;
  boutLabel: string;
}

export function getBoutRoundConfig(stageId: StageId): BoutRoundConfig {
  switch (stageId) {
    case 'block':
      return {maxRounds: 3, roundDurationSec: ROUND_DURATION_SEC, boutLabel: '3-Round Smoker'};
    case 'subsector':
      return {maxRounds: 3, roundDurationSec: ROUND_DURATION_SEC, boutLabel: '3-Round Club Bout'};
    case 'district':
      return {maxRounds: 4, roundDurationSec: ROUND_DURATION_SEC, boutLabel: '4-Round Eliminator'};
    case 'state':
      return {maxRounds: 5, roundDurationSec: ROUND_DURATION_SEC, boutLabel: '5-Round State Title'};
    case 'country':
      return {maxRounds: 6, roundDurationSec: ROUND_DURATION_SEC, boutLabel: '6-Round National'};
    case 'regional':
      return {maxRounds: 8, roundDurationSec: ROUND_DURATION_SEC, boutLabel: '8-Round Continental'};
    case 'world':
    default:
      return {maxRounds: 10, roundDurationSec: ROUND_DURATION_SEC, boutLabel: '10-Round World Title'};
  }
}

export function formatCash(amount: number): string {
  return `$${Math.max(0, Math.round(amount)).toLocaleString('en-US')}`;
}
