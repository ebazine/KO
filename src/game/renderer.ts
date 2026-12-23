import {
  drawAnatomicalArm,
  drawAnimeEye,
  drawProGlove,
  drawSculptedBossHeadBase,
  drawSculptedBossLegs,
  drawSculptedBossTorso,
  drawSculptedHeroTorsoAndShorts,
} from './fighterAnatomy';
import {
  getCanvasMatWeave,
  getStageBackdropImage,
  getStageLightingPalette,
  preloadStageBackdrops,
} from './stageAssets';
import {getOpponentAppearance, getOpponentFightStyle} from './styles';
import type {AttackKind, BoxerProfile, CircuitMeta, Opponent} from './types';

export {preloadStageBackdrops};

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
  | 'ULTRA_KO'
  | 'KNOCKDOWN'
  | 'GETUP';

export interface RenderState {
  time: number;
  heroPose: HeroPose;
  heroPoseT: number;
  heroFatigued: boolean;
  heroSlipLean?: 'left' | 'right' | 'duck' | null;
  heroGuardHoldTime?: number;
  heroChargeAction?: 'PUNCH_HL' | 'PUNCH_HR' | 'PUNCH_BL' | 'PUNCH_BR' | null;
  heroChargeRatio?: number;
  heroActiveChargeRatio?: number;
  bossPose: BossPose;
  bossPoseT: number;
  bossFatigued?: boolean;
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
  superFlash?: number;
  ultraKoActive?: boolean;
  ultraKoProgress?: number;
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
  stageId?: CircuitMeta['id'];
  bossHpRatio?: number;
  heroHpRatio?: number;
  ultraKoDanger?: boolean;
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
  const lighting = getStageLightingPalette(circuit.id);
  const horizon = h * 0.54;

  // 1. Deep atmospheric base gradient (instant fallback while painted art loads)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (circuit.id === 'block' || circuit.id === 'subsector') {
    bg.addColorStop(0, '#140E0A');
    bg.addColorStop(0.54, '#2E2016');
    bg.addColorStop(1, '#0F0B09');
  } else if (circuit.id === 'district' || circuit.id === 'state') {
    bg.addColorStop(0, '#090F1E');
    bg.addColorStop(0.54, '#1A2948');
    bg.addColorStop(1, '#0B0F19');
  } else if (circuit.id === 'country' || circuit.id === 'regional') {
    bg.addColorStop(0, '#071022');
    bg.addColorStop(0.54, '#162A4C');
    bg.addColorStop(1, '#0A0F1A');
  } else {
    bg.addColorStop(0, '#120C06');
    bg.addColorStop(0.54, '#362612');
    bg.addColorStop(1, '#0D0A06');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 2. High-Art Painted Street Fighter Arcade Stage Backdrop (cover-fitted with subtle breathing sway!)
  const stageImg = getStageBackdropImage(circuit.id);
  if (stageImg) {
    ctx.save();
    const viewH = horizon + 36;
    const imgRatio = stageImg.naturalWidth / Math.max(1, stageImg.naturalHeight);
    const boxRatio = w / Math.max(1, viewH);
    const swayX = Math.sin(time * 0.45) * 6;
    let drawW = w + 24;
    let drawH = viewH + 18;
    if (boxRatio > imgRatio) {
      drawH = drawW / imgRatio;
    } else {
      drawW = drawH * imgRatio;
    }
    const dx = (w - drawW) * 0.5 + swayX;
    const dy = (viewH - drawH) * 0.35;
    ctx.beginPath();
    ctx.rect(0, 0, w, viewH);
    ctx.clip();
    ctx.drawImage(stageImg, dx, dy, drawW, drawH);

    // Measured cinematic haze scrim so fighters pop at high contrast over the painted venue
    const scrim = ctx.createLinearGradient(0, 0, 0, viewH);
    scrim.addColorStop(0, lighting.hazeTop);
    scrim.addColorStop(0.55, 'rgba(8, 10, 18, 0.22)');
    scrim.addColorStop(1, lighting.hazeBottom);
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w, viewH);
    ctx.restore();
  }

  // 3. Animated volumetric spotlights, drifting arena dust motes & twinkling stadium flashbulbs
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  [-0.3, 0.3].forEach((side, bi) => {
    const sway = Math.sin(time * 0.85 + bi * 2.2) * 0.07;
    const topX = w * (0.5 + side);
    const botX = w * (0.5 - side * 0.35 + sway);
    const beamGrad = ctx.createLinearGradient(topX, 0, botX, h * 0.78);
    beamGrad.addColorStop(0, bi === 0 ? lighting.rimLeft.replace(/[\d.]+\)$/, '0.24)') : lighting.rimRight.replace(/[\d.]+\)$/, '0.22)'));
    beamGrad.addColorStop(0.55, bi === 0 ? lighting.rimLeft.replace(/[\d.]+\)$/, '0.09)') : lighting.rimRight.replace(/[\d.]+\)$/, '0.08)'));
    beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(topX - 24, 0);
    ctx.lineTo(topX + 24, 0);
    ctx.lineTo(botX + 135, h * 0.78);
    ctx.lineTo(botX - 135, h * 0.78);
    ctx.closePath();
    ctx.fill();
  });

  // Central overhead hero spotlight shaft
  const centerBeam = ctx.createRadialGradient(w * 0.5, h * 0.14, 10, w * 0.5, h * 0.38, w * 0.42);
  centerBeam.addColorStop(0, lighting.keyLight);
  centerBeam.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = centerBeam;
  ctx.fillRect(0, 0, w, horizon + 40);

  // Floating lit dust motes / golden confetti drifting through spotlight cones
  for (let i = 0; i < 18; i++) {
    const px = ((i * 89 + time * (9 + (i % 5) * 4) * (i % 2 === 0 ? 1 : -0.6)) % (w + 40) + (w + 40)) % (w + 40) - 20;
    const py = ((i * 53 + time * (12 + (i % 4) * 5)) % (horizon + 20));
    const r = circuit.id === 'world' ? 2.6 + (i % 2) * 1.4 : 1.8 + (i % 3) * 0.8;
    ctx.fillStyle = lighting.dustColor;
    ctx.globalAlpha = 0.28 + Math.sin(time * 3.5 + i) * 0.2;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stadium camera flashbulbs popping in packed venues (District -> World)
  if (circuit.id !== 'block' && circuit.id !== 'subsector') {
    for (let f = 0; f < 3; f++) {
      const flashWave = Math.sin(time * (7.5 + f * 3.1) + f * 2.4);
      if (flashWave > 0.86) {
        const fx = w * (0.1 + (((Math.floor(time * (2.5 + f)) * 0.37 + f * 0.29) % 0.8)));
        const fy = h * (0.16 + ((f * 0.09 + (Math.floor(time * 3) % 3) * 0.06) % 0.28));
        const pulse = (flashWave - 0.86) / 0.14;
        ctx.globalAlpha = pulse * 0.9;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(fx, fy, 4 + pulse * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fx - 16 * pulse, fy);
        ctx.lineTo(fx + 16 * pulse, fy);
        ctx.moveTo(fx, fy - 16 * pulse);
        ctx.lineTo(fx, fy + 16 * pulse);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  // 4. Subtle animated silhouette front-row crowd heads right behind the ring apron
  ctx.save();
  const heads = 20;
  for (let i = 0; i <= heads; i++) {
    const cx = (w / heads) * i;
    const bounce = Math.sin(time * 4.6 + i * 1.45) * (2.5 + (i % 3));
    const headR = 11 + (i % 3) * 2.5;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(8, 10, 16, 0.82)' : 'rgba(15, 20, 32, 0.78)';
    ctx.beginPath();
    ctx.roundRect(cx - 17, horizon - 6 + bounce, 34, 34, 9);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, horizon - 14 + bounce, headR, 0, Math.PI * 2);
    ctx.fill();
    if (i % 4 === 0 && i > 1 && i < heads - 1) {
      const fistY = horizon - 32 + bounce + Math.sin(time * 7.5 + i) * 4;
      ctx.beginPath();
      ctx.arc(cx - 14, fistY, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 5. 3D-Perspective Woven-Canvas Boxing Ring Mat
  ctx.save();
  const matGrad = ctx.createLinearGradient(0, horizon - 8, 0, h);
  matGrad.addColorStop(0, shadeHex(circuit.matColor, 0.72));
  matGrad.addColorStop(0.28, shadeHex(circuit.matColor, 1.06));
  matGrad.addColorStop(0.66, circuit.matColor);
  matGrad.addColorStop(1, shadeHex(circuit.matColor, 0.58));

  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, horizon + 12);
  ctx.lineTo(w * 0.11, horizon - 6);
  ctx.lineTo(w * 0.89, horizon - 6);
  ctx.lineTo(w, horizon + 12);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fillStyle = matGrad;
  ctx.fill();

  // Clip inside ring mat for woven canvas grain, perspective seams, scuffs & spotlight pool
  ctx.save();
  ctx.clip();

  const weave = getCanvasMatWeave(ctx);
  if (weave) {
    ctx.fillStyle = weave;
    ctx.fillRect(0, horizon - 10, w, h - horizon + 20);
  }

  // Perspective canvas panel seams
  ctx.strokeStyle = 'rgba(255,255,255,0.065)';
  ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + i * (w * 0.09), horizon - 6);
    ctx.lineTo(w * 0.5 + i * (w * 0.26), h);
    ctx.stroke();
  }
  // Horizontal perspective stitched seam across midground
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.67);
  ctx.lineTo(w, h * 0.67);
  ctx.stroke();

  // Overhead spotlight bloom reflecting off the canvas mat
  const matBloom = ctx.createRadialGradient(w * 0.5, h * 0.7, w * 0.03, w * 0.5, h * 0.72, w * 0.52);
  matBloom.addColorStop(0, lighting.floorSheen);
  matBloom.addColorStop(0.55, 'rgba(255, 255, 255, 0.06)');
  matBloom.addColorStop(1, 'rgba(0, 0, 0, 0.34)');
  ctx.fillStyle = matBloom;
  ctx.fillRect(0, horizon - 10, w, h - horizon + 20);

  // Painted pro boxing center ring double-ellipse emblem + corner quadrant lines
  ctx.strokeStyle = circuit.accentColor;
  ctx.globalAlpha = 0.32;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.74, w * 0.35, h * 0.125, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.74, w * 0.25, h * 0.085, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Mat dark edge shadow right beneath the back ropes
  const apronShadow = ctx.createLinearGradient(0, horizon - 8, 0, horizon + 28);
  apronShadow.addColorStop(0, 'rgba(0,0,0,0.52)');
  apronShadow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = apronShadow;
  ctx.fillRect(0, horizon - 8, w, 36);
  ctx.restore();

  // Crisp mat apron ink edge & trim rail
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(0, horizon + 12);
  ctx.lineTo(w * 0.11, horizon - 6);
  ctx.lineTo(w * 0.89, horizon - 6);
  ctx.lineTo(w, horizon + 12);
  ctx.stroke();

  // 6. Taut 3-tier Braided Pro Ring Ropes with metallic sheen & drop shadows
  const ropeYs = [horizon - 12, horizon - 44, horizon - 76];
  ropeYs.forEach((ry, idx) => {
    const color = idx === 1 ? '#F8FAFC' : circuit.ropeColor;
    // Soft rope shadow
    ctx.strokeStyle = 'rgba(0,0,0,0.42)';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(0, ry + 14);
    ctx.lineTo(w * 0.11, ry + 4);
    ctx.lineTo(w * 0.89, ry + 4);
    ctx.lineTo(w, ry + 14);
    ctx.stroke();

    // Ink outline
    ctx.strokeStyle = INK;
    ctx.lineWidth = 11.5;
    ctx.beginPath();
    ctx.moveTo(0, ry + 11);
    ctx.lineTo(w * 0.11, ry);
    ctx.lineTo(w * 0.89, ry);
    ctx.lineTo(w, ry + 11);
    ctx.stroke();

    // Rope core
    ctx.strokeStyle = color;
    ctx.lineWidth = 6.2;
    ctx.stroke();

    // Glossy top tubular highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(w * 0.11, ry - 1.8);
    ctx.lineTo(w * 0.89, ry - 1.8);
    ctx.stroke();
  });

  // 7. 3D-Shaded Corner Turnbuckle Posts, Steel Hooks & Leather Padded Cushions
  [w * 0.11, w * 0.89].forEach((px, idx) => {
    const padCol =
      circuit.id === 'world' ? '#EAB308' : idx === 0 ? circuit.accentColor : '#F4F1EA';
    // Metallic steel corner post
    const postGrad = ctx.createLinearGradient(px - 8, 0, px + 8, 0);
    postGrad.addColorStop(0, '#94A3B8');
    postGrad.addColorStop(0.5, '#334155');
    postGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = postGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.fillRect(px - 7, horizon - 110, 14, 120);
    ctx.strokeRect(px - 7, horizon - 110, 14, 120);

    // Metallic rope turnbuckle bolts
    ropeYs.forEach((ry) => {
      ctx.fillStyle = '#CBD5E1';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fillRect(px + (idx === 0 ? 11 : -21), ry - 3, 10, 6);
      ctx.strokeRect(px + (idx === 0 ? 11 : -21), ry - 3, 10, 6);
    });

    // Cylindrical 3D-shaded leather corner pad
    const padGrad = ctx.createLinearGradient(px - 15, 0, px + 15, 0);
    padGrad.addColorStop(0, shadeHex(padCol, 0.72));
    padGrad.addColorStop(0.32, shadeHex(padCol, 1.25));
    padGrad.addColorStop(0.72, padCol);
    padGrad.addColorStop(1, shadeHex(padCol, 0.55));
    ctx.fillStyle = padGrad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(px - 14, horizon - 92, 28, 90, 7);
    ctx.fill();
    ctx.stroke();

    // Cushion strap rings
    ctx.fillStyle = INK;
    ctx.fillRect(px - 14, horizon - 72, 28, 4);
    ctx.fillRect(px - 14, horizon - 42, 28, 4);
    ctx.fillRect(px - 14, horizon - 12, 28, 4);
    // Glossy leather vertical specular stripe
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.fillRect(px - 8, horizon - 86, 5, 78);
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
  drawProGlove(ctx, x, y, r, color, trimColor, style, facing, rot);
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
    } else if (state.bossPose === 'ULTRA_KO') {
      // 3-phase Street Fighter Ultra KO: freeze shock -> blasted out of boots -> flatlined dead on the mat!
      const p = Math.max(0, Math.min(1, state.ultraKoProgress ?? state.bossDownProgress));
      const side = state.koFallSide ?? 1;
      if (p < 0.2) {
        // Super Flash jaw-pop freeze frame
        const jolt = Math.sin((p / 0.2) * Math.PI * 6) * 5;
        offsetX = jolt;
        offsetY = -28;
        tilt = -side * 0.22;
        headTilt = -side * 0.45;
        lGloveX = -142;
        rGloveX = 142;
        lGloveY = -168;
        rGloveY = -172;
        mouth = 'o';
        eyes = 'wide';
      } else if (p < 0.52) {
        // Blasted sky-high out of boots and spinning down hard onto the canvas!
        const fly = (p - 0.2) / 0.32;
        const arc = Math.sin(fly * Math.PI);
        const fall = Math.pow(fly, 1.7);
        offsetX = side * (36 * fly);
        offsetY = -145 * arc + 226 * fall;
        tilt = side * (0.25 + fly * 1.32);
        headTilt = side * (0.52 * fly);
        lGloveX = -135 - 24 * fly;
        rGloveX = 135 + 24 * fly;
        lGloveY = -125 - 35 * fly;
        rGloveY = -120 - 38 * fly;
        mouth = 'dizzy';
        eyes = 'x';
      } else {
        // Flatlined comic ring-demise on the canvas with bounce settle & lolled tongue!
        const rest = Math.min(1, (p - 0.52) / 0.14);
        const bounce = rest < 1 ? -Math.abs(Math.sin(rest * Math.PI * 2)) * 22 * (1 - rest) : 0;
        offsetX = side * 36;
        offsetY = 228 + bounce;
        tilt = side * 1.56;
        headTilt = side * 0.32;
        lGloveX = -156;
        rGloveX = 156;
        lGloveY = -154;
        rGloveY = -158;
        mouth = 'dizzy';
        eyes = 'x';
      }
    } else if (state.bossPose === 'GETUP') {
      const p = Math.min(1, state.bossDownProgress);
      offsetY = (1 - p) * 180;
      tilt = (1 - p) * 0.5;
      mouth = 'grimace';
      eyes = 'angry';
    }

    // Visibly exhausted / GASSED posture when drained by body shots!
    if (
      state.bossFatigued &&
      (state.bossPose === 'IDLE' || state.bossPose === 'RECOVERY' || state.bossPose === 'BLOCK')
    ) {
      const pantHeave = Math.sin(t * 7.5) * 6;
      offsetY += 16 + pantHeave;
      lGloveY += 22 + pantHeave * 0.8;
      rGloveY += 22 + pantHeave * 0.8;
      lGloveX -= 10;
      rGloveX += 10;
      if (state.bossPose === 'IDLE') {
        mouth = 'o';
      }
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

  const lighting = getStageLightingPalette(state.stageId ?? boss.stage);
  const bossHpRatio = state.bossHpRatio ?? 1;

  // Soft multi-layer ambient occlusion contact shadow on canvas mat
  if (!portraitOnly) {
    const shGrad = ctx.createRadialGradient(0, 10, 10, 0, 10, shoulderW * 1.32);
    shGrad.addColorStop(0, 'rgba(0,0,0,0.62)');
    shGrad.addColorStop(0.65, 'rgba(0,0,0,0.28)');
    shGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(0, 10, shoulderW * 1.32, 28, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted muscular legs, pleated satin trunks & laced high-top boxing boots
  if (!portraitOnly) {
    const bootsBlastedOff = state.bossPose === 'ULTRA_KO' && (state.ultraKoProgress ?? 0) >= 0.22;
    drawSculptedBossLegs(ctx, boss, waistW, lighting, bootsBlastedOff);
  }

  // Sculpted heroic Street Fighter V-taper torso with 3-tone cel-shading & rim lights
  drawSculptedBossTorso(
    ctx,
    boss,
    shoulderW,
    waistW,
    lighting,
    look.outfitStyle === 'bare_chest_tats',
    bossHpRatio,
  );

  // Distinct torso outfit pattern per fighter
  if (look.outfitStyle === 'bare_chest_tats') {
    // Bold inked tribal chest tattoo over the sculpted pecs & delts
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.72, -162);
    ctx.lineTo(-shoulderW * 0.25, -148);
    ctx.lineTo(-shoulderW * 0.55, -124);
    ctx.moveTo(shoulderW * 0.65, -166);
    ctx.lineTo(shoulderW * 0.34, -132);
    ctx.stroke();
    ctx.strokeStyle = boss.accentColor;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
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

  // Sculpted 3D-shaded Street Fighter head, cheekbones, neck tendons & live battle damage!
  const isHurtHead =
    state.bossPose === 'HIT' || state.bossPose === 'STUNNED' || state.bossPose === 'DIZZY_FINISH';
  drawSculptedBossHeadBase(ctx, boss, look.headShape, lighting, bossHpRatio, isHurtHead);

  if (look.hasEarring) {
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(-50, 10, 7, 0, Math.PI * 2);
    ctx.stroke();
  }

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

  // Popping anime anger cross-vein on forehead during WINDUP / TAUNT
  if (!portraitOnly && (state.bossPose === 'WINDUP' || state.bossPose === 'TAUNT')) {
    const vPulse = 1 + Math.sin(t * 28) * 0.2;
    ctx.save();
    ctx.translate(28, -36);
    ctx.scale(vPulse, vPulse);
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-7, -3);
    ctx.quadraticCurveTo(-2, -2, -3, -7);
    ctx.moveTo(7, -3);
    ctx.quadraticCurveTo(2, -2, 3, -7);
    ctx.moveTo(-7, 3);
    ctx.quadraticCurveTo(-2, 2, -3, 7);
    ctx.moveTo(7, 3);
    ctx.quadraticCurveTo(2, 2, 3, 7);
    ctx.stroke();
    ctx.restore();
  }

  // Distinct Goofy Expressive Eye Styles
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
    // Visor shine streak
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(-26, -18, 18, 4);
  } else {
    [-18, 18].forEach((ex, i) => {
      if (eyes === 'x' && (state.bossPose === 'STUNNED' || state.bossPose === 'DIZZY_FINISH')) {
        // Goofy spinning spiral dizzy eyes!
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(ex, -14, 12.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.save();
        ctx.translate(ex, -14);
        ctx.rotate(t * (i === 0 ? 11 : -11));
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 4.5; a += 0.35) {
          const sr = a * 0.72;
          const sx = Math.cos(a) * sr;
          const sy = Math.sin(a) * sr;
          if (a === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();
      } else if (eyes === 'x') {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - 8, -21);
        ctx.lineTo(ex + 8, -5);
        ctx.moveTo(ex + 8, -21);
        ctx.lineTo(ex - 8, -5);
        ctx.stroke();
      } else if (look.eyeStyle === 'cyber_lens' && i === 1) {
        ctx.fillStyle = '#38BDF8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(ex, -14, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex - 3.5, -17.5, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const scleraColor =
          look.eyeStyle === 'glow_red'
            ? '#EF4444'
            : look.eyeStyle === 'fierce_gold'
              ? '#FDE047'
              : '#FFFFFF';
        const irisColor =
          look.eyeStyle === 'glow_red'
            ? '#FEF08A'
            : look.eyeStyle === 'fierce_gold'
              ? '#D97706'
              : boss.accentColor;
        const eyeW = eyes === 'wide' ? 12.8 : 11.5;
        const eyeH =
          eyes === 'wide' ? 13.2 : look.eyeStyle === 'narrow_slit' ? 5.6 : 8.8;
        const shiftX = look.eyeStyle === 'shifty' ? 3.5 : eyes === 'wide' ? 0 : i === 0 ? 1.5 : -1.5;

        drawAnimeEye(
          ctx,
          ex,
          -14,
          i,
          eyeW,
          eyeH,
          scleraColor,
          irisColor,
          shiftX,
          eyes === 'wide',
          look.eyeStyle === 'narrow_slit',
        );

        // Heavy sculpted Street Fighter brow ridge
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (eyes === 'wide') {
          ctx.moveTo(ex - 13, -32);
          ctx.quadraticCurveTo(ex, -39, ex + 13, -31);
        } else if (i === 0) {
          ctx.moveTo(ex - 14, -31);
          ctx.lineTo(ex + 11, -21);
        } else {
          ctx.moveTo(ex + 14, -31);
          ctx.lineTo(ex - 11, -22);
        }
        ctx.stroke();
      }
    });
  }

  // Bulbous goofy boxer nose with glossy tip + optional nose ring
  const noseTint = state.bossPose === 'HIT' || state.bossPose === 'STUNNED' ? '#EF4444' : shadeHex(boss.skinColor, 0.88);
  ctx.fillStyle = noseTint;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(-3.5, -2.5, 3.5, 2.2, -0.35, 0, Math.PI * 2);
  ctx.fill();
  if (look.hasNoseRing) {
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 10, 5.5, 0.2, Math.PI * 2 - 0.2);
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

  // Expressive goofy cartoon mouth
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.8;
  if (mouth === 'yell') {
    ctx.fillStyle = '#450A0A';
    ctx.beginPath();
    ctx.roundRect(-22, 10, 44, 24, 9);
    ctx.fill();
    ctx.stroke();
    // Red tongue lobe
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(0, 29, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Blocky comic teeth row
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-18, 12, 36, 6);
    if (look.faceMark === 'gold_tooth') {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(4, 12, 8, 6);
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    [-9, 0, 9].forEach((tx) => {
      ctx.moveTo(tx, 12);
      ctx.lineTo(tx, 18);
    });
    ctx.stroke();
  } else if (mouth === 'o') {
    ctx.fillStyle = '#450A0A';
    ctx.beginPath();
    ctx.ellipse(0, 19, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(0, 27, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mouth === 'dizzy') {
    // Hilarious slack wavy mouth + wagging pink tongue sticking out!
    ctx.beginPath();
    ctx.moveTo(-20, 16);
    ctx.bezierCurveTo(-8, 10, 8, 24, 20, 15);
    ctx.stroke();
    const wag = Math.sin(t * 14) * 4;
    ctx.fillStyle = '#FB7185';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(8 + wag, 26, 7.5, 10, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (mouth === 'grimace') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-19, 14, 38, 10);
    ctx.strokeRect(-19, 14, 38, 10);
    if (look.faceMark === 'gold_tooth') {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(2, 15, 8, 8);
    }
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    [-10, 0, 10].forEach((tx) => {
      ctx.moveTo(tx, 14);
      ctx.lineTo(tx, 24);
    });
    ctx.stroke();
  } else {
    // Cocky toothy grin
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-20, 14);
    ctx.quadraticCurveTo(2, 27, 23, 10);
    ctx.quadraticCurveTo(2, 18, -20, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (look.faceMark === 'gold_tooth') {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(4, 15, 6, 5);
    }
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

  // Authentic boxing head gear & accents
  switch (boss.accessory) {
    case 'none':
      break;
    case 'headband':
      ctx.fillStyle = boss.accentColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-45, -44, 90, 14, 4);
      ctx.fill();
      ctx.stroke();
      // Trailing tie ribbon on side
      ctx.beginPath();
      ctx.moveTo(42, -37);
      ctx.lineTo(58, -28);
      ctx.lineTo(54, -18);
      ctx.lineTo(40, -31);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    case 'sweatband':
      ctx.fillStyle = '#F4F1EA';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-44, -46, 88, 16, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = boss.accentColor;
      ctx.fillRect(-42, -40, 84, 5);
      break;
    case 'headgear':
      ctx.fillStyle = boss.suitColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -14, 50, Math.PI * 0.92, Math.PI * 0.08, false);
      ctx.lineTo(46, 18);
      ctx.lineTo(36, 14);
      ctx.lineTo(36, -16);
      ctx.quadraticCurveTo(0, -40, -36, -16);
      ctx.lineTo(-36, 14);
      ctx.lineTo(-46, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Forehead pad stripe
      ctx.fillStyle = boss.trimColor;
      ctx.fillRect(-20, -48, 40, 10);
      break;
    case 'scar_tape':
      ctx.save();
      ctx.translate(16, -26);
      ctx.rotate(-0.18);
      ctx.fillStyle = '#F4F1EA';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.fillRect(-14, -5, 28, 10);
      ctx.strokeRect(-14, -5, 28, 10);
      ctx.restore();
      break;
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

  // Flying cartoon sweat drops on big hits & desperate windups
  if (!portraitOnly && (state.bossPose === 'HIT' || state.bossPose === 'STUNNED' || state.bossPose === 'DIZZY_FINISH')) {
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    [-56, 56].forEach((dx, i) => {
      const bob = ((t * 5 + i * 0.6) % 1) * 14;
      ctx.beginPath();
      ctx.moveTo(dx, -40 - bob);
      ctx.quadraticCurveTo(dx + (i === 0 ? -9 : 9), -30 - bob, dx, -26 - bob);
      ctx.quadraticCurveTo(dx + (i === 0 ? 7 : -7), -30 - bob, dx, -40 - bob);
      ctx.fill();
      ctx.stroke();
    });
  }

  // Orbiting goofy yellow spinning duckies & stars when stunned/dizzy!
  if ((state.bossPose === 'STUNNED' || state.bossPose === 'DIZZY_FINISH') && !portraitOnly) {
    for (let i = 0; i < 4; i++) {
      const a = t * 6.5 + (i * Math.PI * 2) / 4;
      const sx = Math.cos(a) * 62;
      const sy = -98 + Math.sin(a) * 15;
      if (i % 2 === 0) {
        // Cartoon yellow tweetie bird
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = '#FDE047';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Orange beak
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.moveTo(7, -2);
        ctx.lineTo(14, 1);
        ctx.lineTo(7, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Flapping little wing
        const flap = Math.sin(t * 28 + i) * 5;
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.ellipse(-3, -2 + flap, 5, 3, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(3, -3, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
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
  }

  ctx.restore(); // end head

  // Articulated 2-segment Street Fighter IK Muscular Arms + 3D Leather Gloves!
  const bulkyMul = boss.build === 'titan' ? 1.24 : boss.build === 'broad' ? 1.1 : 0.96;
  const bareArms =
    look.outfitStyle === 'bare_chest_tats' ||
    look.outfitStyle === 'vest_harness' ||
    look.outfitStyle === 'suspender_brawler' ||
    look.outfitStyle === 'royal_sash';
  const upperArmCol = bareArms ? boss.skinColor : boss.suitColor;
  const foreArmCol = bareArms || look.outfitStyle === 'martial_gi' ? boss.skinColor : boss.suitColor;
  const strikeGlow =
    state.bossPose === 'STRIKE' ? boss.accentColor : null;

  drawAnatomicalArm(ctx, -shoulderW + 6, -162, lGloveX, lGloveY, lGloveScale, {
    side: 'left',
    upperColor: upperArmCol,
    forearmColor: foreArmCol,
    gloveColor: boss.gloveColor,
    trimColor: boss.trimColor,
    gloveStyle: 'boss',
    facing: 'front',
    lighting,
    bulkyMul,
    bareForearm: bareArms,
    bossGloveFlair: look.gloveStyle,
    accentColor: boss.accentColor,
    energyAura: state.bossAttackKind === 'left_hook' || state.bossAttackKind === 'body_sweep' || state.bossAttackKind === 'overhead' ? strikeGlow : null,
  });
  drawAnatomicalArm(ctx, shoulderW - 6, -162, rGloveX, rGloveY, rGloveScale, {
    side: 'right',
    upperColor: upperArmCol,
    forearmColor: foreArmCol,
    gloveColor: boss.gloveColor,
    trimColor: boss.trimColor,
    gloveStyle: 'boss',
    facing: 'front',
    lighting,
    bulkyMul,
    bareForearm: bareArms,
    bossGloveFlair: look.gloveStyle,
    accentColor: boss.accentColor,
    energyAura: state.bossAttackKind === 'right_hook' || state.bossAttackKind === 'uppercut' || state.bossAttackKind === 'overhead' ? strikeGlow : null,
  });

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

  // Exhausted / GASSED visual cues on opponent (panting steam clouds & flying blue sweat drops!)
  if (
    !portraitOnly &&
    state.bossFatigued &&
    state.bossPose !== 'KNOCKDOWN' &&
    state.bossPose !== 'BRUTAL_KO' &&
    state.bossPose !== 'ULTRA_KO'
  ) {
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    [-58, 58].forEach((sx, i) => {
      const dropPhase = (t * 3.8 + i * 0.45) % 1;
      const dy = dropPhase * 22;
      ctx.save();
      ctx.globalAlpha = 1 - dropPhase * 0.6;
      ctx.beginPath();
      ctx.moveTo(sx, -252 + dy);
      ctx.quadraticCurveTo(sx + (i === 0 ? -9 : 9), -238 + dy, sx, -234 + dy);
      ctx.quadraticCurveTo(sx + (i === 0 ? 7 : -7), -238 + dy, sx, -252 + dy);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    const puff = (t * 2.4) % 1;
    ctx.save();
    ctx.globalAlpha = (1 - puff) * 0.82;
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(36 + puff * 34, -206 - puff * 18, 9 + puff * 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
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

  const chargeAction = !frontPreview ? state.heroChargeAction ?? null : null;
  const chargeRatio = chargeAction ? Math.max(0, Math.min(1, state.heroChargeRatio ?? 0)) : 0;
  const activeCharge = !frontPreview ? Math.max(0, Math.min(1, state.heroActiveChargeRatio ?? 0)) : 0;

  if (chargeAction && (state.heroPose === 'IDLE' || state.heroPose === 'GUARD' || state.heroPose === 'FATIGUED')) {
    const isLeftC = chargeAction === 'PUNCH_HL' || chargeAction === 'PUNCH_BL';
    const isBodyC = chargeAction === 'PUNCH_BL' || chargeAction === 'PUNCH_BR';
    const coil = Math.min(1, 0.24 + chargeRatio * 0.76);
    const tremor = chargeRatio > 0.2 ? Math.sin(t * 62) * (1.6 + chargeRatio * 3.6) : 0;
    offsetX += (isLeftC ? -30 : 30) * coil + tremor;
    offsetY += (isBodyC ? 28 : 13) * coil;
    tilt += (isLeftC ? -0.17 : 0.17) * coil;
    if (isLeftC) {
      lGloveX = -68 - 46 * coil + tremor * 1.4;
      lGloveY = (isBodyC ? -98 : -124) + (isBodyC ? 22 : 12) * coil;
      lScale = 1 + 0.2 * coil;
      // Opposite glove tucks in tight defensively
      rGloveX = 46;
      rGloveY = -156;
    } else {
      rGloveX = 68 + 46 * coil + tremor * 1.4;
      rGloveY = (isBodyC ? -98 : -124) + (isBodyC ? 22 : 12) * coil;
      rScale = 1 + 0.2 * coil;
      lGloveX = -46;
      lGloveY = -156;
    }
  } else if (
    activeCharge > 0.08 &&
    (state.heroPose === 'PUNCH_HL' ||
      state.heroPose === 'PUNCH_HR' ||
      state.heroPose === 'PUNCH_BL' ||
      state.heroPose === 'PUNCH_BR')
  ) {
    const ext = Math.sin(p * Math.PI);
    const boost = activeCharge * ext;
    if (state.heroPose === 'PUNCH_HL' || state.heroPose === 'PUNCH_BL') {
      lScale += 0.26 * boost;
      offsetY -= 8 * boost;
    } else {
      rScale += 0.26 * boost;
      offsetY -= 8 * boost;
    }
  }

  ctx.save();
  ctx.translate(cx + offsetX * scale, baseY + offsetY * scale);
  ctx.scale(scale, scale);
  ctx.rotate(tilt);

  if (!frontPreview) {
    ctx.globalAlpha = 0.96;
  }

  const lighting = getStageLightingPalette(state.stageId ?? 'block');
  const torsoColor = state.heroFatigued ? shadeHex(boxer.skinTone, 0.72) : boxer.skinTone;
  const punchFlexL =
    state.heroPose === 'PUNCH_HL' || state.heroPose === 'PUNCH_BL' ? Math.sin(p * Math.PI) : 0;
  const punchFlexR =
    state.heroPose === 'PUNCH_HR' || state.heroPose === 'PUNCH_BR' || state.heroPose === 'STAR_UPPER'
      ? Math.sin(p * Math.PI)
      : 0;

  // Sculpted Street Fighter / Hajime no Ippo foreground Hero back anatomy & satin shorts!
  drawSculptedHeroTorsoAndShorts(
    ctx,
    boxer,
    torsoColor,
    lighting,
    frontPreview,
    state.heroHpRatio ?? 1,
    punchFlexL,
    punchFlexR,
  );

  // Shorts drawstring bow in front preview
  if (frontPreview) {
    ctx.strokeStyle = '#F4F1EA';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.quadraticCurveTo(-10, -44, -6, -38);
    ctx.moveTo(0, -56);
    ctx.quadraticCurveTo(10, -44, 6, -38);
    ctx.stroke();
  }

  // Goofy puffing steam clouds & sweat drops when hero is GASSED / fatigued!
  if (!frontPreview && state.heroFatigued) {
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    [-40, 40].forEach((sx, i) => {
      const bob = ((t * 4.5 + i * 0.5) % 1) * 14;
      ctx.beginPath();
      ctx.moveTo(sx, -192 - bob);
      ctx.quadraticCurveTo(sx + (i === 0 ? -7 : 7), -182 - bob, sx, -178 - bob);
      ctx.quadraticCurveTo(sx + (i === 0 ? 5 : -5), -182 - bob, sx, -192 - bob);
      ctx.fill();
      ctx.stroke();
    });
    const puffP = (t * 2.2) % 1;
    ctx.save();
    ctx.globalAlpha = 1 - puffP;
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(38 + puffP * 26, -182 - puffP * 14, 7 + puffP * 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Sculpted 3D-shaded Hero Head + Ears + Stage Rim Highlight
  [-32, 32].forEach((ex, ei) => {
    ctx.fillStyle = shadeHex(torsoColor, 0.9);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(ex, -176, 8, 11, ei === 0 ? -0.15 : 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  const headGrad = ctx.createRadialGradient(-12, -192, 4, 2, -176, 44);
  headGrad.addColorStop(0, shadeHex(torsoColor, 1.24));
  headGrad.addColorStop(0.55, torsoColor);
  headGrad.addColorStop(1, shadeHex(torsoColor, 0.66));
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.roundRect(-31, -208, 62, 64, 25);
  ctx.fill();
  ctx.stroke();

  // Face details only when shown front-facing in Boxer Studio
  if (frontPreview) {
    // Rosy cartoon cheeks
    ctx.fillStyle = 'rgba(239,68,68,0.22)';
    ctx.beginPath();
    ctx.ellipse(-18, -162, 6, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(18, -162, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    [-11, 11].forEach((ex, i) => {
      // Bright white sclera & expressive dot pupil
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(ex, -172, 6.5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ex + (i === 0 ? 1 : -1), -172, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + (i === 0 ? 0 : -2), -173.5, 1.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (boxer.browStyle === 'fierce') {
        ctx.moveTo(i === 0 ? ex - 9 : ex + 9, -185);
        ctx.lineTo(i === 0 ? ex + 7 : ex - 7, -178);
      } else if (boxer.browStyle === 'cocky') {
        ctx.moveTo(ex - 7, i === 0 ? -180 : -186);
        ctx.lineTo(ex + 7, i === 0 ? -184 : -179);
      } else if (boxer.browStyle === 'unibrow') {
        ctx.moveTo(-19, -182);
        ctx.lineTo(19, -182);
      } else {
        ctx.moveTo(ex - 7, -183);
        ctx.lineTo(ex + 7, -183);
      }
      ctx.stroke();
    });
    // Goofy stub nose with shine
    ctx.fillStyle = shadeHex(boxer.skinTone, 0.88);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, -163, 5.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Confident toothy grin!
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-12, -156);
    ctx.quadraticCurveTo(0, -144, 13, -157);
    ctx.quadraticCurveTo(0, -152, -12, -156);
    ctx.closePath();
    ctx.fill();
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

  // Articulated 2-segment Street Fighter IK Muscular Hero Arms + 3D Leather Gloves!
  const heroStarAura =
    state.heroPose === 'STAR_UPPER'
      ? state.ultraKoDanger
        ? '#A855F7'
        : '#38BDF8'
      : null;

  const isChargingLeft = chargeAction === 'PUNCH_HL' || chargeAction === 'PUNCH_BL';
  const isChargingRight = chargeAction === 'PUNCH_HR' || chargeAction === 'PUNCH_BR';
  const chargeAuraColor =
    chargeRatio >= 0.92 ? '#EF4444' : chargeRatio >= 0.65 ? '#FDE047' : chargeRatio > 0.02 ? '#F59E0B' : null;
  const activeStrikeAura =
    activeCharge >= 0.65 ? '#EF4444' : activeCharge > 0.08 ? '#F59E0B' : null;

  const leftAura =
    (isChargingLeft ? chargeAuraColor : null) ??
    ((state.heroPose === 'PUNCH_HL' || state.heroPose === 'PUNCH_BL') ? activeStrikeAura : null) ??
    (state.heroSlipLean && (state.heroPose === 'PUNCH_HL' || state.heroPose === 'PUNCH_BL') ? '#F59E0B' : null);

  const rightAura =
    heroStarAura ??
    (isChargingRight ? chargeAuraColor : null) ??
    ((state.heroPose === 'PUNCH_HR' || state.heroPose === 'PUNCH_BR') ? activeStrikeAura : null) ??
    (state.heroSlipLean && (state.heroPose === 'PUNCH_HR' || state.heroPose === 'PUNCH_BR') ? '#F59E0B' : null);

  drawAnatomicalArm(ctx, -56, -142, lGloveX, lGloveY, lScale, {
    side: 'left',
    upperColor: torsoColor,
    forearmColor: torsoColor,
    gloveColor: boxer.gloveColor,
    trimColor: boxer.shortsTrim,
    gloveStyle: boxer.gloveStyle,
    facing: frontPreview ? 'front' : 'back',
    lighting,
    bulkyMul: 0.98 + (isChargingLeft ? chargeRatio * 0.08 : 0),
    bareForearm: true,
    wristTape: true,
    energyAura: leftAura,
  });

  drawAnatomicalArm(ctx, 56, -142, rGloveX, rGloveY, rScale, {
    side: 'right',
    upperColor: torsoColor,
    forearmColor: torsoColor,
    gloveColor: boxer.gloveColor,
    trimColor: boxer.shortsTrim,
    gloveStyle: boxer.gloveStyle,
    facing: frontPreview ? 'front' : 'back',
    lighting,
    bulkyMul: 0.98 + (isChargingRight ? chargeRatio * 0.08 : 0),
    bareForearm: true,
    wristTape: true,
    energyAura: rightAura,
  });

  // Diegetic Street Fighter Power-Blow Charge Arc Gauge beside coiling fist!
  if (chargeAction && chargeRatio > 0.02) {
    const gx = isChargingLeft ? lGloveX : rGloveX;
    const gy = isChargingLeft ? lGloveY : rGloveY;
    const isTier2 = chargeRatio >= 0.65;
    const isMax = chargeRatio >= 0.92;
    const arcR = 45;
    const startA = isChargingLeft ? Math.PI * 0.65 : -Math.PI * 0.35;
    const sweep = Math.PI * 0.95;

    ctx.save();
    ctx.translate(gx, gy);

    // Expanding shock ring at Tier 2 MAX power
    if (isTier2) {
      const pulse = (t * 4.5) % 1;
      ctx.strokeStyle = isMax ? '#EF4444' : '#FDE047';
      ctx.lineWidth = 4 * (1 - pulse * 0.6);
      ctx.globalAlpha = 0.78 * (1 - pulse);
      ctx.beginPath();
      ctx.arc(0, 0, 32 + pulse * 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Track arc
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(11, 13, 18, 0.85)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, arcR, startA, startA + sweep);
    ctx.stroke();

    // Active fill arc
    ctx.strokeStyle = isMax ? '#EF4444' : isTier2 ? '#FDE047' : '#F59E0B';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, arcR, startA, startA + sweep * chargeRatio);
    ctx.stroke();

    // Guard-Crush Tier 2 threshold notch at 65%
    const t2Ang = startA + sweep * 0.65;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(t2Ang) * (arcR - 6), Math.sin(t2Ang) * (arcR - 6));
    ctx.lineTo(Math.cos(t2Ang) * (arcR + 6), Math.sin(t2Ang) * (arcR + 6));
    ctx.stroke();

    // Crisp floating tier callout next to arc
    if (chargeRatio >= 0.16) {
      const label = isMax ? 'MAX!!' : isTier2 ? 'CRUSH!' : 'POWER';
      ctx.font = '900 13px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lx = isChargingLeft ? -arcR - 14 : arcR + 14;
      const ly = -24;
      ctx.lineWidth = 4;
      ctx.strokeStyle = INK;
      ctx.strokeText(label, lx, ly);
      ctx.fillStyle = isMax ? '#FDE047' : isTier2 ? '#FDE047' : '#FFFFFF';
      ctx.fillText(label, lx, ly);
    }

    ctx.restore();
  }

  // Electric Street Fighter Star Uppercut energy shock ring around fist
  if (state.heroPose === 'STAR_UPPER') {
    ctx.save();
    ctx.strokeStyle = state.ultraKoDanger ? '#FDE047' : boxer.auraColor;
    ctx.lineWidth = 7;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.arc(rGloveX, rGloveY, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(rGloveX, rGloveY, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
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
  const bob = pose === 'IDLE' ? Math.sin(t * 5.8) * 6 : pose === 'REACT' ? -14 : 0;
  const crouch = pose === 'COUNT' ? 40 : pose === 'REACT' ? 14 : 0;
  const wobble = pose === 'WAVE_OFF' ? Math.sin(t * 24) * 0.12 : pose === 'REACT' ? 0.08 : Math.sin(t * 2.9) * 0.04;

  ctx.save();
  ctx.translate(baseX + sideOffset * scale, baseY + (bob + crouch) * scale);
  ctx.scale(scale, scale);
  ctx.rotate(wobble);

  // Stay crisp and unmistakable in the midground
  ctx.globalAlpha = pose === 'COUNT' || pose === 'WAVE_OFF' ? 0.98 : 0.9;

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 50, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shiny black chunky cartoon referee shoes
  [-18, 18].forEach((sx, si) => {
    ctx.fillStyle = '#0B0D12';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(sx + (si === 0 ? -4 : 4), 10, 18, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(sx + (si === 0 ? -9 : -1), 7, 6, 3, -0.3, 0, Math.PI * 2);
    ctx.fill();
  });

  // Dark pleated slacks / legs
  ctx.fillStyle = '#181B22';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(-29, -58, 24, 68, 7);
  ctx.roundRect(5, -58, 24, 68, 7);
  ctx.fill();
  ctx.stroke();

  // Classic black-and-white vertical striped referee shirt
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-42, -142);
  ctx.quadraticCurveTo(0, -158, 42, -142);
  ctx.lineTo(36, -54);
  ctx.lineTo(-36, -54);
  ctx.closePath();
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = '#111827';
  for (let sx = -38; sx <= 38; sx += 16) {
    ctx.fillRect(sx, -160, 7.5, 114);
  }
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-42, -142);
  ctx.quadraticCurveTo(0, -158, 42, -142);
  ctx.lineTo(36, -54);
  ctx.lineTo(-36, -54);
  ctx.closePath();
  ctx.stroke();

  // Belt & shiny brass buckle
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-36, -62, 72, 11);
  ctx.strokeRect(-36, -62, 72, 11);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-9, -63, 18, 13);
  ctx.strokeRect(-9, -63, 18, 13);

  // Whistle lanyard & bouncing silver whistle!
  const whSwing = Math.sin(t * 7.5) * (pose === 'WAVE_OFF' || pose === 'REACT' ? 12 : 3);
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-12, -142);
  ctx.quadraticCurveTo(whSwing * 0.5, -108, whSwing, -106);
  ctx.lineTo(12, -142);
  ctx.stroke();
  ctx.fillStyle = '#CBD5E1';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(whSwing, -103, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(whSwing + 3, -108, 7, 4.5);
  ctx.strokeRect(whSwing + 3, -108, 7, 4.5);

  // Crisp pointed shirt collar
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-18, -148);
  ctx.lineTo(-2, -134);
  ctx.lineTo(-22, -130);
  ctx.closePath();
  ctx.moveTo(18, -148);
  ctx.lineTo(2, -134);
  ctx.lineTo(22, -130);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Oversized goofy wobbling crimson bow tie!
  ctx.save();
  ctx.translate(0, -138);
  ctx.rotate(Math.sin(t * 14) * (pose === 'WAVE_OFF' || pose === 'REACT' ? 0.25 : 0.05));
  ctx.fillStyle = '#DC2626';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-17, -9);
  ctx.lineTo(-17, 9);
  ctx.closePath();
  ctx.moveTo(0, 0);
  ctx.lineTo(17, -9);
  ctx.lineTo(17, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Head — hilariously expressive cartoon referee!
  const headTilt = pose === 'REACT' ? 0.2 : pose === 'COUNT' ? -0.14 : Math.sin(t * 2.8) * 0.05;
  ctx.save();
  ctx.translate(0, -174);
  ctx.rotate(headTilt);

  // Big goofy ears
  ctx.fillStyle = '#EAB892';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  [-28, 28].forEach((ex) => {
    ctx.beginPath();
    ctx.ellipse(ex, -2, 8.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Head shape
  ctx.fillStyle = '#F1C19C';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(-27, -30, 54, 56, 21);
  ctx.fill();
  ctx.stroke();

  // Rosy warm cheeks
  ctx.fillStyle = 'rgba(239,68,68,0.28)';
  ctx.beginPath();
  ctx.ellipse(-16, 4, 6, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(16, 4, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gleaming bald crown + bushy silver side-tufts + bouncing curly flyaway hair!
  ctx.fillStyle = 'rgba(255,255,255,0.52)';
  ctx.beginPath();
  ctx.ellipse(-8, -21, 9, 4.5, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#CBD5E1';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  [-25, 25].forEach((tx) => {
    ctx.beginPath();
    ctx.arc(tx, -15, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.quadraticCurveTo(8, -46 + Math.sin(t * 10) * 3, 14, -38);
  ctx.stroke();

  // Giant round spectacles (slip down nose on big reactions!)
  const glassesDrop = pose === 'REACT' || pose === 'COUNT' ? 5 : 0;
  [-11, 11].forEach((ex, i) => {
    // White buggy eyeball inside glasses
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ex, -4 + glassesDrop, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Expressive bulging pupils
    const pr = pose === 'REACT' ? 2.8 : 3.6;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(ex + (i === 0 ? 1 : -1), -4 + glassesDrop, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex + (i === 0 ? 0 : -2), -6 + glassesDrop, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Thick gold wire spectacle rim
    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(ex, -4 + glassesDrop, 10.5, 0, Math.PI * 2);
    ctx.stroke();

    // Floating wild eyebrows
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (pose === 'REACT' || pose === 'WAVE_OFF') {
      ctx.moveTo(ex - 8, -22);
      ctx.quadraticCurveTo(ex, -28, ex + 8, -22);
    } else {
      ctx.moveTo(i === 0 ? ex - 8 : ex + 8, -19);
      ctx.lineTo(i === 0 ? ex + 7 : ex - 7, -14);
    }
    ctx.stroke();
  });

  // Big bulbous red-tipped referee nose!
  ctx.fillStyle = '#F87171';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 4, 8, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(-2.5, 2, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Giant bushy bouncing handlebar mustache
  ctx.fillStyle = '#94A3B8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.quadraticCurveTo(-16, 4, -22, 16);
  ctx.quadraticCurveTo(-10, 19, 0, 13);
  ctx.quadraticCurveTo(10, 19, 22, 16);
  ctx.quadraticCurveTo(16, 4, 0, 10);
  ctx.fill();
  ctx.stroke();

  // Mouth (shouting count / goofy shocked gasp / tight grin)
  ctx.strokeStyle = INK;
  ctx.fillStyle = '#1B070C';
  ctx.lineWidth = 2.8;
  if (pose === 'COUNT' || pose === 'WAVE_OFF' || pose === 'STEP_IN' || pose === 'REACT') {
    ctx.beginPath();
    ctx.ellipse(0, 20, 9.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(0, 24, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Manga flying sweat drops & shock mark when reacting!
  if (pose === 'REACT' || pose === 'WAVE_OFF') {
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, -18);
    ctx.quadraticCurveTo(42, -8, 32, -3);
    ctx.quadraticCurveTo(25, -8, 32, -18);
    ctx.fill();
    ctx.stroke();

    ctx.font = '900 28px "Big Shoulders Display", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.strokeText(pose === 'WAVE_OFF' ? '!' : '?!', -32, -26);
    ctx.fillStyle = '#FDE047';
    ctx.fillText(pose === 'WAVE_OFF' ? '!' : '?!', -32, -26);
  }
  ctx.restore();

  // Dynamic Cartoon Referee Arms with rolled sleeves & open fingers
  const drawRefArm = (sx: number, sy: number, ex: number, ey: number) => {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 11;
    ctx.stroke();

    // Open goofy cartoon palm with thumb bump
    ctx.fillStyle = '#F1C19C';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ex, ey, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ex + (sx < 0 ? 7 : -7), ey - 6, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  if (pose === 'WAVE_OFF') {
    const wave = Math.sin(t * 22) * 30;
    drawRefArm(-38, -134, 18 + wave, -104);
    drawRefArm(38, -134, -18 - wave, -118);
  } else if (pose === 'COUNT') {
    const drop = Math.abs(Math.sin(t * 3.8)) * 46;
    drawRefArm(-38, -134, -76, -162 + drop);
    drawRefArm(38, -134, 62, -104);
  } else if (pose === 'STEP_IN') {
    drawRefArm(-38, -134, -58, -198);
    drawRefArm(38, -134, 58, -198);
  } else if (pose === 'REACT') {
    drawRefArm(-38, -134, -74, -150);
    drawRefArm(38, -134, 74, -150);
  } else {
    const sway = Math.sin(t * 4.8) * 7;
    drawRefArm(-38, -134, -60, -96 + sway);
    drawRefArm(38, -134, 60, -96 - sway);
  }

  // Official count bubble floating over referee hand on knockdowns
  if (pose === 'COUNT' && state.refCount && state.refCount > 0) {
    ctx.save();
    ctx.translate(-78, -216);
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '900 30px "Big Shoulders Display", sans-serif';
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

  // 2a. Street Fighter-style Cobalt/Gold SUPER FLASH swirling vortex backdrop!
  const sfFlash = Math.max(
    state.superFlash ?? 0,
    state.starCutIn > 0.05 ? state.starCutIn * 1.15 : 0,
    state.ultraKoActive && (state.ultraKoProgress ?? 0) < 0.28 ? 1 : 0,
  );
  if (sfFlash > 0.02) {
    ctx.save();
    const alpha = Math.min(0.92, sfFlash);
    const vGrad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.42,
      Math.min(w, h) * 0.05,
      w * 0.5,
      h * 0.44,
      Math.max(w, h) * 0.72,
    );
    vGrad.addColorStop(0, `rgba(254, 240, 138, ${0.42 * alpha})`);
    vGrad.addColorStop(0.28, `rgba(37, 99, 235, ${0.78 * alpha})`);
    vGrad.addColorStop(0.68, `rgba(30, 27, 75, ${0.9 * alpha})`);
    vGrad.addColorStop(1, `rgba(8, 10, 22, ${0.95 * alpha})`);
    ctx.fillStyle = vGrad;
    ctx.fillRect(-40, -40, w + 80, h + 80);

    // Spinning electric Street Fighter Super Art rays
    ctx.translate(w * 0.5, h * 0.42);
    const rayCount = 24;
    const outerR = Math.hypot(w, h) * 0.78;
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2 + state.time * 5.2;
      ctx.fillStyle =
        i % 3 === 0
          ? `rgba(250, 204, 21, ${0.38 * alpha})`
          : i % 2 === 0
            ? `rgba(56, 189, 248, ${0.34 * alpha})`
            : `rgba(255, 255, 255, ${0.22 * alpha})`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - 0.045) * outerR, Math.sin(a - 0.045) * outerR);
      ctx.lineTo(Math.cos(a + 0.045) * outerR, Math.sin(a + 0.045) * outerR);
      ctx.closePath();
      ctx.fill();
    }
    // Expanding electric Super Art energy rings
    for (let r = 0; r < 3; r++) {
      const rr = ((state.time * 420 + r * 140) % (Math.max(w, h) * 0.65)) + 30;
      ctx.strokeStyle = r === 0 ? `rgba(254, 240, 138, ${0.65 * alpha})` : `rgba(56, 189, 248, ${0.5 * alpha})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Speed lines behind characters
  drawSpeedLines(ctx, w, h, state.speedLineIntensity, state.speedLineColor, state.time);

  // 2b. High-contrast manga impact shockwave frame during brutal KO / Ultra KO launch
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
  const isDownFall =
    state.bossPose === 'KNOCKDOWN' || state.bossPose === 'BRUTAL_KO' || state.bossPose === 'ULTRA_KO';
  const fallP = Math.min(
    1,
    state.bossPose === 'ULTRA_KO'
      ? (state.ultraKoProgress ?? 0)
      : state.bossPose === 'BRUTAL_KO'
        ? (state.brutalKoProgress ?? state.bossDownProgress)
        : state.bossDownProgress,
  );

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

  // 2d. ULTRA K.O. mat crater cracks underneath flatlined opponent
  if (state.bossPose === 'ULTRA_KO' && fallP >= 0.48) {
    const cxMat = w * 0.5 + (state.koFallSide ?? 1) * 30 * stageScale;
    const cyMat = h * 0.7;
    ctx.save();
    ctx.strokeStyle = 'rgba(13, 15, 20, 0.72)';
    ctx.lineWidth = 3.5;
    for (let c = 0; c < 10; c++) {
      const ang = (c / 10) * Math.PI * 2 + 0.18;
      const len = (55 + (c % 3) * 28) * stageScale;
      ctx.beginPath();
      ctx.moveTo(cxMat, cyMat);
      ctx.lineTo(cxMat + Math.cos(ang) * len * 0.55, cyMat + Math.sin(ang) * len * 0.18);
      ctx.lineTo(cxMat + Math.cos(ang + 0.14) * len, cyMat + Math.sin(ang + 0.14) * len * 0.26);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Boss character (+ 1–3 HP ULTRA K.O. targeting aura + Street Fighter motion afterimages!)
  const renderStateWithStage: RenderState = state.stageId ? state : {...state, stageId: circuit.id};

  if (state.ultraKoDanger && !state.ultraKoActive && !isDownFall) {
    ctx.save();
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 12);
    const auraGrad = ctx.createRadialGradient(w * 0.5, h * 0.44, 18, w * 0.5, h * 0.44, 148 * stageScale);
    auraGrad.addColorStop(0, `rgba(168, 85, 247, ${0.32 + pulse * 0.2})`);
    auraGrad.addColorStop(0.55, `rgba(220, 38, 38, ${0.22 + pulse * 0.14})`);
    auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.44, 148 * stageScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Street Fighter Alpha-style motion afterimage ghost on Boss DODGE or STRIKE!
  if (state.bossPose === 'DODGE' || state.bossPose === 'STRIKE') {
    ctx.save();
    ctx.globalAlpha = 0.24;
    const ghostT = Math.max(0, state.bossPoseT - 0.16);
    drawBossCharacter(ctx, w * 0.5, h * 0.67, stageScale, boss, {...renderStateWithStage, bossPoseT: ghostT}, false);
    ctx.restore();
  }

  drawBossCharacter(ctx, w * 0.5, h * 0.67, stageScale, boss, renderStateWithStage, false);

  // 3a. ULTRA K.O. Smoking Boots Left Standing Behind + Rising Cartoon Angel-Soul!
  if (state.bossPose === 'ULTRA_KO') {
    const up = Math.max(0, Math.min(1, state.ultraKoProgress ?? 0));
    const s = stageScale * boss.scale;
    const waistW = boss.build === 'titan' ? 68 : boss.build === 'broad' ? 60 : 48;

    // Pair of oversized smoking boxing boots left standing upright at center mat!
    if (up >= 0.22) {
      ctx.save();
      ctx.translate(w * 0.5, h * 0.67);
      ctx.scale(s, s);
      [-waistW * 0.52, waistW * 0.52].forEach((lx, bi) => {
        ctx.fillStyle = boss.gloveColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.ellipse(lx + (bi === 0 ? -4 : 4), 10, 22, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Curling cartoon smoke puffs rising out of the empty boots
        for (let sm = 0; sm < 3; sm++) {
          const sp = (state.time * 1.8 + sm * 0.33 + bi * 0.2) % 1;
          ctx.save();
          ctx.globalAlpha = (1 - sp) * 0.72;
          ctx.fillStyle = '#E2E8F0';
          ctx.beginPath();
          ctx.arc(lx + Math.sin(sp * 8 + bi) * 8, -4 - sp * 46, 6 + sp * 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });
      ctx.restore();
    }

    // Glowing translucent cartoon Angel-Soul floating up out of the opponent's body!
    if (up >= 0.52) {
      const sp = Math.min(1, (up - 0.52) / 0.48);
      const soulX = w * 0.5 + (state.koFallSide ?? 1) * 18 * stageScale + Math.sin(state.time * 4.5) * 22;
      const soulY = h * 0.65 - sp * (h * 0.56);
      const soulScale = stageScale * (0.85 + Math.sin(sp * Math.PI) * 0.14);

      ctx.save();
      ctx.translate(soulX, soulY);
      ctx.scale(soulScale, soulScale);
      ctx.globalAlpha = Math.min(0.92, sp * 3.5) * (1 - Math.max(0, (sp - 0.85) / 0.15) * 0.5);

      // Soft celestial cyan-white glow halo behind the spirit
      const aura = ctx.createRadialGradient(0, -24, 8, 0, -24, 92);
      aura.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
      aura.addColorStop(0.5, 'rgba(56, 189, 248, 0.35)');
      aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -24, 92, 0, Math.PI * 2);
      ctx.fill();

      // Tiny flapping cartoon angel wings!
      const flap = Math.sin(state.time * 22) * 0.38;
      [-1, 1].forEach((dir) => {
        ctx.save();
        ctx.translate(dir * 28, -22);
        ctx.rotate(dir * (-0.3 + flap));
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#0284C7';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(dir * 38, -28, dir * 50, -6);
        ctx.quadraticCurveTo(dir * 36, 10, dir * 24, 8);
        ctx.quadraticCurveTo(dir * 16, 18, 0, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // Wavy translucent ghost body tapering down into a curling spirit tail
      const tailWave = Math.sin(state.time * 9) * 12;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.88)';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -44, 34, Math.PI, 0, false);
      ctx.quadraticCurveTo(36, 4, 18, 28);
      ctx.quadraticCurveTo(tailWave, 58, -4 + tailWave * 0.6, 68);
      ctx.quadraticCurveTo(-18, 42, -24, 22);
      ctx.quadraticCurveTo(-36, 0, -34, -44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Peaceful comical closed-eye ghost face + tiny praying cartoon boxing gloves!
      ctx.strokeStyle = '#0369A1';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      [-12, 12].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, -46, 6.5, 0.15, Math.PI - 0.15);
        ctx.stroke();
      });
      // Peaceful little "o" mouth
      ctx.beginPath();
      ctx.arc(0, -30, 4.5, 0, Math.PI * 2);
      ctx.stroke();
      // Little folded ghost hands/mitts
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.arc(-8, -8, 9, 0, Math.PI * 2);
      ctx.arc(8, -8, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bobbing golden Halo hovering over the cartoon ghost!
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.ellipse(0, -90 + Math.sin(state.time * 8) * 3, 24, 7.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#FEF9C3';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -91 + Math.sin(state.time * 8) * 3, 21, 5.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Twinkling sparkles orbiting the ascending soul
      for (let k = 0; k < 4; k++) {
        const ka = state.time * 3.5 + (k * Math.PI) / 2;
        const kx = Math.cos(ka) * 58;
        const ky = -34 + Math.sin(ka) * 32;
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(kx, ky, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // Hilarious comic "R.I.P. · RING MEDIC!" tag near flatlined fighter
      if (up >= 0.62) {
        ctx.save();
        ctx.translate(w * 0.5 + (state.koFallSide ?? 1) * 86 * stageScale, h * 0.62);
        ctx.rotate(0.08);
        ctx.fillStyle = '#FEF08A';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(-58, -19, 116, 38, 6);
        ctx.fill();
        ctx.stroke();
        ctx.font = '900 24px "Big Shoulders Display", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#DC2626';
        ctx.fillText('RING MEDIC!!', 0, 1);
        ctx.restore();
      }
    }
  }

  // Canvas impact shock rings & dust cloud underneath villain when collapsed on the mat!
  if (isDownFall && state.koFallType === 'canvas' && fallP > 0.56) {
    const dp = Math.min(1, (fallP - 0.56) / 0.44);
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

  // 3b. Expanding jaw-shatter shockwave rings during Brutal KO / Ultra KO
  const koP = state.ultraKoActive ? (state.ultraKoProgress ?? 0) * 1.8 : (state.brutalKoProgress ?? 0);
  if (koP > 0.01 && koP < 0.85) {
    ctx.save();
    const r1 = koP * Math.max(w, h) * 0.76;
    const r2 = Math.max(0, koP - 0.12) * Math.max(w, h) * 0.64;
    ctx.strokeStyle = state.ultraKoActive ? '#38BDF8' : '#F59E0B';
    ctx.globalAlpha = Math.max(0, (1 - koP / 0.85) * 0.92);
    ctx.lineWidth = Math.max(2, 18 * (1 - koP));
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.36, r1, 0, Math.PI * 2);
    ctx.stroke();

    if (r2 > 8) {
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = Math.max(2, 11 * (1 - koP));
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

  // 5. Street Fighter-style electric Super Art cut-in band
  if (state.starCutIn > 0.01 && !state.brutalKoBanner && !state.ultraKoActive) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.starCutIn * 1.45);
    const bandGrad = ctx.createLinearGradient(0, h * 0.2, w, h * 0.45);
    bandGrad.addColorStop(0, '#1E1B4B');
    bandGrad.addColorStop(0.5, '#1D4ED8');
    bandGrad.addColorStop(1, '#7C3AED');
    ctx.fillStyle = bandGrad;
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.28);
    ctx.lineTo(w, h * 0.2);
    ctx.lineTo(w, h * 0.4);
    ctx.lineTo(0, h * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Electric speed streaks inside the cut-in bar
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.33);
    ctx.lineTo(w, h * 0.25);
    ctx.moveTo(0, h * 0.43);
    ctx.lineTo(w, h * 0.35);
    ctx.stroke();

    ctx.font = '900 56px "Big Shoulders Display", sans-serif';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(w * 0.5, h * 0.36);
    ctx.rotate(-0.07);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.strokeText('SUPER STAR UPPERCUT!', 0, 0);
    const txtGrad = ctx.createLinearGradient(0, -30, 0, 20);
    txtGrad.addColorStop(0, '#FFFFFF');
    txtGrad.addColorStop(0.45, '#FDE047');
    txtGrad.addColorStop(1, '#F97316');
    ctx.fillStyle = txtGrad;
    ctx.fillText('SUPER STAR UPPERCUT!', 0, 0);
    ctx.restore();
    ctx.restore();
  }

  // 6. Hero behind-the-back fighter (+ Street Fighter Alpha motion afterimages on slips & Star Uppercut!)
  const heroScale = Math.min(w / 500, h / 500) * 0.96;
  if (
    state.heroPose === 'DODGE_L' ||
    state.heroPose === 'DODGE_R' ||
    state.heroPose === 'DUCK' ||
    state.heroPose === 'STAR_UPPER'
  ) {
    ctx.save();
    ctx.globalAlpha = state.heroPose === 'STAR_UPPER' ? 0.3 : 0.22;
    const trailT = Math.max(0, state.heroPoseT - 0.18);
    drawHeroBackView(ctx, w, h, heroScale, boxer, {...renderStateWithStage, heroPoseT: trailT}, false);
    ctx.restore();
  }
  drawHeroBackView(ctx, w, h, heroScale, boxer, renderStateWithStage, false);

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

  // 7. Street Fighter Dual-Layer Kinetic Smear Blades (outer colored flame + white-hot core)
  state.smears.forEach((arc) => {
    const alpha = Math.max(0, arc.life / arc.maxLife);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.globalAlpha = alpha * 0.88;
    ctx.strokeStyle = arc.color;
    ctx.lineWidth = arc.width * (0.65 + alpha * 0.6);
    ctx.beginPath();
    ctx.moveTo(arc.x1, arc.y1);
    ctx.quadraticCurveTo(arc.cx, arc.cy, arc.x2, arc.y2);
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.95;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(2, arc.width * alpha * 0.38);
    ctx.beginPath();
    ctx.moveTo(arc.x1, arc.y1);
    ctx.quadraticCurveTo(arc.cx, arc.cy, arc.x2, arc.y2);
    ctx.stroke();
    ctx.restore();
  });

  // 8. Street Fighter Layered Arcade Hitsparks / Sweat / Star particles
  state.particles.forEach((pt) => {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (pt.kind === 'star') {
      // Multi-layered Street Fighter starburst flare (colored outer spikes + white hot core)
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rr = i % 2 === 0 ? pt.size * 1.25 : pt.size * 0.36;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(pt.x + Math.cos(a) * rr, pt.y + Math.sin(a) * rr);
        else ctx.lineTo(pt.x + Math.cos(a) * rr, pt.y + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * 0.36, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'spark') {
      // Crisp Street Fighter cross-flare hitspark (electric streak + bright center)
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y - pt.size * 1.55);
      ctx.lineTo(pt.x + pt.size * 0.42, pt.y - pt.size * 0.35);
      ctx.lineTo(pt.x + pt.size * 1.55, pt.y);
      ctx.lineTo(pt.x + pt.size * 0.42, pt.y + pt.size * 0.35);
      ctx.lineTo(pt.x, pt.y + pt.size * 1.55);
      ctx.lineTo(pt.x - pt.size * 0.42, pt.y + pt.size * 0.35);
      ctx.lineTo(pt.x - pt.size * 1.55, pt.y);
      ctx.lineTo(pt.x - pt.size * 0.42, pt.y - pt.size * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * 0.38, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      if (pt.size >= 4) ctx.stroke();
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

  // 9c. Dramatic Street Fighter "ULTRA K.O.!!" or "BRUTAL K.O.!!" slam banner
  if (state.brutalKoBanner) {
    ctx.save();
    const isUltra = Boolean(state.ultraKoActive);
    const slamP = Math.min(1, (isUltra ? (state.ultraKoProgress ?? 0) * 6 : (state.brutalKoProgress ?? 0) * 5));
    const scaleSlam = 1.65 - 0.65 * slamP;
    ctx.translate(w * 0.5, h * (isUltra ? 0.19 : 0.24));
    ctx.rotate(-0.055);
    ctx.scale(scaleSlam, scaleSlam);

    if (isUltra) {
      const uGrad = ctx.createLinearGradient(-230, -48, 230, 48);
      uGrad.addColorStop(0, '#1E1B4B');
      uGrad.addColorStop(0.5, '#6D28D9');
      uGrad.addColorStop(1, '#DC2626');
      ctx.fillStyle = uGrad;
      ctx.strokeStyle = '#FDE047';
    } else {
      ctx.fillStyle = '#DC2626';
      ctx.strokeStyle = INK;
    }
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-228, -44);
    ctx.lineTo(240, -52);
    ctx.lineTo(218, 42);
    ctx.lineTo(-240, 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const fSize = Math.max(54, Math.min(84, Math.floor(w * 0.14)));
    ctx.font = `900 ${fSize}px "Big Shoulders Display", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#000000';
    ctx.strokeText(state.brutalKoBanner, 0, 2);
    const tGrad = ctx.createLinearGradient(0, -34, 0, 34);
    tGrad.addColorStop(0, '#FFFFFF');
    tGrad.addColorStop(0.5, '#FDE047');
    tGrad.addColorStop(1, '#F97316');
    ctx.fillStyle = isUltra ? tGrad : '#FDE047';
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

  // 11. Subtle Street Fighter arcade depth vignette framing the ring
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.36, w * 0.5, h * 0.5, Math.max(w, h) * 0.74);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4, 6, 12, 0.44)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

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
