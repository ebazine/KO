import type {FightStyleId} from './styles';
import type {AttackKind, AttackPattern} from './types';

export type GuardStance = 'high' | 'low' | 'full';

export interface TacticalGuardProfile {
  /** Primary neutral guard zone the opponent starts and defaults toward. */
  defaultGuard: GuardStance;
  /** Seconds between proactive neutral guard shifts. */
  guardShiftMinSec: number;
  guardShiftMaxSec: number;
  /** Base block reliability when the player punches into the boss's guarded zone (0.72–0.96). */
  tightBlockBase: number;
  /** Probability that blocking a player's punch triggers an immediate Check-Counter snap! */
  checkCounterChance: number;
  /** Bonus feint probability when the player panic-slips repeatedly. */
  slipTrapFeintBonus: number;
  /** Probability of shifting into a full tight shell under pressure. */
  shellLockChance: number;
  /** Concise human-readable description of their defensive guard habit. */
  guardHabitLabel: string;
  /** Tactical breakdown of how to crack this style. */
  breakPlan: string;
}

export const STYLE_TACTICAL_PROFILES: Record<FightStyleId, TacticalGuardProfile> = {
  brawler: {
    defaultGuard: 'high',
    guardShiftMinSec: 2.2,
    guardShiftMaxSec: 3.4,
    tightBlockBase: 0.82,
    checkCounterChance: 0.34,
    slipTrapFeintBonus: 0.16,
    shellLockChance: 0.2,
    guardHabitLabel: 'High Heavy Guard — leaves ribs open',
    breakPlan: 'Work Body Hooks under his high gloves to gas him, then counter his wide swings.',
  },
  counter_boxer: {
    defaultGuard: 'high',
    guardShiftMinSec: 1.5,
    guardShiftMaxSec: 2.4,
    tightBlockBase: 0.9,
    checkCounterChance: 0.56,
    slipTrapFeintBonus: 0.32,
    shellLockChance: 0.28,
    guardHabitLabel: 'Tight Reactive Guard — snaps Check-Counters on blocked shots',
    breakPlan: 'Never mash into his gloves! Read his stance, change levels once, or bait his lead and slip-counter.',
  },
  pressure_swarmer: {
    defaultGuard: 'full',
    guardShiftMinSec: 1.8,
    guardShiftMaxSec: 2.6,
    tightBlockBase: 0.84,
    checkCounterChance: 0.42,
    slipTrapFeintBonus: 0.22,
    shellLockChance: 0.42,
    guardHabitLabel: 'Tight Ear-Muff Shell while closing distance',
    breakPlan: 'Wait out his 2–3 punch flurry, slip the final shot, or crack his shell with a Charged Hook.',
  },
  turtle_tank: {
    defaultGuard: 'full',
    guardShiftMinSec: 2.4,
    guardShiftMaxSec: 3.6,
    tightBlockBase: 0.95,
    checkCounterChance: 0.4,
    slipTrapFeintBonus: 0.18,
    shellLockChance: 0.68,
    guardHabitLabel: 'Iron Full Shell — absorbs rapid taps',
    breakPlan: 'Taps bounce off and draw counters. Hold a Charged Power Blow to crush his shell, or parry his heavy reply.',
  },
  showboat_trickster: {
    defaultGuard: 'low',
    guardShiftMinSec: 1.4,
    guardShiftMaxSec: 2.3,
    tightBlockBase: 0.84,
    checkCounterChance: 0.48,
    slipTrapFeintBonus: 0.46,
    shellLockChance: 0.16,
    guardHabitLabel: 'Loose Low Philly Shell — baits panic slips with feints',
    breakPlan: 'Hold your slip until the true flash! Punish his low guard with sharp head straights after he whiffs.',
  },
  sniper: {
    defaultGuard: 'high',
    guardShiftMinSec: 1.6,
    guardShiftMaxSec: 2.5,
    tightBlockBase: 0.88,
    checkCounterChance: 0.5,
    slipTrapFeintBonus: 0.34,
    shellLockChance: 0.24,
    guardHabitLabel: 'Disciplined High Guard — punishes sloppy entries',
    breakPlan: 'Respect his timing. Probe low when his gloves sit high, and wait for the real flash to slip-counter.',
  },
  peek_a_boo: {
    defaultGuard: 'full',
    guardShiftMinSec: 1.5,
    guardShiftMaxSec: 2.4,
    tightBlockBase: 0.9,
    checkCounterChance: 0.48,
    slipTrapFeintBonus: 0.28,
    shellLockChance: 0.52,
    guardHabitLabel: 'Compact Peek-a-Boo Shell — ducks head jabs',
    breakPlan: 'Don’t spam head jabs into his gloves. Rip body shots on low openings or slip sideways off his head dip.',
  },
  southpaw_slick: {
    defaultGuard: 'low',
    guardShiftMinSec: 1.5,
    guardShiftMaxSec: 2.4,
    tightBlockBase: 0.88,
    checkCounterChance: 0.48,
    slipTrapFeintBonus: 0.35,
    shellLockChance: 0.22,
    guardHabitLabel: 'Inverted Southpaw Low-Lead Guard',
    breakPlan: 'Watch his rear left side, snap upstairs when his hands dip low, and avoid blindly slipping one direction.',
  },
  dirty_spoiler: {
    defaultGuard: 'high',
    guardShiftMinSec: 1.7,
    guardShiftMaxSec: 2.6,
    tightBlockBase: 0.86,
    checkCounterChance: 0.44,
    slipTrapFeintBonus: 0.34,
    shellLockChance: 0.3,
    guardHabitLabel: 'High Spoiler Shell — sneaks low blows & feints',
    breakPlan: 'Attack the body when his gloves are glued high, stay disciplined on feints, and slip sideways on low blows.',
  },
  body_snatcher: {
    defaultGuard: 'low',
    guardShiftMinSec: 1.7,
    guardShiftMaxSec: 2.6,
    tightBlockBase: 0.88,
    checkCounterChance: 0.42,
    slipTrapFeintBonus: 0.24,
    shellLockChance: 0.32,
    guardHabitLabel: 'Low Elbow Tuck — protects ribs, exposes head',
    breakPlan: 'His elbows shield the body—snap crisp Head Jabs & Crosses upstairs, and don’t hold static guard vs his rib shots.',
  },
  outboxer_jabber: {
    defaultGuard: 'high',
    guardShiftMinSec: 1.4,
    guardShiftMaxSec: 2.2,
    tightBlockBase: 0.87,
    checkCounterChance: 0.46,
    slipTrapFeintBonus: 0.3,
    shellLockChance: 0.2,
    guardHabitLabel: 'High Long Guard — pivots and snaps double jabs',
    breakPlan: 'Slip outside his jabs or dig to the body under his high guard to break his rhythm.',
  },
  berserker_rush: {
    defaultGuard: 'high',
    guardShiftMinSec: 1.9,
    guardShiftMaxSec: 2.8,
    tightBlockBase: 0.83,
    checkCounterChance: 0.44,
    slipTrapFeintBonus: 0.22,
    shellLockChance: 0.26,
    guardHabitLabel: 'Tight High Brawler Guard — explodes in Rage below 45% HP',
    breakPlan: 'Bank a Star and drain his stamina early via body hooks; when Rage triggers, parry or slip clean to survive flurries.',
  },
};

export function getTacticalGuardProfile(styleId: FightStyleId): TacticalGuardProfile {
  return STYLE_TACTICAL_PROFILES[styleId] ?? STYLE_TACTICAL_PROFILES.brawler;
}

export interface RecordedBossMove {
  patternId: string;
  label: string;
  kind: AttackKind;
  avoid: AttackPattern['avoid'];
  timesSeen: number;
  feintsSeen: number;
}

export interface OpponentScoutEntry {
  opponentId: string;
  observedMoves: RecordedBossMove[];
  observedGuardHabit: GuardStance | null;
  observedCheckCounters: number;
  observedFeints: number;
  observedRage: boolean;
  observedLowBlows: boolean;
  tacticalTags: string[];
  playerNote: string;
  boutsLogged: number;
  updatedAt: number;
}

export const QUICK_STRATEGY_TAGS: string[] = [
  'Work Body First',
  'Attack Head First',
  'Charge to Break Shell',
  'Wait Out Feints',
  'Don’t Spam Slips',
  'Bait & Slip-Counter',
  'Parry Flurries',
  'Watch Check-Counters',
  'Watch Low Blows',
  'Save Star for Rage',
];

export function createEmptyScoutEntry(opponentId: string): OpponentScoutEntry {
  return {
    opponentId,
    observedMoves: [],
    observedGuardHabit: null,
    observedCheckCounters: 0,
    observedFeints: 0,
    observedRage: false,
    observedLowBlows: false,
    tacticalTags: [],
    playerNote: '',
    boutsLogged: 0,
    updatedAt: 0,
  };
}

export function normalizeScoutEntry(
  opponentId: string,
  raw?: Partial<OpponentScoutEntry> | null,
): OpponentScoutEntry {
  if (!raw) return createEmptyScoutEntry(opponentId);
  return {
    opponentId,
    observedMoves: Array.isArray(raw.observedMoves) ? raw.observedMoves.slice(0, 12) : [],
    observedGuardHabit:
      raw.observedGuardHabit === 'high' ||
      raw.observedGuardHabit === 'low' ||
      raw.observedGuardHabit === 'full'
        ? raw.observedGuardHabit
        : null,
    observedCheckCounters:
      typeof raw.observedCheckCounters === 'number' ? Math.max(0, raw.observedCheckCounters) : 0,
    observedFeints: typeof raw.observedFeints === 'number' ? Math.max(0, raw.observedFeints) : 0,
    observedRage: Boolean(raw.observedRage),
    observedLowBlows: Boolean(raw.observedLowBlows),
    tacticalTags: Array.isArray(raw.tacticalTags)
      ? raw.tacticalTags.filter((t): t is string => typeof t === 'string').slice(0, 10)
      : [],
    playerNote: typeof raw.playerNote === 'string' ? raw.playerNote.slice(0, 420) : '',
    boutsLogged: typeof raw.boutsLogged === 'number' ? Math.max(0, raw.boutsLogged) : 0,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : 0,
  };
}

export function mergeScoutEntry(
  prev: OpponentScoutEntry,
  delta: Partial<OpponentScoutEntry>,
): OpponentScoutEntry {
  const moveMap = new Map<string, RecordedBossMove>();
  for (const m of prev.observedMoves) {
    moveMap.set(m.patternId, {...m});
  }
  if (delta.observedMoves) {
    for (const m of delta.observedMoves) {
      const existing = moveMap.get(m.patternId);
      if (existing) {
        existing.timesSeen = Math.max(existing.timesSeen, m.timesSeen);
        existing.feintsSeen = Math.max(existing.feintsSeen, m.feintsSeen);
      } else {
        moveMap.set(m.patternId, {...m});
      }
    }
  }
  return {
    opponentId: prev.opponentId,
    observedMoves: Array.from(moveMap.values()).slice(0, 12),
    observedGuardHabit: delta.observedGuardHabit ?? prev.observedGuardHabit,
    observedCheckCounters: Math.max(
      prev.observedCheckCounters,
      delta.observedCheckCounters ?? 0,
    ),
    observedFeints: Math.max(prev.observedFeints, delta.observedFeints ?? 0),
    observedRage: prev.observedRage || Boolean(delta.observedRage),
    observedLowBlows: prev.observedLowBlows || Boolean(delta.observedLowBlows),
    tacticalTags: delta.tacticalTags ?? prev.tacticalTags,
    playerNote: delta.playerNote !== undefined ? delta.playerNote : prev.playerNote,
    boutsLogged: Math.max(prev.boutsLogged, delta.boutsLogged ?? 0),
    updatedAt: Date.now(),
  };
}

export function formatAvoidHint(avoid: AttackPattern['avoid']): string {
  switch (avoid) {
    case 'left':
      return 'Slip Left (A)';
    case 'right':
      return 'Slip Right (D)';
    case 'duck':
      return 'Duck (S)';
    case 'either_side':
      return 'Slip L/R (A/D)';
  }
}

export function formatGuardZoneLabel(zone: GuardStance): string {
  switch (zone) {
    case 'high':
      return 'HIGH GUARD (Hit Body)';
    case 'low':
      return 'LOW GUARD (Hit Head)';
    case 'full':
      return 'TIGHT SHELL (Charge / Bait)';
  }
}
