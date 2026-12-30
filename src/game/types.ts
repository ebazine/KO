export type StageId =
  | 'block'
  | 'subsector'
  | 'district'
  | 'state'
  | 'country'
  | 'regional'
  | 'world';

export type CircuitId = StageId;

export type DifficultyTier = 'easy' | 'normal' | 'hard' | 'very-hard' | 'impossible';

import type {EquippedGear, GearId} from './gear';
import type {GuardStance, OpponentScoutEntry} from './scouting';
import type {BoxerSkills} from './skills';

export type ScreenId =
  | 'TITLE'
  | 'CIRCUITS'
  | 'TRAINING'
  | 'SHOP'
  | 'STUDIO'
  | 'RECORDS'
  | 'INTRO'
  | 'FIGHT'
  | 'RESULT';

export type HairStyle = 'spiky' | 'pompadour' | 'buzz' | 'ponytail' | 'afro' | 'slick';
export type BrowStyle = 'fierce' | 'calm' | 'cocky' | 'unibrow';
export type ShortsStyle = 'stripe' | 'flame' | 'chevron' | 'classic';
export type GloveStyle = 'leather' | 'gold-tape' | 'tiger' | 'heavy-ink' | 'thunder';

export interface BoxerStats {
  power: number;
  speed: number;
  stamina: number;
  chin: number;
  guard: number;
  reflex: number;
}

export interface BoxerProfile {
  name: string;
  nickname: string;
  skinTone: string;
  hairStyle: HairStyle;
  hairColor: string;
  browStyle: BrowStyle;
  hasHeadband: boolean;
  headbandColor: string;
  shortsColor: string;
  shortsTrim: string;
  shortsStyle: ShortsStyle;
  gloveStyle: GloveStyle;
  gloveColor: string;
  auraColor: string;
  stats: BoxerStats;
  skills?: BoxerSkills;
  equippedGear?: EquippedGear;
}

export type AttackKind =
  | 'left_hook'
  | 'right_hook'
  | 'overhead'
  | 'uppercut'
  | 'body_sweep'
  | 'double_jab';

export interface AttackPattern {
  id: string;
  label: string;
  kind: AttackKind;
  windupMs: number;
  strikeMs: number;
  recoveryMs: number;
  damage: number;
  avoid: 'left' | 'right' | 'duck' | 'either_side';
  feintChance: number;
  glintTiming: number;
  allowCounterStar: boolean;
  comicWord: string;
}

export type BossAccessory =
  | 'none'
  | 'headband'
  | 'sweatband'
  | 'headgear'
  | 'scar_tape'
  | 'shades_pomp'
  | 'monocle_cape'
  | 'tv_visor'
  | 'fuse_helmet'
  | 'brass_goggles'
  | 'armored_helm'
  | 'parade_cap'
  | 'beret_medals'
  | 'grand_crown';

export interface Opponent {
  id: string;
  circuit: StageId;
  stage: StageId;
  rank: number;
  name: string;
  title: string;
  country: string;
  countryCode: string;
  flag: string;
  city: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  height: string;
  weight: string;
  record: string;
  tagline: string;
  tellHint: string;
  signatureMove: string;
  maxHp: number;
  scale: number;
  skinColor: string;
  hairColor: string;
  suitColor: string;
  trimColor: string;
  gloveColor: string;
  accentColor: string;
  accessory: BossAccessory;
  hasMustache?: boolean;
  hasBeard?: boolean;
  hasCape?: boolean;
  hasMedals?: boolean;
  hasSparks?: boolean;
  hasScarf?: boolean;
  build: 'lean' | 'broad' | 'titan';
  idleSpeed: number;
  attackDelayMin: number;
  attackDelayMax: number;
  guardChance: number;
  counterHitsAllowed: number;
  knockdownRecoveryBase: number;
  patterns: AttackPattern[];
}

export interface CircuitMeta {
  id: StageId;
  stageNumber: number;
  name: string;
  shortName: string;
  subtitle: string;
  description: string;
  scopeLabel: string;
  bannerUrl: string;
  ringColor: string;
  ropeColor: string;
  matColor: string;
  accentColor: string;
  tierLabel: string;
  winsRequiredToUnlockNext: number;
  baseXpReward: number;
}

export interface FightRecord {
  wins: number;
  losses: number;
  bestKoMs: number | null;
  bestGrade: 'S' | 'A' | 'B' | 'C' | null;
  bestCombo?: number;
}

export interface PlayerProgress {
  records: Record<string, FightRecord>;
  totalWins: number;
  totalLosses: number;
  totalKnockdowns: number;
  totalXp: number;
  cash?: number;
  ownedGear?: GearId[];
  equippedGear?: EquippedGear;
  muted: boolean;
  reducedMotion: boolean;
  difficultyTier: DifficultyTier;
  journeyCompleted?: boolean;
  trainingCompleted?: boolean;
  scoutNotes?: Record<string, OpponentScoutEntry>;
}

export interface JudgeRoundCard {
  round: number;
  hero: number;
  boss: number;
}

export interface JudgeTotalCard {
  judge: string;
  hero: number;
  boss: number;
}

export interface FightResult {
  opponentId: string;
  victory: boolean;
  method: 'ULTRA KO' | 'KO' | 'TKO' | 'DECISION' | 'DQ' | 'DEFEAT';
  elapsedMs: number;
  round: number;
  maxRounds?: number;
  heroKnockdowns: number;
  bossKnockdowns: number;
  countersLanded: number;
  starsUsed: number;
  maxCombo: number;
  combosCompleted: number;
  grade: 'S' | 'A' | 'B' | 'C';
  isNewBest: boolean;
  score: number;
  xpGained?: number;
  cashEarned?: number;
  foulCount?: number;
  heroPenaltyPts?: number;
  leveledUp?: boolean;
  newLevel?: number;
  pointsGained?: number;
  stageUnlocked?: StageId | null;
  journeyCompletedNow?: boolean;
  judgeCards?: JudgeRoundCard[];
  judgeTotals?: JudgeTotalCard[];
  decisionType?: 'UNANIMOUS' | 'SPLIT' | 'MAJORITY' | 'DRAW';
}

export type CombatAction =
  | 'DODGE_L'
  | 'DODGE_R'
  | 'DUCK'
  | 'GUARD_START'
  | 'GUARD_END'
  | 'PUNCH_HL'
  | 'PUNCH_HR'
  | 'PUNCH_BL'
  | 'PUNCH_BR'
  | 'STAR_UPPER';

export interface HudSnapshot {
  heroHp: number;
  heroMaxHp: number;
  heroStamina: number;
  heroMaxStamina: number;
  heroFatigued: boolean;
  heroStars: number;
  heroKnockdowns: number;
  bossHp: number;
  bossMaxHp: number;
  bossStamina: number;
  bossMaxStamina: number;
  bossFatigued: boolean;
  bossKnockdowns: number;
  bossStateLabel: string;
  bossTellDir: 'left' | 'right' | 'duck' | 'star' | null;
  round: number;
  maxRounds?: number;
  roundDurationSec?: number;
  roundTimeLeft: number;
  roundWinners?: ('hero' | 'boss' | 'even')[];
  paused: boolean;
  comboCount: number;
  comboMultiplier: number;
  comboWindowRatio: number;
  comboSequence: string[];
  comboNameBanner: string | null;
  comboNextHint: {moveKey: 'HL' | 'HR' | 'BL' | 'BR' | 'STAR'; label: string; targetName: string} | null;
  knockdownCountdown: number | null;
  knockdownTarget: 'hero' | 'boss' | null;
  roundBanner: string | null;
  getupTaps: number;
  getupNeeded: number;
  koUpperReady?: boolean;
  ultraKoReady?: boolean;
  ultraKoActive?: boolean;
  finishHimActive?: boolean;
  groundPoundActive?: boolean;
  replayActive?: boolean;
  heroChargeAction?: 'PUNCH_HL' | 'PUNCH_HR' | 'PUNCH_BL' | 'PUNCH_BR' | 'STAR_UPPER' | null;
  heroChargeRatio?: number;
  heroFouls?: number;
  bossGroinPain?: boolean;
  refNotice?: string | null;
  refSuspicion?: number;
  judgeHeroScore?: number;
  judgeBossScore?: number;
  bossEnraged?: boolean;
  bossInCombo?: boolean;
  bossDirtyLowBlow?: boolean;
  bossTellLabel?: string | null;
  roundBreakActive?: boolean;
  roundBreakTimeLeft?: number;
  roundBreakDurationSec?: number;
  cornerAdvice?: string | null;
  lastRoundCard?: {round: number; hero: number; boss: number} | null;
  introActive?: boolean;
  /** 0–1: how well he knows what is coming. */
  bossRead?: number;
  /** 0–1: how much evading he has left. */
  bossLegs?: number;
  ceremonyActive?: boolean;
  ceremonyIsDecision?: boolean;
  ceremonyTimeLeft?: number;
  bossGuardStance?: GuardStance;
  heroDrySlipStreak?: number;
  scoutMovesCount?: number;
}
