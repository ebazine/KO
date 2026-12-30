import {getStageBackdropImage, getStageLightingPalette} from './stageAssets';
import type {CircuitMeta} from './types';

/** Shared set pieces for the ring walk, the fight and the celebration. */

export const DISPLAY_FONT = '"Big Shoulders Display", "Arial Narrow", sans-serif';
export const TEXT_FONT = '"Plus Jakarta Sans", system-ui, sans-serif';

type Ctx = CanvasRenderingContext2D;

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const easeOut = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);
export const easeInOut = (v: number) => {
  const p = clamp01(v);
  return p * p * (3 - 2 * p);
};
/** Overshoots a little, then settles. */
export const slam = (v: number) => {
  const p = clamp01(v);
  return 1 + 2.4 * Math.pow(p - 1, 3) + 1.4 * Math.pow(p - 1, 2);
};
/** Stable pseudo-random value for an index. */
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function withAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const n = parseInt(clean, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** The painted venue, cover-fitted, with a slow push and an optional blackout. */
export function drawVenue(
  ctx: Ctx,
  w: number,
  h: number,
  circuit: CircuitMeta,
  opts: {dim?: number; zoom?: number; tint?: string; focusY?: number} = {},
) {
  ctx.fillStyle = '#060912';
  ctx.fillRect(0, 0, w, h);
  const img = getStageBackdropImage(circuit.id);
  if (img) {
    const zoom = opts.zoom ?? 1;
    const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
    let dw = w * zoom;
    let dh = dw / ratio;
    if (dh < h * zoom) {
      dh = h * zoom;
      dw = dh * ratio;
    }
    ctx.drawImage(img, (w - dw) * 0.5, (h - dh) * (opts.focusY ?? 0.4), dw, dh);
  }
  const dim = opts.dim ?? 0.5;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, `rgba(4, 6, 14, ${dim * 0.7})`);
  g.addColorStop(0.5, `rgba(4, 6, 14, ${dim * 0.75})`);
  g.addColorStop(1, `rgba(4, 6, 14, ${Math.min(1, dim * 1.35)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  if (opts.tint) {
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = opts.tint;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

/** Moving-head beams from the lighting rig. */
export function drawBeams(
  ctx: Ctx,
  w: number,
  h: number,
  t: number,
  colors: string[],
  opts: {count?: number; strength?: number; target?: number; reach?: number} = {},
) {
  const count = opts.count ?? 6;
  const strength = opts.strength ?? 0.3;
  const reach = opts.reach ?? 0.95;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const top = w * ((i + 0.5) / count);
    const aim =
      w * (opts.target ?? 0.5) + Math.sin(t * (0.5 + hash(i) * 0.5) + i * 1.9) * w * 0.42;
    const color = colors[i % colors.length];
    const g = ctx.createLinearGradient(top, 0, aim, h * reach);
    g.addColorStop(0, withAlpha(color, strength));
    g.addColorStop(0.5, withAlpha(color, strength * 0.3));
    g.addColorStop(1, withAlpha(color, 0));
    ctx.fillStyle = g;
    const spread = w * 0.07 + 18;
    ctx.beginPath();
    ctx.moveTo(top - 4, -10);
    ctx.lineTo(top + 4, -10);
    ctx.lineTo(aim + spread, h * reach);
    ctx.lineTo(aim - spread, h * reach);
    ctx.closePath();
    ctx.fill();
    // Lamp
    const lamp = ctx.createRadialGradient(top, 0, 0, top, 0, 26);
    lamp.addColorStop(0, withAlpha('#FFFFFF', Math.min(1, strength * 2.6)));
    lamp.addColorStop(1, withAlpha(color, 0));
    ctx.fillStyle = lamp;
    ctx.fillRect(top - 26, 0, 52, 26);
  }
  ctx.restore();
}

/** Front rows: heads, raised fists, phones, and camera flashes. */
export function drawCrowd(
  ctx: Ctx,
  w: number,
  y: number,
  t: number,
  opts: {energy?: number; rows?: number; phones?: boolean; tint?: string; size?: number} = {},
) {
  const energy = opts.energy ?? 0.5;
  const rows = opts.rows ?? 3;
  const size = opts.size ?? 1;
  ctx.save();
  for (let row = 0; row < rows; row++) {
    const r = (8 + row * 3.4) * size;
    const step = r * 2.5;
    const baseY = y + row * r * 1.25;
    const lum = 26 - row * 9;
    ctx.fillStyle = `rgb(${lum}, ${lum + 4}, ${lum + 18})`;
    ctx.beginPath();
    for (let i = -1; i * step < w + step; i++) {
      const id = i + row * 97;
      const x = i * step + (row % 2) * step * 0.5 + (hash(id) - 0.5) * r;
      const jump =
        Math.abs(Math.sin(t * (3.2 + hash(id) * 2.4) + id)) * r * (0.15 + energy * 0.9);
      const hy = baseY - jump + hash(id + 5) * r * 0.5;
      ctx.moveTo(x + r * 0.8, hy);
      ctx.arc(x, hy, r * 0.8, 0, Math.PI * 2);
      ctx.moveTo(x - r * 1.2, hy + r * 3.4);
      ctx.quadraticCurveTo(x - r * 1.2, hy + r * 0.8, x, hy + r * 0.8);
      ctx.quadraticCurveTo(x + r * 1.2, hy + r * 0.8, x + r * 1.2, hy + r * 3.4);
      if (hash(id + 11) < energy * 0.72) {
        const side = hash(id + 3) > 0.5 ? 1 : -1;
        const ax = x + side * r * 1.2;
        const ay = hy - r * (1.5 + Math.sin(t * 6 + id) * 0.35);
        ctx.rect(ax - r * 0.24, ay, r * 0.48, r * 2.6);
        ctx.moveTo(ax + r * 0.42, ay);
        ctx.arc(ax, ay, r * 0.42, 0, Math.PI * 2);
      }
    }
    ctx.fill();
    if (opts.phones) {
      for (let i = 0; i * step < w; i++) {
        const id = i + row * 53;
        if (hash(id + 40) > 0.2) continue;
        const x = i * step + (hash(id) - 0.5) * r;
        const py = baseY - r * (1.7 + Math.sin(t * 2 + id) * 0.2);
        ctx.fillStyle = 'rgba(206, 226, 255, 0.9)';
        ctx.fillRect(x - r * 0.24, py, r * 0.48, r * 0.78);
        ctx.fillStyle = 'rgba(160, 200, 255, 0.05)';
        ctx.beginPath();
        ctx.arc(x, py + r * 0.4, r * 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgb(${lum}, ${lum + 4}, ${lum + 18})`;
      }
    }
  }
  ctx.restore();
}

/** Camera flashes scattered through the stands. */
export function drawFlashes(ctx: Ctx, w: number, y0: number, y1: number, t: number, rate = 1) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const slots = Math.round(7 * rate);
  for (let i = 0; i < slots; i++) {
    const cycle = t * (1.1 + hash(i) * 0.9) + hash(i + 9) * 5;
    const phase = cycle % 1;
    if (phase > 0.14) continue;
    const n = Math.floor(cycle) + i * 31;
    const x = hash(n) * w;
    const y = y0 + hash(n + 7) * (y1 - y0);
    const p = 1 - phase / 0.14;
    const r = 7 + p * 18;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255, 255, 255, ${p})`);
    g.addColorStop(0.25, `rgba(214, 230, 255, ${p * 0.5})`);
    g.addColorStop(1, 'rgba(214, 230, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${p * 0.9})`;
    ctx.fillRect(x - r * 1.2, y - 0.7, r * 2.4, 1.4);
  }
  ctx.restore();
}

/** Low rolling stage smoke. */
export function drawSmoke(
  ctx: Ctx,
  w: number,
  y: number,
  t: number,
  color: string,
  strength = 0.5,
  height = 90,
) {
  ctx.save();
  for (let i = 0; i < 11; i++) {
    const speed = 9 + hash(i) * 16;
    const span = w + 260;
    const x = ((hash(i + 3) * span + t * speed * (i % 2 ? 1 : -1)) % span + span) % span - 130;
    const r = height * (0.65 + hash(i + 6) * 0.75);
    const cy = y - hash(i + 8) * height * 0.4;
    const g = ctx.createRadialGradient(x, cy, 0, x, cy, r);
    g.addColorStop(0, withAlpha(color, strength * 0.34));
    g.addColorStop(0.6, withAlpha(color, strength * 0.13));
    g.addColorStop(1, withAlpha(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, cy - r, r * 2, r * 2);
  }
  ctx.restore();
}

/** Spark fountain. `age` is seconds since ignition; it dies away after `life`. */
export function drawFountain(
  ctx: Ctx,
  x: number,
  y: number,
  height: number,
  age: number,
  color: string,
  life = 1.6,
) {
  if (age < 0 || age > life + 0.7) return;
  const power = age < life ? Math.min(1, age / 0.1) : Math.max(0, 1 - (age - life) / 0.7);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(x, y - height * 0.35, 0, x, y - height * 0.35, height * 0.75);
  glow.addColorStop(0, withAlpha(color, 0.36 * power));
  glow.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(x - height, y - height * 1.15, height * 2, height * 1.5);
  ctx.lineCap = 'round';
  for (let i = 0; i < 54; i++) {
    const cycle = 0.5 + hash(i) * 0.4;
    const local = (age + hash(i + 20) * cycle) % cycle;
    if (local > age) continue;
    const p = local / cycle;
    const vx = (hash(i + 40) - 0.5) * height * 0.85;
    const vy = height * (1.7 + hash(i + 60) * 0.8);
    const g = height * 2.5;
    const sx = x + vx * p;
    const sy = y - vy * p + g * p * p;
    const q = Math.max(0, p - 0.055);
    ctx.strokeStyle =
      i % 3 === 0 ? `rgba(255, 255, 255, ${power * (1 - p)})` : withAlpha(color, power * (1 - p));
    ctx.lineWidth = 2.6 * (1 - p * 0.6);
    ctx.beginPath();
    ctx.moveTo(x + vx * q, y - vy * q + g * q * q);
    ctx.lineTo(sx, sy);
    ctx.stroke();
  }
  ctx.restore();
}

/** Firework shell that bursts at `age` 0. */
export function drawFirework(ctx: Ctx, x: number, y: number, r: number, age: number, color: string) {
  if (age < 0 || age > 1.5) return;
  const p = age / 1.5;
  const reach = r * easeOut(p * 1.4);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 + hash(i) * 0.2;
    const d = reach * (0.55 + hash(i + 4) * 0.45);
    const px = x + Math.cos(a) * d;
    const py = y + Math.sin(a) * d + p * p * r * 0.5;
    ctx.strokeStyle = withAlpha(i % 4 === 0 ? '#FFFFFF' : color, (1 - p) * 0.95);
    ctx.lineWidth = 2.2 * (1 - p * 0.7);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * d * 0.82, y + Math.sin(a) * d * 0.82 + p * p * r * 0.4);
    ctx.lineTo(px, py);
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.2);
  g.addColorStop(0, withAlpha(color, 0.3 * (1 - p)));
  g.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4);
  ctx.restore();
}

/** Tumbling paper with real depth: near pieces are larger, faster and softer. */
export function drawConfetti(
  ctx: Ctx,
  w: number,
  h: number,
  age: number,
  colors: string[],
  count: number,
  opts: {cannons?: boolean; streamers?: number; front?: boolean} = {},
) {
  if (age < 0) return;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const near = hash(i + 2) > 0.8;
    if (opts.front !== undefined && near !== opts.front) continue;
    const z = near ? 1.9 : 0.75 + hash(i + 7) * 0.5;
    const speed = (62 + hash(i) * 74) * z;
    let x: number;
    let y: number;
    const drift = Math.sin(age * (1 + hash(i + 1)) * 1.7 + i) * 18 * z;
    if (opts.cannons && i % 2 === 0) {
      // Fired up from the corners, then falling.
      const side = i % 4 === 0 ? -1 : 1;
      const launch = hash(i + 13) * 0.4;
      const a = age - launch;
      if (a < 0) continue;
      const rise = 1 - Math.exp(-a * 2.6);
      x = w * 0.5 + side * w * 0.56 - side * w * (0.12 + hash(i + 17) * 0.86) * rise + drift * rise;
      y = h * 0.92 - h * (0.52 + hash(i + 19) * 0.52) * rise + Math.max(0, a - 0.35) * speed * 0.92;
      if (y > h + 20) y = ((y - h) % (h + 40)) - 20;
    } else {
      const span = h + 60;
      const startAt = hash(i + 23) * 1.8;
      const travel = (age - startAt) * speed;
      if (travel < 0) continue;
      x = hash(i + 29) * w + drift;
      y = (travel % span) - 30;
    }
    const spin = age * (3 + hash(i + 31) * 5) + i;
    const flip = Math.cos(spin);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin * 0.35 + i);
    ctx.scale(1, Math.abs(flip) * 0.92 + 0.08);
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = near ? 0.72 : 1;
    const s = 4.4 * z;
    if (i % 5 === 0) {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.62, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-s, -s * 0.55, s * 2, s * 1.1);
    }
    if (flip < 0) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
      ctx.fillRect(-s, -s * 0.55, s * 2, s * 1.1);
    }
    ctx.restore();
  }
  const streamers = opts.front ? 0 : opts.streamers ?? 0;
  ctx.lineCap = 'round';
  for (let i = 0; i < streamers; i++) {
    const side = i % 2 ? 1 : -1;
    const p = easeOut((age - hash(i) * 0.3) / 1.1);
    if (p <= 0) continue;
    const x0 = w * 0.5 + side * w * 0.55;
    const tipX = x0 - side * w * (0.25 + hash(i + 2) * 0.6) * p;
    const tipY = h * 0.9 - h * (0.6 + hash(i + 5) * 0.35) * p + Math.max(0, age - 0.9) * 46;
    ctx.strokeStyle = colors[(i + 1) % colors.length];
    ctx.lineWidth = 3;
    ctx.globalAlpha = Math.max(0, 0.9 - Math.max(0, age - 2.4) * 0.4);
    ctx.beginPath();
    for (let k = 0; k <= 22; k++) {
      const q = k / 22;
      const lx = tipX + side * q * 92 * p;
      const ly = tipY + q * 150 * p + Math.sin(q * 15 + age * 6 + i) * 11;
      if (k === 0) ctx.moveTo(lx, ly);
      else ctx.lineTo(lx, ly);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Size a line so it fills `maxWidth` without passing `maxSize`. */
export function fitFont(ctx: Ctx, text: string, maxWidth: number, maxSize: number, weight = 900) {
  ctx.font = `${weight} ${maxSize}px ${DISPLAY_FONT}`;
  const width = ctx.measureText(text).width;
  const size = width > maxWidth ? (maxSize * maxWidth) / width : maxSize;
  ctx.font = `${weight} ${size}px ${DISPLAY_FONT}`;
  return size;
}

/** Fight-bill lettering: a solid face with the second ink printed slightly out of register. */
export function printType(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  maxSize: number,
  face: string,
  second: string,
  align: CanvasTextAlign = 'center',
): number {
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  const size = fitFont(ctx, text, maxWidth, maxSize);
  const off = Math.max(1.5, size * 0.045);
  ctx.fillStyle = second;
  ctx.fillText(text, x + off, y + off);
  ctx.fillStyle = face;
  ctx.fillText(text, x, y);
  ctx.restore();
  return size;
}

/** Canvas ring floor seen from the front row, with ropes behind the fighters. */
export function drawRingFloor(
  ctx: Ctx,
  w: number,
  h: number,
  top: number,
  circuit: CircuitMeta,
  opts: {ropes?: boolean; glow?: string; glowStrength?: number} = {},
) {
  const lighting = getStageLightingPalette(circuit.id);
  if (opts.ropes !== false) {
    const gap = Math.max(20, h * 0.045);
    [2, 1, 0].forEach((i) => {
      const y = top - gap * (i + 0.7);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-10, y + 8);
      ctx.quadraticCurveTo(w * 0.5, y - 4, w + 10, y + 8);
      ctx.stroke();
      ctx.strokeStyle = i === 1 ? '#EDE7DA' : circuit.ropeColor;
      ctx.lineWidth = 5.5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-10, y + 6.4);
      ctx.quadraticCurveTo(w * 0.5, y - 5.6, w + 10, y + 6.4);
      ctx.stroke();
    });
  }
  const g = ctx.createLinearGradient(0, top, 0, h);
  g.addColorStop(0, '#1C2A4C');
  g.addColorStop(0.35, '#31497F');
  g.addColorStop(1, '#0B1224');
  ctx.fillStyle = g;
  ctx.fillRect(0, top, w, h - top);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const pool = ctx.createRadialGradient(w * 0.5, top + (h - top) * 0.45, 0, w * 0.5, top + (h - top) * 0.45, w * 0.62);
  pool.addColorStop(0, withAlpha(opts.glow ?? '#FFE9B8', opts.glowStrength ?? 0.42));
  pool.addColorStop(1, withAlpha(opts.glow ?? '#FFE9B8', 0));
  ctx.save();
  ctx.translate(0, top + (h - top) * 0.45);
  ctx.scale(1, 0.42);
  ctx.translate(0, -(top + (h - top) * 0.45));
  ctx.fillStyle = pool;
  ctx.fillRect(-w, top - h, w * 3, h * 3);
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = lighting.floorSheen;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, top);
  ctx.lineTo(w, top);
  ctx.stroke();
}

/** Round trophy cup, for stages where a belt is not on the line. */
export function drawCornerVignette(ctx: Ctx, w: number, h: number, strength = 0.6) {
  const v = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.35, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  v.addColorStop(0, 'rgba(0, 0, 0, 0)');
  v.addColorStop(1, `rgba(2, 4, 10, ${strength})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}
