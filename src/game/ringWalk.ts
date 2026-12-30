import {castBoss, castHero} from './castings';
import {getFighterArchetype} from './skills';
import {
  TEXT_FONT,
  clamp01,
  drawBeams,
  drawCornerVignette,
  drawCrowd,
  drawFlashes,
  drawFountain,
  drawRingFloor,
  drawSmoke,
  drawVenue,
  easeInOut,
  easeOut,
  fitFont,
  printType,
  slam,
  withAlpha,
} from './stagecraft';
import {getOpponentFightStyle} from './styles';
import type {BoxerProfile, CircuitMeta, Opponent} from './types';

/**
 * The ring walk: opponent out of the tunnel, then the player, then nose to nose.
 * Rematches skip straight to the face-off.
 */

export const WALK_SEC = 2.9;
export const FACEOFF_SEC = 3.1;
export const RING_WALK_SEC = WALK_SEC * 2 + FACEOFF_SEC;

export interface RingWalkState {
  time: number;
  elapsed: number;
  heroRecord: string;
  rounds: number;
  reducedMotion?: boolean;
}

export type RingWalkPhase = 'opponent' | 'hero' | 'faceoff';

export function ringWalkPhase(elapsed: number): {phase: RingWalkPhase; local: number} {
  if (elapsed < WALK_SEC) return {phase: 'opponent', local: elapsed};
  if (elapsed < WALK_SEC * 2) return {phase: 'hero', local: elapsed - WALK_SEC};
  return {phase: 'faceoff', local: elapsed - WALK_SEC * 2};
}

const RED = '#D7263D';
const BLUE = '#2F6FE4';
const PAPER = '#F3EAD6';
const BRASS = '#F2B83B';

export function drawRingWalkFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  circuit: CircuitMeta,
  boss: Opponent,
  boxer: BoxerProfile,
  state: RingWalkState,
) {
  const {phase, local} = ringWalkPhase(state.elapsed);
  ctx.save();
  if (phase === 'faceoff') drawFaceOff(ctx, w, h, circuit, boss, boxer, state, local);
  else drawEntrance(ctx, w, h, circuit, boss, boxer, state, local, phase === 'hero');
  ctx.restore();
}

/** Runway edges glow toward the tunnel mouth. */
function drawRunway(ctx: CanvasRenderingContext2D, w: number, h: number, horizon: number, color: string, t: number, lit: number) {
  const g = ctx.createLinearGradient(0, horizon, 0, h);
  g.addColorStop(0, '#05070F');
  g.addColorStop(1, '#151D33');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(w * 0.36, horizon);
  ctx.lineTo(w * 0.64, horizon);
  ctx.lineTo(w * 1.12, h);
  ctx.lineTo(-w * 0.12, h);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 9; k++) {
    const p = ((k + (t * 1.4) % 1) / 9) ** 2.1;
    const y = horizon + (h - horizon) * p;
    const half = w * (0.14 + 0.48 * p);
    const a = lit * (0.25 + p * 0.75);
    [-1, 1].forEach((d) => {
      const x = w * 0.5 + d * half;
      const r = 5 + p * 34;
      const lamp = ctx.createRadialGradient(x, y, 0, x, y, r);
      lamp.addColorStop(0, `rgba(255, 255, 255, ${a})`);
      lamp.addColorStop(0.25, withAlpha(color, a * 0.8));
      lamp.addColorStop(1, withAlpha(color, 0));
      ctx.fillStyle = lamp;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    });
  }
  // Light spilling out of the tunnel
  const mouth = ctx.createRadialGradient(w * 0.5, horizon, 0, w * 0.5, horizon, w * 0.6);
  mouth.addColorStop(0, withAlpha(color, 0.75 * lit));
  mouth.addColorStop(0.4, withAlpha(color, 0.22 * lit));
  mouth.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = mouth;
  ctx.fillRect(0, horizon - w * 0.6, w, w * 1.2);
  ctx.restore();
}

function drawEntrance(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  circuit: CircuitMeta,
  boss: Opponent,
  boxer: BoxerProfile,
  state: RingWalkState,
  local: number,
  isHero: boolean,
) {
  const t = state.time;
  const corner = isHero ? RED : BLUE;
  const reveal = 0.72;
  const lit = easeOut((local - reveal) / 0.18);
  const walk = easeInOut(local / WALK_SEC);
  const tall = h > w * 1.05;
  const horizon = h * (tall ? 0.42 : 0.4);
  const bigVenue = circuit.stageNumber >= 3;

  drawVenue(ctx, w, h, circuit, {dim: 0.86 - lit * 0.3, zoom: 1.15 + walk * 0.12, focusY: 0.3});
  drawBeams(ctx, w, h, t, [corner, '#FFFFFF', corner], {
    count: tall ? 5 : 9,
    strength: 0.12 + lit * 0.26,
    reach: 0.9,
  });

  // The name is part of the set, so he walks out in front of it.
  const name = isHero ? boxer.name : boss.name;
  const words = name.toUpperCase().split(' ');
  const lines = words.length > 1 ? [words.slice(0, -1).join(' '), words[words.length - 1]] : words;
  const nameP = slam((local - reveal) / 0.34);
  if (nameP > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, nameP * 1.4);
    ctx.translate(w * 0.5, h * (tall ? 0.235 : 0.42));
    ctx.scale(2 - nameP, 2 - nameP);
    const maxW = w * (tall ? 0.94 : lines.length > 1 ? 0.34 : 0.8);
    const maxS = tall ? w * 0.36 : h * 0.34;
    const second = lines.length > 1 ? fitFont(ctx, lines[1], maxW, maxS) : 0;
    printType(ctx, lines[0], tall || lines.length < 2 ? 0 : -w * 0.3, 0, maxW, maxS, PAPER, corner);
    if (second && !tall) printType(ctx, lines[1], w * 0.3, 0, maxW, maxS, PAPER, corner);
    else if (second) printType(ctx, lines[1], 0, second * 0.86, maxW, maxS, PAPER, corner);
    ctx.restore();
  }

  drawCrowd(ctx, w, horizon - 4, t, {energy: 0.35 + lit * 0.6, rows: 2, phones: bigVenue, size: 0.8});
  drawRunway(ctx, w, h, horizon, corner, t, 0.35 + lit * 0.65);

  const units = 306;
  const fit = Math.min((h * (tall ? 0.56 : 0.72)) / units, (w * 0.92) / 260);
  const scale = fit * (0.62 + walk * 0.42);
  const ground = horizon + (h - horizon) * (0.4 + walk * 0.43);

  if (bigVenue) {
    const reach = h * 0.34;
    drawFountain(ctx, w * (tall ? 0.09 : 0.24), ground - h * 0.03, reach, local - reveal, isHero ? '#FF8A3D' : '#6FB3FF', 1.1);
    drawFountain(ctx, w * (tall ? 0.91 : 0.76), ground - h * 0.03, reach, local - reveal, isHero ? '#FF8A3D' : '#6FB3FF', 1.1);
  }
  drawSmoke(ctx, w, ground - h * 0.04, t, corner, 0.42 + lit * 0.2, h * 0.13);

  const cast = {
    time: t,
    exposure: 0.05 + lit * 0.95,
    rig: {
      rimLeft: withAlpha(isHero ? '#FFB45E' : '#8CC4FF', 0.95),
      rimRight: withAlpha(isHero ? '#FF5B6E' : '#FFFFFF', 0.85),
      rim: 3,
    },
    layer: 'walk',
  };
  if (isHero) {
    castHero(ctx, w * 0.5, ground, scale, boxer, circuit, 'WALK', {
      ...cast,
      robe: {color: robeColor(boxer.shortsColor, boxer.gloveColor), trim: boxer.shortsTrim, hood: true},
    });
  } else {
    castBoss(ctx, w * 0.5, ground, scale, boss, circuit, 'WALK', {
      ...cast,
      robe: boss.hasCape ? null : {color: robeColor(boss.gloveColor, boss.accentColor), trim: boss.trimColor},
    });
  }
  drawSmoke(ctx, w, ground + h * 0.05, t + 40, '#C9D6F2', 0.24, h * 0.09);
  drawFlashes(ctx, w, h * 0.08, horizon, t, bigVenue ? 1.6 : 0.7);
  drawCornerVignette(ctx, w, h, 0.5);

  // Announcer's card
  const cardP = easeOut((local - reveal - 0.25) / 0.35);
  if (cardP > 0) {
    const lineA = isHero
      ? `${boxer.nickname}, ${getFighterArchetype(boxer.skills)}`
      : `${boss.title} from ${boss.city}`;
    const lineB = isHero ? `Record ${state.heroRecord}` : `Record ${boss.record}, ${boss.weight}`;
    const cw = Math.min(w - 28, 430);
    const ch = 66;
    const cx = (w - cw) / 2;
    const cy = h - ch - Math.max(18, h * 0.035) + (1 - cardP) * 60;
    ctx.save();
    ctx.globalAlpha = cardP;
    ctx.fillStyle = PAPER;
    ctx.fillRect(cx, cy, cw, ch);
    ctx.fillStyle = corner;
    ctx.fillRect(cx, cy, 10, ch);
    ctx.fillRect(cx + cw - 10, cy, 10, ch);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#14192B';
    fitFont(ctx, lineA, cw - 48, 27, 800);
    ctx.fillText(lineA, w * 0.5, cy + 32);
    ctx.font = `600 13px ${TEXT_FONT}`;
    ctx.fillStyle = '#4B5470';
    ctx.fillText(lineB, w * 0.5, cy + 52);
    ctx.restore();
  }

  // House lights snap on
  const snap = state.reducedMotion ? 0 : clamp01(1 - Math.abs(local - reveal) / 0.13);
  if (snap > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${snap * 0.7})`;
    ctx.fillRect(0, 0, w, h);
  }
  const cut = clamp01(1 - local / 0.22) + clamp01((local - (WALK_SEC - 0.16)) / 0.16);
  if (cut > 0) {
    ctx.fillStyle = `rgba(3, 5, 11, ${Math.min(1, cut)})`;
    ctx.fillRect(0, 0, w, h);
  }
}

/** A robe that would vanish against the dark takes the glove colour instead. */
function robeColor(first: string, second: string): string {
  const n = parseInt(first.replace('#', ''), 16);
  const lum = 0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255);
  return lum < 46 ? second : first;
}

function drawFaceOff(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  circuit: CircuitMeta,
  boss: Opponent,
  boxer: BoxerProfile,
  state: RingWalkState,
  local: number,
) {
  const t = state.time;
  const tall = h > w * 1.05;
  const push = easeOut(local / 0.5);
  const floor = h * (tall ? 0.63 : 0.68);

  drawVenue(ctx, w, h, circuit, {dim: 0.55, zoom: 1.08 + local * 0.012, focusY: 0.35});
  // The two corners meet on a hard diagonal.
  const split = (side: -1 | 1, color: string) => {
    ctx.save();
    ctx.beginPath();
    const top = w * 0.5 + h * 0.07;
    const bottom = w * 0.5 - h * 0.07;
    if (side < 0) {
      ctx.moveTo(-10, 0);
      ctx.lineTo(top, 0);
      ctx.lineTo(bottom, h);
      ctx.lineTo(-10, h);
    } else {
      ctx.moveTo(w + 10, 0);
      ctx.lineTo(top, 0);
      ctx.lineTo(bottom, h);
      ctx.lineTo(w + 10, h);
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(side < 0 ? 0 : w, 0, w * 0.5, 0);
    g.addColorStop(0, withAlpha(color, 0.86));
    g.addColorStop(1, withAlpha(color, 0.3));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  };
  split(-1, '#9E1B2F');
  split(1, '#1C3F96');
  drawBeams(ctx, w, h, t, ['#FFFFFF', '#FFE2A8'], {count: tall ? 4 : 8, strength: 0.2, reach: 0.75});
  drawCrowd(ctx, w, floor - h * 0.15, t, {energy: 0.8, rows: 3, phones: circuit.stageNumber >= 3, size: tall ? 0.85 : 1.1});
  drawRingFloor(ctx, w, h, floor, circuit, {glowStrength: 0.34});

  const gap = tall ? 0.255 : 0.17;
  const slide = (1 - push) * w * 0.6;
  const lean = easeInOut((local - 0.5) / 2.2) * w * (tall ? 0.012 : 0.03);
  const scale = Math.min((h * (tall ? 0.42 : 0.62)) / 290, (w * (tall ? 0.52 : 0.26)) / 190);
  const ground = floor + (h - floor) * (tall ? 0.2 : 0.34);
  castBoss(ctx, w * (0.5 + gap) + slide - lean, ground, scale, boss, circuit, 'FACEOFF', {
    time: t,
    layer: 'walk',
    rig: {rimLeft: 'rgba(255, 92, 112, 0.9)', rimRight: 'rgba(120, 180, 255, 0.95)', rim: 2.8},
  });
  castHero(ctx, w * (0.5 - gap) - slide + lean, ground + 4, scale, boxer, circuit, 'FACEOFF', {
    time: t + 0.7,
    layer: 'walk',
    rig: {rimLeft: 'rgba(255, 180, 94, 0.95)', rimRight: 'rgba(110, 160, 255, 0.9)', rim: 2.8},
  });
  drawFlashes(ctx, w, h * 0.12, floor - h * 0.1, t, 2);
  drawCornerVignette(ctx, w, h, 0.5);

  // VS
  const vs = slam((local - 0.34) / 0.3);
  if (vs > 0) {
    ctx.save();
    ctx.translate(w * 0.5, h * (tall ? 0.29 : 0.36));
    ctx.rotate(-0.07);
    ctx.scale(2.2 - vs * 1.2, 2.2 - vs * 1.2);
    ctx.globalAlpha = Math.min(1, vs * 1.3);
    printType(ctx, 'VS', 0, 0, w * 0.4, Math.min(w * 0.23, h * 0.2), BRASS, '#0B0F1D');
    ctx.restore();
  }

  drawBill(ctx, w, h, circuit, boss, boxer, state, local, tall);

  const out = clamp01((local - (FACEOFF_SEC - 0.18)) / 0.18);
  if (out > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${state.reducedMotion ? 0 : out})`;
    ctx.fillRect(0, 0, w, h);
  }
  const start = clamp01(1 - local / 0.16);
  if (start > 0) {
    ctx.fillStyle = `rgba(3, 5, 11, ${start})`;
    ctx.fillRect(0, 0, w, h);
  }
}

/** Tale of the tape, set as a printed fight bill. */
function drawBill(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  circuit: CircuitMeta,
  boss: Opponent,
  boxer: BoxerProfile,
  state: RingWalkState,
  local: number,
  tall: boolean,
) {
  const p = easeOut((local - 0.5) / 0.4);
  if (p <= 0) return;
  // Header
  ctx.save();
  ctx.globalAlpha = p;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const head = `${circuit.name}, bout ${boss.rank}`;
  ctx.fillStyle = PAPER;
  fitFont(ctx, head, w * 0.8, Math.min(34, h * 0.05), 800);
  ctx.fillText(head, w * 0.5, h * (tall ? 0.085 : 0.11));
  ctx.restore();

  const rows: [string, string, string][] = [
    [state.heroRecord, 'Record', boss.record],
    [getFighterArchetype(boxer.skills), 'Style', getOpponentFightStyle(boss).label],
    [String(state.rounds), 'Rounds', '3 knockdowns ends it'],
  ];
  const bw = Math.min(w - 24, tall ? 470 : 560);
  const rowH = tall ? 34 : 27;
  const bh = 54 + rowH * 2 + 12;
  const x = (w - bw) / 2;
  const y = h - bh - (tall ? Math.max(20, h * 0.045) : 12) + (1 - p) * 80;
  ctx.save();
  ctx.globalAlpha = p;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(x + 5, y + 6, bw, bh);
  ctx.fillStyle = PAPER;
  ctx.fillRect(x, y, bw, bh);
  ctx.strokeStyle = '#14192B';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 5, y + 5, bw - 10, bh - 10);
  ctx.fillStyle = RED;
  ctx.fillRect(x, y, 5, bh);
  ctx.fillStyle = BLUE;
  ctx.fillRect(x + bw - 5, y, 5, bh);

  ctx.textBaseline = 'alphabetic';
  const half = bw * 0.5 - 34;
  ctx.fillStyle = '#A51C31';
  ctx.textAlign = 'left';
  fitFont(ctx, boxer.name.toUpperCase(), half, 32);
  ctx.fillText(boxer.name.toUpperCase(), x + 18, y + 40);
  ctx.fillStyle = '#1D47A8';
  ctx.textAlign = 'right';
  fitFont(ctx, boss.name.toUpperCase(), half, 32);
  ctx.fillText(boss.name.toUpperCase(), x + bw - 18, y + 40);

  rows.slice(0, 2).forEach(([left, label, right], i) => {
    const q = easeOut((local - 0.72 - i * 0.14) / 0.3);
    const ry = y + 54 + rowH * i;
    ctx.globalAlpha = p * q;
    ctx.strokeStyle = 'rgba(20, 25, 43, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 18, ry);
    ctx.lineTo(x + bw - 18, ry);
    ctx.stroke();
    const base = ry + rowH * 0.68;
    ctx.fillStyle = '#5B6480';
    ctx.textAlign = 'center';
    ctx.font = `600 12px ${TEXT_FONT}`;
    ctx.fillText(label, x + bw * 0.5, base);
    ctx.fillStyle = '#14192B';
    ctx.textAlign = 'left';
    fitFont(ctx, left, half - 6, 20, 800);
    ctx.fillText(left, x + 18, base);
    ctx.textAlign = 'right';
    fitFont(ctx, right, half - 6, 20, 800);
    ctx.fillText(right, x + bw - 18, base);
  });
  ctx.restore();
}
