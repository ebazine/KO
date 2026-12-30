import type {AttackKind, Opponent} from './types';

export type FightStyleId =
  | 'brawler'
  | 'counter_boxer'
  | 'pressure_swarmer'
  | 'turtle_tank'
  | 'showboat_trickster'
  | 'sniper'
  | 'peek_a_boo'
  | 'southpaw_slick'
  | 'dirty_spoiler'
  | 'body_snatcher'
  | 'outboxer_jabber'
  | 'berserker_rush';

export type TellVisualKind =
  | 'eye_flash'
  | 'eyebrow_twitch'
  | 'shoulder_drop'
  | 'glove_cock'
  | 'foot_stomp'
  | 'head_dip'
  | 'neck_crack'
  | 'chest_inhale'
  | 'teeth_grin'
  | 'aura_flare'
  | 'hip_twist'
  | 'glove_clap';

export type TellSoundKind =
  | 'glint'
  | 'stomp'
  | 'inhale'
  | 'snap'
  | 'ding'
  | 'bass'
  | 'zip';

export interface TellProfile {
  visual: TellVisualKind;
  sound: TellSoundKind;
  label: string;
  cue: string;
  accentColor: string;
  leadMul: number; // < 1 triggers slightly earlier, > 1 slightly later/sharper
}

export interface FightStyleProfile {
  id: FightStyleId;
  label: string;
  shortTag: string;
  strategyTip: string;
  traitBadge: string;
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
  // Tighter boxing & unique style traits
  comboFollowupChance: number;
  maxComboChain: 1 | 2 | 3;
  comboDelayMul: number;
  lowBlowChance: number;
  adaptGuardMul: number;
  rageThresholdHp: number;
  rageSpeedMul: number;
  rageDamageMul: number;
  staminaRecoveryMul: number;
  counterSnapBonus: number; // seconds faster counter after a boss slip/block
  primaryTell: TellVisualKind;
  altTell: TellVisualKind;
  tellSound: TellSoundKind;
  tellLabel: string;
  tellCue: string;
  quirk: 'scar' | 'eyepatch' | 'chain' | 'warpaint' | 'taped_hands' | 'aura_ring';
}

export const FIGHT_STYLE_PROFILES: Record<FightStyleId, FightStyleProfile> = {
  brawler: {
    id: 'brawler',
    label: 'Iron Brawler',
    shortTag: 'Brawler',
    strategyTip: 'Heavy power and tough chin. Work body hooks to crack his gas tank.',
    traitBadge: 'Heavy 2-hit hooks · Iron chin',
    accentColor: '#DC2626',
    delayMul: 0.94,
    guardMul: 0.92,
    dodgeMul: 0.78,
    feintMul: 0.72,
    damageMul: 1.2,
    bodyVulnMul: 1.24,
    kdResistBonus: 1,
    guardDrainBonus: 1.2,
    tauntChance: 0.05,
    stunExtendBonus: 0,
    comboFollowupChance: 0.34,
    maxComboChain: 2,
    comboDelayMul: 0.78,
    lowBlowChance: 0.04,
    adaptGuardMul: 0.95,
    rageThresholdHp: 0.36,
    rageSpeedMul: 0.88,
    rageDamageMul: 1.16,
    staminaRecoveryMul: 1.0,
    counterSnapBonus: 0.04,
    primaryTell: 'eyebrow_twitch',
    altTell: 'hip_twist',
    tellSound: 'bass',
    tellLabel: 'Brow Twitch',
    tellCue: 'Watch his brow twitch & vein pop before bombs',
    quirk: 'scar',
  },
  counter_boxer: {
    id: 'counter_boxer',
    label: 'Slick Counter-Puncher',
    shortTag: 'Counter',
    strategyTip: 'Slips repeated punches and snaps back razor fast. Mix Head and Body.',
    traitBadge: 'Slip-counter snap · Adaptive guard',
    accentColor: '#38BDF8',
    delayMul: 0.98,
    guardMul: 1.04,
    dodgeMul: 1.56,
    feintMul: 1.25,
    damageMul: 1.08,
    bodyVulnMul: 1.08,
    kdResistBonus: 0,
    guardDrainBonus: 0.3,
    tauntChance: 0.06,
    stunExtendBonus: 0.14,
    comboFollowupChance: 0.3,
    maxComboChain: 2,
    comboDelayMul: 0.68,
    lowBlowChance: 0,
    adaptGuardMul: 1.38,
    rageThresholdHp: 0.25,
    rageSpeedMul: 0.92,
    rageDamageMul: 1.1,
    staminaRecoveryMul: 1.18,
    counterSnapBonus: 0.18,
    primaryTell: 'shoulder_drop',
    altTell: 'eye_flash',
    tellSound: 'zip',
    tellLabel: 'Shoulder Drop',
    tellCue: 'Lead shoulder dips with a sharp wind zip',
    quirk: 'taped_hands',
  },
  pressure_swarmer: {
    id: 'pressure_swarmer',
    label: 'Relentless Swarmer',
    shortTag: 'Swarmer',
    strategyTip: 'Nonstop 3-punch flurries that shred guard stamina. Slip sideways to punish!',
    traitBadge: '3-hit rush combos · High stamina drain',
    accentColor: '#F59E0B',
    delayMul: 0.72,
    guardMul: 0.88,
    dodgeMul: 0.98,
    feintMul: 0.95,
    damageMul: 0.95,
    bodyVulnMul: 1.16,
    kdResistBonus: 0,
    guardDrainBonus: 2.1,
    tauntChance: 0.03,
    stunExtendBonus: 0.08,
    comboFollowupChance: 0.56,
    maxComboChain: 3,
    comboDelayMul: 0.62,
    lowBlowChance: 0.05,
    adaptGuardMul: 1.08,
    rageThresholdHp: 0.4,
    rageSpeedMul: 0.84,
    rageDamageMul: 1.12,
    staminaRecoveryMul: 1.22,
    counterSnapBonus: 0.08,
    primaryTell: 'glove_clap',
    altTell: 'foot_stomp',
    tellSound: 'snap',
    tellLabel: 'Glove Clap',
    tellCue: 'Taps gloves with sparks before rushing in',
    quirk: 'warpaint',
  },
  turtle_tank: {
    id: 'turtle_tank',
    label: 'Shell Defender',
    shortTag: 'Turtle',
    strategyTip: 'Locks down Head or Body tightly. Alternate zones or shatter with a Charged blow.',
    traitBadge: 'Tight adapting shell · Hard to stun',
    accentColor: '#64748B',
    delayMul: 1.02,
    guardMul: 1.5,
    dodgeMul: 0.76,
    feintMul: 0.84,
    damageMul: 1.1,
    bodyVulnMul: 1.28,
    kdResistBonus: 1,
    guardDrainBonus: 0.4,
    tauntChance: 0.02,
    stunExtendBonus: 0.18,
    comboFollowupChance: 0.24,
    maxComboChain: 2,
    comboDelayMul: 0.8,
    lowBlowChance: 0,
    adaptGuardMul: 1.48,
    rageThresholdHp: 0.3,
    rageSpeedMul: 0.9,
    rageDamageMul: 1.18,
    staminaRecoveryMul: 1.1,
    counterSnapBonus: 0.05,
    primaryTell: 'foot_stomp',
    altTell: 'chest_inhale',
    tellSound: 'stomp',
    tellLabel: 'Boot Stomp',
    tellCue: 'Plants front boot with a dust ring before firing',
    quirk: 'chain',
  },
  showboat_trickster: {
    id: 'showboat_trickster',
    label: 'Wild Trickster',
    shortTag: 'Trickster',
    strategyTip: 'Heavy feints and flashy grins. Ignore fake twitches and wait for the real flash.',
    traitBadge: 'Heavy feints · Sudden taunts',
    accentColor: '#A855F7',
    delayMul: 0.85,
    guardMul: 0.84,
    dodgeMul: 1.32,
    feintMul: 1.82,
    damageMul: 1.0,
    bodyVulnMul: 1.12,
    kdResistBonus: 0,
    guardDrainBonus: 0.2,
    tauntChance: 0.2,
    stunExtendBonus: 0.24,
    comboFollowupChance: 0.4,
    maxComboChain: 2,
    comboDelayMul: 0.66,
    lowBlowChance: 0.1,
    adaptGuardMul: 1.12,
    rageThresholdHp: 0.32,
    rageSpeedMul: 0.87,
    rageDamageMul: 1.12,
    staminaRecoveryMul: 1.15,
    counterSnapBonus: 0.15,
    primaryTell: 'teeth_grin',
    altTell: 'neck_crack',
    tellSound: 'ding',
    tellLabel: 'Gold Grin',
    tellCue: 'Flashy tooth gleam chimes right before the real swing',
    quirk: 'eyepatch',
  },
  sniper: {
    id: 'sniper',
    label: 'One-Shot Sniper',
    shortTag: 'Sniper',
    strategyTip: 'Patient stalker with lethal bombs. One clean slip earns a huge counter window.',
    traitBadge: 'Lethal windup bombs · Precision read',
    accentColor: '#EA580C',
    delayMul: 1.12,
    guardMul: 1.1,
    dodgeMul: 1.12,
    feintMul: 1.2,
    damageMul: 1.32,
    bodyVulnMul: 1.06,
    kdResistBonus: 0,
    guardDrainBonus: 1.4,
    tauntChance: 0.05,
    stunExtendBonus: 0.42,
    comboFollowupChance: 0.2,
    maxComboChain: 2,
    comboDelayMul: 0.84,
    lowBlowChance: 0,
    adaptGuardMul: 1.18,
    rageThresholdHp: 0.28,
    rageSpeedMul: 0.85,
    rageDamageMul: 1.24,
    staminaRecoveryMul: 1.16,
    counterSnapBonus: 0.12,
    primaryTell: 'eye_flash',
    altTell: 'aura_flare',
    tellSound: 'glint',
    tellLabel: 'Razor Glint',
    tellCue: 'Eye locks on with a razor star-glint before firing',
    quirk: 'aura_ring',
  },
  peek_a_boo: {
    id: 'peek_a_boo',
    label: 'Peek-a-Boo Bobber',
    shortTag: 'Peek-a-Boo',
    strategyTip: 'Tight bobbing shell that explodes upward into vicious double hooks. Watch the dip!',
    traitBadge: 'Weaving head-dip · Exploding hooks',
    accentColor: '#10B981',
    delayMul: 0.8,
    guardMul: 1.28,
    dodgeMul: 1.42,
    feintMul: 1.15,
    damageMul: 1.14,
    bodyVulnMul: 1.1,
    kdResistBonus: 0,
    guardDrainBonus: 1.0,
    tauntChance: 0.02,
    stunExtendBonus: 0.12,
    comboFollowupChance: 0.5,
    maxComboChain: 3,
    comboDelayMul: 0.64,
    lowBlowChance: 0,
    adaptGuardMul: 1.25,
    rageThresholdHp: 0.35,
    rageSpeedMul: 0.86,
    rageDamageMul: 1.16,
    staminaRecoveryMul: 1.18,
    counterSnapBonus: 0.14,
    primaryTell: 'head_dip',
    altTell: 'hip_twist',
    tellSound: 'zip',
    tellLabel: 'Deep Head Dip',
    tellCue: 'Crouches deep with a white slip-sheen before springing',
    quirk: 'taped_hands',
  },
  southpaw_slick: {
    id: 'southpaw_slick',
    label: 'Southpaw Mirage',
    shortTag: 'Southpaw',
    strategyTip: 'Mirrored lead rhythm and nasty check hooks. Don’t lean blindly the same side!',
    traitBadge: 'Reversed tempo · Sharp check hooks',
    accentColor: '#06B6D4',
    delayMul: 0.92,
    guardMul: 1.08,
    dodgeMul: 1.38,
    feintMul: 1.45,
    damageMul: 1.12,
    bodyVulnMul: 1.14,
    kdResistBonus: 0,
    guardDrainBonus: 0.6,
    tauntChance: 0.07,
    stunExtendBonus: 0.16,
    comboFollowupChance: 0.42,
    maxComboChain: 2,
    comboDelayMul: 0.66,
    lowBlowChance: 0,
    adaptGuardMul: 1.32,
    rageThresholdHp: 0.28,
    rageSpeedMul: 0.89,
    rageDamageMul: 1.14,
    staminaRecoveryMul: 1.2,
    counterSnapBonus: 0.16,
    primaryTell: 'neck_crack',
    altTell: 'shoulder_drop',
    tellSound: 'snap',
    tellLabel: 'Neck Tilt',
    tellCue: 'Snaps neck aside with electric sparks before a cross',
    quirk: 'scar',
  },
  dirty_spoiler: {
    id: 'dirty_spoiler',
    label: 'Dirty Spoiler',
    shortTag: 'Dirty',
    strategyTip: 'Sneaky cheap shots and feint-heavy traps! A Metal Groin Cup turns his low blows against him.',
    traitBadge: 'Sneaky low blows · Foul traps',
    accentColor: '#84CC16',
    delayMul: 0.88,
    guardMul: 1.06,
    dodgeMul: 1.14,
    feintMul: 1.55,
    damageMul: 1.08,
    bodyVulnMul: 1.22,
    kdResistBonus: 0,
    guardDrainBonus: 1.5,
    tauntChance: 0.14,
    stunExtendBonus: 0.2,
    comboFollowupChance: 0.36,
    maxComboChain: 2,
    comboDelayMul: 0.72,
    lowBlowChance: 0.26,
    adaptGuardMul: 1.18,
    rageThresholdHp: 0.42,
    rageSpeedMul: 0.86,
    rageDamageMul: 1.16,
    staminaRecoveryMul: 1.06,
    counterSnapBonus: 0.1,
    primaryTell: 'teeth_grin',
    altTell: 'eyebrow_twitch',
    tellSound: 'ding',
    tellLabel: 'Sneaky Grin',
    tellCue: 'Smirks with a cheeky glint right before a foul shot',
    quirk: 'eyepatch',
  },
  body_snatcher: {
    id: 'body_snatcher',
    label: 'Liver Hunter',
    shortTag: 'Body Snatcher',
    strategyTip: 'Hunts your ribs to gas you out fast! Protect your stamina and roll under hooks.',
    traitBadge: 'Brutal stamina shred · Feint high, rip low',
    accentColor: '#0284C7',
    delayMul: 0.86,
    guardMul: 1.02,
    dodgeMul: 1.1,
    feintMul: 1.28,
    damageMul: 1.08,
    bodyVulnMul: 1.12,
    kdResistBonus: 0,
    guardDrainBonus: 2.3,
    tauntChance: 0.04,
    stunExtendBonus: 0.14,
    comboFollowupChance: 0.44,
    maxComboChain: 3,
    comboDelayMul: 0.68,
    lowBlowChance: 0.12,
    adaptGuardMul: 1.2,
    rageThresholdHp: 0.34,
    rageSpeedMul: 0.87,
    rageDamageMul: 1.15,
    staminaRecoveryMul: 1.16,
    counterSnapBonus: 0.09,
    primaryTell: 'chest_inhale',
    altTell: 'hip_twist',
    tellSound: 'inhale',
    tellLabel: 'Deep Inhale',
    tellCue: 'Puffs chest with white steam before ripping the ribs',
    quirk: 'warpaint',
  },
  outboxer_jabber: {
    id: 'outboxer_jabber',
    label: 'Point Outboxer',
    shortTag: 'Outboxer',
    strategyTip: 'Rhythmic double-jabs, fast slips, and smart cardio. Corner him with Charged blows!',
    traitBadge: 'High volume jabs · Smart ring control',
    accentColor: '#6366F1',
    delayMul: 0.78,
    guardMul: 1.18,
    dodgeMul: 1.48,
    feintMul: 1.32,
    damageMul: 0.96,
    bodyVulnMul: 1.16,
    kdResistBonus: 0,
    guardDrainBonus: 0.8,
    tauntChance: 0.05,
    stunExtendBonus: 0.12,
    comboFollowupChance: 0.52,
    maxComboChain: 3,
    comboDelayMul: 0.6,
    lowBlowChance: 0,
    adaptGuardMul: 1.35,
    rageThresholdHp: 0.25,
    rageSpeedMul: 0.9,
    rageDamageMul: 1.12,
    staminaRecoveryMul: 1.32,
    counterSnapBonus: 0.14,
    primaryTell: 'glove_cock',
    altTell: 'glove_clap',
    tellSound: 'snap',
    tellLabel: 'Glove Flash',
    tellCue: 'Gold ring pulse pops on the active glove before snapping',
    quirk: 'chain',
  },
  berserker_rush: {
    id: 'berserker_rush',
    label: 'Berserker Slugger',
    shortTag: 'Berserker',
    strategyTip: 'Gets FASTER and deadlier below 45% HP! Save a Star Uppercut to stop his rage.',
    traitBadge: 'Rage mode <45% HP · Guard-crushing flurries',
    accentColor: '#B91C1C',
    delayMul: 0.84,
    guardMul: 0.86,
    dodgeMul: 0.82,
    feintMul: 0.88,
    damageMul: 1.24,
    bodyVulnMul: 1.2,
    kdResistBonus: 1,
    guardDrainBonus: 2.0,
    tauntChance: 0.08,
    stunExtendBonus: 0.06,
    comboFollowupChance: 0.48,
    maxComboChain: 3,
    comboDelayMul: 0.62,
    lowBlowChance: 0.06,
    adaptGuardMul: 0.98,
    rageThresholdHp: 0.45,
    rageSpeedMul: 0.78,
    rageDamageMul: 1.26,
    staminaRecoveryMul: 1.08,
    counterSnapBonus: 0.08,
    primaryTell: 'aura_flare',
    altTell: 'eyebrow_twitch',
    tellSound: 'bass',
    tellLabel: 'Rage Flare',
    tellCue: 'Crimson heat pillar erupts behind his shoulders',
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
  'peek_a_boo',
  'southpaw_slick',
  'dirty_spoiler',
  'body_snatcher',
  'outboxer_jabber',
  'berserker_rush',
];

const ALL_TELL_VISUALS: TellVisualKind[] = [
  'eye_flash',
  'eyebrow_twitch',
  'shoulder_drop',
  'glove_cock',
  'foot_stomp',
  'head_dip',
  'neck_crack',
  'chest_inhale',
  'teeth_grin',
  'aura_flare',
  'hip_twist',
  'glove_clap',
];

const TELL_METADATA: Record<TellVisualKind, {label: string; cue: string; sound: TellSoundKind}> = {
  eye_flash: {
    label: 'Razor Eye Glint',
    cue: 'Sharp star glint flashes in his eye',
    sound: 'glint',
  },
  eyebrow_twitch: {
    label: 'Brow Twitch',
    cue: 'Anger vein pops & brow twitches sharp',
    sound: 'bass',
  },
  shoulder_drop: {
    label: 'Shoulder Drop',
    cue: 'Lead shoulder dips with a wind swirl',
    sound: 'zip',
  },
  glove_cock: {
    label: 'Glove Flash',
    cue: 'Gold ring pulses around the loaded glove',
    sound: 'snap',
  },
  foot_stomp: {
    label: 'Boot Stomp',
    cue: 'Heavy dust ring slams beneath his boot',
    sound: 'stomp',
  },
  head_dip: {
    label: 'Deep Head Dip',
    cue: 'Bob-and-weave crouch flashes white chevron',
    sound: 'zip',
  },
  neck_crack: {
    label: 'Neck Tilt',
    cue: 'Head cocks back with electric sparks',
    sound: 'snap',
  },
  chest_inhale: {
    label: 'Deep Inhale',
    cue: 'Chest swells with steaming breath jets',
    sound: 'inhale',
  },
  teeth_grin: {
    label: 'Gold Grin',
    cue: 'Bright tooth sparkle flashes before swinging',
    sound: 'ding',
  },
  aura_flare: {
    label: 'Aura Pillar',
    cue: 'Vertical heat flare erupts behind shoulders',
    sound: 'bass',
  },
  hip_twist: {
    label: 'Hip Torque',
    cue: 'Belt-buckle arcs bright before a whip hook',
    sound: 'stomp',
  },
  glove_clap: {
    label: 'Glove Clap',
    cue: 'Sparks pop off his cuffs before a flurry',
    sound: 'snap',
  },
};

export function getOpponentFightStyle(opponent: Opponent): FightStyleProfile {
  const h = hashString(opponent.id);
  let id: FightStyleId;
  if (opponent.guardChance >= 0.45 && h % 2 === 0) id = 'turtle_tank';
  else if (opponent.guardChance >= 0.42 && h % 3 === 0) id = 'peek_a_boo';
  else if (opponent.build === 'titan' && h % 3 === 0) id = 'berserker_rush';
  else if (opponent.build === 'titan' && h % 3 === 1) id = 'brawler';
  else if (opponent.attackDelayMax <= 1050 && h % 3 === 0) id = 'pressure_swarmer';
  else if (opponent.attackDelayMax <= 1050 && h % 3 === 1) id = 'outboxer_jabber';
  else if ((opponent.circuit === 'block' || opponent.circuit === 'subsector') && h % 4 === 1)
    id = 'dirty_spoiler';
  else if ((opponent.circuit === 'regional' || opponent.circuit === 'world') && opponent.difficulty >= 4 && h % 3 === 2)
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

  // Give each individual opponent a unique signature tell twist seeded by id + name
  const sigVisual =
    h % 5 === 0
      ? base.primaryTell
      : h % 5 === 1
        ? base.altTell
        : ALL_TELL_VISUALS[(h >> 2) % ALL_TELL_VISUALS.length];
  const meta = TELL_METADATA[sigVisual];

  return {
    ...base,
    primaryTell: sigVisual,
    tellSound: h % 2 === 0 ? base.tellSound : meta.sound,
    tellLabel: meta.label,
    tellCue: meta.cue,
    quirk: quirks[(h >> 3) % quirks.length],
  };
}

export function getOpponentTellProfile(
  opponent: Opponent,
  attackKind: AttackKind | null,
  style?: FightStyleProfile,
  isDirtyLowBlow = false,
): TellProfile {
  const st = style ?? getOpponentFightStyle(opponent);
  const h = hashString(`${opponent.id}:${attackKind ?? 'default'}`);

  let visual: TellVisualKind;
  if (isDirtyLowBlow) {
    visual = 'teeth_grin';
  } else if (attackKind === 'body_sweep') {
    visual = h % 2 === 0 ? 'chest_inhale' : 'hip_twist';
  } else if (attackKind === 'overhead') {
    visual = h % 2 === 0 ? 'aura_flare' : 'foot_stomp';
  } else if (attackKind === 'uppercut') {
    visual = h % 2 === 0 ? 'head_dip' : 'eyebrow_twitch';
  } else if (attackKind === 'double_jab') {
    visual = h % 2 === 0 ? 'glove_clap' : 'glove_cock';
  } else {
    visual = h % 3 === 0 ? st.altTell : st.primaryTell;
  }

  const meta = TELL_METADATA[visual];
  const accentColor = isDirtyLowBlow
    ? '#84CC16'
    : visual === 'aura_flare' || visual === 'eyebrow_twitch'
      ? '#EF4444'
      : visual === 'chest_inhale' || visual === 'shoulder_drop'
        ? '#38BDF8'
        : visual === 'teeth_grin' || visual === 'glove_cock'
          ? '#FDE047'
          : visual === 'foot_stomp' || visual === 'hip_twist'
            ? '#F59E0B'
            : st.accentColor;

  return {
    visual,
    sound: isDirtyLowBlow ? 'ding' : meta.sound,
    label: isDirtyLowBlow ? 'Sneaky Low-Blow Grin' : meta.label,
    cue: isDirtyLowBlow ? 'Cheeky smirk before aiming below the belt!' : meta.cue,
    accentColor,
    leadMul: isDirtyLowBlow ? 0.94 : visual === 'eye_flash' ? 1.0 : visual === 'foot_stomp' ? 0.92 : 0.96,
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

