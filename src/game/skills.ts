export type SkillBranchId = 'offense' | 'hooks' | 'defense';

export type SkillId =
  | 'jab'
  | 'cross'
  | 'uppercut'
  | 'left_hook'
  | 'right_hook'
  | 'power_charge'
  | 'slip_weave'
  | 'parry_guard'
  | 'combo_flow'
  | 'corner_grit';

export type BoxerSkills = Record<SkillId, number>;

export const MAX_SKILL_RANK = 5;

export const DEFAULT_BOXER_SKILLS: BoxerSkills = {
  jab: 0,
  cross: 0,
  uppercut: 0,
  left_hook: 0,
  right_hook: 0,
  power_charge: 0,
  slip_weave: 0,
  parry_guard: 0,
  combo_flow: 0,
  corner_grit: 0,
};

export interface SkillPrerequisite {
  /** Any one of these skills reaching minRank unlocks this skill. */
  anyOf: SkillId[];
  minRank: number;
  label: string;
}

export interface SkillDefinition {
  id: SkillId;
  branch: SkillBranchId;
  name: string;
  moveTag: string;
  inputHint: string;
  summary: string;
  perRankLine: (rank: number) => string;
  milestone3Name: string;
  milestone3Desc: string;
  milestone5Name: string;
  milestone5Desc: string;
  prereq?: SkillPrerequisite;
}

export const SKILL_BRANCHES: {id: SkillBranchId; label: string; description: string}[] = [
  {
    id: 'offense',
    label: 'Head & Uppercut',
    description: 'Master crisp left jabs, corkscrew right crosses, and devastating Star Uppercuts.',
  },
  {
    id: 'hooks',
    label: 'Hooks & Charge',
    description: 'Rip liver-crushing left hooks, guard-shattering right hooks, and faster power charges.',
  },
  {
    id: 'defense',
    label: 'Defense & Grit',
    description: 'Sharpen slips, parries, combo flow rhythm, and championship knockdown recovery.',
  },
];

export const SKILL_DEFINITIONS: SkillDefinition[] = [
  {
    id: 'jab',
    branch: 'offense',
    name: 'Left Jab Mastery',
    moveTag: 'Head Left',
    inputHint: 'Q / U',
    summary: 'Sharpen your lead jab into a crisp range-finder that probes high guards with low stamina cost.',
    perRankLine: (r) =>
      r === 0
        ? '+4% dmg · +3% speed · -5% stamina per rank'
        : `+${r * 4}% Jab DMG · +${r * 3}% Speed · -${r * 5}% Stamina`,
    milestone3Name: 'Flicker Rhythm',
    milestone3Desc: 'Jabs extend active combo timer by +0.20s and add +10% guard pressure.',
    milestone5Name: 'Phantom Flicker',
    milestone5Desc: 'Clean unblocked Jabs refund +0.20 stamina and have an 8% chance to disrupt open stance.',
  },
  {
    id: 'cross',
    branch: 'offense',
    name: 'Right Cross Mastery',
    moveTag: 'Head Right',
    inputHint: 'E / I',
    summary: 'Crisp rear-hand straight built to punish clean openings and chain off a probing jab.',
    perRankLine: (r) =>
      r === 0
        ? '+4% dmg · +3% charge speed · +4% counter bonus per rank'
        : `+${r * 4}% Cross DMG · +${r * 3}% Charge · +${r * 4}% Counter`,
    milestone3Name: 'Laser Straight',
    milestone3Desc: 'Charged Right Cross pierces tight high guards for 20% bleed-through damage.',
    milestone5Name: 'Corkscrew Cross',
    milestone5Desc: 'Right Cross thrown right after a Jab or Clean Slip deals +12% bonus damage.',
  },
  {
    id: 'uppercut',
    branch: 'offense',
    name: 'Uppercut Mastery',
    moveTag: 'Star Uppercut',
    inputHint: 'Space / Enter',
    summary: 'Refine your rising Star Uppercut for tighter super-charge coils and sharper KO timing.',
    perRankLine: (r) =>
      r === 0
        ? '+5% dmg · +4% super charge speed · -5% stamina per rank'
        : `+${r * 5}% Uppercut DMG · +${r * 4}% Charge · -${r * 5}% Stamina`,
    milestone3Name: 'Rising Bolt',
    milestone3Desc: 'Raises Uppercut KO execution threshold by +3% opponent max HP.',
    milestone5Name: 'Dragon Uppercut',
    milestone5Desc: 'Charged Star Uppercut refunds 1 Star on a 3+ hit combo finisher (once per round).',
    prereq: {
      anyOf: ['jab', 'cross'],
      minRank: 1,
      label: 'Requires Left Jab or Right Cross Lv 1',
    },
  },
  {
    id: 'left_hook',
    branch: 'hooks',
    name: 'Left Hook Mastery',
    moveTag: 'Body Left',
    inputHint: 'Z / J',
    summary: 'Body-digging liver hook that drains rival wind and punishes high-guard fighters.',
    perRankLine: (r) =>
      r === 0
        ? '+4% dmg · +6% rival stamina drain · +5% guard crush per rank'
        : `+${r * 4}% L-Hook DMG · +${r * 6}% Wind Drain · +${r * 5}% Guard Crush`,
    milestone3Name: 'Liver Ripper',
    milestone3Desc: 'Left Hook deals +10% bonus damage against fatigued or stunned opponents.',
    milestone5Name: 'Gazelle Left Hook',
    milestone5Desc: 'Left Hook fired immediately after an evaded Duck or Slip gains +14% damage and speed.',
  },
  {
    id: 'right_hook',
    branch: 'hooks',
    name: 'Right Hook Mastery',
    moveTag: 'Body Right',
    inputHint: 'X / K',
    summary: 'Heavy looping hook engineered to crack tight shells and reward patient charged setups.',
    perRankLine: (r) =>
      r === 0
        ? '+5% dmg · +5% charge bonus · +6% guard crush per rank'
        : `+${r * 5}% R-Hook DMG · +${r * 5}% Charge PWR · +${r * 6}% Guard Crush`,
    milestone3Name: 'Haymaker Torque',
    milestone3Desc: 'Tier 1 Charged Right Hook adds +20% guard crush pressure against tight blocks.',
    milestone5Name: 'Overhand Crusher',
    milestone5Desc: 'MAX-Charged Right Hook gains +14% damage and +0.25s longer guard-break stun.',
  },
  {
    id: 'power_charge',
    branch: 'hooks',
    name: 'Charge Discipline',
    moveTag: 'Hold-to-Charge',
    inputHint: 'Hold Punch',
    summary: 'Improve coiling control across every charged blow—including Super Charged Star Uppercuts.',
    perRankLine: (r) =>
      r === 0
        ? '+4% faster charge · -5% hold stamina drain per rank'
        : `+${r * 4}% Charge Speed · -${r * 5}% Hold Drain`,
    milestone3Name: 'Iron Coil',
    milestone3Desc: 'Extends overhold ceiling by +0.20s so you can release cleanly through tight guards.',
    milestone5Name: 'Flash Haymaker',
    milestone5Desc: 'MAX Charge Tier 2 unlocks slightly earlier at 86% coil instead of 92%.',
    prereq: {
      anyOf: ['left_hook', 'right_hook'],
      minRank: 1,
      label: 'Requires Left Hook or Right Hook Lv 1',
    },
  },
  {
    id: 'slip_weave',
    branch: 'defense',
    name: 'Slip & Weave',
    moveTag: 'Evasion',
    inputHint: 'A / S / D',
    summary: 'Sharpen disciplined head movement for cleaner evades and stronger true slip counters.',
    perRankLine: (r) =>
      r === 0
        ? '+1.5% evade window · +0.25 wind recover · +3% true slip counter per rank'
        : `+${(r * 1.5).toFixed(1)}% Evade · +${(r * 0.25).toFixed(2)} Wind · +${r * 3}% Counter`,
    milestone3Name: 'Peek-a-Boo Flow',
    milestone3Desc: 'True evaded slips and rolls extend your counter-strike window by +0.20s.',
    milestone5Name: 'Untouchable Ghost',
    milestone5Desc: 'Perfect Slips & Clean Rolls award +1 Star Charge (6s cooldown).',
  },
  {
    id: 'parry_guard',
    branch: 'defense',
    name: 'Philly Shell & Parry',
    moveTag: 'Guard / Parry',
    inputHint: 'W / Shift',
    summary: 'Tighten your defensive shell for reliable Just-Parries and reduced guard fatigue.',
    perRankLine: (r) =>
      r === 0
        ? '+14ms parry window · -4% chip dmg · -0.10 guard drain per rank'
        : `+${r * 14}ms Parry · -${r * 4}% Chip DMG · -${(r * 0.1).toFixed(2)} Guard Drain`,
    milestone3Name: 'Shoulder Roll',
    milestone3Desc: 'Just-Parries sap 4 rival stamina and extend their open recovery by +0.18s.',
    milestone5Name: 'Iron Wall Counter',
    milestone5Desc: 'Your next punch after a Just-Parry gains +14% damage.',
  },
  {
    id: 'combo_flow',
    branch: 'defense',
    name: 'Combo Rhythm',
    moveTag: 'Chains',
    inputHint: 'Mix Strikes',
    summary: 'Sustain clean level-change combinations with smoother rhythm and lower hand fatigue.',
    perRankLine: (r) =>
      r === 0
        ? '+0.10s combo window · +2.5% chain mult · -3% alt stamina per rank'
        : `+${(r * 0.1).toFixed(2)}s Window · +${(r * 2.5).toFixed(1)}% 3+ Chain · -${r * 3}% Stamina`,
    milestone3Name: 'Flow State',
    milestone3Desc: 'Completing any named Signature or Slip Combo restores +1.2 stamina.',
    milestone5Name: 'Endless Barrage',
    milestone5Desc: 'Adds +1 extra clean hit allowed during every opponent stun chain.',
    prereq: {
      anyOf: ['slip_weave', 'jab'],
      minRank: 1,
      label: 'Requires Slip & Weave or Left Jab Lv 1',
    },
  },
  {
    id: 'corner_grit',
    branch: 'defense',
    name: 'Ring Grit & Recovery',
    moveTag: 'Survival',
    inputHint: 'Between Rounds',
    summary: 'Championship durability: modest max HP gain, stronger stool recovery, and steady get-ups.',
    perRankLine: (r) =>
      r === 0
        ? '+4 max HP · +3% corner heal · easier knockdowns per rank'
        : `+${r * 4} Max HP · +${r * 3}% Corner Heal · -${Math.min(2, Math.floor((r + 1) / 2))} Get-Up Taps`,
    milestone3Name: 'Second Wind',
    milestone3Desc: 'Dropping below 25% HP once per round clears fatigue and restores +2.5 stamina.',
    milestone5Name: 'Heart of a Champion',
    milestone5Desc: 'Rising from a knockdown grants +6% bonus HP and +1 Star Charge.',
    prereq: {
      anyOf: ['parry_guard'],
      minRank: 1,
      label: 'Requires Philly Shell & Parry Lv 1',
    },
  },
];

export const SKILL_BY_ID: Record<SkillId, SkillDefinition> = Object.fromEntries(
  SKILL_DEFINITIONS.map((s) => [s.id, s]),
) as Record<SkillId, SkillDefinition>;

/**
 * Ranks 1-3 cost 1 skill point each; Mastery Ranks 4-5 cost 2 skill points each (7 total to max).
 */
export function getSkillRankCost(targetRank: number): number {
  if (targetRank <= 0) return 0;
  return targetRank >= 4 ? 2 : 1;
}

export function getSkillTotalCost(rank: number): number {
  const r = Math.max(0, Math.min(MAX_SKILL_RANK, Math.floor(rank)));
  let total = 0;
  for (let i = 1; i <= r; i++) {
    total += getSkillRankCost(i);
  }
  return total;
}

export function normalizeSkills(skills?: Partial<BoxerSkills> | null): BoxerSkills {
  const base: BoxerSkills = {...DEFAULT_BOXER_SKILLS};
  if (!skills) return base;
  for (const def of SKILL_DEFINITIONS) {
    const raw = skills[def.id];
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      base[def.id] = Math.max(0, Math.min(MAX_SKILL_RANK, Math.floor(raw)));
    }
  }
  return base;
}

export function getUsedTechniquePoints(skills?: Partial<BoxerSkills> | null): number {
  const norm = normalizeSkills(skills);
  let total = 0;
  for (const def of SKILL_DEFINITIONS) {
    total += getSkillTotalCost(norm[def.id]);
  }
  return total;
}

export function getTotalSkillRanks(skills?: Partial<BoxerSkills> | null): number {
  const norm = normalizeSkills(skills);
  let total = 0;
  for (const def of SKILL_DEFINITIONS) {
    total += norm[def.id];
  }
  return total;
}

export function isSkillUnlocked(skillId: SkillId, skills?: Partial<BoxerSkills> | null): boolean {
  const def = SKILL_BY_ID[skillId];
  if (!def?.prereq) return true;
  const norm = normalizeSkills(skills);
  return def.prereq.anyOf.some((reqId) => norm[reqId] >= def.prereq!.minRank);
}

/**
 * Check whether decreasing `skillId` by 1 would orphan a dependent skill that already has ranks.
 */
export function canDecreaseSkill(skillId: SkillId, skills?: Partial<BoxerSkills> | null): boolean {
  const norm = normalizeSkills(skills);
  if (norm[skillId] <= 0) return false;
  const simulated: BoxerSkills = {...norm, [skillId]: norm[skillId] - 1};
  for (const def of SKILL_DEFINITIONS) {
    if (simulated[def.id] > 0 && !isSkillUnlocked(def.id, simulated)) {
      return false;
    }
  }
  return true;
}

export function getTopMasteredSkills(
  skills?: Partial<BoxerSkills> | null,
  limit = 3,
): {id: SkillId; name: string; rank: number}[] {
  const norm = normalizeSkills(skills);
  return SKILL_DEFINITIONS.filter((d) => norm[d.id] > 0)
    .map((d) => ({id: d.id, name: d.name.replace(' Mastery', ''), rank: norm[d.id]}))
    .sort((a, b) => b.rank - a.rank)
    .slice(0, limit);
}

export function getFighterArchetype(skills?: Partial<BoxerSkills> | null): string {
  const s = normalizeSkills(skills);
  const total = getTotalSkillRanks(s);
  if (total === 0) return 'Balanced Prospect';
  const offensePts = s.jab + s.cross + s.uppercut;
  const hookPts = s.left_hook + s.right_hook + s.power_charge;
  const defPts = s.slip_weave + s.parry_guard + s.combo_flow + s.corner_grit;

  if (s.uppercut >= 3 && offensePts >= hookPts) return 'Uppercut Finisher';
  if (s.right_hook >= 3 && s.power_charge >= 2) return 'Haymaker Slugger';
  if (s.left_hook >= 3 && hookPts >= offensePts) return 'Body Snatcher';
  if (s.jab >= 3 && s.cross >= 2) return 'Out-Boxer Sniper';
  if (s.slip_weave >= 3 || s.parry_guard >= 3) return 'Sweet-Science Counter';
  if (s.combo_flow >= 3) return 'Pressure Combinator';
  if (offensePts >= hookPts && offensePts >= defPts) return 'Headhunter';
  if (hookPts >= offensePts && hookPts >= defPts) return 'Heavy Brawler';
  return 'Technical Boxer';
}

export interface ComputedSkillEffects {
  ranks: BoxerSkills;
  // Left Jab (PUNCH_HL)
  jabDmgMul: number;
  jabSpeedMul: number;
  jabStaminaMul: number;
  jabComboExtendSec: number;
  jabGuardPressureMul: number;
  jabStaminaRefund: number;
  jabInterruptChance: number;
  // Right Cross (PUNCH_HR)
  crossDmgMul: number;
  crossChargeSpeedMul: number;
  crossCounterMul: number;
  crossGuardPierceRatio: number;
  crossCorkscrewBonusMul: number;
  // Uppercut (STAR_UPPER)
  uppercutDmgMul: number;
  uppercutChargeSpeedMul: number;
  uppercutStaminaMul: number;
  uppercutKoThresholdBonus: number;
  uppercutComboStarRefund: boolean;
  // Left Hook (PUNCH_BL)
  leftHookDmgMul: number;
  leftHookStaminaDrainMul: number;
  leftHookGuardPressureMul: number;
  leftHookFatiguedBonusMul: number;
  leftHookGazelleBonusMul: number;
  // Right Hook (PUNCH_BR)
  rightHookDmgMul: number;
  rightHookChargeDmgBonus: number;
  rightHookGuardPressureMul: number;
  rightHookTier1GuardBonus: number;
  rightHookMaxCrushDmgMul: number;
  rightHookMaxCrushStunSec: number;
  // Charge Discipline (all hold punches)
  chargeSpeedMul: number;
  chargeDrainMul: number;
  chargeOverholdBonusSec: number;
  chargeTier2Threshold: number;
  // Slip & Weave
  perfectEvadeBonus: number;
  evadeStaminaBonus: number;
  slipCounterDmgMul: number;
  slipWindowExtendSec: number;
  perfectEvadeGrantsStar: boolean;
  // Philly Shell & Parry
  parryWindowBonusSec: number;
  guardChipMul: number;
  guardDrainReduce: number;
  parryBossStaminaShock: number;
  parryRecoveryExtendSec: number;
  parryNextPunchDmgMul: number;
  // Combo Rhythm
  comboWindowBonusSec: number;
  combo3PlusDmgBonus: number;
  comboAltStaminaMul: number;
  comboNamedStaminaHeal: number;
  stunChainExtraHits: number;
  // Ring Grit & Recovery
  bonusMaxHp: number;
  cornerHealBonusRatio: number;
  getupTapReduction: number;
  hasSecondWind: boolean;
  hasChampionHeart: boolean;
}

export function computeSkillEffects(skills?: Partial<BoxerSkills> | null): ComputedSkillEffects {
  const s = normalizeSkills(skills);

  return {
    ranks: s,
    // Jab (+4% dmg, +3% speed, -5% stamina per rank)
    jabDmgMul: 1 + s.jab * 0.04,
    jabSpeedMul: 1 + s.jab * 0.03,
    jabStaminaMul: Math.max(0.72, 1 - s.jab * 0.05),
    jabComboExtendSec: s.jab >= 3 ? 0.2 : 0,
    jabGuardPressureMul: s.jab >= 3 ? 1.1 : 1,
    jabStaminaRefund: s.jab >= 5 ? 0.2 : 0,
    jabInterruptChance: s.jab >= 5 ? 0.08 : 0,

    // Cross (+4% dmg, +3% charge, +4% counter per rank)
    crossDmgMul: 1 + s.cross * 0.04,
    crossChargeSpeedMul: 1 + s.cross * 0.03,
    crossCounterMul: 1 + s.cross * 0.04,
    crossGuardPierceRatio: s.cross >= 3 ? 0.2 : 0,
    crossCorkscrewBonusMul: s.cross >= 5 ? 1.12 : 1,

    // Uppercut (+5% dmg, +4% charge, -5% stamina per rank)
    uppercutDmgMul: 1 + s.uppercut * 0.05,
    uppercutChargeSpeedMul: 1 + s.uppercut * 0.04,
    uppercutStaminaMul: Math.max(0.72, 1 - s.uppercut * 0.05),
    uppercutKoThresholdBonus: s.uppercut >= 3 ? 0.03 : 0,
    uppercutComboStarRefund: s.uppercut >= 5,

    // Left Hook (+4% dmg, +6% wind drain, +5% guard crush per rank)
    leftHookDmgMul: 1 + s.left_hook * 0.04,
    leftHookStaminaDrainMul: 1 + s.left_hook * 0.06,
    leftHookGuardPressureMul: 1 + s.left_hook * 0.05,
    leftHookFatiguedBonusMul: s.left_hook >= 3 ? 1.1 : 1,
    leftHookGazelleBonusMul: s.left_hook >= 5 ? 1.14 : 1,

    // Right Hook (+5% dmg, +5% charge PWR, +6% guard crush per rank)
    rightHookDmgMul: 1 + s.right_hook * 0.05,
    rightHookChargeDmgBonus: s.right_hook * 0.05,
    rightHookGuardPressureMul: 1 + s.right_hook * 0.06,
    rightHookTier1GuardBonus: s.right_hook >= 3 ? 1.2 : 1,
    rightHookMaxCrushDmgMul: s.right_hook >= 5 ? 1.14 : 1,
    rightHookMaxCrushStunSec: s.right_hook >= 5 ? 0.25 : 0,

    // Charge Discipline (+4% charge speed, -5% hold drain per rank)
    chargeSpeedMul: 1 + s.power_charge * 0.04,
    chargeDrainMul: Math.max(0.72, 1 - s.power_charge * 0.05),
    chargeOverholdBonusSec: s.power_charge >= 3 ? 0.2 : 0,
    chargeTier2Threshold: s.power_charge >= 5 ? 0.86 : 0.92,

    // Slip & Weave (+1.5% evade window, +0.25 wind, +3% true slip counter per rank)
    perfectEvadeBonus: s.slip_weave * 0.015,
    evadeStaminaBonus: s.slip_weave * 0.25,
    slipCounterDmgMul: 1 + s.slip_weave * 0.03,
    slipWindowExtendSec: s.slip_weave >= 3 ? 0.2 : 0,
    perfectEvadeGrantsStar: s.slip_weave >= 5,

    // Philly Shell & Parry (+14ms parry, -4% chip, -0.10 guard drain per rank)
    parryWindowBonusSec: s.parry_guard * 0.014,
    guardChipMul: Math.max(0.78, 1 - s.parry_guard * 0.04),
    guardDrainReduce: s.parry_guard * 0.1,
    parryBossStaminaShock: s.parry_guard >= 3 ? 4 : 0,
    parryRecoveryExtendSec: s.parry_guard >= 3 ? 0.18 : 0,
    parryNextPunchDmgMul: s.parry_guard >= 5 ? 1.14 : 1,

    // Combo Rhythm (+0.10s window, +2.5% 3+ chain dmg, -3% alt stamina per rank)
    comboWindowBonusSec: s.combo_flow * 0.1,
    combo3PlusDmgBonus: s.combo_flow * 0.025,
    comboAltStaminaMul: Math.max(0.82, 1 - s.combo_flow * 0.03),
    comboNamedStaminaHeal: s.combo_flow >= 3 ? 1.2 : 0,
    stunChainExtraHits: s.combo_flow >= 5 ? 1 : 0,

    // Ring Grit & Recovery (+4 HP, +3% corner heal, -1..-2 get-up taps)
    bonusMaxHp: s.corner_grit * 4,
    cornerHealBonusRatio: s.corner_grit * 0.03,
    getupTapReduction: Math.min(2, Math.floor((s.corner_grit + 1) / 2)),
    hasSecondWind: s.corner_grit >= 3,
    hasChampionHeart: s.corner_grit >= 5,
  };
}
