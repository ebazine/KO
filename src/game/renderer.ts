import {getOpponentAppearance, getOpponentFightStyle} from './styles';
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
  | 'DODGE'
  | 'HIT'
  | 'STUNNED'
  | 'DIZZY_FINISH'
  | 'BRUTAL_KO'
  | 'KNOCKDOWN'
  | 'GETUP';

export interface RenderState {
  time: number;
  heroPose: HeroPose;
  heroPoseT: number;
  heroFatigued: boolean;
  heroSlipLean?: 'left' | 'right' | 'duck' | null;
  heroGuardHoldTime?: number;
  bossPose: BossPose;
  bossPoseT: number;
  bossHitSide: 'left' | 'right' | 'center';
  bossHitZone: 'head' | 'body';
  bossGuardZone?: 'high' | 'low' | 'full';
  bossDodgeDir?: 'left' | 'right' | 'duck';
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
  finishHimIntensity?: number;
  finishHimBanner?: boolean;
  finishHimRatio?: number;
  finishHimRingPhase?: number;
  finishHimInSweetSpot?: boolean;
  finishHimSecondsLeft?: number;
  brutalKoProgress?: number;
  impactInvert?: number;
  koZoom?: number;
  brutalKoBanner?: string | null;
  refPose?: 'IDLE' | 'COUNT' | 'WAVE_OFF' | 'REACT' | 'STEP_IN';
  refCount?: number | null;
  refShiftX?: number;
  koFallType?: 'canvas' | 'ropes';
  koFallSide?: -1 | 1;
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
  const style = getOpponentFightStyle(boss);
  const look = getOpponentAppearance(boss);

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

  // Unique idle fighting stance driven by each villain's fighting style!
  if (style.id === 'turtle_tank') {
    lGloveX = -46;
    rGloveX = 46;
    lGloveY = -152 + Math.sin(t * 3.5) * 4;
    rGloveY = -152 + Math.sin(t * 3.5 + 0.6) * 4;
    offsetY = 6 + Math.sin(t * 3.2) * 4;
  } else if (style.id === 'counter_boxer') {
    offsetX = Math.sin(t * 3.4) * 14;
    tilt = Math.sin(t * 3.4) * 0.06;
    lGloveX = -92;
    lGloveY = -98;
    rGloveX = 48;
    rGloveY = -164;
  } else if (style.id === 'showboat_trickster') {
    offsetX = Math.sin(t * 5.4) * 20;
    offsetY = -Math.abs(Math.sin(t * 6.4)) * 11;
    tilt = Math.sin(t * 5.4) * 0.09;
    lGloveX = -108;
    lGloveY = -102 + Math.sin(t * 8) * 12;
    rGloveX = 108;
    rGloveY = -102 - Math.sin(t * 8) * 12;
  } else if (style.id === 'pressure_swarmer') {
    offsetY = 12 + Math.abs(Math.sin(t * 7.2)) * 8;
    tilt = Math.sin(t * 7.2) * 0.08;
    lGloveX = -62;
    rGloveX = 62;
    lGloveY = -142 + Math.sin(t * 8.4) * 12;
    rGloveY = -142 - Math.sin(t * 8.4) * 12;
  } else if (style.id === 'sniper') {
    offsetY = -4 + Math.sin(t * 2.4) * 4;
    lGloveX = -82;
    lGloveY = -138;
    rGloveX = 68;
    rGloveY = -168;
  } else {
    // Iron brawler hunched heavy churn
    offsetY = 8 + Math.sin(t * 4.5) * 6;
    tilt = Math.sin(t * 2.4) * 0.05;
    lGloveX = -84;
    rGloveX = 84;
    lGloveY = -118 + Math.sin(t * 6.2) * 14;
    rGloveY = -118 + Math.cos(t * 6.2) * 14;
  }

  if (!portraitOnly) {
    if (state.bossPose === 'TAUNT') {
      offsetY = -Math.abs(Math.sin(t * 14)) * 18;
      lGloveY = -195;
      rGloveY = -195;
      mouth = 'yell';
    } else if (state.bossPose === 'BLOCK') {
      const gz = state.bossGuardZone ?? 'high';
      if (gz === 'low') {
        lGloveX = -30;
        rGloveX = 30;
        lGloveY = -98;
        rGloveY = -98;
        offsetY = 14;
      } else if (gz === 'full') {
        lGloveX = -22;
        rGloveX = 22;
        lGloveY = -142;
        rGloveY = -142;
        offsetY = 8;
      } else {
        lGloveX = -26;
        rGloveX = 26;
        lGloveY = -182;
        rGloveY = -182;
        offsetY = 4;
      }
      eyes = 'normal';
      mouth = 'grimace';
    } else if (state.bossPose === 'DODGE') {
      const snap = Math.sin(Math.min(1, state.bossPoseT) * Math.PI);
      const d = state.bossDodgeDir ?? 'right';
      if (d === 'duck') {
        offsetY = 54 * snap;
        tilt = -0.06 * snap;
        lGloveX = -54;
        rGloveX = 54;
        lGloveY = -152;
        rGloveY = -152;
      } else {
        const sign = d === 'left' ? -1 : 1;
        offsetX = sign * 88 * snap;
        offsetY = 12 * snap;
        tilt = sign * 0.28 * snap;
        headTilt = sign * 0.14 * snap;
        lGloveX = sign < 0 ? -42 : -92;
        rGloveX = sign > 0 ? 42 : 92;
        lGloveY = -148;
        rGloveY = -148;
      }
      eyes = 'angry';
      mouth = 'smirk';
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
    } else if (state.bossPose === 'DIZZY_FINISH') {
      // Iconic swaying "FINISH HIM!" daze — rubbery legs, wide slack arms, orbiting stars
      offsetX = Math.sin(t * 6.5) * 32;
      offsetY = 24 + Math.abs(Math.cos(t * 4.5)) * 12;
      tilt = Math.sin(t * 6.5) * 0.24;
      headTilt = Math.sin(t * 9.5) * 0.28;
      lGloveX = -126 + Math.sin(t * 5) * 10;
      rGloveX = 126 - Math.sin(t * 5) * 10;
      lGloveY = -52 + Math.cos(t * 6) * 8;
      rGloveY = -52 + Math.sin(t * 6) * 8;
      mouth = 'dizzy';
      eyes = 'x';
    } else if (state.bossPose === 'BRUTAL_KO' || state.bossPose === 'KNOCKDOWN') {
      const p = Math.min(1, state.bossPose === 'BRUTAL_KO' ? (state.brutalKoProgress ?? state.bossDownProgress) : state.bossDownProgress);
      const fallType = state.koFallType ?? 'canvas';
      const fallSide = state.koFallSide ?? (state.bossHitSide === 'left' ? 1 : -1);

      if (fallType === 'ropes') {
        // Slammed violently sideways INTO THE FLEXING RING ROPES, torso draping back & sliding down!
        const slam = Math.min(1, p * 1.65);
        const easeOut = 1 - Math.pow(1 - slam, 3);
        const slide = Math.max(0, (p - 0.52) / 0.48);
        const bounce = slam >= 0.72 && slam < 1 ? Math.sin((slam - 0.72) * Math.PI * 3.5) * 14 : 0;
        offsetX = fallSide * (175 * easeOut - bounce);
        offsetY = -24 * Math.sin(slam * Math.PI) + slide * 88;
        tilt = fallSide * (0.98 * easeOut + slide * 0.24);
        headTilt = fallSide * (0.55 * easeOut);
        lGloveX = -132;
        rGloveX = 132;
        lGloveY = -205 + slide * 45;
        rGloveY = -188 + slide * 52;
      } else {
        // 3-phase brutal floor collapse: recoil & knee buckle -> gravity slam -> mat bounce!
        const buckle = Math.min(1, p / 0.28);
        const drop = Math.max(0, Math.min(1, (p - 0.22) / 0.44));
        const gravity = Math.pow(drop, 2.05);
        const settle = Math.max(0, (p - 0.66) / 0.34);
        const bounce = settle > 0 ? -Math.abs(Math.sin(settle * Math.PI * 2.2)) * 26 * (1 - settle) : 0;

        offsetX = fallSide * (18 * buckle + 52 * gravity);
        offsetY = 26 * Math.sin(buckle * Math.PI * 0.5) + 224 * gravity + bounce;
        tilt = fallSide * (0.18 * buckle + 1.34 * gravity);
        headTilt = fallSide * (0.28 * buckle + 0.22 * gravity);
        lGloveX = -112 - 34 * gravity;
        rGloveX = 112 + 34 * gravity;
        lGloveY = -108 - 44 * gravity;
        rGloveY = -114 - 46 * gravity;
      }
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

  // Distinct torso outfit pattern per fighter
  if (look.outfitStyle === 'bare_chest_tats') {
    ctx.fillStyle = shadeHex(boss.skinColor, look.skinHighlightFactor * 0.94);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-shoulderW + 8, -176);
    ctx.quadraticCurveTo(0, -196, shoulderW - 8, -176);
    ctx.lineTo(waistW - 4, -76);
    ctx.lineTo(-waistW + 4, -76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Pecs / abs cel-linework
    ctx.strokeStyle = shadeHex(boss.skinColor, 0.7);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-34, -138);
    ctx.quadraticCurveTo(0, -126, 34, -138);
    ctx.moveTo(0, -134);
    ctx.lineTo(0, -82);
    ctx.moveTo(-16, -110);
    ctx.lineTo(16, -110);
    ctx.stroke();
    // Bold tribal chest tattoo
    ctx.strokeStyle = boss.accentColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.72, -162);
    ctx.lineTo(-shoulderW * 0.25, -148);
    ctx.lineTo(-shoulderW * 0.55, -124);
    ctx.moveTo(shoulderW * 0.65, -166);
    ctx.lineTo(shoulderW * 0.34, -132);
    ctx.stroke();
  } else if (look.outfitStyle === 'pinstripe_suit') {
    ctx.strokeStyle = shadeHex(boss.trimColor, 1.15);
    ctx.lineWidth = 2.5;
    for (let px = -waistW + 10; px <= waistW - 10; px += 16) {
      ctx.beginPath();
      ctx.moveTo(px * 1.15, -182);
      ctx.lineTo(px, -78);
      ctx.stroke();
    }
    // Crisp lapel V
    ctx.fillStyle = shadeHex(boss.suitColor, 0.68);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-26, -186);
    ctx.lineTo(0, -116);
    ctx.lineTo(26, -186);
    ctx.stroke();
    ctx.fillStyle = boss.trimColor;
    ctx.beginPath();
    ctx.moveTo(0, -182);
    ctx.lineTo(8, -140);
    ctx.lineTo(0, -128);
    ctx.lineTo(-8, -140);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (look.outfitStyle === 'ribbed_armor') {
    ctx.fillStyle = shadeHex(boss.suitColor, 0.82);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    [-160, -130, -100].forEach((ry, idx) => {
      const rw = shoulderW * (0.76 - idx * 0.08);
      ctx.beginPath();
      ctx.roundRect(-rw, ry, rw * 2, 18, 6);
      ctx.fill();
      ctx.stroke();
    });
    // Center power core
    ctx.fillStyle = boss.accentColor;
    ctx.beginPath();
    ctx.arc(0, -144, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (look.outfitStyle === 'martial_gi') {
    ctx.strokeStyle = boss.trimColor;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-36, -184);
    ctx.lineTo(20, -76);
    ctx.moveTo(36, -184);
    ctx.lineTo(-10, -110);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (look.outfitStyle === 'vest_harness' || look.outfitStyle === 'suspender_brawler') {
    ctx.fillStyle = boss.trimColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.56, -182);
    ctx.lineTo(-shoulderW * 0.34, -182);
    ctx.lineTo(-waistW * 0.35, -76);
    ctx.lineTo(-waistW * 0.62, -76);
    ctx.closePath();
    ctx.moveTo(shoulderW * 0.56, -182);
    ctx.lineTo(shoulderW * 0.34, -182);
    ctx.lineTo(waistW * 0.35, -76);
    ctx.lineTo(waistW * 0.62, -76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (look.outfitStyle === 'vest_harness') {
      ctx.fillRect(-shoulderW * 0.5, -138, shoulderW, 12);
      ctx.strokeRect(-shoulderW * 0.5, -138, shoulderW, 12);
    }
  } else if (look.outfitStyle === 'neon_tech') {
    ctx.strokeStyle = boss.accentColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.72, -162);
    ctx.lineTo(-22, -142);
    ctx.lineTo(-22, -96);
    ctx.moveTo(shoulderW * 0.72, -162);
    ctx.lineTo(22, -142);
    ctx.lineTo(22, -96);
    ctx.stroke();
    ctx.fillStyle = boss.accentColor;
    ctx.beginPath();
    ctx.arc(0, -142, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (look.outfitStyle === 'royal_sash') {
    ctx.fillStyle = boss.accentColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.74, -180);
    ctx.lineTo(-shoulderW * 0.44, -188);
    ctx.lineTo(waistW * 0.88, -78);
    ctx.lineTo(waistW * 0.42, -74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (look.outfitStyle === 'bomber_collar') {
    ctx.fillStyle = '#F4F1EA';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.6, -186);
    ctx.quadraticCurveTo(0, -158, shoulderW * 0.6, -186);
    ctx.lineTo(shoulderW * 0.45, -160);
    ctx.quadraticCurveTo(0, -138, -shoulderW * 0.45, -160);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Belt / waist trim with unique buckle emblem
  ctx.fillStyle = boss.trimColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.fillRect(-waistW - 4, -76, (waistW + 4) * 2, 22);
  ctx.strokeRect(-waistW - 4, -76, (waistW + 4) * 2, 22);
  if (look.beltStyle === 'champ_plate') {
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.roundRect(-24, -80, 48, 30, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = boss.accentColor;
    ctx.beginPath();
    ctx.arc(0, -65, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (look.beltStyle === 'skull_buckle') {
    ctx.fillStyle = '#F4F1EA';
    ctx.beginPath();
    ctx.arc(0, -68, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillRect(-6, -71, 4, 4);
    ctx.fillRect(2, -71, 4, 4);
  } else if (look.beltStyle === 'hazard_stripe') {
    ctx.fillStyle = INK;
    for (let hx = -waistW + 6; hx < waistW - 4; hx += 18) {
      ctx.beginPath();
      ctx.moveTo(hx, -76);
      ctx.lineTo(hx + 8, -76);
      ctx.lineTo(hx + 2, -54);
      ctx.lineTo(hx - 6, -54);
      ctx.closePath();
      ctx.fill();
    }
  } else if (look.beltStyle === 'glow_core') {
    ctx.fillStyle = boss.accentColor;
    ctx.beginPath();
    ctx.roundRect(-18, -74, 36, 18, 9);
    ctx.fill();
    ctx.stroke();
  }

  // Unique shoulder gear silhouettes
  if (look.shoulderGear === 'spike_pads') {
    [-1, 1].forEach((dir) => {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(dir * (shoulderW - 4), -174, 20, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E5E7EB';
      ctx.beginPath();
      ctx.moveTo(dir * (shoulderW - 8), -188);
      ctx.lineTo(dir * (shoulderW + 18), -220);
      ctx.lineTo(dir * (shoulderW + 10), -178);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  } else if (look.shoulderGear === 'fur_collar') {
    ctx.fillStyle = '#E5E7EB';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    for (let fx = -shoulderW + 10; fx <= shoulderW - 10; fx += 22) {
      ctx.beginPath();
      ctx.arc(fx, -182 + Math.abs(fx) * 0.08, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (look.shoulderGear === 'heavy_plates') {
    [-1, 1].forEach((dir) => {
      ctx.fillStyle = shadeHex(boss.trimColor, 0.9);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(dir * (shoulderW - 10) - 22, -196, 44, 30, 8);
      ctx.fill();
      ctx.stroke();
    });
  } else if (look.shoulderGear === 'bandolier') {
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.72, -180);
    ctx.lineTo(waistW * 0.72, -80);
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    for (let i = 0; i < 4; i++) {
      const bx = -shoulderW * 0.54 + i * (shoulderW * 0.32);
      const by = -160 + i * 24;
      ctx.fillRect(bx - 4, by - 7, 8, 14);
    }
  }

  // Original fighter visual quirk on torso / shoulders
  if (style.quirk === 'chain') {
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, -172, 34, 0.25, Math.PI - 0.25);
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -134, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (style.quirk === 'aura_ring') {
    ctx.save();
    ctx.strokeStyle = style.accentColor;
    ctx.globalAlpha = 0.42 + Math.sin(t * 6) * 0.14;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, -148, shoulderW + 18, 86, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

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

  // Ears + optional earrings
  ctx.fillStyle = boss.skinColor;
  ctx.beginPath();
  ctx.arc(-44, -8, 13, 0, Math.PI * 2);
  ctx.arc(44, -8, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (look.hasEarring) {
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(-48, 8, 7, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Distinct head silhouette per fighter
  ctx.fillStyle = boss.skinColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  if (look.headShape === 'square') {
    ctx.roundRect(-48, -56, 96, 86, 12);
  } else if (look.headShape === 'jaw') {
    ctx.moveTo(-40, -56);
    ctx.lineTo(40, -56);
    ctx.lineTo(54, 10);
    ctx.lineTo(30, 32);
    ctx.lineTo(-30, 32);
    ctx.lineTo(-54, 10);
    ctx.closePath();
  } else if (look.headShape === 'round') {
    ctx.ellipse(0, -14, 48, 46, 0, 0, Math.PI * 2);
  } else if (look.headShape === 'tall') {
    ctx.roundRect(-38, -64, 76, 96, 26);
  } else if (look.headShape === 'alien_wide') {
    ctx.moveTo(-54, -42);
    ctx.quadraticCurveTo(0, -72, 54, -42);
    ctx.lineTo(38, 22);
    ctx.quadraticCurveTo(0, 38, -38, 22);
    ctx.closePath();
  } else {
    ctx.roundRect(-44, -56, 88, 86, 30);
  }
  ctx.fill();
  ctx.stroke();

  // Masked lucha / street-brawler hood overlay when headShape === 'masked'
  if (look.headShape === 'masked') {
    ctx.fillStyle = look.maskColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-45, -56, 90, 56, 24);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = boss.accentColor;
    ctx.beginPath();
    ctx.moveTo(-10, -56);
    ctx.lineTo(10, -56);
    ctx.lineTo(0, -24);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle glowing anger veins on top-tier villains
  if (look.hasGlowVeins) {
    ctx.strokeStyle = boss.accentColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-28, -44);
    ctx.lineTo(-22, -32);
    ctx.moveTo(28, -46);
    ctx.lineTo(22, -34);
    ctx.stroke();
  }

  // Chin/jaw comic shade
  ctx.fillStyle = shadeHex(boss.skinColor, 0.84);
  ctx.beginPath();
  ctx.roundRect(-34, 4, 68, 22, 12);
  ctx.fill();

  // Distinct Eye Styles
  if (eyes !== 'x' && look.eyeStyle === 'cyclops_band') {
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-42, -26, 84, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = boss.accentColor;
    ctx.beginPath();
    ctx.roundRect(-32, -20, 64, 10, 4);
    ctx.fill();
  } else {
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
      } else if (look.eyeStyle === 'cyber_lens' && i === 1) {
        ctx.fillStyle = '#38BDF8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(ex, -14, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex - 3, -17, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const scleraColor =
          look.eyeStyle === 'glow_red'
            ? '#EF4444'
            : look.eyeStyle === 'fierce_gold'
              ? '#FDE047'
              : '#FFFFFF';
        const eyeH =
          eyes === 'wide' ? 11 : look.eyeStyle === 'narrow_slit' ? 4.5 : 7.5;
        ctx.fillStyle = scleraColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(ex, -14, 10.5, eyeH, look.eyeStyle === 'narrow_slit' ? (i === 0 ? 0.2 : -0.2) : 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = look.eyeStyle === 'glow_red' ? '#FEF08A' : INK;
        ctx.beginPath();
        ctx.arc(ex + (look.eyeStyle === 'shifty' ? 3 : i === 0 ? 1 : -1), -14, 3.6, 0, Math.PI * 2);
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
  }

  // Nose + optional nose ring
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
  if (look.hasNoseRing) {
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 8, 5, 0.2, Math.PI * 2 - 0.2);
    ctx.stroke();
  }

  // Distinct Face Marks & Battle Scars
  if (look.faceMark === 'cross_scar' || style.quirk === 'scar') {
    ctx.strokeStyle = '#7F1D1D';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(15, -26);
    ctx.lineTo(29, 8);
    ctx.moveTo(18, -16);
    ctx.lineTo(26, -18);
    ctx.moveTo(21, -7);
    ctx.lineTo(29, -9);
    ctx.stroke();
  } else if (look.faceMark === 'eyepatch' || style.quirk === 'eyepatch') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-42, -26);
    ctx.lineTo(42, -10);
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(-18, -14, 15, 11, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (look.faceMark === 'tribal_paint' || style.quirk === 'warpaint') {
    ctx.fillStyle = style.accentColor;
    ctx.fillRect(-38, -2, 20, 6);
    ctx.fillRect(18, -2, 20, 6);
    ctx.fillRect(-34, 6, 12, 4);
    ctx.fillRect(22, 6, 12, 4);
  } else if (look.faceMark === 'stitch_cheek') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-34, 2);
    ctx.lineTo(-14, 8);
    [-30, -24, -18].forEach((sx) => {
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx - 1, 10);
    });
    ctx.stroke();
  } else if (look.faceMark === 'nose_bandage') {
    ctx.fillStyle = '#F4F1EA';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillRect(-16, -2, 32, 9);
    ctx.strokeRect(-16, -2, 32, 9);
  } else if (look.faceMark === 'barcode_temple') {
    ctx.fillStyle = INK;
    for (let bx = 22; bx <= 36; bx += 4) {
      ctx.fillRect(bx, -38, bx % 8 === 0 ? 2.5 : 1.2, 12);
    }
  } else if (look.faceMark === 'tear_tattoo') {
    ctx.fillStyle = '#1E3A8A';
    ctx.beginPath();
    ctx.arc(-22, -2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (look.faceMark === 'iron_jaw') {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-34, 8, 68, 22, 8);
    ctx.fill();
    ctx.stroke();
  }

  // Mustache / Beard + extra deterministic facial hair
  if (boss.hasMustache || look.facialHair === 'handlebar') {
    ctx.fillStyle = boss.hairColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.quadraticCurveTo(-24, -2, -34, 16);
    ctx.quadraticCurveTo(-14, 22, 0, 14);
    ctx.quadraticCurveTo(14, 22, 34, 16);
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
  } else if (look.facialHair === 'goatee') {
    ctx.fillStyle = boss.hairColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, 22);
    ctx.lineTo(0, 42);
    ctx.lineTo(12, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (look.facialHair === 'sideburns') {
    ctx.fillStyle = boss.hairColor;
    ctx.fillRect(-42, -24, 10, 32);
    ctx.fillRect(32, -24, 10, 32);
  } else if (look.facialHair === 'stubble') {
    ctx.fillStyle = 'rgba(15,23,42,0.28)';
    for (let sx = -26; sx <= 26; sx += 8) {
      ctx.fillRect(sx, 24 + (Math.abs(sx) % 3), 2.5, 2.5);
    }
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
    if (look.faceMark === 'gold_tooth') {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(4, 12, 7, 5);
    }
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
    if (look.faceMark === 'gold_tooth') {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(2, 15, 7, 7);
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(-18, 16);
    ctx.quadraticCurveTo(2, 24, 22, 11);
    ctx.stroke();
  }

  // Unique Hair Layer (skips tall crowns when enclosed helmets/caps/crowns are worn)
  const hasTallHat =
    boss.accessory === 'armored_helm' ||
    boss.accessory === 'parade_cap' ||
    boss.accessory === 'fuse_helmet' ||
    boss.accessory === 'grand_crown' ||
    boss.accessory === 'beret_medals' ||
    boss.accessory === 'tv_visor';

  if (look.hairStyle === 'dreads') {
    ctx.fillStyle = boss.hairColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    [-46, -38, 38, 46].forEach((dx) => {
      ctx.beginPath();
      ctx.roundRect(dx - 5, -36, 10, 56, 5);
      ctx.fill();
      ctx.stroke();
    });
  } else if (!hasTallHat && boss.accessory !== 'shades_pomp') {
    ctx.fillStyle = boss.hairColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    if (look.hairStyle === 'mohawk') {
      ctx.beginPath();
      ctx.moveTo(-14, -48);
      ctx.lineTo(-10, -104);
      ctx.lineTo(0, -86);
      ctx.lineTo(10, -106);
      ctx.lineTo(14, -48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (look.hairStyle === 'spiky_anime') {
      ctx.beginPath();
      ctx.moveTo(-48, -32);
      ctx.lineTo(-56, -78);
      ctx.lineTo(-24, -62);
      ctx.lineTo(-14, -98);
      ctx.lineTo(4, -68);
      ctx.lineTo(24, -94);
      ctx.lineTo(34, -62);
      ctx.lineTo(58, -74);
      ctx.lineTo(48, -32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (look.hairStyle === 'afro_crown') {
      ctx.beginPath();
      ctx.arc(0, -56, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (look.hairStyle === 'wild_mane') {
      ctx.beginPath();
      ctx.arc(0, -48, 46, Math.PI * 0.9, Math.PI * 0.1);
      ctx.lineTo(56, 14);
      ctx.lineTo(36, -6);
      ctx.lineTo(-36, -6);
      ctx.lineTo(-56, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (look.hairStyle === 'topknot') {
      ctx.beginPath();
      ctx.arc(0, -48, 40, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -88, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (look.hairStyle === 'flat_top') {
      ctx.beginPath();
      ctx.roundRect(-42, -84, 84, 42, 4);
      ctx.fill();
      ctx.stroke();
    } else if (look.hairStyle === 'bald_shine') {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-14, -44, 14, 7, -0.35, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, -44, 44, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
    }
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

    // Distinct glove flourishes per fighter
    if (look.gloveStyle === 'spiked') {
      ctx.fillStyle = '#E5E7EB';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      [-14, 0, 14].forEach((ox) => {
        ctx.beginPath();
        ctx.moveTo(gx + ox - 5, gy - 16 * gScale);
        ctx.lineTo(gx + ox, gy - 32 * gScale);
        ctx.lineTo(gx + ox + 5, gy - 16 * gScale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    } else if (look.gloveStyle === 'metal_knuckles') {
      ctx.fillStyle = '#94A3B8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.fillRect(gx - 20 * gScale, gy - 8 * gScale, 40 * gScale, 12 * gScale);
      ctx.strokeRect(gx - 20 * gScale, gy - 8 * gScale, 40 * gScale, 12 * gScale);
    } else if (look.gloveStyle === 'neon_trim') {
      ctx.strokeStyle = boss.accentColor;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(gx, gy, 24 * gScale, -Math.PI * 0.85, Math.PI * 0.25);
      ctx.stroke();
    } else if (look.gloveStyle === 'taped_wraps') {
      ctx.strokeStyle = '#F4F1EA';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(gx - 18 * gScale, gy + 10 * gScale);
      ctx.lineTo(gx + 18 * gScale, gy + 18 * gScale);
      ctx.moveTo(gx + 18 * gScale, gy + 10 * gScale);
      ctx.lineTo(gx - 18 * gScale, gy + 18 * gScale);
      ctx.stroke();
    }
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
    const dip = Math.sin(p * Math.PI);
    offsetY = 86 * dip;
    offsetX = Math.sin(p * Math.PI * 2) * 14;
    tilt = Math.sin(p * Math.PI * 2) * 0.08;
    lGloveX = -52;
    rGloveX = 52;
    lGloveY = -124;
    rGloveY = -124;
  } else if (state.heroPose === 'GUARD') {
    const inParry = (state.heroGuardHoldTime ?? 1) <= 0.24;
    lGloveX = inParry ? -26 : -34;
    rGloveX = inParry ? 26 : 34;
    lGloveY = inParry ? -176 : -166;
    rGloveY = inParry ? -176 : -166;
    offsetY = inParry ? 14 : 10;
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
    // 3-phase player knockdown: stagger & gloves fly open -> drop hard -> canvas bounce!
    const fall = Math.min(1, p);
    const stagger = Math.min(1, fall / 0.24);
    const drop = Math.max(0, Math.min(1, (fall - 0.2) / 0.46));
    const gravity = Math.pow(drop, 2.0);
    const settle = Math.max(0, (fall - 0.66) / 0.34);
    const bounce = settle > 0 ? -Math.abs(Math.sin(settle * Math.PI * 2)) * 22 * (1 - settle) : 0;

    offsetX = -16 * stagger + 38 * gravity;
    offsetY = 22 * Math.sin(stagger * Math.PI * 0.5) + 198 * gravity + bounce;
    tilt = -0.14 * stagger + 1.05 * gravity;
    lGloveX = -98 - 32 * gravity;
    rGloveX = 98 + 32 * gravity;
    lGloveY = -112 + 34 * gravity;
    rGloveY = -118 + 30 * gravity;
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

function drawInRingReferee(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  scale: number,
  state: RenderState,
) {
  const pose = state.refPose ?? 'IDLE';
  const t = state.time;
  const sideOffset = pose === 'COUNT' ? 210 : pose === 'WAVE_OFF' ? 145 : 178;
  const bob = pose === 'IDLE' ? Math.sin(t * 5.2) * 5 : pose === 'REACT' ? -10 : 0;
  const crouch = pose === 'COUNT' ? 38 : pose === 'REACT' ? 14 : 0;

  ctx.save();
  ctx.translate(baseX + sideOffset * scale, baseY + (bob + crouch) * scale);
  ctx.scale(scale, scale);

  // Slight fade in midground so fighters stay razor-sharp in foreground
  ctx.globalAlpha = pose === 'COUNT' || pose === 'WAVE_OFF' ? 0.96 : 0.84;

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 46, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark slacks / legs
  ctx.fillStyle = '#181B22';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(-28, -58, 22, 66, 6);
  ctx.roundRect(6, -58, 22, 66, 6);
  ctx.fill();
  ctx.stroke();

  // Classic black-and-white vertical striped referee shirt
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-40, -142);
  ctx.quadraticCurveTo(0, -156, 40, -142);
  ctx.lineTo(34, -54);
  ctx.lineTo(-34, -54);
  ctx.closePath();
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = '#111827';
  for (let sx = -36; sx <= 36; sx += 16) {
    ctx.fillRect(sx, -158, 7, 112);
  }
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-40, -142);
  ctx.quadraticCurveTo(0, -156, 40, -142);
  ctx.lineTo(34, -54);
  ctx.lineTo(-34, -54);
  ctx.closePath();
  ctx.stroke();

  // Crisp black bow tie
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.moveTo(0, -138);
  ctx.lineTo(-12, -145);
  ctx.lineTo(-12, -131);
  ctx.closePath();
  ctx.moveTo(0, -138);
  ctx.lineTo(12, -145);
  ctx.lineTo(12, -131);
  ctx.closePath();
  ctx.fill();

  // Head
  const headTilt = pose === 'REACT' ? 0.16 : pose === 'COUNT' ? -0.1 : Math.sin(t * 2.4) * 0.04;
  ctx.save();
  ctx.translate(0, -172);
  ctx.rotate(headTilt);

  ctx.fillStyle = '#EAB892';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(-24, -26, 48, 52, 18);
  ctx.fill();
  ctx.stroke();

  // Slick silver-gray referee hair
  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.arc(0, -12, 25, Math.PI, 0);
  ctx.lineTo(24, -18);
  ctx.lineTo(-24, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Stern eyes & brows
  [-9, 9].forEach((ex, i) => {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(ex, -2, pose === 'REACT' ? 4.2 : 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    if (pose === 'REACT' || pose === 'WAVE_OFF') {
      ctx.moveTo(ex - 6, -12);
      ctx.lineTo(ex + 6, -12);
    } else {
      ctx.moveTo(i === 0 ? ex - 7 : ex + 7, -11);
      ctx.lineTo(i === 0 ? ex + 6 : ex - 6, -7);
    }
    ctx.stroke();
  });

  // Mouth (shouting count / stern straight / shocked open)
  ctx.strokeStyle = INK;
  ctx.fillStyle = '#1B070C';
  ctx.lineWidth = 2.8;
  if (pose === 'COUNT' || pose === 'WAVE_OFF' || pose === 'STEP_IN') {
    ctx.beginPath();
    ctx.ellipse(0, 14, 9, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-8, 13);
    ctx.lineTo(8, 13);
    ctx.stroke();
  }

  // Manga sweat drops when stunned/reacting to big shot
  if (pose === 'REACT' || pose === 'WAVE_OFF') {
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(28, -14);
    ctx.quadraticCurveTo(36, -6, 28, -2);
    ctx.quadraticCurveTo(22, -6, 28, -14);
    ctx.fill();
  }
  ctx.restore();

  // Dynamic Referee Arms
  const drawRefArm = (sx: number, sy: number, ex: number, ey: number) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 17;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 10;
    ctx.stroke();

    // Open referee hand / glove-free palm
    ctx.fillStyle = '#EAB892';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ex, ey, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  if (pose === 'WAVE_OFF') {
    const wave = Math.sin(t * 22) * 28;
    drawRefArm(-36, -134, 18 + wave, -104);
    drawRefArm(36, -134, -18 - wave, -118);
  } else if (pose === 'COUNT') {
    const drop = Math.abs(Math.sin(t * 3.8)) * 46;
    drawRefArm(-36, -134, -76, -162 + drop);
    drawRefArm(36, -134, 62, -104);
  } else if (pose === 'STEP_IN') {
    drawRefArm(-36, -134, -58, -196);
    drawRefArm(36, -134, 58, -196);
  } else if (pose === 'REACT') {
    drawRefArm(-36, -134, -72, -146);
    drawRefArm(36, -134, 72, -146);
  } else {
    const sway = Math.sin(t * 4.5) * 6;
    drawRefArm(-36, -134, -58, -96 + sway);
    drawRefArm(36, -134, 58, -96 - sway);
  }

  // Tiny official count bubble floating over referee hand on knockdowns
  if (pose === 'COUNT' && state.refCount && state.refCount > 0) {
    ctx.save();
    ctx.translate(-78, -214);
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '900 28px "Big Shoulders Display", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = INK;
    ctx.fillText(String(state.refCount), 0, 2);
    ctx.restore();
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

  // Dramatic camera zoom during brutal KO finisher
  const zoom = 1 + (state.koZoom ?? 0) * 0.22;
  if (zoom > 1.001) {
    ctx.translate(w * 0.5, h * 0.42);
    ctx.scale(zoom, zoom);
    ctx.translate(-w * 0.5, -h * 0.42);
  }

  // 1. Arena stage
  drawArenaBackground(ctx, w, h, circuit, state.time);

  // 1b. Mortal-Kombat-style crimson/obsidian "FINISH HIM!" arena eclipse
  const finishAmt = Math.max(0, Math.min(1, state.finishHimIntensity ?? 0));
  if (finishAmt > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(10, 4, 8, ${0.78 * finishAmt})`;
    ctx.fillRect(-40, -40, w + 80, h + 80);

    // Dramatic blood-crimson spotlight cone focused dead-center on the dazed villain
    const spot = ctx.createRadialGradient(
      w * 0.5,
      h * 0.42,
      Math.min(w, h) * 0.06,
      w * 0.5,
      h * 0.46,
      Math.max(w, h) * 0.52,
    );
    spot.addColorStop(0, `rgba(220, 38, 38, ${0.36 * finishAmt})`);
    spot.addColorStop(0.55, `rgba(127, 29, 29, ${0.2 * finishAmt})`);
    spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(-40, -40, w + 80, h + 80);

    // Jagged ink tension lines closing in around the edges
    const edgeRays = 28;
    ctx.strokeStyle = `rgba(239, 68, 68, ${0.42 * finishAmt})`;
    ctx.lineWidth = 3;
    for (let i = 0; i < edgeRays; i++) {
      const ang = (i / edgeRays) * Math.PI * 2 + Math.sin(state.time * 4 + i) * 0.04;
      const outerR = Math.hypot(w, h) * 0.62;
      const innerR = Math.min(w, h) * (0.36 + ((i * 37) % 10) * 0.014);
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + Math.cos(ang) * outerR, h * 0.44 + Math.sin(ang) * outerR);
      ctx.lineTo(w * 0.5 + Math.cos(ang) * innerR, h * 0.44 + Math.sin(ang) * innerR);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Speed lines behind characters
  drawSpeedLines(ctx, w, h, state.speedLineIntensity, state.speedLineColor, state.time);

  // 2b. High-contrast manga impact shockwave frame during brutal KO launch
  const invert = Math.max(0, Math.min(1, state.impactInvert ?? 0));
  if (invert > 0.02) {
    ctx.save();
    ctx.fillStyle = `rgba(10, 10, 14, ${0.88 * invert})`;
    ctx.fillRect(-40, -40, w + 80, h + 80);
    // Stark white-and-crimson radial manga burst
    const spikes = 36;
    ctx.fillStyle = invert > 0.5 ? '#FEF08A' : '#DC2626';
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r =
        i % 2 === 0
          ? Math.max(w, h) * (0.78 + Math.sin(i * 1.9) * 0.14)
          : Math.min(w, h) * (0.14 + (1 - invert) * 0.16);
      const a = (i * Math.PI) / spikes;
      const px = w * 0.5 + Math.cos(a) * r;
      const py = h * 0.38 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 2c. In-ring striped Referee (midground plane, shifts off-center to never block tells!)
  const stageScale = Math.min(w / 520, h / 540) * 1.02;
  const isDownFall = state.bossPose === 'KNOCKDOWN' || state.bossPose === 'BRUTAL_KO';
  const fallP = Math.min(1, state.bossPose === 'BRUTAL_KO' ? (state.brutalKoProgress ?? state.bossDownProgress) : state.bossDownProgress);

  drawInRingReferee(
    ctx,
    w * 0.5 + (state.refShiftX ?? 0) * stageScale,
    h * 0.62,
    stageScale * 0.62,
    state,
  );

  // Flexing ring ropes directly behind villain when knocked into the ropes!
  if (isDownFall && state.koFallType === 'ropes') {
    const side = state.koFallSide ?? 1;
    const flex = Math.sin(Math.min(1, fallP * 1.8) * Math.PI) * 34 + (fallP > 0.55 ? 14 : 0);
    const ropeYBase = h * 0.36;
    const ropeColors = [circuit.ropeColor, '#FFFFFF', circuit.ropeColor];
    ctx.save();
    for (let r = 0; r < 3; r++) {
      const ry = ropeYBase + r * 44;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(-20, ry);
      ctx.quadraticCurveTo(w * 0.5 + side * 140, ry + flex * (r === 0 ? 1.15 : 0.85), w + 20, ry);
      ctx.stroke();
      ctx.strokeStyle = ropeColors[r];
      ctx.lineWidth = 6;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Boss character
  drawBossCharacter(ctx, w * 0.5, h * 0.67, stageScale, boss, state, false);

  // Canvas impact shock rings & dust cloud underneath villain when collapsed on the mat!
  if (isDownFall && state.koFallType === 'canvas' && fallP > 0.62) {
    const dp = (fallP - 0.62) / 0.38;
    ctx.save();
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.72)';
    ctx.globalAlpha = Math.max(0, 1 - dp * 0.75);
    ctx.lineWidth = 6 * (1 - dp * 0.5);
    ctx.beginPath();
    ctx.ellipse(w * 0.5 + (state.koFallSide ?? 1) * 28, h * 0.69, 60 + dp * 145, 16 + dp * 28, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const px = w * 0.5 + (i - 2.5) * 44 + (i % 2 === 0 ? -dp : dp) * 32;
      const py = h * 0.68 - Math.sin(dp * Math.PI) * 22;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.38)';
      ctx.beginPath();
      ctx.arc(px, py, 16 + dp * 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3b. Expanding jaw-shatter shockwave rings during Brutal KO
  const koP = state.brutalKoProgress ?? 0;
  if (koP > 0.01 && koP < 0.85) {
    ctx.save();
    const r1 = koP * Math.max(w, h) * 0.72;
    const r2 = Math.max(0, koP - 0.12) * Math.max(w, h) * 0.62;
    ctx.strokeStyle = '#F59E0B';
    ctx.globalAlpha = Math.max(0, (1 - koP / 0.85) * 0.9);
    ctx.lineWidth = Math.max(2, 16 * (1 - koP));
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.36, r1, 0, Math.PI * 2);
    ctx.stroke();

    if (r2 > 8) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(2, 10 * (1 - koP));
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.36, r2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3c. Skill-timing execution reticle & radial countdown during "FINISH HIM!"
  if (state.bossPose === 'DIZZY_FINISH') {
    const ratio = Math.max(0, Math.min(1, state.finishHimRatio ?? 1));
    const phase = Math.max(0, Math.min(1, state.finishHimRingPhase ?? 0.72));
    const inSweet = Boolean(state.finishHimInSweetSpot);
    const secs = state.finishHimSecondsLeft ?? 0;

    ctx.save();
    const tx = w * 0.5 + Math.sin(state.time * 6.5) * 32 * stageScale;
    const ty = h * 0.36 + Math.abs(Math.cos(state.time * 4.5)) * 8;
    ctx.translate(tx, ty);

    // Dark backing plate for crisp readability
    ctx.strokeStyle = 'rgba(0,0,0,0.68)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();

    // Radial countdown timer arc (urgent flash below 35%)
    ctx.strokeStyle = ratio < 0.35 && Math.sin(state.time * 28) > 0 ? '#FFFFFF' : '#DC2626';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 56, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();

    // Gold sweet-spot execution band
    ctx.fillStyle = inSweet ? 'rgba(253,224,71,0.34)' : 'rgba(253,224,71,0.14)';
    ctx.strokeStyle = inSweet ? '#FDE047' : 'rgba(253,224,71,0.75)';
    ctx.lineWidth = inSweet ? 4.5 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.stroke();

    // Shrinking closing timing ring
    const closeR = 76 - phase * 62;
    ctx.strokeStyle = inSweet ? '#FDE047' : '#FFFFFF';
    ctx.lineWidth = inSweet ? 5.5 : 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(10, closeR), 0, Math.PI * 2);
    ctx.stroke();

    // Sharp crosshair ticks
    ctx.strokeStyle = inSweet ? '#FDE047' : '#FFFFFF';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-42, 0);
    ctx.lineTo(-16, 0);
    ctx.moveTo(16, 0);
    ctx.lineTo(42, 0);
    ctx.moveTo(0, -42);
    ctx.lineTo(0, -16);
    ctx.moveTo(0, 16);
    ctx.lineTo(0, 42);
    ctx.stroke();

    // Crisp prompt & exact countdown
    ctx.font = '900 18px "Big Shoulders Display", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#000000';
    const prompt = inSweet ? 'STRIKE NOW!' : 'TIME THE RING';
    ctx.strokeText(prompt, 0, -72);
    ctx.fillStyle = inSweet ? '#FDE047' : '#FFFFFF';
    ctx.fillText(prompt, 0, -72);

    ctx.font = '800 15px monospace';
    const timerTxt = `${secs.toFixed(1)}s`;
    ctx.strokeText(timerTxt, 0, 74);
    ctx.fillStyle = ratio < 0.35 ? '#FCA5A5' : '#FDE047';
    ctx.fillText(timerTxt, 0, 74);
    ctx.restore();

    // Orbiting gold knockout stars
    for (let i = 0; i < 4; i++) {
      const ang = state.time * 5 + (i * Math.PI) / 2;
      const sx = w * 0.5 + Math.cos(ang) * 58 * stageScale;
      const sy = h * 0.24 + Math.sin(ang) * 16 * stageScale;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(ang);
      ctx.fillStyle = '#FDE047';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let j = 0; j < 8; j++) {
        const rr = j % 2 === 0 ? 10 : 4.5;
        const a = (j * Math.PI) / 4;
        if (j === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4. Directional dodge tell chevron (subtle diegetic cue for mobile clarity)
  if (state.bossGlint && state.bossAvoidDir && !state.finishHimBanner) {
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
  if (state.starCutIn > 0.01 && !state.brutalKoBanner) {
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

  // Canvas impact shockwave ring & dust puffs beneath hero when knocked to the floor!
  if (state.heroPose === 'DOWN' && state.heroPoseT > 0.6) {
    const dp = Math.min(1, (state.heroPoseT - 0.6) / 0.4);
    ctx.save();
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.72)';
    ctx.globalAlpha = Math.max(0, 1 - dp * 0.8);
    ctx.lineWidth = 6 * (1 - dp * 0.45);
    ctx.beginPath();
    ctx.ellipse(w * 0.5 + 22, h * 0.88, 52 + dp * 130, 14 + dp * 24, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const px = w * 0.5 + (i - 2.5) * 38 + (i % 2 === 0 ? -dp : dp) * 28;
      const py = h * 0.86 - Math.sin(dp * Math.PI) * 18;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.36)';
      ctx.beginPath();
      ctx.arc(px, py, 14 + dp * 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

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

  // 9b. Mortal-Kombat-style "FINISH HIM!" manga banner
  if (state.finishHimBanner) {
    ctx.save();
    const wobble = Math.sin(state.time * 18) * 0.025;
    const scalePulse = 1 + Math.sin(state.time * 10) * 0.055;
    ctx.translate(w * 0.5, h * 0.16);
    ctx.rotate(-0.04 + wobble);
    ctx.scale(scalePulse, scalePulse);

    // Bold slashed ink plate
    ctx.fillStyle = '#0C0A0E';
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-185, -34);
    ctx.lineTo(195, -42);
    ctx.lineTo(178, 34);
    ctx.lineTo(-195, 40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const fSize = Math.max(46, Math.min(72, Math.floor(w * 0.12)));
    ctx.font = `900 ${fSize}px "Big Shoulders Display", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#000000';
    ctx.strokeText('FINISH HIM!', 0, 2);
    ctx.fillStyle = '#DC2626';
    ctx.fillText('FINISH HIM!', 0, 2);
    ctx.fillStyle = '#FDE047';
    ctx.globalAlpha = 0.85;
    ctx.fillText('FINISH HIM!', -2, -2);
    ctx.restore();
  }

  // 9c. Dramatic "BRUTAL K.O.!!" slam banner during slow-mo knockout execution
  if (state.brutalKoBanner) {
    ctx.save();
    const slamP = Math.min(1, (state.brutalKoProgress ?? 0) * 5);
    const scaleSlam = 1.65 - 0.65 * slamP;
    ctx.translate(w * 0.5, h * 0.24);
    ctx.rotate(-0.06);
    ctx.scale(scaleSlam, scaleSlam);

    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-220, -44);
    ctx.lineTo(232, -52);
    ctx.lineTo(212, 42);
    ctx.lineTo(-234, 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const fSize = Math.max(54, Math.min(82, Math.floor(w * 0.135)));
    ctx.font = `900 ${fSize}px "Big Shoulders Display", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#000000';
    ctx.strokeText(state.brutalKoBanner, 0, 2);
    ctx.fillStyle = '#FDE047';
    ctx.fillText(state.brutalKoBanner, 0, 2);
    ctx.restore();
  }

  // 10. Impact flash frame
  if (state.flashAlpha > 0.01) {
    ctx.fillStyle = state.flashColor;
    ctx.globalAlpha = state.flashAlpha;
    ctx.fillRect(-30, -30, w + 60, h + 60);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

export interface MatSplat {
  x: number; // normalized offset relative to center (-0.45..0.45)
  y: number; // normalized offset relative to center (-0.4..0.4)
  r: number;
  kind: 'crimson' | 'sweat' | 'ink' | 'crack';
  rot: number;
  streakLen: number;
}

export type RecordedMove = 'HL' | 'HR' | 'BL' | 'BR' | 'STAR';

export interface RecordedPunch {
  id: number;
  phase: 'standing' | 'ground-pound';
  move: RecordedMove;
  zone: 'head' | 'body';
  side: 'left' | 'right' | 'center';
  label: string;
  damage: number;
  comboStep: number;
  isCounter: boolean;
  isFinisher: boolean;
  headSnapX: number;
  headSnapY: number;
  hitsAtTime: number;
  splatCount: number;
}

export interface GroundPoundState {
  time: number;
  hits: number;
  maxHits: number;
  lastHand: 'left' | 'right' | 'both';
  lastMove: RecordedMove;
  escapeProgress: number; // 0..1 villain trying to shove you off and get back up
  strikeT: number; // 0..1 animation of current punch slamming down
  headSnapX: number; // -1..1 recoil snap
  headSnapY: number;
  headTilt: number;
  finisherDone: boolean;
  finisherTimer: number;
  impactInvert: number;
  flashAlpha: number;
  flashColor: string;
  shakeX: number;
  shakeY: number;
  splats: MatSplat[];
  particles: Particle[];
  callouts: ComicCallout[];
}

export function drawGroundAndPoundFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  circuit: CircuitMeta,
  boss: Opponent,
  boxer: BoxerProfile,
  gp: GroundPoundState,
) {
  ctx.save();
  ctx.translate(gp.shakeX, gp.shakeY);

  // Dynamic zoom pumping tighter with every brutal punch
  const punchZoom =
    1 + Math.min(0.18, gp.hits * 0.025) + (gp.strikeT > 0.05 ? Math.sin(Math.min(1, gp.strikeT * 1.4) * Math.PI) * 0.08 : 0);
  ctx.translate(w * 0.5, h * 0.44);
  ctx.scale(punchZoom, punchZoom);
  ctx.translate(-w * 0.5, -h * 0.44);

  // 1. Gritty overhead ring mat drenched in dramatic dark-crimson spotlight
  const matGrad = ctx.createRadialGradient(w * 0.5, h * 0.44, 24, w * 0.5, h * 0.44, Math.max(w, h) * 0.68);
  matGrad.addColorStop(0, gp.finisherDone ? '#3A1118' : '#2C2328');
  matGrad.addColorStop(0.55, '#191418');
  matGrad.addColorStop(1, '#09070A');
  ctx.fillStyle = matGrad;
  ctx.fillRect(-50, -50, w + 100, h + 100);

  // Tilted canvas perspective lines + halftone manga shadow grid
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + i * w * 0.14, -40);
    ctx.lineTo(w * 0.5 + i * w * 0.22, h + 40);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  const hStep = Math.max(14, Math.floor(w / 34));
  for (let y = 0; y < h; y += hStep) {
    for (let x = (Math.floor(y / hStep) % 2) * (hStep / 2); x < w; x += hStep) {
      const d = Math.hypot(x - w * 0.5, y - h * 0.44) / Math.max(w, h);
      if (d > 0.24) {
        ctx.beginPath();
        ctx.arc(x, y, Math.min(4.2, d * 6.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();

  // 2. Deepening concrete/canvas crater spiderweb cracks under villain's head
  const cx = w * 0.5;
  const cy = h * 0.42;
  const baseScale = Math.min(w / 460, h / 500) * 1.15;
  if (gp.hits >= 1) {
    ctx.save();
    ctx.translate(cx, cy);
    const crackRays = Math.min(18, 5 + gp.hits * 3);
    const maxLen = Math.min(w, h) * (0.18 + gp.hits * 0.065);
    ctx.strokeStyle = '#070508';
    ctx.lineCap = 'round';
    for (let i = 0; i < crackRays; i++) {
      const ang = (i / crackRays) * Math.PI * 2 + (i % 3) * 0.18;
      const len = maxLen * (0.65 + ((i * 29) % 10) * 0.055);
      ctx.lineWidth = Math.max(2, 4.5 - (i % 3));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      const midR = len * 0.48;
      const jog = (i % 2 === 0 ? 1 : -1) * 14;
      ctx.lineTo(Math.cos(ang) * midR - Math.sin(ang) * jog, Math.sin(ang) * midR + Math.cos(ang) * jog);
      ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
      ctx.stroke();

      // Secondary jagged hairline fork
      if (gp.hits >= 2 && i % 2 === 0) {
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * midR, Math.sin(ang) * midR);
        ctx.lineTo(Math.cos(ang + 0.35) * len * 0.85, Math.sin(ang + 0.35) * len * 0.85);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 3. Persistent stylized crimson ink splatters & sweat streaks drenched across the mat
  gp.splats.forEach((sp) => {
    const sx = cx + sp.x * w;
    const sy = cy + sp.y * h;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(sp.rot);
    if (sp.kind === 'crimson') {
      ctx.fillStyle = '#991B1B';
      ctx.strokeStyle = '#450A0A';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, sp.r * sp.streakLen, sp.r * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Sharp crimson highlight fleck
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.ellipse(-sp.r * 0.25, -sp.r * 0.12, sp.r * 0.42, sp.r * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (sp.kind === 'sweat') {
      ctx.fillStyle = 'rgba(241, 245, 249, 0.78)';
      ctx.beginPath();
      ctx.ellipse(0, 0, sp.r * sp.streakLen * 1.15, sp.r * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#09070A';
      ctx.beginPath();
      ctx.ellipse(0, 0, sp.r * sp.streakLen, sp.r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // 4. Sprawled fallen villain (dramatic close-up top-down view)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(baseScale, baseScale);

  const dmg = gp.hits;
  const shoulderW = boss.build === 'titan' ? 128 : boss.build === 'broad' ? 114 : 98;

  // Cape / scarf fanned violently under shoulders on the mat
  if (boss.hasCape) {
    ctx.fillStyle = shadeHex(boss.accentColor, 0.55);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 1.2, -30);
    ctx.quadraticCurveTo(0, -140, shoulderW * 1.2, -25);
    ctx.lineTo(shoulderW * 1.35, 130);
    ctx.lineTo(-shoulderW * 1.35, 130);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Sprawled torso & chest
  ctx.fillStyle = boss.suitColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-shoulderW, 25);
  ctx.quadraticCurveTo(0, -24, shoulderW, 25);
  ctx.lineTo(shoulderW * 0.85, 220);
  ctx.lineTo(-shoulderW * 0.85, 220);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Suit lapel / trim
  ctx.fillStyle = boss.trimColor;
  ctx.fillRect(-14, 18, 28, 120);

  // Arms react realistically: slack on knockout, actively straining UPWARD to shove you off as escape rises!
  const esc = gp.finisherDone ? 0 : Math.max(0, Math.min(1, gp.escapeProgress));
  const armFlail = Math.sin(gp.time * (esc > 0.35 ? 24 : 10)) * (gp.finisherDone ? 2 : 9 + esc * 12);
  const drawDownArm = (side: -1 | 1) => {
    ctx.save();
    const reachUp = esc * 0.92;
    const elbowX = side * (shoulderW + 68 - reachUp * 38);
    const elbowY = 18 - reachUp * 42 + armFlail * side * 0.55;
    const handX = side * (shoulderW + 84 - reachUp * 98);
    const handY = 4 - reachUp * 78 + armFlail * (esc > 0.35 ? 0.8 : side);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(side * (shoulderW - 10), 40);
    ctx.quadraticCurveTo(elbowX, elbowY, handX, handY);
    ctx.stroke();
    ctx.strokeStyle = boss.suitColor;
    ctx.lineWidth = 18;
    ctx.stroke();

    // Subtle rim highlight showing muscle tension
    if (esc > 0.35) {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    drawCelGlove(
      ctx,
      handX,
      handY,
      24 + esc * 6,
      boss.gloveColor,
      boss.trimColor,
      'boss',
      esc > 0.45 ? 'back' : 'front',
      side * (0.65 - reachUp * 0.55),
    );
    ctx.restore();
  };
  drawDownArm(-1);
  drawDownArm(1);

  // Subtle heavy breathing / chest heave when villain is resisting
  const heave = gp.finisherDone ? 0 : Math.sin(gp.time * (5 + esc * 11)) * (2.5 + esc * 5);
  ctx.save();
  ctx.translate(0, heave);
  ctx.restore();

  // Head whipping violently side-to-side on each hammer blow!
  ctx.save();
  ctx.translate(gp.headSnapX * 42, -32 + gp.headSnapY * 22);
  ctx.rotate(gp.headTilt * 0.42);

  // Shadow rim under head on mat
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(6, 12, 68, 76, 0, 0, Math.PI * 2);
  ctx.fill();

  // Neck
  ctx.fillStyle = shadeHex(boss.skinColor, 0.8);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.fillRect(-26, 36, 52, 34);
  ctx.strokeRect(-26, 36, 52, 34);

  // Head base
  ctx.fillStyle = boss.skinColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, -10, 62, 70, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hard Seinen cel shadow + brutal crosshatch lines
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, -10, 60, 68, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(15, 10, 18, 0.22)';
  ctx.fillRect(-66, -80, 32, 160);
  if (dmg >= 1) {
    ctx.strokeStyle = 'rgba(12, 8, 12, 0.55)';
    ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-48 + i * 7, -46);
      ctx.lineTo(-34 + i * 7, -24);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Escalating brutal stylized manga bruises & crimson scuffs
  if (dmg >= 1) {
    ctx.fillStyle = 'rgba(127, 29, 29, 0.45)';
    ctx.beginPath();
    ctx.ellipse(26, -6, 18, 13, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  if (dmg >= 2) {
    ctx.fillStyle = 'rgba(88, 28, 135, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-28, -12, 19, 14, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Sharp crimson streak down nose bridge
    ctx.strokeStyle = '#991B1B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(2, 18);
    ctx.lineTo(-8, 26);
    ctx.stroke();
  }
  if (dmg >= 3) {
    // Heavy bruised swollen cheeks + crimson lip drip
    ctx.fillStyle = '#B91C1C';
    ctx.beginPath();
    ctx.moveTo(10, 26);
    ctx.quadraticCurveTo(22, 34, 18, 52);
    ctx.lineTo(12, 52);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7F1D1D';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-36, 4);
    ctx.lineTo(-18, -2);
    ctx.moveTo(18, -26);
    ctx.lineTo(38, -18);
    ctx.stroke();
  }

  // Villain's signature hair / crown (tilted loose on later blows!)
  ctx.save();
  if (dmg >= 3) {
    ctx.translate(gp.headSnapX * 8, -4);
    ctx.rotate(gp.headTilt * 0.25);
  }
  ctx.fillStyle = boss.hairColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -34, 58, Math.PI, 0, false);
  ctx.lineTo(54, -46);
  ctx.lineTo(20, -68);
  ctx.lineTo(0, -54);
  ctx.lineTo(-22, -70);
  ctx.lineTo(-56, -46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Eyes: panic -> agony -> limp unconscious X-eyes
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  if (gp.finisherDone || dmg >= 5) {
    // Brutal unconscious X eyes
    [-22, 22].forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(ex - 11, -24);
      ctx.lineTo(ex + 11, -4);
      ctx.moveTo(ex + 11, -24);
      ctx.lineTo(ex - 11, -4);
      ctx.stroke();
    });
  } else if (dmg >= 3 || Math.abs(gp.headSnapX) > 0.35) {
    // Wincing agony > < eyes
    ctx.beginPath();
    ctx.moveTo(-32, -22);
    ctx.lineTo(-12, -14);
    ctx.lineTo(-32, -6);
    ctx.moveTo(32, -22);
    ctx.lineTo(12, -14);
    ctx.lineTo(32, -6);
    ctx.stroke();
  } else {
    // Terrified wide eyes with pinpoint pupils
    [-22, 22].forEach((ex) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ex, -16, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ex + gp.headSnapX * 4, -15, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Mustache / beard hints
  if (boss.hasMustache) {
    ctx.fillStyle = boss.hairColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(-14, 14, 18, 7, -0.18, 0, Math.PI * 2);
    ctx.ellipse(14, 14, 18, 7, 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Wide roaring / tooth-gritting / limp shocked mouth
  ctx.fillStyle = '#1B070C';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (gp.finisherDone) {
    ctx.ellipse(gp.headSnapX * 6, 30, 22, 17, 0.15, 0, Math.PI * 2);
  } else {
    ctx.ellipse(0, 28, 26, 14 + Math.abs(gp.headSnapX) * 8, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();

  // Gritted/missing manga teeth!
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-16, 20, 32, 6);
  if (dmg >= 2) {
    ctx.fillStyle = '#1B070C';
    ctx.fillRect(2, 20, 7, 7); // knocked-out comic tooth gap!
  }
  if (dmg >= 4) {
    ctx.fillStyle = '#1B070C';
    ctx.fillRect(-11, 20, 6, 7);
  }

  // Vivid crimson splatter burst tearing out from jaw on heavy hits!
  if (gp.strikeT > 0.35 && gp.strikeT < 0.92) {
    const sprayDir = gp.lastHand === 'left' ? 1 : gp.lastHand === 'right' ? -1 : 0;
    ctx.save();
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 5;
    for (let i = 0; i < 6; i++) {
      const a = (sprayDir === 0 ? (i / 6) * Math.PI * 2 : (sprayDir > 0 ? -0.5 : Math.PI - 0.5) + (i - 2.5) * 0.28);
      const r1 = 22 + gp.strikeT * 40;
      const r2 = r1 + 36 + (i % 2) * 28;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, 14 + Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, 14 + Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = (sprayDir >= 0 ? -0.2 : Math.PI - 0.2) + (i - 1.5) * 0.38;
      const r1 = 26 + gp.strikeT * 32;
      const r2 = r1 + 48;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, -6 + Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, -6 + Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore(); // end head
  ctx.restore(); // end villain

  // 5. Radial speed lines framing the ferocious overhead beatdown
  drawSpeedLines(ctx, w, h, gp.finisherDone ? 0.95 : 0.6 + Math.min(0.35, gp.strikeT * 0.6), '#DC2626', gp.time);

  // 6. Stark Seinen manga B&W/Crimson impact panel flash on contact
  if (gp.impactInvert > 0.03) {
    ctx.save();
    ctx.fillStyle = `rgba(10, 6, 10, ${0.86 * gp.impactInvert})`;
    ctx.fillRect(-50, -50, w + 100, h + 100);
    const spikes = 34;
    ctx.fillStyle = gp.impactInvert > 0.55 ? '#FDE047' : '#DC2626';
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r =
        i % 2 === 0
          ? Math.max(w, h) * 0.85
          : Math.min(w, h) * (0.12 + (1 - gp.impactInvert) * 0.14);
      const a = (i * Math.PI) / spikes;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 7. Expanding shockwave rings from the shattered mat on impact
  if (gp.strikeT > 0.18 && gp.strikeT < 0.95) {
    const p = (gp.strikeT - 0.18) / 0.77;
    ctx.save();
    ctx.strokeStyle = gp.lastHand === 'both' ? '#FDE047' : '#DC2626';
    ctx.globalAlpha = (1 - p) * 0.92;
    ctx.lineWidth = Math.max(2, (gp.lastHand === 'both' ? 18 : 11) * (1 - p));
    ctx.beginPath();
    ctx.arc(cx, cy, p * Math.max(w, h) * 0.58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 8. Mounted Custom Hero giant foreshortened arms with move-specific punch trajectories & grounded shadows!
  const isHookMove = gp.lastMove === 'BL' || gp.lastMove === 'BR';
  const drawPoundingFist = (side: 'left' | 'right', active: boolean, twinCrush: boolean) => {
    const s = side === 'left' ? -1 : 1;
    // Fast snapping strike phase then heavier recoil recovery for lifelike weight
    const strikeCurve = active
      ? gp.strikeT < 0.42
        ? Math.pow(gp.strikeT / 0.42, 0.72)
        : Math.max(0, 1 - (gp.strikeT - 0.42) / 0.58)
      : 0;
    const shoulderX = w * (side === 'left' ? 0.14 : 0.86);
    const shoulderY = h * 1.08;
    const restX = w * (side === 'left' ? 0.27 : 0.73);
    const restY = h * 0.79 + Math.sin(gp.time * 12 + s) * 7;
    // Wide hook curves outward before snapping diagonally into the villain's cheek!
    const hookSwing = active && isHookMove && !twinCrush ? Math.sin(strikeCurve * Math.PI) * s * w * 0.14 : 0;
    const targetX = twinCrush ? cx + s * 32 : cx + s * (isHookMove ? 18 : 8);
    const targetY = cy + (isHookMove ? -2 : 8);
    const gx = restX + (targetX - restX) * strikeCurve + hookSwing;
    const gy = restY + (targetY - restY) * strikeCurve;
    const gloveR = (twinCrush ? 70 : isHookMove ? 60 : 54) * (1 - strikeCurve * 0.14) * (baseScale * 0.92);

    // Projected shadow cast by the descending glove onto the villain & mat
    ctx.save();
    const shadowAlpha = 0.22 + strikeCurve * 0.34;
    const shadowOffset = (1 - strikeCurve) * 28;
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(
      gx + s * 8 + shadowOffset * 0.2,
      gy + 18 + shadowOffset * 0.4,
      gloveR * (0.95 + (1 - strikeCurve) * 0.25),
      gloveR * (0.58 + (1 - strikeCurve) * 0.18),
      -s * 0.18,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.restore();

    // Tapered motion smear cone blasting along the true punch vector!
    if (strikeCurve > 0.2) {
      ctx.save();
      ctx.fillStyle = twinCrush ? boxer.auraColor : '#DC2626';
      ctx.globalAlpha = strikeCurve * 0.48;
      ctx.beginPath();
      ctx.moveTo(shoulderX - s * 28, shoulderY);
      if (isHookMove && !twinCrush) {
        ctx.quadraticCurveTo(restX + s * w * 0.14, (shoulderY + gy) * 0.52, gx - gloveR * 0.85, gy);
        ctx.lineTo(gx + gloveR * 0.85, gy);
        ctx.quadraticCurveTo(restX + s * w * 0.18, (shoulderY + gy) * 0.58, shoulderX + s * 28, shoulderY);
      } else {
        ctx.lineTo(gx - gloveR * 0.8, gy);
        ctx.lineTo(gx + gloveR * 0.8, gy);
        ctx.lineTo(shoulderX + s * 28, shoulderY);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Hero forearm looming huge from bottom corners
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(36, gloveR * 1.15);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    if (isHookMove && active && !twinCrush) {
      ctx.quadraticCurveTo(restX + s * w * 0.12, (shoulderY + gy) * 0.56, gx, gy);
    } else {
      ctx.lineTo(gx, gy);
    }
    ctx.stroke();

    ctx.strokeStyle = boxer.skinTone;
    ctx.lineWidth = Math.max(26, gloveR * 0.88);
    ctx.stroke();

    // Cel highlight along punching forearm
    ctx.strokeStyle = shadeHex(boxer.skinTone, 1.16);
    ctx.lineWidth = Math.max(6, gloveR * 0.2);
    ctx.stroke();

    drawCelGlove(
      ctx,
      gx,
      gy,
      gloveR,
      boxer.gloveColor,
      boxer.shortsTrim,
      boxer.gloveStyle,
      'back',
      -s * (0.28 + strikeCurve * (isHookMove ? 0.52 : 0.2)),
    );
    ctx.restore();
  };

  const twin = gp.lastHand === 'both';
  drawPoundingFist('left', twin || gp.lastHand === 'left', twin);
  drawPoundingFist('right', twin || gp.lastHand === 'right', twin);

  // 9. Flying blood-ink, sweat ribbons, teeth chips & gold stars
  gp.particles.forEach((pt) => {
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
      // Drawn as crisp flying white tooth/impact sliver!
      ctx.fillRect(pt.x - pt.size * 0.45, pt.y - pt.size * 0.45, pt.size * 0.9, pt.size * 0.9);
      ctx.strokeRect(pt.x - pt.size * 0.45, pt.y - pt.size * 0.45, pt.size * 0.9, pt.size * 0.9);
    } else {
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, pt.size * 1.45, pt.size * 0.72, Math.atan2(pt.vy, pt.vx), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // 10. Jagged manga onomatopoeia bursts
  gp.callouts.forEach((c) => {
    const ratio = c.life / c.maxLife;
    const pop = Math.min(1, (1 - ratio) * 8) * 0.25 + 0.9;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.scale(c.scale * pop, c.scale * pop);
    ctx.globalAlpha = Math.min(1, ratio * 2.4);

    const bw = Math.max(58, c.text.length * 14);
    ctx.fillStyle = c.bg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    const spikes = 12;
    for (let i = 0; i < spikes * 2; i++) {
      const rx = i % 2 === 0 ? bw : bw * 0.65;
      const ry = i % 2 === 0 ? 32 : 19;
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
    ctx.lineWidth = 5;
    ctx.strokeText(c.text, 0, 2);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, 0, 2);
    ctx.restore();
  });

  // 11. Subtle circuit corner label + REAL resistance/escape bar OR massive "BRUTAL K.O.!!" slam banner
  if (!gp.finisherDone) {
    const esc = Math.max(0, Math.min(1, gp.escapeProgress));
    const danger = esc > 0.62;
    ctx.save();
    const pulse = 1 + Math.sin(gp.time * (danger ? 26 : 14)) * (danger ? 0.065 : 0.03);
    ctx.translate(w * 0.5, h * 0.11);
    ctx.rotate(-0.02);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#0C080C';
    ctx.strokeStyle = danger ? '#EF4444' : '#F59E0B';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-156, -24);
    ctx.lineTo(162, -28);
    ctx.lineTo(152, 22);
    ctx.lineTo(-162, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.font = '900 30px "Big Shoulders Display", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = danger ? '#FCA5A5' : '#FDE047';
    ctx.fillText(
      danger ? `PUNCH NOW! ${gp.hits}/${gp.maxHits}` : `STRIKE! ${gp.hits}/${gp.maxHits}`,
      0,
      0,
    );
    ctx.restore();

    // Villain Escape / Push-Off Tension Bar (fills if player stops punching!)
    const barW = Math.min(300, w * 0.72);
    const barX = (w - barW) * 0.5;
    const barY = h * 0.165;
    ctx.save();
    ctx.fillStyle = 'rgba(12, 8, 12, 0.9)';
    ctx.fillRect(barX, barY, barW, 12);
    ctx.fillStyle = esc > 0.72 ? '#EF4444' : esc > 0.42 ? '#F59E0B' : '#38BDF8';
    ctx.fillRect(barX + 2, barY + 2, Math.max(0, (barW - 4) * esc), 8);
    ctx.strokeStyle = danger ? '#EF4444' : 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barW, 12);
    ctx.font = '700 11px "Big Shoulders Display", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = danger ? '#FCA5A5' : 'rgba(255,255,255,0.85)';
    ctx.fillText(
      danger ? 'HE IS BREAKING FREE — KEEP PUNCHING!' : 'KEEP PUNCHING TO HOLD HIM DOWN',
      w * 0.5,
      barY + 24,
    );
    ctx.restore();
  } else {
    ctx.save();
    const slamP = Math.min(1, gp.finisherTimer * 6);
    const scaleSlam = 1.85 - 0.85 * slamP;
    ctx.translate(w * 0.5, h * 0.22);
    ctx.rotate(-0.055);
    ctx.scale(scaleSlam, scaleSlam);

    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-235, -48);
    ctx.lineTo(248, -56);
    ctx.lineTo(226, 46);
    ctx.lineTo(-248, 52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const fSize = Math.max(54, Math.min(86, Math.floor(w * 0.145)));
    ctx.font = `900 ${fSize}px "Big Shoulders Display", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#000000';
    ctx.strokeText('BRUTAL K.O.!!', 0, 2);
    ctx.fillStyle = '#FDE047';
    ctx.fillText('BRUTAL K.O.!!', 0, 2);
    ctx.restore();
  }

  // 12. White/crimson flash frame + circuit rim ink border
  if (gp.flashAlpha > 0.01) {
    ctx.fillStyle = gp.flashColor;
    ctx.globalAlpha = gp.flashAlpha;
    ctx.fillRect(-50, -50, w + 100, h + 100);
    ctx.globalAlpha = 1;
  }

  // Bold Seinen manga panel frame border!
  ctx.strokeStyle = circuit.accentColor === '#F59E0B' ? '#DC2626' : '#09070A';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  ctx.restore();
}

export interface KoReplayState {
  time: number;
  punches: RecordedPunch[];
  activeIndex: number;
  shotProgress: number; // 0..1 within current real punch
  overallProgress: number; // 0..1 across entire recorded combo
  splats: MatSplat[];
}

function resolveReplayAngle(punch: RecordedPunch, idx: number, total: number): 'ring' | 'side' | 'low' | 'overhead' {
  if (punch.phase === 'standing') return 'ring';
  if (idx === total - 1 || punch.isFinisher || punch.move === 'STAR') return 'overhead';
  if (punch.move === 'BL' || punch.move === 'BR') return 'low';
  return 'side';
}

export function drawKoReplayFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  circuit: CircuitMeta,
  boss: Opponent,
  boxer: BoxerProfile,
  rp: KoReplayState,
) {
  const total = Math.max(1, rp.punches.length);
  const idx = Math.max(0, Math.min(total - 1, rp.activeIndex));
  const punch: RecordedPunch = rp.punches[idx] ?? {
    id: 0,
    phase: 'ground-pound',
    move: 'HR',
    zone: 'head',
    side: 'right',
    label: 'CROSS',
    damage: 20,
    comboStep: idx + 1,
    isCounter: false,
    isFinisher: idx === total - 1,
    headSnapX: 1,
    headSnapY: 0.4,
    hitsAtTime: idx + 1,
    splatCount: rp.splats.length,
  };
  const angle = resolveReplayAngle(punch, idx, total);
  const p = Math.max(0, Math.min(1, rp.shotProgress));
  const isFinalShot = idx === total - 1;
  const strikeSide: -1 | 1 = punch.side === 'left' ? -1 : 1;

  // Slow-mo easing curve: deliberate windup, violent contact (~0.45), dramatic lingering follow-through
  const impactCenter = 0.45;
  const hitProximity = Math.max(0, 1 - Math.abs(p - impactCenter) / 0.14);
  const strikeEase =
    p < impactCenter
      ? Math.pow(p / impactCenter, 1.55)
      : 1 - Math.min(1, (p - impactCenter) / 0.55) * 0.18;
  const afterImpact = p >= impactCenter ? Math.min(1, (p - impactCenter) / 0.55) : 0;

  const shakeAmp = hitProximity * hitProximity * (isFinalShot ? 19 : 11);
  const sx = Math.sin(rp.time * 95) * shakeAmp;
  const sy = Math.cos(rp.time * 112) * shakeAmp * 0.7;
  const visibleSplats = rp.splats.slice(0, Math.max(8, Math.min(rp.splats.length, punch.splatCount || rp.splats.length)));

  ctx.save();
  ctx.translate(sx, sy);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const baseScale = Math.min(w / 460, h / 500);

  // Subtle slow-motion broadcast camera push
  const zoom =
    angle === 'overhead'
      ? 1.06 + p * 0.2 + hitProximity * 0.08
      : angle === 'ring'
        ? 1.08 + p * 0.1 + hitProximity * 0.06
        : 1.04 + p * 0.12 + hitProximity * 0.07;
  ctx.translate(cx, cy);
  ctx.scale(zoom, zoom);
  if (angle === 'overhead') {
    ctx.rotate(-0.06 + p * 0.1);
  } else if (angle === 'low') {
    ctx.rotate(strikeSide * (0.04 - p * 0.06));
  }
  ctx.translate(-cx, -cy);

  if (angle === 'ring') {
    // ── STANDING PUNCH ANGLE: Crisp slow-mo ring replay showing real hero move! ──
    drawArenaBackground(ctx, w, h, circuit, rp.time * 0.25);
    ctx.fillStyle = 'rgba(10, 6, 12, 0.36)';
    ctx.fillRect(-60, -60, w + 120, h + 120);

    const heroPose: HeroPose =
      punch.move === 'HL'
        ? 'PUNCH_HL'
        : punch.move === 'HR'
          ? 'PUNCH_HR'
          : punch.move === 'BL'
            ? 'PUNCH_BL'
            : punch.move === 'BR'
              ? 'PUNCH_BR'
              : 'STAR_UPPER';

    const ringState: RenderState = {
      time: rp.time * 0.28,
      shakeX: 0,
      shakeY: 0,
      speedLineIntensity: 0.5 + hitProximity * 0.45,
      speedLineColor: punch.move === 'STAR' ? '#FDE047' : '#DC2626',
      bossPose: p >= impactCenter - 0.04 ? 'HIT' : 'IDLE',
      bossPoseT: p >= impactCenter - 0.04 ? Math.min(1, (p - (impactCenter - 0.04)) / 0.52) : 0,
      bossHitSide: punch.side,
      bossHitZone: punch.zone,
      bossGuardZone: 'high',
      bossDodgeDir: 'right',
      bossAttackKind: null,
      bossAvoidDir: null,
      bossGlint: false,
      bossStunRatio: 0,
      bossDownProgress: 0,
      heroPose,
      heroPoseT: Math.max(0.08, Math.min(0.95, 0.12 + strikeEase * 0.55)),
      heroSlipLean: null,
      heroFatigued: false,
      flashAlpha: 0,
      flashColor: '#FFFFFF',
      starCutIn: punch.move === 'STAR' ? hitProximity * 0.65 : 0,
      finishHimIntensity: punch.isFinisher ? 0.85 : 0.25,
      finishHimBanner: false,
      brutalKoProgress: 0,
      impactInvert: 0,
      koZoom: 0.2,
      brutalKoBanner: null,
      particles: [],
      callouts: [],
      smears: [],
    };
    const stageScale = Math.min(w / 500, h / 520) * 1.05;
    drawBossCharacter(ctx, w * 0.5, h * 0.68, stageScale, boss, ringState, false);
    drawHeroBackView(ctx, w * 0.5, h * 0.96, stageScale * 1.02, boxer, ringState, false);

    // Spray flying along true punch direction
    if (afterImpact > 0.02) {
      const originX = w * 0.5 + strikeSide * 18;
      const originY = punch.zone === 'head' ? h * 0.36 : h * 0.52;
      for (let i = 0; i < 14; i++) {
        const baseA = strikeSide > 0 ? Math.PI : 0;
        const a = baseA + (i - 6.5) * 0.17;
        const spd = 65 + (i % 4) * 52;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(241,245,249,0.85)' : '#DC2626';
        ctx.beginPath();
        ctx.ellipse(
          originX + Math.cos(a) * spd * afterImpact * 1.4,
          originY + Math.sin(a) * spd * afterImpact + afterImpact * afterImpact * 36,
          12,
          4.5,
          a,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
  } else if (angle === 'side') {
    // ── SIDE-PROFILE MAT CAM (Straight jab/cross ground-and-pound) ──
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#120C14');
    bg.addColorStop(0.56, '#26141C');
    bg.addColorStop(0.64, '#18141A');
    bg.addColorStop(1, '#09070B');
    ctx.fillStyle = bg;
    ctx.fillRect(-60, -60, w + 120, h + 120);

    // Ring ropes
    const ropeY0 = h * 0.28;
    for (let r = 0; r < 3; r++) {
      ctx.strokeStyle = r === 1 ? '#DC2626' : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = r === 1 ? 6 : 4;
      ctx.beginPath();
      ctx.moveTo(-40, ropeY0 + r * 36);
      ctx.lineTo(w + 40, ropeY0 + r * 36 - 10);
      ctx.stroke();
    }

    const matY = h * 0.68;
    ctx.fillStyle = '#231D24';
    ctx.fillRect(-60, matY, w + 120, h - matY + 80);
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-60, matY);
    ctx.lineTo(w + 60, matY);
    ctx.stroke();

    // Flip horizontally when hit came from the right so angle always matches the real hand!
    ctx.save();
    if (strikeSide < 0) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }

    if (afterImpact > 0) {
      for (let i = 0; i < 6; i++) {
        const dx = -80 + i * 32 - afterImpact * 95 * (i % 2 === 0 ? 1 : -0.6);
        const dy = -afterImpact * (26 + (i % 3) * 18);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(241,245,249,0.28)' : 'rgba(153,27,27,0.38)';
        ctx.beginPath();
        ctx.arc(cx - 40 + dx, matY + dy, 18 + afterImpact * 26, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Villain profile lying on mat
    ctx.save();
    ctx.translate(cx - 75 * baseScale, matY - 12 * baseScale);
    ctx.scale(baseScale * 1.15, baseScale * 1.15);

    ctx.fillStyle = boss.suitColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-175, 16);
    ctx.quadraticCurveTo(-80, -78, 12, -16);
    ctx.lineTo(18, 22);
    ctx.lineTo(-175, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const headRecoilX = -afterImpact * 28;
    const headBounceY = -Math.sin(afterImpact * Math.PI) * 20;
    ctx.save();
    ctx.translate(22 + headRecoilX, -42 + headBounceY);
    ctx.rotate(-0.25 - afterImpact * 0.44);

    ctx.fillStyle = boss.skinColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 56, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (punch.hitsAtTime >= 1) {
      ctx.fillStyle = 'rgba(127,29,29,0.52)';
      ctx.beginPath();
      ctx.ellipse(16, -6, 18, 12, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = boss.hairColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-54, -8);
    ctx.quadraticCurveTo(-18, -68, 36, -34);
    ctx.lineTo(4, -22);
    ctx.lineTo(-22, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(14, -18);
    ctx.lineTo(30, -10);
    ctx.lineTo(14, -2);
    ctx.stroke();

    ctx.fillStyle = '#1B070C';
    ctx.beginPath();
    ctx.ellipse(32, 18, 18, 12 + afterImpact * 8, 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // Hero side-profile arm driving straight down
    const startX = w * 0.92;
    const startY = h * 0.1;
    const hitX = cx - 42 * baseScale;
    const hitY = matY - 58 * baseScale;
    const gx = startX + (hitX - startX) * strikeEase;
    const gy = startY + (hitY - startY) * strikeEase;

    ctx.strokeStyle = '#DC2626';
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 54 * baseScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(gx, gy);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = INK;
    ctx.lineWidth = 48 * baseScale;
    ctx.beginPath();
    ctx.moveTo(w + 40, h * 0.48);
    ctx.lineTo(gx, gy);
    ctx.stroke();
    ctx.strokeStyle = boxer.skinTone;
    ctx.lineWidth = 34 * baseScale;
    ctx.stroke();

    drawCelGlove(
      ctx,
      gx,
      gy,
      46 * baseScale,
      boxer.gloveColor,
      boxer.shortsTrim,
      boxer.gloveStyle,
      'back',
      -0.65,
    );

    if (afterImpact > 0.02) {
      const impX = hitX - 18 * baseScale;
      const impY = hitY;
      for (let i = 0; i < 16; i++) {
        const ang = Math.PI + (i - 7.5) * 0.16;
        const spd = 75 + (i % 5) * 58;
        const px = impX + Math.cos(ang) * spd * afterImpact * 1.45;
        const py = impY + Math.sin(ang) * spd * afterImpact + afterImpact * afterImpact * 42;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        if (i % 5 === 0) {
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.fillRect(-6, -4, 12, 8);
          ctx.strokeRect(-6, -4, 12, 8);
        } else if (i % 3 === 0) {
          ctx.fillStyle = 'rgba(241,245,249,0.85)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 14, 4, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = i % 2 === 0 ? '#DC2626' : '#991B1B';
          ctx.beginPath();
          ctx.ellipse(0, 0, 16, 6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    ctx.restore();

    drawSpeedLines(ctx, w, h, 0.55 + hitProximity * 0.4, '#DC2626', rp.time * 0.35);
  } else if (angle === 'low') {
    // ── LOW-ANGLE WHIP HOOK CAM (Ground-and-pound L/R Hook) ──
    const bg = ctx.createRadialGradient(cx, h * 0.22, 18, cx, h * 0.45, Math.max(w, h) * 0.85);
    bg.addColorStop(0, '#5B111C');
    bg.addColorStop(0.45, '#1D0C14');
    bg.addColorStop(1, '#08060A');
    ctx.fillStyle = bg;
    ctx.fillRect(-60, -60, w + 120, h + 120);

    ctx.save();
    for (let i = 0; i < 12; i++) {
      const ang = -Math.PI * 0.9 + (i / 11) * Math.PI * 0.8;
      ctx.strokeStyle = 'rgba(253,224,71,0.14)';
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.moveTo(cx, h * 0.14);
      ctx.lineTo(cx + Math.cos(ang) * h, h * 0.14 + Math.sin(ang) * h * -1.1);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(cx, h * 0.52);
    ctx.scale(baseScale * 1.18, baseScale * 1.18);

    ctx.fillStyle = boxer.skinTone;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-105, 85);
    ctx.lineTo(-132, -88);
    ctx.quadraticCurveTo(0, -138, 132, -88);
    ctx.lineTo(105, 85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(10, 8, 14, 0.35)';
    ctx.beginPath();
    ctx.moveTo(-105, 85);
    ctx.lineTo(-132, -88);
    ctx.lineTo(15, -108);
    ctx.lineTo(-5, 85);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = boxer.skinTone;
    ctx.beginPath();
    ctx.roundRect(-42, -172, 84, 88, 30);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = boxer.hairColor;
    ctx.beginPath();
    ctx.arc(0, -150, 48, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (boxer.hasHeadband) {
      ctx.fillStyle = boxer.headbandColor;
      ctx.fillRect(-45, -156, 90, 14);
      ctx.strokeRect(-45, -156, 90, 14);
    }

    ctx.fillStyle = '#FDE047';
    [-16, 16].forEach((ex, i) => {
      ctx.beginPath();
      ctx.moveTo(ex - 11, -124 + (i === 0 ? -4 : 0));
      ctx.lineTo(ex + 11, -124 + (i === 0 ? 0 : -4));
      ctx.lineTo(ex + 6, -116);
      ctx.lineTo(ex - 6, -116);
      ctx.closePath();
      ctx.fill();
    });

    // Sweeping hook fist plunging from the exact side you punched with!
    const punchScale = 0.72 + strikeEase * 1.48;
    const gx = strikeSide * (128 - strikeEase * 124);
    const gy = -80 + strikeEase * 166;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 42 * punchScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(strikeSide * 120, -76);
    ctx.quadraticCurveTo(strikeSide * 140, 10, gx, gy);
    ctx.stroke();
    ctx.strokeStyle = boxer.skinTone;
    ctx.lineWidth = 30 * punchScale;
    ctx.stroke();

    drawCelGlove(
      ctx,
      gx,
      gy,
      54 * punchScale,
      boxer.gloveColor,
      boxer.shortsTrim,
      boxer.gloveStyle,
      'front',
      -strikeSide * 0.32,
    );

    ctx.strokeStyle = boxer.auraColor;
    ctx.lineWidth = 8;
    ctx.globalAlpha = 0.55 + hitProximity * 0.45;
    ctx.beginPath();
    ctx.arc(gx, gy, 62 * punchScale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();

    // Foreground battered jaw whipping away from the hook
    ctx.save();
    ctx.translate(cx - strikeSide * afterImpact * 36, h * 0.94 + afterImpact * 18);
    ctx.fillStyle = boss.skinColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, 20, w * 0.34, 72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (afterImpact > 0.01) {
      ctx.save();
      ctx.strokeStyle = '#FDE047';
      ctx.globalAlpha = Math.max(0, 1 - afterImpact);
      ctx.lineWidth = 14 * (1 - afterImpact * 0.7);
      ctx.beginPath();
      ctx.arc(cx, h * 0.72, afterImpact * Math.max(w, h) * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const dist = 48 + afterImpact * (160 + (i % 4) * 55);
        ctx.fillStyle = i % 3 === 0 ? '#FFFFFF' : '#DC2626';
        ctx.beginPath();
        ctx.ellipse(
          cx + Math.cos(a) * dist,
          h * 0.72 + Math.sin(a) * dist * 0.75,
          14,
          6,
          a,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }

    drawSpeedLines(ctx, w, h, 0.7 + hitProximity * 0.3, '#FDE047', rp.time * 0.32);
  } else {
    // ── EXTREME OVERHEAD IMPACT CAM (Exact real finisher move & mat state!) ──
    const hand: 'left' | 'right' | 'both' =
      isFinalShot || punch.move === 'STAR'
        ? 'both'
        : punch.side === 'left'
          ? 'left'
          : 'right';
    const gpReplay: GroundPoundState = {
      time: rp.time * 0.35,
      hits: Math.max(1, Math.min(5, punch.hitsAtTime || (p < impactCenter ? 4 : 5))),
      maxHits: 5,
      lastHand: hand,
      lastMove: punch.move,
      escapeProgress: 0,
      strikeT: Math.max(0.04, Math.min(0.95, 0.06 + strikeEase * 0.42)),
      headSnapX: punch.headSnapX * afterImpact,
      headSnapY: punch.headSnapY * afterImpact,
      headTilt: punch.headSnapX * afterImpact * 0.85,
      finisherDone: isFinalShot && p >= impactCenter,
      finisherTimer: isFinalShot && p >= impactCenter ? (p - impactCenter) * 1.9 : 0,
      impactInvert: hitProximity * (isFinalShot ? 0.94 : 0.65),
      flashAlpha: hitProximity * 0.62,
      flashColor: p > impactCenter + 0.04 ? '#FFFFFF' : '#DC2626',
      shakeX: 0,
      shakeY: 0,
      splats: visibleSplats,
      particles: [],
      callouts: [],
    };
    drawGroundAndPoundFrame(ctx, w, h, circuit, boss, boxer, gpReplay);
  }

  // Stark slow-mo impact flash
  if (angle !== 'overhead' && hitProximity > 0.35) {
    ctx.save();
    ctx.fillStyle = hitProximity > 0.72 ? '#FFFFFF' : '#DC2626';
    ctx.globalAlpha = (hitProximity - 0.35) * 0.68;
    ctx.fillRect(-60, -60, w + 120, h + 120);
    ctx.restore();
  }

  ctx.restore();

  // ── Broadcast slow-motion scanlines & vignette ──
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 2);
  }
  const vig = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.28, cx, cy, Math.max(w, h) * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(8,6,10,0.58)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Top-left KO REPLAY badge (leaves top-right free for Skip Replay button)
  ctx.save();
  ctx.translate(16, 16);
  ctx.fillStyle = '#0C080C';
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(198, 0);
  ctx.lineTo(186, 36);
  ctx.lineTo(0, 36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(16, 18, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '900 20px "Big Shoulders Display", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FDE047';
  ctx.fillText('KO REPLAY · 0.25×', 28, 19);
  ctx.restore();

  // Bottom-left real camera + punch label
  const angleName =
    angle === 'ring'
      ? 'RING CAM'
      : angle === 'side'
        ? 'SIDE MAT'
        : angle === 'low'
          ? 'LOW HOOK'
          : 'FINAL IMPACT';
  const phaseTag = punch.phase === 'standing' ? 'RING' : 'G&P';
  ctx.save();
  ctx.translate(16, h - 62);
  ctx.fillStyle = 'rgba(12, 8, 12, 0.88)';
  ctx.strokeStyle = isFinalShot ? '#FDE047' : 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 2;
  ctx.fillRect(0, 0, Math.min(w - 32, 310), 28);
  ctx.strokeRect(0, 0, Math.min(w - 32, 310), 28);
  ctx.font = '700 13px "Big Shoulders Display", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isFinalShot ? '#FDE047' : '#FFFFFF';
  ctx.fillText(
    `HIT ${idx + 1}/${total} · ${angleName} (${phaseTag}) · ${punch.label} · ${punch.damage} DMG`,
    10,
    15,
  );
  ctx.restore();

  // Real 5-punch combination strip along bottom edge
  const barY = h - 26;
  const barW = w - 24;
  const gap = 4;
  const segW = (barW - gap * (total - 1)) / total;
  for (let i = 0; i < total; i++) {
    const x = 12 + i * (segW + gap);
    const active = i === idx;
    const done = i < idx;
    ctx.fillStyle = active ? 'rgba(220,38,38,0.88)' : done ? 'rgba(255,255,255,0.22)' : 'rgba(12,8,12,0.72)';
    ctx.fillRect(x, barY, segW, 18);
    const fill = done ? 1 : active ? p : 0;
    if (fill > 0) {
      ctx.fillStyle = i === total - 1 ? '#FDE047' : '#DC2626';
      ctx.fillRect(x, barY + 14, segW * fill, 4);
    }
    ctx.font = '700 10px "Big Shoulders Display", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = active ? '#FFFFFF' : done ? '#FDE047' : 'rgba(255,255,255,0.58)';
    ctx.fillText(rp.punches[i]?.label ?? '', x + segW * 0.5, barY + 8);
  }

  ctx.restore();
}
