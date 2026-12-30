import {drawLit, type LightRig} from './lighting';
import {drawBossCharacter, drawHeroBackView, type BossPose, type HeroPose, type RenderState} from './renderer';
import type {BoxerProfile, CircuitMeta, Opponent} from './types';

/** Full-body, front-facing fighters for the ring walk, the face-off and the celebration. */

export interface CastState {
  time: number;
  raise?: number;
  hp?: number;
  exposure?: number;
  robe?: {color: string; trim: string; hood?: boolean} | null;
  rig?: Partial<LightRig>;
  layer?: string;
}

const INK = '#0B0D12';

function baseState(time: number, circuit: CircuitMeta): RenderState {
  return {
    time,
    stageId: circuit.id,
    heroPose: 'IDLE',
    heroPoseT: 0,
    heroFatigued: false,
    bossPose: 'IDLE',
    bossPoseT: 0,
    bossHitSide: 'center',
    bossHitZone: 'head',
    bossAttackKind: null,
    bossAvoidDir: null,
    bossGlint: false,
    bossStunRatio: 0,
    bossDownProgress: 0,
    speedLineIntensity: 0,
    speedLineColor: '#F59E0B',
    flashAlpha: 0,
    flashColor: '#FFFFFF',
    shakeX: 0,
    shakeY: 0,
    starCutIn: 0,
    particles: [],
    callouts: [],
    smears: [],
  };
}

function satin(ctx: CanvasRenderingContext2D, x0: number, x1: number, color: string) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, shade(color, 0.55));
  g.addColorStop(0.22, shade(color, 1.35));
  g.addColorStop(0.45, color);
  g.addColorStop(0.68, shade(color, 1.18));
  g.addColorStop(1, shade(color, 0.42));
  return g;
}

function shade(hex: string, f: number) {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = (v: number) => Math.min(255, Math.max(0, Math.round(v * f)));
  return `rgb(${c((n >> 16) & 255)}, ${c((n >> 8) & 255)}, ${c(n & 255)})`;
}

interface RobeCut {
  shoulderW: number;
  shoulderY: number;
  hemY: number;
  headY: number;
}

function drawRobeBack(ctx: CanvasRenderingContext2D, cut: RobeCut, color: string, trim: string, t: number, hood: boolean) {
  const {shoulderW: sw, shoulderY: sy, hemY, headY} = cut;
  const wave = Math.sin(t * 5.4) * 7;
  ctx.fillStyle = shade(color, 0.5);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-sw, sy);
  ctx.quadraticCurveTo(-sw - 26, (sy + hemY) / 2, -sw - 14 + wave, hemY);
  ctx.lineTo(sw + 14 + wave, hemY);
  ctx.quadraticCurveTo(sw + 26, (sy + hemY) / 2, sw, sy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (hood) {
    ctx.fillStyle = satin(ctx, -54, 54, color);
    ctx.beginPath();
    ctx.moveTo(-sw * 0.72, sy + 10);
    ctx.bezierCurveTo(-62, headY - 6, -44, headY - 66, 0, headY - 70);
    ctx.bezierCurveTo(44, headY - 66, 62, headY - 6, sw * 0.72, sy + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = shade(color, 0.32);
    ctx.beginPath();
    ctx.ellipse(0, headY - 6, 42, 50, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 6;
    ctx.stroke();
  }
}

/** Open front panels: sleeves, lapels and hem, worn over the torso and under the gloves. */
function drawRobeFront(ctx: CanvasRenderingContext2D, cut: RobeCut, color: string, trim: string, t: number) {
  const {shoulderW: sw, shoulderY: sy, hemY} = cut;
  const wave = Math.sin(t * 5.4) * 5;
  [-1, 1].forEach((d) => {
    ctx.fillStyle = satin(ctx, d < 0 ? -sw : 6, d < 0 ? -6 : sw, color);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(d * 16, sy - 12);
    ctx.quadraticCurveTo(d * sw * 0.7, sy - 14, d * (sw + 8), sy + 8);
    ctx.quadraticCurveTo(d * (sw + 14), (sy + hemY) / 2, d * (sw + 9) + wave, hemY);
    ctx.lineTo(d * 26 + wave, hemY + 3);
    ctx.quadraticCurveTo(d * 40, (sy + hemY) / 2, d * 34, sy + 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lapel and hem in the second colour
    ctx.strokeStyle = trim;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(d * 17, sy - 8);
    ctx.lineTo(d * 35, sy + 44);
    ctx.quadraticCurveTo(d * 42, (sy + hemY) / 2, d * 29 + wave, hemY - 2);
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(d * 27 + wave, hemY - 5);
    ctx.lineTo(d * (sw + 6) + wave, hemY - 7);
    ctx.stroke();
    // Fold
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(d * (sw - 14), sy + 30);
    ctx.quadraticCurveTo(d * (sw - 8), (sy + hemY) / 2, d * (sw - 18) + wave, hemY - 12);
    ctx.stroke();
  });
}

function groundShadow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  g.addColorStop(0.6, 'rgba(0, 0, 0, 0.3)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.2);
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
}

/** Height of a fighter in drawing units, used to fit him to the frame. */
export const HERO_UNITS = 300;
export const BOSS_UNITS = 290;

export function castHero(
  ctx: CanvasRenderingContext2D,
  x: number,
  ground: number,
  scale: number,
  boxer: BoxerProfile,
  circuit: CircuitMeta,
  pose: HeroPose,
  cast: CastState,
) {
  groundShadow(ctx, x, ground, 108 * scale);
  const state: RenderState = {
    ...baseState(cast.time, circuit),
    heroPose: pose,
    raise: cast.raise,
    heroHpRatio: cast.hp ?? 1,
    fullBody: true,
  };
  const cut: RobeCut = {shoulderW: 70, shoulderY: -146, hemY: 34, headY: -176};
  const stride = pose === 'WALK' ? Math.sin(cast.time * 5.4) : 0;
  const draw = (c: CanvasRenderingContext2D) => {
    c.save();
    c.translate(x, ground - 84 * scale);
    const inRobe = (fn: () => void) => {
      c.save();
      c.translate(stride * 8 * scale, -Math.abs(stride) * 9 * scale);
      c.scale(scale, scale);
      c.rotate(stride * 0.045);
      fn();
      c.restore();
    };
    if (cast.robe) inRobe(() => drawRobeBack(c, cut, cast.robe!.color, cast.robe!.trim, cast.time, cast.robe!.hood !== false));
    drawHeroBackView(c, 0, 0, scale, boxer, {
      ...state,
      overTorso: cast.robe
        ? (cc) => drawRobeFront(cc, cut, cast.robe!.color, cast.robe!.trim, cast.time)
        : undefined,
    }, true);
    c.restore();
  };
  drawLit(
    ctx,
    cast.layer ?? 'castHero',
    {
      rimLeft: 'rgba(255, 214, 140, 0.85)',
      rimRight: 'rgba(120, 170, 255, 0.7)',
      exposure: cast.exposure,
      ...cast.rig,
    },
    draw,
  );
}

export function castBoss(
  ctx: CanvasRenderingContext2D,
  x: number,
  ground: number,
  scale: number,
  boss: Opponent,
  circuit: CircuitMeta,
  pose: BossPose,
  cast: CastState,
) {
  // Opponents carry their own size; keep some of it so big men stay big.
  const s = (scale * (0.72 + boss.scale * 0.28)) / boss.scale;
  const real = s * boss.scale;
  const shoulder = boss.build === 'titan' ? 92 : boss.build === 'broad' ? 82 : 68;
  groundShadow(ctx, x, ground, 1.5 * shoulder * real);
  const cut: RobeCut = {shoulderW: shoulder + 12, shoulderY: -180, hemY: -12, headY: -226};
  const stride = pose === 'WALK' ? Math.sin(cast.time * 5.4) : 0;
  const state: RenderState = {
    ...baseState(cast.time, circuit),
    bossPose: pose,
    noShadow: true,
    raise: cast.raise,
    bossHpRatio: cast.hp ?? 1,
    overTorso: cast.robe
      ? (cc) => drawRobeFront(cc, cut, cast.robe!.color, cast.robe!.trim, cast.time)
      : undefined,
  };
  const draw = (c: CanvasRenderingContext2D) => {
    if (cast.robe) {
      c.save();
      c.translate(x + stride * 9 * real, ground - 20 * real - Math.abs(stride) * 9 * real);
      c.scale(real, real);
      c.rotate(stride * 0.045);
      drawRobeBack(c, cut, cast.robe.color, cast.robe.trim, cast.time, cast.robe.hood === true);
      c.restore();
    }
    drawBossCharacter(c, x, ground - 20 * real, s, boss, state, false);
  };
  drawLit(
    ctx,
    cast.layer ?? 'castBoss',
    {
      rimLeft: 'rgba(120, 170, 255, 0.75)',
      rimRight: 'rgba(255, 190, 110, 0.75)',
      exposure: cast.exposure,
      ...cast.rig,
    },
    draw,
  );
  return real;
}
