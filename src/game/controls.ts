import type {CombatAction} from './types';

export type PunchAction = 'PUNCH_HL' | 'PUNCH_HR' | 'PUNCH_BL' | 'PUNCH_BR';
export type ChargeableAction = PunchAction | 'STAR_UPPER';

/** Minimum hold time (sec) before a punch transitions from instant Quick Snap into Charged Power Blow. */
export const CHARGE_MIN_HOLD_SEC = 0.13;

/** Hold duration (sec) to reach 100% MAX HAYMAKER power. */
export const CHARGE_FULL_SEC = 0.88;

/** Maximum hold duration (sec) including peak-power grace window before auto-unleashing. */
export const CHARGE_OVERHOLD_MAX_SEC = 1.32;

/** Continuous stamina drain per second while holding a charged punch. */
export const CHARGE_STAMINA_DRAIN_PER_SEC = 5.4;

/** Normalized charge ratio threshold for Tier 2 (Guard-Crushing Haymaker). */
export const CHARGE_TIER2_THRESHOLD = 0.65;

export interface ChargeProfile {
  tier: 0 | 1 | 2;
  ratio: number;
  damageMul: number;
  bossStaminaMul: number;
  guardPressure: number;
  breaksGuard: boolean;
  launchStaminaExtra: number;
  hitStopBonus: number;
  shakeBonus: number;
  punchDurMul: number;
  callout: string | null;
  accentColor: string;
}

export function isPunchAction(action: CombatAction): action is PunchAction {
  return (
    action === 'PUNCH_HL' ||
    action === 'PUNCH_HR' ||
    action === 'PUNCH_BL' ||
    action === 'PUNCH_BR'
  );
}

export function isChargeableAction(action: CombatAction): action is ChargeableAction {
  return isPunchAction(action) || action === 'STAR_UPPER';
}

/** Converts raw hold duration (sec) into normalized charge ratio (0 for quick tap, 0.01..1 for charged). */
export function computeChargeRatio(holdSec: number, speedMul = 1): number {
  if (holdSec < CHARGE_MIN_HOLD_SEC) return 0;
  const span = Math.max(0.05, (CHARGE_FULL_SEC - CHARGE_MIN_HOLD_SEC) / Math.max(0.5, speedMul));
  return Math.max(0.01, Math.min(1, (holdSec - CHARGE_MIN_HOLD_SEC) / span));
}

/** Maps normalized charge ratio (0..1) into combat power, stamina cost, and guard-break properties. */
export function getChargeProfile(rawRatio: number, maxThreshold = 0.92): ChargeProfile {
  const ratio = Math.max(0, Math.min(1, rawRatio));
  const tier2Cut = maxThreshold < 0.9 ? 0.58 : CHARGE_TIER2_THRESHOLD;
  if (ratio <= 0.01) {
    return {
      tier: 0,
      ratio: 0,
      damageMul: 1,
      bossStaminaMul: 1,
      guardPressure: 1,
      breaksGuard: false,
      launchStaminaExtra: 0,
      hitStopBonus: 0,
      shakeBonus: 0,
      punchDurMul: 1,
      callout: null,
      accentColor: '#F59E0B',
    };
  }
  if (ratio < tier2Cut) {
    return {
      tier: 1,
      ratio,
      damageMul: 1.24 + ratio * 0.66,
      bossStaminaMul: 1.48,
      guardPressure: 1.9,
      breaksGuard: false,
      launchStaminaExtra: 0.65 + ratio * 1.15,
      hitStopBonus: 0.032,
      shakeBonus: 6,
      punchDurMul: 1.08,
      callout: 'POWER BLOW!',
      accentColor: '#F59E0B',
    };
  }
  const over = (ratio - tier2Cut) / Math.max(0.05, 1 - tier2Cut);
  return {
    tier: 2,
    ratio,
    damageMul: 1.74 + over * 0.54,
    bossStaminaMul: 2.15,
    guardPressure: 3.5,
    breaksGuard: true,
    launchStaminaExtra: 1.65 + ratio * 0.95,
    hitStopBonus: 0.068,
    shakeBonus: 13,
    punchDurMul: 1.16,
    callout: ratio >= maxThreshold ? 'MAX HAYMAKER!!' : 'HEAVY CRUSH!',
    accentColor: ratio >= maxThreshold ? '#EF4444' : '#FDE047',
  };
}

/**
 * Unified keyboard resolver shared across FightArena and TrainingGym.
 * Supports:
 * - Two-Handed Fighting Layout (WASD / Shift + U/I/J/K + Space)
 * - Classic / One-Handed Layout (Arrows / WASD + Q/E/Z/X or C + Space/Enter)
 */
export function resolveKeyCodeToCombatAction(code: string): CombatAction | null {
  switch (code) {
    case 'ArrowLeft':
    case 'KeyA':
      return 'DODGE_L';
    case 'ArrowRight':
    case 'KeyD':
      return 'DODGE_R';
    case 'ArrowDown':
    case 'KeyS':
      return 'DUCK';
    case 'ArrowUp':
    case 'KeyW':
    case 'ShiftLeft':
    case 'ShiftRight':
      return 'GUARD_START';
    case 'KeyQ':
    case 'KeyU':
    case 'Numpad7':
      return 'PUNCH_HL';
    case 'KeyE':
    case 'KeyI':
    case 'Numpad9':
      return 'PUNCH_HR';
    case 'KeyZ':
    case 'KeyJ':
    case 'Numpad4':
      return 'PUNCH_BL';
    case 'KeyX':
    case 'KeyC':
    case 'KeyK':
    case 'Numpad6':
      return 'PUNCH_BR';
    case 'Space':
    case 'Enter':
    case 'KeyO':
    case 'Numpad0':
      return 'STAR_UPPER';
    default:
      return null;
  }
}

export function isGuardKeyCode(code: string): boolean {
  return (
    code === 'ArrowUp' ||
    code === 'KeyW' ||
    code === 'ShiftLeft' ||
    code === 'ShiftRight'
  );
}

/** Safe micro-haptic pulse for mobile devices (silently ignored where unsupported). */
export function triggerHaptic(pattern: number | number[]): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore vibration permission blocks
    }
  }
}

export interface GamepadSnapshot {
  dodgeL: boolean;
  dodgeR: boolean;
  duck: boolean;
  guard: boolean;
  punchHL: boolean;
  punchHR: boolean;
  punchBL: boolean;
  punchBR: boolean;
  star: boolean;
  pause: boolean;
}

export const EMPTY_GAMEPAD_SNAPSHOT: GamepadSnapshot = {
  dodgeL: false,
  dodgeR: false,
  duck: false,
  guard: false,
  punchHL: false,
  punchHR: false,
  punchBL: false,
  punchBR: false,
  star: false,
  pause: false,
};

/** Polls the first connected standard Gamepad (Xbox / PlayStation / Switch Pro). */
export function readGamepadSnapshot(): GamepadSnapshot | null {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return null;
  }
  const pads = navigator.getGamepads();
  let pad: Gamepad | null = null;
  for (let i = 0; i < pads.length; i++) {
    if (pads[i] && pads[i]!.connected) {
      pad = pads[i];
      break;
    }
  }
  if (!pad) return null;

  const btn = (idx: number) => Boolean(pad!.buttons[idx]?.pressed);
  const axisX = pad.axes[0] ?? 0;
  const axisY = pad.axes[1] ?? 0;
  const dead = 0.42;

  return {
    dodgeL: btn(14) || axisX < -dead,
    dodgeR: btn(15) || axisX > dead,
    duck: btn(13) || axisY > dead,
    guard: btn(4) || btn(6) || btn(12) || axisY < -dead,
    punchHL: btn(2), // X / Square
    punchHR: btn(3), // Y / Triangle
    punchBL: btn(0), // A / Cross
    punchBR: btn(1), // B / Circle
    star: btn(5) || btn(7), // RB/R1 or RT/R2
    pause: btn(9), // Start / Options
  };
}

export interface ControlBindingGroup {
  title: string;
  items: {action: string; keys: string}[];
}

export const CONTROL_GUIDE_GROUPS: ControlBindingGroup[] = [
  {
    title: 'Two-Handed Fighting (Recommended PC)',
    items: [
      {action: 'Slip Left / Right / Duck', keys: 'A · D · S'},
      {action: 'Guard (Hold) / Parry (Tap Late)', keys: 'W or Shift'},
      {action: 'Head Strikes (Tap = Fast · Hold = Charge)', keys: 'U (Left) · I (Right)'},
      {action: 'Body Hooks (Tap = Fast · Hold = Charge)', keys: 'J (Left) · K (Right)'},
      {action: 'Star Uppercut (Hold = Charge) / Ultra K.O.', keys: 'Space or O'},
    ],
  },
  {
    title: 'Classic / Alternate Keyboard',
    items: [
      {action: 'Defense & Movement', keys: 'Arrow Keys'},
      {action: 'Head & Body Punches', keys: 'Q / E (Head) · Z / X or C (Body)'},
      {action: 'Star Uppercut · Combos · Pause', keys: 'Enter · Tab / H · P / Esc'},
    ],
  },
  {
    title: 'Touch & Gamepad (Plug & Play)',
    items: [
      {action: 'Hold-to-Charge Blow', keys: 'Hold Punch Button or Ring Quadrant'},
      {action: 'Illegal Low Blow (Groin Shot)', keys: 'Duck (S/↓) + Body Punch (J/K or Z/X)'},
      {action: 'Cancel Charge Into Defense', keys: 'Swipe or Press Slip / Duck / Guard'},
      {action: 'Controller (Xbox / PlayStation)', keys: 'Stick/D-Pad · X/Y Head · A/B Body · LB Guard · RB Star'},
    ],
  },
];
