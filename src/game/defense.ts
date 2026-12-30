import type {PunchMove} from './combos';
import type {GuardStance} from './scouting';
import type {FightStyleProfile} from './styles';
import type {DifficultyTier} from './types';

/**
 * Opponent defence.
 *
 * Opponents used to roll dice at the moment a glove landed. They now decide at the
 * moment a punch is thrown, so the slip or the guard is already moving when the glove
 * arrives, and they build a picture of the player's habits while the bout goes on.
 *
 * Every defensive tool has a price the player can use against it:
 *  - evading burns `legs`, which only come back with time
 *  - body shots gas the opponent, which halves every reaction
 *  - varied punches keep `read` low
 *  - a real slip, roll or parry still opens him up
 */

export type DefenseChoice = 'none' | 'guard' | 'slip_left' | 'slip_right' | 'duck' | 'pull';

export interface DefenseTier {
  /** Chance to react to an honest punch in open space, before habits are counted. */
  reaction: number;
  /** How quickly he learns the player's favourite punches. */
  learn: number;
  /** Clean hits he must eat while hurt before he can cover up. */
  freeHits: number;
  /** Chance per extra hit that he covers up while hurt. */
  coverUp: number;
  /** Extra reaction per clean hit in a row, so a flurry cannot pin him. */
  tighten: number;
  /** Share of his recovery that stays open. After that his hands are back. */
  openWindow: number;
  /** Uncharged taps he walks through while he is loading a punch. */
  poise: number;
  /** Chance that a slip or pull turns straight into a counter. */
  riposte: number;
  /** Legs regained per second. */
  legsRegen: number;
  /** Stamina the player loses when a punch hits air, and when it hits gloves. */
  whiffCost: number;
  blockCost: number;
  /** Divides everything that drains his stamina. */
  conditioning: number;
  /** Largest share of full health a single star uppercut may take. */
  uppercutCap: number;
  /** Multiplier on the pressure needed to crack his guard with taps. */
  guardSteel: number;
  /** Chance to see a lone star uppercut coming. */
  uppercutRead: number;
}

export const DEFENSE_TIERS: Record<DifficultyTier, DefenseTier> = {
  easy: {
    reaction: 0.16, learn: 0.1, freeHits: 6, coverUp: 0.16, tighten: 0.07, openWindow: 1,
    poise: 0, riposte: 0.1, legsRegen: 0.2,
    whiffCost: 1.0, blockCost: 1.1, guardSteel: 1.1, uppercutCap: 1, conditioning: 1, uppercutRead: 0,
  },
  normal: {
    reaction: 0.46, learn: 0.17, freeHits: 4, coverUp: 0.38, tighten: 0.27, openWindow: 0.86,
    poise: 2, riposte: 0.22, legsRegen: 0.27,
    whiffCost: 1.8, blockCost: 1.6, guardSteel: 1.7, uppercutCap: 0.46, conditioning: 1.2, uppercutRead: 0.22,
  },
  hard: {
    reaction: 0.51, learn: 0.22, freeHits: 4, coverUp: 0.48, tighten: 0.28, openWindow: 0.76,
    poise: 3, riposte: 0.34, legsRegen: 0.33,
    whiffCost: 2.1, blockCost: 1.8, guardSteel: 2, uppercutCap: 0.4, conditioning: 1.25, uppercutRead: 0.36,
  },
  'very-hard': {
    reaction: 0.59, learn: 0.27, freeHits: 3, coverUp: 0.56, tighten: 0.31, openWindow: 0.68,
    poise: 4, riposte: 0.46, legsRegen: 0.38,
    whiffCost: 2.3, blockCost: 2.0, guardSteel: 2.3, uppercutCap: 0.36, conditioning: 1.45, uppercutRead: 0.48,
  },
  impossible: {
    reaction: 0.7, learn: 0.32, freeHits: 3, coverUp: 0.64, tighten: 0.31, openWindow: 0.6,
    poise: 5, riposte: 0.58, legsRegen: 0.44,
    whiffCost: 2.5, blockCost: 2.1, guardSteel: 2.7, uppercutCap: 0.32, conditioning: 1.7, uppercutRead: 0.58,
  },
};

export function getDefenseTier(tier: DifficultyTier): DefenseTier {
  return DEFENSE_TIERS[tier] ?? DEFENSE_TIERS.normal;
}

const MOVES: PunchMove[] = ['HL', 'HR', 'BL', 'BR', 'STAR'];

export interface DefenseBrain {
  /** Decayed count of each punch the player throws. */
  seen: Record<PunchMove, number>;
  /** Decayed count of "after X comes Y". */
  follow: Record<string, number>;
  last: PunchMove | null;
  /** 0 = no idea what is coming, 1 = knows the next punch. */
  read: number;
  /** 0–1 budget for slips, ducks and pulls. */
  legs: number;
}

export function createDefenseBrain(): DefenseBrain {
  return {
    seen: {HL: 0, HR: 0, BL: 0, BR: 0, STAR: 0},
    follow: {},
    last: null,
    read: 0,
    legs: 1,
  };
}

/** How strongly the opponent expected this punch, from 0 to 1. */
export function expectedChance(brain: DefenseBrain, move: PunchMove): number {
  const total = MOVES.reduce((sum, m) => sum + brain.seen[m], 0);
  const share = (brain.seen[move] + 0.5) / (total + 2);
  if (!brain.last) return share;
  const row = MOVES.reduce((sum, m) => sum + (brain.follow[brain.last + m] ?? 0), 0);
  if (row < 1.5) return share;
  const next = (brain.follow[brain.last + move] ?? 0) / row;
  return Math.max(share, share * 0.4 + next * 0.6);
}

/** Record a punch and move `read` toward how predictable it was. */
export function learnPunch(brain: DefenseBrain, move: PunchMove, rate: number) {
  // Four honest punches in a random order sit near 0.3; one repeated punch sits near 1.
  const predictable = Math.max(0, Math.min(1, (expectedChance(brain, move) - 0.32) / 0.5));
  brain.read += (predictable - brain.read) * rate;
  MOVES.forEach((m) => {
    brain.seen[m] *= 0.88;
  });
  brain.seen[move] += 1;
  if (brain.last) {
    const key = brain.last + move;
    MOVES.forEach((m) => {
      const k = brain.last + m;
      if (brain.follow[k]) brain.follow[k] *= 0.8;
    });
    brain.follow[key] = (brain.follow[key] ?? 0) + 1;
  }
  brain.last = move;
}

/** The punch the opponent is sitting on, for the coach and the HUD. */
export function favouritePunch(brain: DefenseBrain): PunchMove | null {
  let best: PunchMove | null = null;
  let top = 0;
  let total = 0;
  MOVES.forEach((m) => {
    total += brain.seen[m];
    if (brain.seen[m] > top) {
      top = brain.seen[m];
      best = m;
    }
  });
  return total > 2 && top / total > 0.42 ? best : null;
}

export interface DefenseInput {
  move: PunchMove;
  chargeTier: 0 | 1 | 2;
  guard: GuardStance;
  tier: DefenseTier;
  style: FightStyleProfile;
  /** Roster difficulty, 1 to 5. */
  rank: number;
  brain: DefenseBrain;
  fatigued: boolean;
  staminaRatio: number;
  /** The player just slipped, rolled or parried for real. */
  playerHasAngle: boolean;
  levelChange: boolean;
  /** Clean hits he has just taken in a row without being hurt. He tightens up with each one. */
  flinches: number;
  /** He is posing, or still getting to his feet. */
  posing: boolean;
  /** He saw the player loading this punch. */
  sawCharge: boolean;
  random?: () => number;
}

/** Chance that he reacts at all, exposed separately so it can be tested. */
export function reactionChance(input: DefenseInput): number {
  const {tier, brain, rank, move, chargeTier} = input;
  let chance = tier.reaction + (rank - 1) * 0.035 + brain.read * 0.34;
  if (move === 'STAR') chance = tier.uppercutRead + (rank - 1) * 0.02;
  if (input.levelChange) chance -= 0.09;
  if (input.flinches > 0) chance = chance * 0.85 + input.flinches * tier.tighten;
  if (input.posing) chance *= 0.7;
  if (chargeTier >= 1) chance += input.sawCharge ? 0.2 : 0.06;
  if (input.playerHasAngle) chance *= 0.4;
  if (input.staminaRatio < 0.35) chance *= 0.78;
  if (input.fatigued) chance *= 0.42;
  return Math.max(0.02, Math.min(0.9, chance));
}

export function chooseDefense(input: DefenseInput): DefenseChoice {
  const rnd = input.random ?? Math.random;
  const {move, chargeTier, guard, style, brain} = input;
  const zone: 'head' | 'body' = move === 'BL' || move === 'BR' ? 'body' : 'head';
  const covered = guard === 'full' || (guard === 'high' ? zone === 'head' : zone === 'body');

  if (rnd() > reactionChance(input)) return 'none';

  // Slick styles move, shell styles block. Heavy punches are worth moving for.
  let evade = style.dodgeMul / (style.dodgeMul + style.guardMul);
  if (chargeTier === 2) evade += 0.4;
  else if (chargeTier === 1) evade += 0.18;
  if (move === 'STAR') evade = 1;
  if (covered) evade *= 0.55;
  if (brain.legs < 0.3) evade = move === 'STAR' ? 0 : evade * 0.15;

  if (rnd() < evade) {
    const fromLeft = move === 'HL' || move === 'BL';
    const roll = rnd();
    if (move === 'STAR') return 'pull';
    if (zone === 'body') return roll < 0.42 ? 'pull' : fromLeft ? 'slip_right' : 'slip_left';
    if (roll < 0.3) return 'duck';
    if (roll < 0.52) return 'pull';
    return fromLeft ? 'slip_right' : 'slip_left';
  }
  if (move === 'STAR') return 'none';
  return covered ? 'none' : 'guard';
}

/** Cost in legs of each evasion. */
export function legsCost(choice: DefenseChoice): number {
  if (choice === 'pull') return 0.3;
  if (choice === 'duck') return 0.34;
  if (choice === 'slip_left' || choice === 'slip_right') return 0.27;
  return 0;
}
