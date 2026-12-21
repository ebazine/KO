import type {AttackKind, BoxerProfile, CircuitMeta, Opponent} from './types';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'drop' | 'spark' | 'star' | 'ink';
}

export interface ComicCallout {
  text: string;
  x: number;
  y: number;
  color: string;
  bg: string;
  scale: number;
  rot: number;
  life: number;
  maxLife: number;
}

export interface SmearArc {
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  life: number;
  maxLife: number;
}

export type HeroPose =
  | 'IDLE'
  | 'DODGE_L'
  | 'DODGE_R'
  | 'DUCK'
  | 'GUARD'
  | 'PUNCH_HL'
  | 'PUNCH_HR'
  | 'PUNCH_BL'
  | 'PUNCH_BR'
  | 'STAR_UPPER'
  | 'HIT'
  | 'FATIGUED'
  | 'DOWN';

export type BossPose =
  | 'IDLE'
  | 'TAUNT'
  | 'WINDUP'
  | 'FEINT'
  | 'STRIKE'
  | 'RECOVERY'
  | 'BLOCK'
  | 'HIT'
  | 'STUNNED'
  | 'KNOCKDOWN'
  | 'GETUP';

export interface RenderState {
  time: number;
  heroPose: HeroPose;
  heroPoseT: number;
  heroFatigued: boolean;
  heroSlipLean?: 'left' | 'right' | 'duck' | null;
  bossPose: BossPose;
  bossPoseT: number;
  bossHitSide: 'left' | 'right' | 'center';
  bossHitZone: 'head' | 'body';
  bossAttackKind: AttackKind | null;
  bossAvoidDir: 'left' | 'right' | 'duck' | 'either_side' | null;
  bossGlint: boolean;
  bossStunRatio: number;
  bossDownProgress: number;
  speedLineIntensity: number;
  speedLineColor: string;
  flashAlpha: number;
  flashColor: string;
  shakeX: number;
  shakeY: number;
  starCutIn: number;
  particles: Particle[];
  callouts: ComicCallout[];
  smears: SmearArc[];
}

const INK = '#0D0F14';

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
  return `rgb(${r},${g},${b})`;
}

export function drawArenaBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  circuit: CircuitMeta,
  time: number,
) {
  // Backdrop gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (circuit.id === 'tv') {
    bg.addColorStop(0, '#0C1020');
    bg.addColorStop(0.56, '#1E2544');
    bg.addColorStop(1, '#10131F');
  } else if (circuit.id === 'syndicate') {
    bg.addColorStop(0, '#140F0D');
    bg.addColorStop(0.56, '#2B2019');
    bg.addColorStop(1, '#120F0E');
  } else {
    bg.addColorStop(0, '#111015');
    bg.addColorStop(0.56, '#2A1D22');
    bg.addColorStop(1, '#0F1014');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle halftone sky texture
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  const step = Math.max(14, Math.floor(w / 32));
  for (let y = 12; y < h * 0.62; y += step) {
    for (let x = (Math.floor(y / step) % 2) * (step / 2); x < w; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Circuit-specific arena architecture
  const horizon = h * 0.54;
  ctx.save();
  if (circuit.id === 'tv') {
    // Glowing studio screens & spotlight cones
    const sweep = Math.sin(time * 0.7) * 0.08;
    const drawBeam = (bx: number, angle: number, color: string) => {
      ctx.save();
      ctx.translate(bx, 0);
      ctx.rotate(angle);
      const grad = ctx.createLinearGradient(0, 0, 0, h * 0.75);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.lineTo(24, 0);
      ctx.lineTo(130, h * 0.75);
      ctx.lineTo(-130, h * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawBeam(w * 0.22, -0.26 + sweep, 'rgba(56, 189, 248, 0.14)');
    drawBeam(w * 0.78, 0.26 - sweep, 'rgba(220, 38, 38, 0.14)');

    // Studio monitor silhouettes
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.fillStyle = 'rgba(15,23,42,0.72)';
    const mw = w * 0.2;
    const mh = h * 0.14;
    ctx.fillRect(w * 0.06, h * 0.14, mw, mh);
    ctx.strokeRect(w * 0.06, h * 0.14, mw, mh);
    ctx.fillRect(w * 0.74, h * 0.14, mw, mh);
    ctx.strokeRect(w * 0.74, h * 0.14, mw, mh);
    // Blinking ON AIR dot inside monitor (diegetic studio prop)
    ctx.fillStyle = Math.sin(time * 3) > 0 ? '#DC2626' : '#7F1D1D';
    ctx.fillRect(w * 0.08, h * 0.16, 18, 7);
    ctx.fillRect(w * 0.76, h * 0.16, 18, 7);
  } else if (circuit.id === 'syndicate') {
    // Underground industrial coils & hazard glow
    const coilPositions = [w * 0.13, w * 0.87];
    coilPositions.forEach((cx) => {
      ctx.fillStyle = '#2A221E';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillRect(cx - 16, h * 0.16, 32, horizon - h * 0.16);
      ctx.strokeRect(cx - 16, h * 0.16, 32, horizon - h * 0.16);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#B45309';
        ctx.fillRect(cx - 24, h * 0.2 + i * 24, 48, 8);
      }
      // Coil electric flicker
      const glow = ctx.createRadialGradient(cx, h * 0.15, 2, cx, h * 0.15, 64);
      glow.addColorStop(0, 'rgba(245, 158, 11, 0.36)');
      glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, h * 0.15, 64, 0, Math.PI * 2);
      ctx.fill();
      if (Math.sin(time * 18 + cx) > 0.35) {
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, h * 0.15);
        ctx.lineTo(cx + Math.sin(time * 40) * 28, h * 0.08);
        ctx.lineTo(cx + Math.cos(time * 32) * 42, h * 0.03);
        ctx.stroke();
      }
    });
  } else {
    // Marble coliseum pillars & banners
    const cols = 6;
    for (let i = 0; i < cols; i++) {
      const px = (w / (cols - 1)) * i;
      ctx.fillStyle = 'rgba(235, 228, 214, 0.12)';
      ctx.fillRect(px - 18, h * 0.04, 36, horizon - h * 0.04);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px - 18, h * 0.04, 36, horizon - h * 0.04);
    }
    // Royal crimson banners
    [w * 0.18, w * 0.82].forEach((bx) => {
      ctx.fillStyle = '#7F1D1D';
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx - 22, h * 0.05);
      ctx.lineTo(bx + 22, h * 0.05);
      ctx.lineTo(bx + 22, h * 0.38);
      ctx.lineTo(bx, h * 0.34);
      ctx.lineTo(bx - 22, h * 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    // Overhead spotlight
    const spot = ctx.createRadialGradient(w * 0.5, h * 0.32, 20, w * 0.5, h * 0.32, w * 0.45);
    spot.addColorStop(0, 'rgba(253, 224, 71, 0.18)');
    spot.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();

  // Crowd silhouettes row
  ctx.save();
  ctx.fillStyle = 'rgba(8, 10, 16, 0.78)';
  const heads = 22;
  for (let i = 0; i <= heads; i++) {
    const cx = (w / heads) * i;
    const bounce = Math.sin(time * 3.5 + i * 1.3) * 3;
    ctx.beginPath();
    ctx.arc(cx, horizon - 14 + bounce, 14 + (i % 3) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 18, horizon - 6 + bounce, 36, 40);
  }
  ctx.restore();

  // Boxing ring mat perspective
  ctx.save();
  ctx.fillStyle = circuit.matColor;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, horizon + 12);
  ctx.lineTo(w * 0.12, horizon - 6);
  ctx.lineTo(w * 0.88, horizon - 6);
  ctx.lineTo(w, horizon + 12);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Subtle floor grid perspective lines
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + i * (w * 0.08), horizon - 6);
    ctx.lineTo(w * 0.5 + i * (w * 0.24), h);
    ctx.stroke();
  }

  // Center ring emblem ring
  ctx.strokeStyle = circuit.accentColor;
  ctx.globalAlpha = 0.24;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.74, w * 0.34, h * 0.12, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Ropes
  const ropeYs = [horizon - 10, horizon - 40, horizon - 70];
  ropeYs.forEach((ry, idx) => {
    const color = idx === 1 ? '#F4F1EA' : circuit.ropeColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, ry + 10);
    ctx.lineTo(w * 0.11, ry);
    ctx.lineTo(w * 0.89, ry);
    ctx.lineTo(w, ry + 10);
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, ry + 10);
    ctx.lineTo(w * 0.11, ry);
    ctx.lineTo(w * 0.89, ry);
    ctx.lineTo(w, ry + 10);
    ctx.stroke();
  });

  // Corner turnbuckle posts
  [w * 0.11, w * 0.89].forEach((px, idx) => {
    ctx.fillStyle = idx === 0 ? circuit.accentColor : '#F4F1EA';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.fillRect(px - 10, horizon - 88, 20, 96);
    ctx.strokeRect(px - 10, horizon - 88, 20, 96);
    if (circuit.id === 'syndicate') {
      ctx.save();
      ctx.beginPath();
      ctx.rect(px - 10, horizon - 88, 20, 96);
      ctx.clip();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      for (let sy = horizon - 90; sy < horizon + 20; sy += 18) {
        ctx.beginPath();
        ctx.moveTo(px - 16, sy);
        ctx.lineTo(px + 16, sy + 14);
        ctx.stroke();
      }
      ctx.restore();
    }
  });
  ctx.restore();
}

function drawSpeedLines(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  intensity: number,
  color: string,
  time: number,
) {
  if (intensity <= 0.02) return;
  ctx.save();
  ctx.translate(w * 0.5, h * 0.44);
  const count = Math.floor(20 + intensity * 26);
  const maxR = Math.hypot(w, h) * 0.72;
  ctx.globalAlpha = Math.min(0.88, intensity * 0.85);
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.sin(time * 24 + i * 7.1) * 0.04;
    const innerR = maxR * (0.34 + ((Math.sin(i * 19.3 + time * 18) + 1) * 0.14));
    const spread = 0.012 + (i % 3) * 0.008;
    ctx.fillStyle = i % 4 === 0 ? color : '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * innerR, Math.sin(angle) * innerR);
    ctx.lineTo(Math.cos(angle - spread) * maxR, Math.sin(angle - spread) * maxR);
    ctx.lineTo(Math.cos(angle + spread) * maxR, Math.sin(angle + spread) * maxR);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawCelGlove(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  trimColor: string,
  style: BoxerProfile['gloveStyle'] | 'boss',
  facing: 'front' | 'back',
  rot = 0,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Main mitt body
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(3, r * 0.12);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.02, r * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cel shadow crescent
  ctx.fillStyle = shadeHex(color, 0.68);
  ctx.beginPath();
  ctx.ellipse(r * 0.16, r * 0.2, r * 0.72, r * 0.56, 0.2, 0, Math.PI);
  ctx.fill();

  // Highlight stripe
  ctx.strokeStyle = 'rgba(255,255,255,0.58)';
  ctx.lineWidth = Math.max(2, r * 0.11);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-r * 0.12, -r * 0.16, r * 0.52, Math.PI * 1.08, Math.PI * 1.72);
  ctx.stroke();

  // Special style details
  if (style === 'tiger') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(2.5, r * 0.1);
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.25);
    ctx.lineTo(-r * 0.15, -r * 0.05);
    ctx.moveTo(r * 0.1, -r * 0.55);
    ctx.lineTo(r * 0.22, -r * 0.12);
    ctx.moveTo(r * 0.48, -r * 0.2);
    ctx.lineTo(r * 0.25, r * 0.12);
    ctx.stroke();
  } else if (style === 'thunder') {
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.52);
    ctx.lineTo(-r * 0.26, r * 0.02);
    ctx.lineTo(r * 0.02, r * 0.02);
    ctx.lineTo(-r * 0.16, r * 0.48);
    ctx.lineTo(r * 0.28, -r * 0.12);
    ctx.lineTo(0, -r * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'heavy-ink') {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, -r * 0.4);
    ctx.lineTo(r * 0.3, -r * 0.25);
    ctx.moveTo(-r * 0.48, r * 0.02);
    ctx.lineTo(r * 0.25, r * 0.18);
    ctx.stroke();
  }

  // Thumb lobe
  const thumbX = facing === 'front' ? -r * 0.72 : r * 0.68;
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2.5, r * 0.1);
  ctx.beginPath();
  ctx.ellipse(thumbX, r * 0.16, r * 0.34, r * 0.44, facing === 'front' ? -0.45 : 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cuff band
  const cuffColor = style === 'gold-tape' ? '#F59E0B' : trimColor;
  ctx.fillStyle = cuffColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2.5, r * 0.11);
  ctx.beginPath();
  ctx.roundRect(-r * 0.62, r * 0.56, r * 1.24, r * 0.46, 6);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawBossCharacter(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  scale: number,
  boss: Opponent,
  state: RenderState,
  portraitOnly = false,
) {
  const s = scale * boss.scale;
  const t = state.time;

  let offsetX = 0;
  let offsetY = Math.sin(t * 4.2 * boss.idleSpeed) * 7;
  let tilt = Math.sin(t * 2.1 * boss.idleSpeed) * 0.03;
  let lGloveX = -76;
  let lGloveY = -128 + Math.sin(t * 4.2 * boss.idleSpeed + 0.8) * 9;
  let rGloveX = 76;
  let rGloveY = -128 + Math.cos(t * 4.2 * boss.idleSpeed) * 9;
  let lGloveScale = 1;
  let rGloveScale = 1;
  let headY = -222;
  let headTilt = 0;
  let mouth: 'smirk' | 'yell' | 'o' | 'grimace' | 'dizzy' = 'smirk';
  let eyes: 'normal' | 'angry' | 'wide' | 'x' = 'angry';

  if (!portraitOnly) {
    if (state.bossPose === 'TAUNT') {
      offsetY = -Math.abs(Math.sin(t * 14)) * 18;
      lGloveY = -195;
      rGloveY = -195;
      mouth = 'yell';
    } else if (state.bossPose === 'BLOCK') {
      lGloveX = -26;
      rGloveX = 26;
      lGloveY = -168;
      rGloveY = -168;
      offsetY = 6;
      eyes = 'normal';
      mouth = 'grimace';
    } else if (state.bossPose === 'WINDUP' || state.bossPose === 'FEINT') {
      const p = Math.min(1, state.bossPoseT);
      const feintMul = state.bossPose === 'FEINT' ? 0.5 : 1;
      mouth = 'yell';
      eyes = 'wide';
      if (state.bossAttackKind === 'left_hook') {
        offsetX = -32 * p * feintMul;
        tilt = -0.18 * p * feintMul;
        lGloveX = -155 * p - 65 * (1 - p);
        lGloveY = -175 - 25 * p;
        lGloveScale = 1.15;
      } else if (state.bossAttackKind === 'right_hook' || state.bossAttackKind === 'double_jab') {
        offsetX = 32 * p * feintMul;
        tilt = 0.18 * p * feintMul;
        rGloveX = 155 * p + 65 * (1 - p);
        rGloveY = -175 - 25 * p;
        rGloveScale = 1.15;
      } else if (state.bossAttackKind === 'overhead') {
        offsetY = -36 * p * feintMul;
        lGloveX = -46;
        rGloveX = 46;
        lGloveY = -285 * p - 140 * (1 - p);
        rGloveY = -285 * p - 140 * (1 - p);
        lGloveScale = 1.25;
        rGloveScale = 1.25;
      } else if (state.bossAttackKind === 'uppercut') {
        offsetY = 38 * p * feintMul;
        tilt = 0.14 * p;
        rGloveX = 110;
        rGloveY = -40 * p - 120 * (1 - p);
        rGloveScale = 1.2;
      } else if (state.bossAttackKind === 'body_sweep') {
        offsetX = -24 * p;
        tilt = -0.15 * p;
        lGloveX = -162 * p - 68 * (1 - p);
        lGloveY = -98;
        lGloveScale = 1.2;
      }
    } else if (state.bossPose === 'STRIKE') {
      const p = Math.min(1, state.bossPoseT);
      mouth = 'yell';
      offsetY = 26 * p;
      if (state.bossAttackKind === 'left_hook' || state.bossAttackKind === 'body_sweep') {
        offsetX = 28 * p;
        tilt = 0.16 * p;
        lGloveX = 18 * p - 120 * (1 - p);
        lGloveY = -58 + 56 * p;
        lGloveScale = 1.0 + 1.35 * p;
      } else if (state.bossAttackKind === 'right_hook' || state.bossAttackKind === 'double_jab') {
        offsetX = -28 * p;
        tilt = -0.16 * p;
        rGloveX = -18 * p + 120 * (1 - p);
        rGloveY = -58 + 56 * p;
        rGloveScale = 1.0 + 1.35 * p;
      } else if (state.bossAttackKind === 'overhead') {
        lGloveX = -18;
        rGloveX = 18;
        lGloveY = -20 + 60 * p;
        rGloveY = -20 + 60 * p;
        lGloveScale = 1.0 + 1.3 * p;
        rGloveScale = 1.0 + 1.3 * p;
      } else if (state.bossAttackKind === 'uppercut') {
        offsetY = -26 * p;
        rGloveX = 0;
        rGloveY = -90 - 40 * p;
        rGloveScale = 1.1 + 1.4 * p;
      }
    } else if (state.bossPose === 'RECOVERY') {
      offsetY = 22;
      lGloveX = -124;
      rGloveX = 124;
      lGloveY = -74;
      rGloveY = -74;
      mouth = 'o';
      eyes = 'wide';
    } else if (state.bossPose === 'HIT') {
      const dir = state.bossHitSide === 'left' ? 1 : state.bossHitSide === 'right' ? -1 : 0;
      const snap = Math.sin(Math.min(1, state.bossPoseT) * Math.PI);
      offsetX = dir * 32 * snap;
      offsetY = state.bossHitZone === 'body' ? 24 * snap : -12 * snap;
      tilt = dir * 0.22 * snap;
      headTilt = dir * 0.28 * snap;
      lGloveX = -112;
      rGloveX = 112;
      lGloveY = -98;
      rGloveY = -98;
      mouth = 'o';
      eyes = 'x';
    } else if (state.bossPose === 'STUNNED') {
      offsetX = Math.sin(t * 14) * 18;
      offsetY = 18 + Math.abs(Math.cos(t * 10)) * 8;
      tilt = Math.sin(t * 10) * 0.14;
      lGloveX = -118;
      rGloveX = 118;
      lGloveY = -66;
      rGloveY = -66;
      mouth = 'dizzy';
      eyes = 'x';
    } else if (state.bossPose === 'KNOCKDOWN') {
      const p = Math.min(1, state.bossDownProgress);
      offsetY = p * 230;
      tilt = p * 1.15;
      offsetX = p * 85;
      lGloveX = -125;
      rGloveX = 125;
      lGloveY = -170;
      rGloveY = -170;
      mouth = 'o';
      eyes = 'x';
    } else if (state.bossPose === 'GETUP') {
      const p = Math.min(1, state.bossDownProgress);
      offsetY = (1 - p) * 180;
      tilt = (1 - p) * 0.5;
      mouth = 'grimace';
      eyes = 'angry';
    }
  }

  ctx.save();
  ctx.translate(cx + offsetX * s, baseY + offsetY * s);
  ctx.scale(s, s);
  ctx.rotate(tilt);

  const shoulderW = boss.build === 'titan' ? 92 : boss.build === 'broad' ? 82 : 68;
  const waistW = boss.build === 'titan' ? 68 : boss.build === 'broad' ? 60 : 48;

  // Flowing comic cape behind torso
  if (boss.hasCape) {
    const wave = Math.sin(t * 5) * 12;
    ctx.fillStyle = shadeHex(boss.trimColor, 0.72);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-shoulderW + 4, -182);
    ctx.quadraticCurveTo(-shoulderW - 44, -90, -shoulderW - 36 + wave, 22);
    ctx.lineTo(shoulderW + 36 + wave, 22);
    ctx.quadraticCurveTo(shoulderW + 44, -90, shoulderW - 4, -182);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Ground shadow
  if (!portraitOnly) {
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 6, shoulderW * 1.15, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legs & trunks
  if (!portraitOnly) {
    ctx.fillStyle = boss.suitColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-waistW * 0.9, -68, waistW * 0.76, 70, 12);
    ctx.roundRect(waistW * 0.14, -68, waistW * 0.76, 70, 12);
    ctx.fill();
    ctx.stroke();
  }

  // Torso jacket / chest
  ctx.fillStyle = boss.suitColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-shoulderW, -180);
  ctx.quadraticCurveTo(0, -206, shoulderW, -180);
  ctx.lineTo(waistW, -58);
  ctx.lineTo(-waistW, -58);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cel highlight panel on chest
  ctx.fillStyle = shadeHex(boss.suitColor, 1.32);
  ctx.beginPath();
  ctx.moveTo(-shoulderW * 0.65, -172);
  ctx.lineTo(-10, -178);
  ctx.lineTo(-14, -74);
  ctx.lineTo(-waistW * 0.66, -74);
  ctx.closePath();
  ctx.fill();

  // Belt / waist trim
  ctx.fillStyle = boss.trimColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.fillRect(-waistW - 4, -76, (waistW + 4) * 2, 22);
  ctx.strokeRect(-waistW - 4, -76, (waistW + 4) * 2, 22);

  // Oversized comical medals for Dictators Mode
  if (boss.hasMedals) {
    const medalColors = ['#F59E0B', '#DC2626', '#38BDF8', '#10B981', '#FDE047'];
    for (let i = 0; i < 5; i++) {
      const mx = -42 + i * 16;
      const my = -142 + (i % 2) * 8;
      ctx.fillStyle = medalColors[i % medalColors.length];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.fillRect(mx - 4, my - 16, 8, 12);
      ctx.beginPath();
      ctx.arc(mx, my, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Ornate epaulette shoulder pads
    [-shoulderW, shoulderW].forEach((sx) => {
      ctx.fillStyle = '#EAB308';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(sx, -178, 28, 16, sx < 0 ? -0.25 : 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  // Striped scarf for Syndicate villains
  if (boss.hasScarf) {
    ctx.fillStyle = boss.trimColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-52, -196, 104, 24, 10);
    ctx.fill();
    ctx.stroke();
    const sway = Math.sin(t * 7) * 10;
    ctx.beginPath();
    ctx.moveTo(22, -176);
    ctx.lineTo(48 + sway, -110);
    ctx.lineTo(24 + sway, -104);
    ctx.lineTo(6, -176);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Head group
  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate(headTilt);

  // Neck
  ctx.fillStyle = shadeHex(boss.skinColor, 0.85);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.fillRect(-20, 12, 40, 30);
  ctx.strokeRect(-20, 12, 40, 30);

  // Ears
  ctx.fillStyle = boss.skinColor;
  ctx.beginPath();
  ctx.arc(-44, -8, 13, 0, Math.PI * 2);
  ctx.arc(44, -8, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head shape
  ctx.fillStyle = boss.skinColor;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-44, -56, 88, 86, 30);
  ctx.fill();
  ctx.stroke();

  // Chin/jaw comic shade
  ctx.fillStyle = shadeHex(boss.skinColor, 0.84);
  ctx.beginPath();
  ctx.roundRect(-36, 4, 72, 22, 12);
  ctx.fill();

  // Eyes
  [-18, 18].forEach((ex, i) => {
    if (eyes === 'x') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(ex - 7, -20);
      ctx.lineTo(ex + 7, -6);
      ctx.moveTo(ex + 7, -20);
      ctx.lineTo(ex - 7, -6);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(ex, -14, 10, eyes === 'wide' ? 11 : 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ex + (i === 0 ? 1 : -1), -14, 3.8, 0, Math.PI * 2);
      ctx.fill();

      // Angry brow line
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      if (i === 0) {
        ctx.moveTo(ex - 13, -30);
        ctx.lineTo(ex + 11, -22);
      } else {
        ctx.moveTo(ex + 13, -30);
        ctx.lineTo(ex - 11, -22);
      }
      ctx.stroke();
    }
  });

  // Nose
  ctx.fillStyle = shadeHex(boss.skinColor, 0.78);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(-8, 6);
  ctx.lineTo(8, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Mustache / Beard
  if (boss.hasMustache) {
    ctx.fillStyle = boss.hairColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.quadraticCurveTo(-24, -2, -32, 16);
    ctx.quadraticCurveTo(-14, 22, 0, 14);
    ctx.quadraticCurveTo(14, 22, 32, 16);
    ctx.quadraticCurveTo(24, -2, 0, 6);
    ctx.fill();
    ctx.stroke();
  }
  if (boss.hasBeard) {
    ctx.fillStyle = boss.hairColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-40, 2);
    ctx.quadraticCurveTo(0, 56, 40, 2);
    ctx.lineTo(28, 12);
    ctx.quadraticCurveTo(0, 28, -28, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Mouth
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  if (mouth === 'yell') {
    ctx.fillStyle = '#450A0A';
    ctx.beginPath();
    ctx.roundRect(-20, 10, 40, 20, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-16, 12, 32, 5);
  } else if (mouth === 'o') {
    ctx.fillStyle = '#450A0A';
    ctx.beginPath();
    ctx.ellipse(0, 18, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mouth === 'dizzy') {
    ctx.beginPath();
    ctx.moveTo(-18, 18);
    ctx.bezierCurveTo(-8, 10, 8, 26, 18, 16);
    ctx.stroke();
  } else if (mouth === 'grimace') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-18, 14, 36, 9);
    ctx.strokeRect(-18, 14, 36, 9);
  } else {
    ctx.beginPath();
    ctx.moveTo(-18, 16);
    ctx.quadraticCurveTo(2, 24, 22, 11);
    ctx.stroke();
  }

  // Unique comic-book boss accessories
  switch (boss.accessory) {
    case 'shades_pomp':
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-36, -26, 30, 20, 6);
      ctx.roundRect(6, -26, 30, 20, 6);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-6, -18);
      ctx.lineTo(6, -18);
      ctx.stroke();
      // Pompadour hair
      ctx.fillStyle = boss.hairColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-46, -34);
      ctx.quadraticCurveTo(-56, -98, 18, -94);
      ctx.quadraticCurveTo(70, -84, 48, -32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case 'monocle_cape':
      ctx.fillStyle = boss.hairColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, -44, 44, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      // Gold monocle
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 4;
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.arc(18, -14, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(33, -14);
      ctx.quadraticCurveTo(46, 12, 34, 46);
      ctx.stroke();
      break;

    case 'tv_visor':
      ctx.fillStyle = boss.hairColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-48, -34);
      ctx.lineTo(-34, -76);
      ctx.lineTo(34, -76);
      ctx.lineTo(48, -34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing antenna
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-12, -76);
      ctx.lineTo(-28, -104);
      ctx.moveTo(12, -76);
      ctx.lineTo(28, -104);
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-38, -28, 76, 22, 8);
      ctx.fill();
      ctx.stroke();
      break;

    case 'fuse_helmet':
      ctx.fillStyle = '#27272A';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, -36, 48, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      // Sparking cartoon fuse on top
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, -82);
      ctx.quadraticCurveTo(18, -108, 36, -96);
      ctx.stroke();
      ctx.fillStyle = Math.sin(t * 24) > 0 ? '#FEF08A' : '#EF4444';
      ctx.beginPath();
      ctx.arc(36, -96, 10 + Math.sin(t * 30) * 3, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'brass_goggles':
      ctx.fillStyle = '#52525B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, -40, 46, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      // Oversized brass goggles
      [-18, 18].forEach((gx) => {
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(gx, -16, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(gx - 4, -20, 5, 0, Math.PI * 2);
        ctx.fill();
      });
      // Cartoon horns
      ctx.fillStyle = '#E5E7EB';
      ctx.beginPath();
      ctx.moveTo(-40, -56);
      ctx.lineTo(-62, -92);
      ctx.lineTo(-26, -70);
      ctx.closePath();
      ctx.moveTo(40, -56);
      ctx.lineTo(62, -92);
      ctx.lineTo(26, -70);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case 'armored_helm':
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(-52, -82, 104, 58, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F97316';
      ctx.fillRect(-38, -28, 76, 12);
      ctx.strokeRect(-38, -28, 76, 12);
      // Crest plume
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-10, -82);
      ctx.lineTo(0, -118);
      ctx.lineTo(14, -82);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;

    case 'parade_cap':
      ctx.fillStyle = '#365314';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-58, -42);
      ctx.lineTo(-42, -88);
      ctx.lineTo(42, -88);
      ctx.lineTo(58, -42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EAB308';
      ctx.fillRect(-52, -46, 104, 14);
      ctx.strokeRect(-52, -46, 104, 14);
      ctx.beginPath();
      ctx.arc(0, -68, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;

    case 'beret_medals':
      ctx.fillStyle = '#7F1D1D';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(-6, -58, 56, 26, -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(-18, -56, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;

    case 'grand_crown':
      // Towering comical castle-crown
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-52, -38);
      ctx.lineTo(-60, -96);
      ctx.lineTo(-30, -74);
      ctx.lineTo(-14, -124);
      ctx.lineTo(14, -124);
      ctx.lineTo(30, -74);
      ctx.lineTo(60, -96);
      ctx.lineTo(52, -38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Jewels
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(0, -60, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(-30, -56, 7, 0, Math.PI * 2);
      ctx.arc(30, -56, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
  }

  // Telegraph Glint Star during windup!
  if (state.bossGlint && !portraitOnly) {
    ctx.save();
    const gx = state.bossAttackKind === 'left_hook' || state.bossAttackKind === 'body_sweep' ? -28 : 28;
    const gy = -18;
    const pulse = 1 + Math.sin(t * 48) * 0.25;
    ctx.translate(gx, gy);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#FEF08A';
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? 28 : 8;
      const a = (i * Math.PI) / 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Orbiting dizziness stars when stunned
  if (state.bossPose === 'STUNNED' && !portraitOnly) {
    for (let i = 0; i < 3; i++) {
      const a = t * 6 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(a) * 58;
      const sy = -96 + Math.sin(a) * 14;
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const rr = k % 2 === 0 ? 11 : 4.5;
        const ka = (k * Math.PI) / 5;
        if (k === 0) ctx.moveTo(sx + Math.cos(ka) * rr, sy + Math.sin(ka) * rr);
        else ctx.lineTo(sx + Math.cos(ka) * rr, sy + Math.sin(ka) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore(); // end head

  // Arms & Cel-shaded Boxing Gloves
  const drawArm = (sx: number, sy: number, gx: number, gy: number, gScale: number) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 24;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + gx) * 0.5, sy + 24, gx, gy);
    ctx.stroke();

    ctx.strokeStyle = boss.suitColor;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + gx) * 0.5, sy + 24, gx, gy);
    ctx.stroke();

    drawCelGlove(ctx, gx, gy, 31 * gScale, boss.gloveColor, boss.trimColor, 'boss', 'front', sx < 0 ? 0.15 : -0.15);
  };

  drawArm(-shoulderW + 8, -162, lGloveX, lGloveY, lGloveScale);
  drawArm(shoulderW - 8, -162, rGloveX, rGloveY, rGloveScale);

  // Subtle electric sparks for syndicate / boss flair
  if (boss.hasSparks && !portraitOnly && Math.sin(t * 20) > 0.2) {
    ctx.strokeStyle = boss.accentColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lGloveX - 24, lGloveY - 22);
    ctx.lineTo(lGloveX - 38, lGloveY - 40);
    ctx.lineTo(lGloveX - 22, lGloveY - 46);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawHeroBackView(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scale: number,
  boxer: BoxerProfile,
  state: RenderState,
  frontPreview = false,
) {
  const t = state.time;
  const cx = w * 0.5;
  const baseY = frontPreview ? h * 0.92 : h * 1.01;

  let offsetX = 0;
  let offsetY = Math.sin(t * 6.5) * 4;
  let tilt = 0;
  let lGloveX = -68;
  let lGloveY = -140;
  let rGloveX = 68;
  let rGloveY = -140;
  let lScale = 1;
  let rScale = 1;

  const p = Math.min(1, state.heroPoseT);

  if (state.heroPose === 'DODGE_L') {
    offsetX = -112 * Math.sin(p * Math.PI);
    offsetY = 12 * Math.sin(p * Math.PI);
    tilt = -0.22 * Math.sin(p * Math.PI);
  } else if (state.heroPose === 'DODGE_R') {
    offsetX = 112 * Math.sin(p * Math.PI);
    offsetY = 12 * Math.sin(p * Math.PI);
    tilt = 0.22 * Math.sin(p * Math.PI);
  } else if (state.heroPose === 'DUCK') {
    offsetY = 76 * Math.sin(p * Math.PI);
    lGloveY = -115;
    rGloveY = -115;
  } else if (state.heroPose === 'GUARD') {
    lGloveX = -32;
    rGloveX = 32;
    lGloveY = -168;
    rGloveY = -168;
    offsetY = 10;
  } else if (state.heroPose === 'PUNCH_HL') {
    const ext = Math.sin(p * Math.PI);
    offsetY = -20 * ext;
    offsetX = 18 * ext;
    tilt = 0.14 * ext;
    lGloveX = -68 + 62 * ext;
    lGloveY = -140 - 150 * ext;
    lScale = 1 - 0.18 * ext;
  } else if (state.heroPose === 'PUNCH_HR') {
    const ext = Math.sin(p * Math.PI);
    offsetY = -20 * ext;
    offsetX = -18 * ext;
    tilt = -0.14 * ext;
    rGloveX = 68 - 62 * ext;
    rGloveY = -140 - 150 * ext;
    rScale = 1 - 0.18 * ext;
  } else if (state.heroPose === 'PUNCH_BL') {
    const ext = Math.sin(p * Math.PI);
    offsetY = 14 * ext;
    offsetX = 24 * ext;
    tilt = 0.16 * ext;
    lGloveX = -68 + 66 * ext;
    lGloveY = -140 - 78 * ext;
    lScale = 1 - 0.1 * ext;
  } else if (state.heroPose === 'PUNCH_BR') {
    const ext = Math.sin(p * Math.PI);
    offsetY = 14 * ext;
    offsetX = -24 * ext;
    tilt = -0.16 * ext;
    rGloveX = 68 - 66 * ext;
    rGloveY = -140 - 78 * ext;
    rScale = 1 - 0.1 * ext;
  } else if (state.heroPose === 'STAR_UPPER') {
    const ext = Math.sin(p * Math.PI);
    offsetY = -48 * ext;
    tilt = -0.22 * ext;
    rGloveX = 48 - 44 * ext;
    rGloveY = -80 - 255 * ext;
    rScale = 1.25;
  } else if (state.heroPose === 'HIT') {
    const snap = Math.sin(p * Math.PI);
    offsetY = 42 * snap;
    offsetX = Math.sin(t * 50) * 16;
    lGloveX = -102;
    rGloveX = 102;
  } else if (state.heroPose === 'DOWN') {
    offsetY = 190 * Math.min(1, p);
    tilt = 0.55 * Math.min(1, p);
  }

  // Carry slip weave lean directly into counter punches for fluid slip-and-strike motion
  if (
    state.heroSlipLean &&
    (state.heroPose === 'PUNCH_HL' ||
      state.heroPose === 'PUNCH_HR' ||
      state.heroPose === 'PUNCH_BL' ||
      state.heroPose === 'PUNCH_BR' ||
      state.heroPose === 'STAR_UPPER')
  ) {
    const leanDecay = Math.max(0, 1 - p * 0.85);
    if (state.heroSlipLean === 'left') {
      offsetX -= 54 * leanDecay;
      tilt -= 0.16 * leanDecay;
    } else if (state.heroSlipLean === 'right') {
      offsetX += 54 * leanDecay;
      tilt += 0.16 * leanDecay;
    } else if (state.heroSlipLean === 'duck') {
      offsetY += 34 * leanDecay;
    }
  }

  ctx.save();
  ctx.translate(cx + offsetX * scale, baseY + offsetY * scale);
  ctx.scale(scale, scale);
  ctx.rotate(tilt);

  if (!frontPreview) {
    ctx.globalAlpha = 0.94;
  }

  // Shorts
  ctx.fillStyle = boxer.shortsColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-48, -68, 96, 68, 10);
  ctx.fill();
  ctx.stroke();

  // Shorts waistband & pattern
  ctx.fillStyle = boxer.shortsTrim;
  ctx.fillRect(-48, -68, 96, 16);
  ctx.strokeRect(-48, -68, 96, 16);
  if (boxer.shortsStyle === 'stripe') {
    ctx.fillRect(-44, -52, 14, 48);
    ctx.fillRect(30, -52, 14, 48);
  } else if (boxer.shortsStyle === 'flame') {
    ctx.beginPath();
    ctx.moveTo(-42, -4);
    ctx.lineTo(-34, -36);
    ctx.lineTo(-22, -16);
    ctx.lineTo(-14, -40);
    ctx.lineTo(-4, -4);
    ctx.closePath();
    ctx.fill();
  } else if (boxer.shortsStyle === 'chevron') {
    ctx.beginPath();
    ctx.moveTo(-26, -34);
    ctx.lineTo(0, -14);
    ctx.lineTo(26, -34);
    ctx.lineTo(26, -22);
    ctx.lineTo(0, -2);
    ctx.lineTo(-26, -22);
    ctx.closePath();
    ctx.fill();
  }

  // Back / Front torso
  const torsoColor = state.heroFatigued ? shadeHex(boxer.skinTone, 0.72) : boxer.skinTone;
  ctx.fillStyle = torsoColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-58, -148);
  ctx.quadraticCurveTo(0, -166, 58, -148);
  ctx.lineTo(44, -64);
  ctx.lineTo(-44, -64);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Manga back muscle cel line
  ctx.strokeStyle = shadeHex(boxer.skinTone, 0.72);
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  if (!frontPreview) {
    ctx.moveTo(0, -146);
    ctx.lineTo(0, -76);
    ctx.moveTo(-30, -128);
    ctx.quadraticCurveTo(-18, -110, -22, -96);
    ctx.moveTo(30, -128);
    ctx.quadraticCurveTo(18, -110, 22, -96);
  } else {
    ctx.moveTo(-24, -122);
    ctx.lineTo(24, -122);
    ctx.moveTo(-14, -102);
    ctx.lineTo(14, -102);
  }
  ctx.stroke();

  // Head
  ctx.fillStyle = torsoColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-30, -206, 60, 62, 24);
  ctx.fill();
  ctx.stroke();

  // Face details only when shown front-facing in Boxer Studio
  if (frontPreview) {
    [-11, 11].forEach((ex, i) => {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(ex, -172, 4, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      if (boxer.browStyle === 'fierce') {
        ctx.moveTo(i === 0 ? ex - 8 : ex + 8, -184);
        ctx.lineTo(i === 0 ? ex + 7 : ex - 7, -178);
      } else if (boxer.browStyle === 'cocky') {
        ctx.moveTo(ex - 7, i === 0 ? -180 : -184);
        ctx.lineTo(ex + 7, i === 0 ? -183 : -179);
      } else if (boxer.browStyle === 'unibrow') {
        ctx.moveTo(-18, -181);
        ctx.lineTo(18, -181);
      } else {
        ctx.moveTo(ex - 7, -182);
        ctx.lineTo(ex + 7, -182);
      }
      ctx.stroke();
    });
    // Confident grin
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -156);
    ctx.quadraticCurveTo(0, -148, 12, -157);
    ctx.stroke();
  }

  // Hair styles
  ctx.fillStyle = boxer.hairColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  if (boxer.hairStyle === 'spiky') {
    ctx.beginPath();
    ctx.moveTo(-34, -182);
    ctx.lineTo(-42, -206);
    ctx.lineTo(-22, -202);
    ctx.lineTo(-14, -226);
    ctx.lineTo(0, -206);
    ctx.lineTo(16, -226);
    ctx.lineTo(24, -202);
    ctx.lineTo(44, -208);
    ctx.lineTo(34, -182);
    if (!frontPreview) ctx.lineTo(0, -162);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (boxer.hairStyle === 'pompadour') {
    ctx.beginPath();
    ctx.moveTo(-34, -184);
    ctx.quadraticCurveTo(-40, -234, 8, -230);
    ctx.quadraticCurveTo(46, -224, 34, -182);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (boxer.hairStyle === 'ponytail') {
    ctx.beginPath();
    ctx.arc(0, -186, 33, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -216);
    ctx.quadraticCurveTo(22, -234, 32, -206);
    ctx.quadraticCurveTo(18, -204, 4, -206);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (boxer.hairStyle === 'afro') {
    ctx.beginPath();
    ctx.arc(0, -198, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (boxer.hairStyle === 'slick') {
    ctx.beginPath();
    ctx.moveTo(-32, -180);
    ctx.quadraticCurveTo(0, -226, 32, -180);
    ctx.quadraticCurveTo(0, frontPreview ? -194 : -156, -32, -180);
    ctx.fill();
    ctx.stroke();
  } else {
    // buzz / ring fade
    ctx.beginPath();
    ctx.arc(0, -186, 31, Math.PI * 1.05, -0.05);
    ctx.fill();
    ctx.stroke();
  }

  // Headband
  if (boxer.hasHeadband) {
    ctx.fillStyle = boxer.headbandColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.fillRect(-33, -194, 66, 11);
    ctx.strokeRect(-33, -194, 66, 11);
    if (!frontPreview) {
      const wave = Math.sin(t * 9) * 8;
      ctx.beginPath();
      ctx.moveTo(-4, -184);
      ctx.lineTo(-22 + wave, -162);
      ctx.lineTo(-10 + wave, -158);
      ctx.lineTo(2, -184);
      ctx.moveTo(4, -184);
      ctx.lineTo(24 + wave, -160);
      ctx.lineTo(12 + wave, -156);
      ctx.lineTo(-2, -184);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Arms & Gloves
  const drawHeroArm = (sx: number, sy: number, gx: number, gy: number, gs: number) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + gx) * 0.52, sy + 20, gx, gy);
    ctx.stroke();

    ctx.strokeStyle = torsoColor;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + gx) * 0.52, sy + 20, gx, gy);
    ctx.stroke();

    drawCelGlove(
      ctx,
      gx,
      gy,
      27 * gs,
      boxer.gloveColor,
      boxer.shortsTrim,
      boxer.gloveStyle,
      frontPreview ? 'front' : 'back',
      sx < 0 ? 0.14 : -0.14,
    );
  };

  drawHeroArm(-52, -142, lGloveX, lGloveY, lScale);
  drawHeroArm(52, -142, rGloveX, rGloveY, rScale);

  // Star uppercut aura glow
  if (state.heroPose === 'STAR_UPPER') {
    ctx.strokeStyle = boxer.auraColor;
    ctx.lineWidth = 7;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(rGloveX, rGloveY, 46, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawCombatFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  circuit: CircuitMeta,
  boss: Opponent,
  boxer: BoxerProfile,
  state: RenderState,
) {
  ctx.save();
  ctx.translate(state.shakeX, state.shakeY);

  // 1. Arena stage
  drawArenaBackground(ctx, w, h, circuit, state.time);

  // 2. Speed lines behind characters
  drawSpeedLines(ctx, w, h, state.speedLineIntensity, state.speedLineColor, state.time);

  // 3. Boss character
  const stageScale = Math.min(w / 520, h / 540) * 1.02;
  drawBossCharacter(ctx, w * 0.5, h * 0.67, stageScale, boss, state, false);

  // 4. Directional dodge tell chevron (subtle diegetic cue for mobile clarity)
  if (state.bossGlint && state.bossAvoidDir) {
    ctx.save();
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.font = '900 28px "Big Shoulders Display", sans-serif';
    ctx.textAlign = 'center';
    const label =
      state.bossAvoidDir === 'left'
        ? '← DODGE'
        : state.bossAvoidDir === 'right'
          ? 'DODGE →'
          : state.bossAvoidDir === 'duck'
            ? '↓ DUCK'
            : '← DODGE →';
    ctx.strokeText(label, w * 0.5, h * 0.16);
    ctx.fillText(label, w * 0.5, h * 0.16);
    ctx.restore();
  }

  // 5. Star Uppercut manga cut-in band
  if (state.starCutIn > 0.01) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.starCutIn * 1.4);
    ctx.fillStyle = boxer.auraColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.28);
    ctx.lineTo(w, h * 0.2);
    ctx.lineTo(w, h * 0.4);
    ctx.lineTo(0, h * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.font = '900 54px "Big Shoulders Display", sans-serif';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(w * 0.5, h * 0.36);
    ctx.rotate(-0.07);
    ctx.fillText('STAR UPPERCUT!', 0, 0);
    ctx.restore();
    ctx.restore();
  }

  // 6. Hero behind-the-back fighter
  const heroScale = Math.min(w / 500, h / 500) * 0.96;
  drawHeroBackView(ctx, w, h, heroScale, boxer, state, false);

  // 7. Smear swoosh arcs
  state.smears.forEach((arc) => {
    const alpha = arc.life / arc.maxLife;
    ctx.save();
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = arc.color;
    ctx.lineWidth = arc.width * alpha;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(arc.x1, arc.y1);
    ctx.quadraticCurveTo(arc.cx, arc.cy, arc.x2, arc.y2);
    ctx.stroke();
    ctx.restore();
  });

  // 8. Ink/Sweat/Star particles
  state.particles.forEach((pt) => {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    if (pt.kind === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rr = i % 2 === 0 ? pt.size : pt.size * 0.42;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(pt.x + Math.cos(a) * rr, pt.y + Math.sin(a) * rr);
        else ctx.lineTo(pt.x + Math.cos(a) * rr, pt.y + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (pt.kind === 'spark') {
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y - pt.size);
      ctx.lineTo(pt.x + pt.size * 0.45, pt.y);
      ctx.lineTo(pt.x, pt.y + pt.size);
      ctx.lineTo(pt.x - pt.size * 0.45, pt.y);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // 9. Manga Comic Onomatopoeia bursts
  state.callouts.forEach((c) => {
    const ratio = c.life / c.maxLife;
    const pop = Math.min(1, (1 - ratio) * 7) * 0.25 + 0.85;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.scale(c.scale * pop, c.scale * pop);
    ctx.globalAlpha = Math.min(1, ratio * 2.2);

    // Starburst backing
    const bw = Math.max(54, c.text.length * 14);
    ctx.fillStyle = c.bg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    const spikes = 12;
    for (let i = 0; i < spikes * 2; i++) {
      const rx = i % 2 === 0 ? bw : bw * 0.68;
      const ry = i % 2 === 0 ? 32 : 20;
      const a = (i * Math.PI) / spikes;
      if (i === 0) ctx.moveTo(Math.cos(a) * rx, Math.sin(a) * ry);
      else ctx.lineTo(Math.cos(a) * rx, Math.sin(a) * ry);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = '900 32px "Big Shoulders Display", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.strokeText(c.text, 0, 2);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, 0, 2);
    ctx.restore();
  });

  // 10. Impact flash frame
  if (state.flashAlpha > 0.01) {
    ctx.fillStyle = state.flashColor;
    ctx.globalAlpha = state.flashAlpha;
    ctx.fillRect(-30, -30, w + 60, h + 60);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}
