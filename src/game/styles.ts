import type {Opponent} from './types';

export type FightStyleId =
  | 'brawler'
  | 'counter_boxer'
  | 'pressure_swarmer'
  | 'turtle_tank'
  | 'showboat_trickster'
  | 'sniper';

export interface FightStyleProfile {
  id: FightStyleId;
  label: string;
  strategyTip: string;
  accentColor: string;
  delayMul: number;
  guardMul: number;
  dodgeMul: number;
  feintMul: number;
  damageMul: number;
  bodyVulnMul: number;
  kdResistBonus: number;
  guardDrainBonus: number;
  tauntChance: number;
  stunExtendBonus: number;
  quirk: 'scar' | 'eyepatch' | 'chain' | 'warpaint' | 'taped_hands' | 'aura_ring';
}

export const FIGHT_STYLE_PROFILES: Record<FightStyleId, FightStyleProfile> = {
  brawler: {
    id: 'brawler',
    label: 'Iron Brawler',
    strategyTip: 'Heavy power and tough chin. Work body hooks to drain his rally.',
    accentColor: '#DC2626',
    delayMul: 0.98,
    guardMul: 0.88,
    dodgeMul: 0.72,
    feintMul: 0.65,
    damageMul: 1.18,
    bodyVulnMul: 1.25,
    kdResistBonus: 1,
    guardDrainBonus: 1,
    tauntChance: 0.05,
    stunExtendBonus: 0,
    quirk: 'scar',
  },
  counter_boxer: {
    id: 'counter_boxer',
    label: 'Slick Counter-Puncher',
    strategyTip: 'Slips repeated punches and snaps back fast. Mix Head and Body combos.',
    accentColor: '#38BDF8',
    delayMul: 1.06,
    guardMul: 0.95,
    dodgeMul: 1.48,
    feintMul: 1.2,
    damageMul: 1.04,
    bodyVulnMul: 1.08,
    kdResistBonus: 0,
    guardDrainBonus: 0,
    tauntChance: 0.08,
    stunExtendBonus: 0.15,
    quirk: 'taped_hands',
  },
  pressure_swarmer: {
    id: 'pressure_swarmer',
    label: 'Relentless Swarmer',
    strategyTip: 'Nonstop pace that drains your guard stamina. Slip sideways to counter!',
    accentColor: '#F59E0B',
    delayMul: 0.74,
    guardMul: 0.82,
    dodgeMul: 0.95,
    feintMul: 0.9,
    damageMul: 0.92,
    bodyVulnMul: 1.15,
    kdResistBonus: 0,
    guardDrainBonus: 2,
    tauntChance: 0.04,
    stunExtendBonus: 0.1,
    quirk: 'warpaint',
  },
  turtle_tank: {
    id: 'turtle_tank',
    label: 'Shell Defender',
    strategyTip: 'Locks down Head or Body tightly. Alternate zones or break guard with Star Uppercut.',
    accentColor: '#64748B',
    delayMul: 1.08,
    guardMul: 1.45,
    dodgeMul: 0.7,
    feintMul: 0.8,
    damageMul: 1.05,
    bodyVulnMul: 1.3,
    kdResistBonus: 1,
    guardDrainBonus: 0,
    tauntChance: 0.02,
    stunExtendBonus: 0.2,
    quirk: 'chain',
  },
  showboat_trickster: {
    id: 'showboat_trickster',
    label: 'Wild Trickster',
    strategyTip: 'Heavy feints and flashy taunts. Hold your swing for the real glint or punish taunts.',
    accentColor: '#A855F7',
    delayMul: 0.88,
    guardMul: 0.8,
    dodgeMul: 1.24,
    feintMul: 1.75,
    damageMul: 0.96,
    bodyVulnMul: 1.1,
    kdResistBonus: 0,
    guardDrainBonus: 0,
    tauntChance: 0.24,
    stunExtendBonus: 0.25,
    quirk: 'eyepatch',
  },
  sniper: {
    id: 'sniper',
    label: 'One-Shot Sniper',
    strategyTip: 'Patient stalker with lethal bombs. Slip clean to earn a massive stun window.',
    accentColor: '#EA580C',
    delayMul: 1.22,
    guardMul: 1.02,
    dodgeMul: 1.05,
    feintMul: 1.15,
    damageMul: 1.28,
    bodyVulnMul: 1.05,
    kdResistBonus: 0,
    guardDrainBonus: 1,
    tauntChance: 0.06,
    stunExtendBonus: 0.45,
    quirk: 'aura_ring',
  },
};

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const STYLE_KEYS: FightStyleId[] = [
  'brawler',
  'counter_boxer',
  'pressure_swarmer',
  'turtle_tank',
  'showboat_trickster',
  'sniper',
];

export function getOpponentFightStyle(opponent: Opponent): FightStyleProfile {
  const h = hashString(opponent.id);
  let id: FightStyleId;
  if (opponent.guardChance >= 0.44) id = 'turtle_tank';
  else if (opponent.build === 'titan' && h % 2 === 0) id = 'brawler';
  else if (opponent.attackDelayMax <= 1050 && h % 3 !== 0) id = 'pressure_swarmer';
  else if ((opponent.circuit === 'block' || opponent.circuit === 'subsector') && h % 3 === 1)
    id = 'brawler';
  else if ((opponent.circuit === 'regional' || opponent.circuit === 'world') && opponent.difficulty >= 4 && h % 2 === 1)
    id = 'sniper';
  else id = STYLE_KEYS[h % STYLE_KEYS.length];

  const base = FIGHT_STYLE_PROFILES[id];
  const quirks: FightStyleProfile['quirk'][] = [
    'scar',
    'eyepatch',
    'chain',
    'warpaint',
    'taped_hands',
    'aura_ring',
  ];
  return {
    ...base,
    quirk: quirks[(h >> 3) % quirks.length],
  };
}

export interface OpponentAppearance {
  headShape: 'square' | 'jaw' | 'round' | 'tall' | 'alien_wide' | 'masked';
  hairStyle:
    | 'mohawk'
    | 'dreads'
    | 'spiky_anime'
    | 'slick_back'
    | 'afro_crown'
    | 'wild_mane'
    | 'topknot'
    | 'flat_top'
    | 'bald_shine';
  eyeStyle:
    | 'narrow_slit'
    | 'glow_red'
    | 'cyber_lens'
    | 'fierce_gold'
    | 'shifty'
    | 'cyclops_band'
    | 'normal_sharp';
  faceMark:
    | 'cross_scar'
    | 'eyepatch'
    | 'tribal_paint'
    | 'stitch_cheek'
    | 'nose_bandage'
    | 'gold_tooth'
    | 'barcode_temple'
    | 'cracks_jaw'
    | 'tear_tattoo'
    | 'iron_jaw'
    | 'clean';
  facialHair: 'none' | 'goatee' | 'sideburns' | 'stubble' | 'handlebar';
  outfitStyle:
    | 'vest_harness'
    | 'pinstripe_suit'
    | 'ribbed_armor'
    | 'bare_chest_tats'
    | 'martial_gi'
    | 'bomber_collar'
    | 'neon_tech'
    | 'royal_sash'
    | 'suspender_brawler';
  shoulderGear:
    | 'spike_pads'
    | 'fur_collar'
    | 'heavy_plates'
    | 'taped_wraps'
    | 'bandolier'
    | 'none';
  beltStyle: 'champ_plate' | 'skull_buckle' | 'hazard_stripe' | 'rope_sash' | 'glow_core';
  gloveStyle: 'spiked' | 'taped_wraps' | 'neon_trim' | 'metal_knuckles' | 'flame_cuff' | 'classic_ink';
  hasEarring: boolean;
  hasNoseRing: boolean;
  hasGlowVeins: boolean;
  skinHighlightFactor: number;
  maskColor: string;
}

function mixHash(seed: number, salt: number): number {
  let x = (seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

function pick<T>(arr: readonly T[], hash: number): T {
  return arr[hash % arr.length];
}

export function getOpponentAppearance(opponent: Opponent): OpponentAppearance {
  const base = hashString(`${opponent.id}:${opponent.name}`);
  const h1 = mixHash(base, 1);
  const h2 = mixHash(base, 2);
  const h3 = mixHash(base, 3);
  const h4 = mixHash(base, 4);
  const h5 = mixHash(base, 5);
  const h6 = mixHash(base, 6);
  const h7 = mixHash(base, 7);
  const h8 = mixHash(base, 8);
  const h9 = mixHash(base, 9);
  const h10 = mixHash(base, 10);

  const headShapes: OpponentAppearance['headShape'][] = [
    'square',
    'jaw',
    'round',
    'tall',
    'alien_wide',
    'masked',
  ];
  const hairStyles: OpponentAppearance['hairStyle'][] = [
    'mohawk',
    'dreads',
    'spiky_anime',
    'slick_back',
    'afro_crown',
    'wild_mane',
    'topknot',
    'flat_top',
    'bald_shine',
  ];
  const eyeStyles: OpponentAppearance['eyeStyle'][] = [
    'narrow_slit',
    'glow_red',
    'cyber_lens',
    'fierce_gold',
    'shifty',
    'cyclops_band',
    'normal_sharp',
  ];
  const faceMarks: OpponentAppearance['faceMark'][] = [
    'cross_scar',
    'eyepatch',
    'tribal_paint',
    'stitch_cheek',
    'nose_bandage',
    'gold_tooth',
    'barcode_temple',
    'cracks_jaw',
    'tear_tattoo',
    'iron_jaw',
    'clean',
  ];
  const facialHairs: OpponentAppearance['facialHair'][] = [
    'none',
    'goatee',
    'sideburns',
    'stubble',
    'handlebar',
  ];
  const outfitStyles: OpponentAppearance['outfitStyle'][] = [
    'vest_harness',
    'pinstripe_suit',
    'ribbed_armor',
    'bare_chest_tats',
    'martial_gi',
    'bomber_collar',
    'neon_tech',
    'royal_sash',
    'suspender_brawler',
  ];
  const shoulderGears: OpponentAppearance['shoulderGear'][] = [
    'spike_pads',
    'fur_collar',
    'heavy_plates',
    'taped_wraps',
    'bandolier',
    'none',
  ];
  const beltStyles: OpponentAppearance['beltStyle'][] = [
    'champ_plate',
    'skull_buckle',
    'hazard_stripe',
    'rope_sash',
    'glow_core',
  ];
  const gloveStyles: OpponentAppearance['gloveStyle'][] = [
    'spiked',
    'taped_wraps',
    'neon_trim',
    'metal_knuckles',
    'flame_cuff',
    'classic_ink',
  ];

  // Bias certain styles to journey stage prestige while keeping broad variety across all 42 fighters
  const outfit =
    opponent.circuit === 'world' && h6 % 3 === 0
      ? 'royal_sash'
      : (opponent.circuit === 'country' || opponent.circuit === 'regional') && h6 % 4 === 0
        ? 'vest_harness'
        : pick(outfitStyles, h6);

  const eyeStyle =
    opponent.circuit === 'world' && h3 % 4 === 0
      ? 'glow_red'
      : opponent.difficulty >= 4 && h3 % 3 === 0
        ? 'fierce_gold'
        : pick(eyeStyles, h3);

  const headShape =
    opponent.build === 'titan' && h1 % 2 === 0
      ? 'jaw'
      : opponent.build === 'lean' && h1 % 3 === 0
        ? 'tall'
        : pick(headShapes, h1);

  const maskColors = ['#18181B', '#7F1D1D', '#1E3A8A', '#365314', '#581C87', opponent.suitColor];

  return {
    headShape,
    hairStyle: pick(hairStyles, h2),
    eyeStyle,
    faceMark: pick(faceMarks, h4),
    facialHair: opponent.hasBeard || opponent.hasMustache ? 'none' : pick(facialHairs, h5),
    outfitStyle: outfit,
    shoulderGear: opponent.hasMedals ? 'none' : pick(shoulderGears, h7),
    beltStyle: pick(beltStyles, h8),
    gloveStyle: pick(gloveStyles, h9),
    hasEarring: (h10 & 1) === 1,
    hasNoseRing: (h10 & 6) === 2,
    hasGlowVeins: opponent.difficulty >= 4 && (h10 & 24) === 8,
    skinHighlightFactor: 1.08 + ((h10 >>> 5) % 4) * 0.05,
    maskColor: pick(maskColors, mixHash(base, 11)),
  };
}

