export type PunchMove = 'HL' | 'HR' | 'BL' | 'BR' | 'STAR';
export type SlipMove = 'SLIP_L' | 'SLIP_R' | 'DUCK';
export type FlowMove = PunchMove | SlipMove;

export interface ComboDefinition {
  id: string;
  name: string;
  callout: string;
  sequence: PunchMove[];
  multiplier: number;
  bonusStars: number;
  stunExtendSec: number;
  accentColor: string;
  difficulty: 'Starter' | 'Pro' | 'Master';
  isKoFinisher?: boolean;
}

export interface SlipComboDefinition {
  id: string;
  name: string;
  callout: string;
  sequence: FlowMove[];
  multiplier: number;
  bonusStars: number;
  stunExtendSec: number;
  accentColor: string;
  difficulty: 'Starter' | 'Pro' | 'Master';
  isKoFinisher?: boolean;
}

export const MOVE_SHORT_LABEL: Record<PunchMove, string> = {
  HL: 'Jab',
  HR: 'Cross',
  BL: 'L Hook',
  BR: 'R Hook',
  STAR: 'Star',
};

export const FLOW_SHORT_LABEL: Record<FlowMove, string> = {
  ...MOVE_SHORT_LABEL,
  SLIP_L: 'Slip L',
  SLIP_R: 'Slip R',
  DUCK: 'Duck',
};

export const COMBO_WINDOW_SEC = 1.65;
export const SLIP_BUFF_SEC = 0.85;
export const MAX_HISTORY_LEN = 6;

/**
 * Pure striking combinations ordered from longest to shortest.
 */
export const SIGNATURE_COMBOS: ComboDefinition[] = [
  {
    id: 'final-ink',
    name: 'Final Ink KO',
    callout: 'FINAL INK K.O.!!',
    sequence: ['HL', 'HL', 'HR', 'BL', 'STAR'],
    multiplier: 2.85,
    bonusStars: 0,
    stunExtendSec: 0,
    accentColor: '#F59E0B',
    difficulty: 'Master',
    isKoFinisher: true,
  },
  {
    id: 'kidney-chin-ko',
    name: 'Kidney-Chin KO',
    callout: 'KIDNEY-CHIN K.O.!!',
    sequence: ['BL', 'BR', 'HR', 'STAR'],
    multiplier: 2.65,
    bonusStars: 0,
    stunExtendSec: 0,
    accentColor: '#DC2626',
    difficulty: 'Master',
    isKoFinisher: true,
  },
  {
    id: 'meteor-upper',
    name: 'Meteor Upper KO',
    callout: 'LIGHTS OUT!!',
    sequence: ['HL', 'HR', 'BL', 'STAR'],
    multiplier: 2.55,
    bonusStars: 0,
    stunExtendSec: 0,
    accentColor: '#F59E0B',
    difficulty: 'Pro',
    isKoFinisher: true,
  },
  {
    id: 'body-sky-ko',
    name: 'Body-Sky KO',
    callout: 'SKY UPPER K.O.!!',
    sequence: ['BL', 'BR', 'STAR'],
    multiplier: 2.35,
    bonusStars: 0,
    stunExtendSec: 0,
    accentColor: '#DC2626',
    difficulty: 'Pro',
    isKoFinisher: true,
  },
  {
    id: 'one-two-boom',
    name: 'One-Two Boom KO',
    callout: 'SUPER K.O.!!',
    sequence: ['HL', 'HR', 'STAR'],
    multiplier: 2.2,
    bonusStars: 0,
    stunExtendSec: 0,
    accentColor: '#F59E0B',
    difficulty: 'Starter',
    isKoFinisher: true,
  },
  {
    id: 'combo-king',
    name: 'Jab-Jab-Cross-Hook',
    callout: 'COMBO KING!!',
    sequence: ['HL', 'HL', 'HR', 'BL'],
    multiplier: 2.25,
    bonusStars: 1,
    stunExtendSec: 0.7,
    accentColor: '#F59E0B',
    difficulty: 'Master',
  },
  {
    id: 'manga-blitz',
    name: 'Manga Blitz',
    callout: 'BLITZ!!',
    sequence: ['HL', 'HR', 'BL', 'BR'],
    multiplier: 2.15,
    bonusStars: 1,
    stunExtendSec: 0.6,
    accentColor: '#DC2626',
    difficulty: 'Master',
  },
  {
    id: 'dempsey-roll',
    name: 'Dempsey Roll',
    callout: 'DEMPSEY ROLL!!',
    sequence: ['BL', 'BR', 'BL', 'BR'],
    multiplier: 2.3,
    bonusStars: 1,
    stunExtendSec: 0.75,
    accentColor: '#DC2626',
    difficulty: 'Master',
  },
  {
    id: 'soviet-pendulum',
    name: 'Pendulum Blitz',
    callout: 'PENDULUM!!',
    sequence: ['HL', 'BR', 'HL', 'HR'],
    multiplier: 2.2,
    bonusStars: 1,
    stunExtendSec: 0.65,
    accentColor: '#38BDF8',
    difficulty: 'Master',
  },
  {
    id: 'iron-tornado',
    name: 'Iron Tornado',
    callout: 'TORNADO!!',
    sequence: ['BL', 'BR', 'HR', 'HL'],
    multiplier: 2.1,
    bonusStars: 1,
    stunExtendSec: 0.6,
    accentColor: '#38BDF8',
    difficulty: 'Master',
  },
  {
    id: 'classic-hook',
    name: 'Classic Hook',
    callout: 'CLASSIC!',
    sequence: ['HL', 'HR', 'BL'],
    multiplier: 1.75,
    bonusStars: 0,
    stunExtendSec: 0.45,
    accentColor: '#F59E0B',
    difficulty: 'Pro',
  },
  {
    id: 'up-down-up',
    name: 'Elevator',
    callout: 'ELEVATOR!',
    sequence: ['HL', 'BL', 'HR'],
    multiplier: 1.85,
    bonusStars: 0,
    stunExtendSec: 0.5,
    accentColor: '#38BDF8',
    difficulty: 'Pro',
  },
  {
    id: 'body-head-pop',
    name: 'Body-Head Pop',
    callout: 'POP-OFF!',
    sequence: ['BL', 'HR', 'HL'],
    multiplier: 1.7,
    bonusStars: 0,
    stunExtendSec: 0.45,
    accentColor: '#DC2626',
    difficulty: 'Pro',
  },
  {
    id: 'triple-threat',
    name: 'Triple Threat',
    callout: 'TRIPLE!',
    sequence: ['HL', 'HL', 'HR'],
    multiplier: 1.6,
    bonusStars: 0,
    stunExtendSec: 0.35,
    accentColor: '#F59E0B',
    difficulty: 'Pro',
  },
  {
    id: 'body-ripper',
    name: 'Body Ripper',
    callout: 'RIB CRUSH!',
    sequence: ['BL', 'BR'],
    multiplier: 1.4,
    bonusStars: 0,
    stunExtendSec: 0.25,
    accentColor: '#DC2626',
    difficulty: 'Starter',
  },
  {
    id: 'one-two',
    name: 'One-Two',
    callout: 'ONE-TWO!',
    sequence: ['HL', 'HR'],
    multiplier: 1.35,
    bonusStars: 0,
    stunExtendSec: 0.25,
    accentColor: '#F59E0B',
    difficulty: 'Starter',
  },
  {
    id: 'double-jab',
    name: 'Double Jab',
    callout: 'SNAP-SNAP!',
    sequence: ['HL', 'HL'],
    multiplier: 1.25,
    bonusStars: 0,
    stunExtendSec: 0.2,
    accentColor: '#F4F1EA',
    difficulty: 'Starter',
  },
];

/**
 * Slip-and-strike sweet-science combos that reward weaving or ducking right into punches.
 */
export const SLIP_COMBOS: SlipComboDefinition[] = [
  {
    id: 'dempsey-weave-ko',
    name: 'Roll-and-Kill KO',
    callout: 'WEAVE K.O.!!',
    sequence: ['DUCK', 'BL', 'BR', 'STAR'],
    multiplier: 2.7,
    bonusStars: 0,
    stunExtendSec: 0,
    accentColor: '#DC2626',
    difficulty: 'Master',
    isKoFinisher: true,
  },
  {
    id: 'ghost-upper-ko',
    name: 'Ghost Upper KO',
    callout: 'GHOST K.O.!!',
    sequence: ['SLIP_L', 'HR', 'STAR'],
    multiplier: 2.45,
    bonusStars: 0,
    stunExtendSec: 0,
    accentColor: '#F59E0B',
    difficulty: 'Pro',
    isKoFinisher: true,
  },
  {
    id: 'peek-a-boo-ko',
    name: 'Peek-a-Boo KO',
    callout: 'RISING K.O.!!',
    sequence: ['DUCK', 'BL', 'STAR'],
    multiplier: 2.45,
    bonusStars: 0,
    stunExtendSec: 0,
    accentColor: '#DC2626',
    difficulty: 'Pro',
    isKoFinisher: true,
  },
  {
    id: 'pull-cross-hook',
    name: 'Pull-Cross-Hook',
    callout: 'PULL COMBO!!',
    sequence: ['SLIP_L', 'HR', 'BR'],
    multiplier: 2.05,
    bonusStars: 1,
    stunExtendSec: 0.55,
    accentColor: '#F59E0B',
    difficulty: 'Pro',
  },
  {
    id: 'slip-l-king',
    name: 'Slip-Cross-Hook',
    callout: 'SLIP KING!!',
    sequence: ['SLIP_L', 'HR', 'BL'],
    multiplier: 2.05,
    bonusStars: 1,
    stunExtendSec: 0.6,
    accentColor: '#F59E0B',
    difficulty: 'Master',
  },
  {
    id: 'slip-r-liver',
    name: 'Slip-Liver Rip',
    callout: 'LIVER RIP!!',
    sequence: ['SLIP_R', 'BL', 'HR'],
    multiplier: 2.0,
    bonusStars: 1,
    stunExtendSec: 0.55,
    accentColor: '#DC2626',
    difficulty: 'Pro',
  },
  {
    id: 'slip-r-counter',
    name: 'Slip-Jab-Cross',
    callout: 'CLEAN SLIP!',
    sequence: ['SLIP_R', 'HL', 'HR'],
    multiplier: 1.95,
    bonusStars: 1,
    stunExtendSec: 0.55,
    accentColor: '#38BDF8',
    difficulty: 'Pro',
  },
  {
    id: 'southpaw-flurry',
    name: 'Check-Cross',
    callout: 'CHECK-CROSS!',
    sequence: ['SLIP_L', 'HL', 'HR'],
    multiplier: 1.9,
    bonusStars: 1,
    stunExtendSec: 0.5,
    accentColor: '#38BDF8',
    difficulty: 'Pro',
  },
  {
    id: 'peek-a-boo',
    name: 'Peek-a-Boo',
    callout: 'PEEK-A-BOO!',
    sequence: ['DUCK', 'BL', 'BR'],
    multiplier: 2.1,
    bonusStars: 1,
    stunExtendSec: 0.6,
    accentColor: '#DC2626',
    difficulty: 'Pro',
  },
  {
    id: 'duck-riser',
    name: 'Duck & Rise',
    callout: 'DUCK HOOK!',
    sequence: ['DUCK', 'HR'],
    multiplier: 1.55,
    bonusStars: 0,
    stunExtendSec: 0.35,
    accentColor: '#F59E0B',
    difficulty: 'Starter',
  },
  {
    id: 'slip-cross',
    name: 'Slip Cross',
    callout: 'SLIP CROSS!',
    sequence: ['SLIP_L', 'HR'],
    multiplier: 1.5,
    bonusStars: 0,
    stunExtendSec: 0.3,
    accentColor: '#F59E0B',
    difficulty: 'Starter',
  },
  {
    id: 'slip-jab',
    name: 'Slip Jab',
    callout: 'SLIP JAB!',
    sequence: ['SLIP_R', 'HL'],
    multiplier: 1.45,
    bonusStars: 0,
    stunExtendSec: 0.25,
    accentColor: '#38BDF8',
    difficulty: 'Starter',
  },
];

export function getChainMultiplier(chainLength: number): number {
  if (chainLength <= 1) return 1.0;
  if (chainLength === 2) return 1.15;
  if (chainLength === 3) return 1.3;
  if (chainLength === 4) return 1.5;
  if (chainLength === 5) return 1.65;
  return 1.8;
}

export function matchCompletedCombo(history: PunchMove[]): ComboDefinition | null {
  if (history.length < 2) return null;
  for (const combo of SIGNATURE_COMBOS) {
    const seq = combo.sequence;
    if (history.length < seq.length) continue;
    let matches = true;
    for (let i = 0; i < seq.length; i++) {
      if (history[history.length - seq.length + i] !== seq[i]) {
        matches = false;
        break;
      }
    }
    if (matches) return combo;
  }
  return null;
}

export function matchSlipCombo(flowHistory: FlowMove[]): SlipComboDefinition | null {
  if (flowHistory.length < 2) return null;
  for (const combo of SLIP_COMBOS) {
    const seq = combo.sequence;
    if (flowHistory.length < seq.length) continue;
    let matches = true;
    for (let i = 0; i < seq.length; i++) {
      if (flowHistory[flowHistory.length - seq.length + i] !== seq[i]) {
        matches = false;
        break;
      }
    }
    if (matches) return combo;
  }
  return null;
}

export function getNextComboHint(
  history: PunchMove[],
  hasStars: boolean,
): {nextMove: PunchMove; targetName: string; targetMult: number} | null {
  if (history.length === 0) return null;

  let best: {nextMove: PunchMove; targetName: string; targetMult: number; len: number} | null = null;

  for (const combo of SIGNATURE_COMBOS) {
    const seq = combo.sequence;
    const maxPrefix = Math.min(history.length, seq.length - 1);
    for (let p = maxPrefix; p >= 1; p--) {
      const nextMove = seq[p];
      if (nextMove === 'STAR' && !hasStars) continue;

      let matches = true;
      for (let i = 0; i < p; i++) {
        if (history[history.length - p + i] !== seq[i]) {
          matches = false;
          break;
        }
      }
      if (matches) {
        if (!best || p > best.len || (p === best.len && combo.multiplier > best.targetMult)) {
          best = {
            nextMove,
            targetName: combo.name,
            targetMult: combo.multiplier,
            len: p,
          };
        }
        break;
      }
    }
  }

  return best
    ? {
        nextMove: best.nextMove,
        targetName: best.targetName,
        targetMult: best.targetMult,
      }
    : null;
}

export function getNextFlowHint(
  flowHistory: FlowMove[],
  punchHistory: PunchMove[],
  hasStars: boolean,
): {nextMove: PunchMove; targetName: string; targetMult: number} | null {
  let best: {nextMove: PunchMove; targetName: string; targetMult: number; len: number} | null = null;

  if (flowHistory.length > 0) {
    for (const combo of SLIP_COMBOS) {
      const seq = combo.sequence;
      const maxPrefix = Math.min(flowHistory.length, seq.length - 1);
      for (let p = maxPrefix; p >= 1; p--) {
        const rawNext = seq[p];
        if (rawNext === 'SLIP_L' || rawNext === 'SLIP_R' || rawNext === 'DUCK') continue;
        if (rawNext === 'STAR' && !hasStars) continue;

        let matches = true;
        for (let i = 0; i < p; i++) {
          if (flowHistory[flowHistory.length - p + i] !== seq[i]) {
            matches = false;
            break;
          }
        }
        if (matches) {
          if (!best || p > best.len || (p === best.len && combo.multiplier > best.targetMult)) {
            best = {
              nextMove: rawNext,
              targetName: combo.name,
              targetMult: combo.multiplier,
              len: p,
            };
          }
          break;
        }
      }
    }
  }

  const strikeHint = getNextComboHint(punchHistory, hasStars);
  if (!best) return strikeHint;
  if (strikeHint && strikeHint.targetMult > best.targetMult + 0.15) return strikeHint;
  return {
    nextMove: best.nextMove,
    targetName: best.targetName,
    targetMult: best.targetMult,
  };
}

export function formatComboSequence(sequence: FlowMove[]): string {
  return sequence.map((m) => FLOW_SHORT_LABEL[m]).join(' → ');
}
