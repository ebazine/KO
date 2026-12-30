import type {BoxerProfile, Opponent} from './types';
import type {StageLightingPalette} from './stageAssets';

const INK = '#0B0D12';

export function mixHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
  return `rgb(${r},${g},${b})`;
}

/** 2-bone analytical Inverse Kinematics elbow solver for articulated muscular arms. */
export function solveElbow2D(
  sx: number,
  sy: number,
  gx: number,
  gy: number,
  upperLen: number,
  foreLen: number,
  bendSign: -1 | 1,
): {x: number; y: number} {
  const dx = gx - sx;
  const dy = gy - sy;
  const rawDist = Math.hypot(dx, dy);
  const maxReach = upperLen + foreLen - 2;
  const minReach = Math.abs(upperLen - foreLen) + 6;
  const d = Math.max(minReach, Math.min(maxReach, rawDist || 1));

  const baseAng = Math.atan2(dy, dx);
  const cosAngle = Math.max(
    -1,
    Math.min(1, (upperLen * upperLen + d * d - foreLen * foreLen) / (2 * upperLen * d)),
  );
  const offset = Math.acos(cosAngle);
  const ang = baseAng + bendSign * offset;
  return {
    x: sx + Math.cos(ang) * upperLen,
    y: sy + Math.sin(ang) * upperLen,
  };
}

/** Draws a tapered, anatomical Street Fighter muscle segment polygon between two joints. */
function drawSculptedLimbSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  wStart: number,
  wMidPeak: number,
  wEnd: number,
  fillColor: string,
  rimColor: string,
  isBareSkin: boolean,
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ang = Math.atan2(dy, dx);

  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(ang);

  const grad = ctx.createLinearGradient(0, -wMidPeak, 0, wMidPeak);
  grad.addColorStop(0, mixHex(fillColor, 1.24));
  grad.addColorStop(0.42, fillColor);
  grad.addColorStop(0.76, mixHex(fillColor, 0.72));
  grad.addColorStop(1, mixHex(fillColor, 0.56));

  // Tapered anatomical polygon (deltoid/bicep peak on top, natural curve on bottom)
  ctx.beginPath();
  ctx.moveTo(0, -wStart);
  ctx.bezierCurveTo(len * 0.32, -wMidPeak * 1.12, len * 0.72, -wMidPeak * 0.92, len, -wEnd);
  ctx.quadraticCurveTo(len + wEnd * 0.65, 0, len, wEnd);
  ctx.bezierCurveTo(len * 0.68, wMidPeak * 0.84, len * 0.32, wStart * 1.05, 0, wStart);
  ctx.quadraticCurveTo(-wStart * 0.65, 0, 0, -wStart);
  ctx.closePath();

  ctx.fillStyle = grad;
  ctx.fill();

  // Clip inside limb for crisp Capcom hard cel-shadow band + rim light + muscle striation
  ctx.save();
  ctx.clip();

  // Hard anime shadow ribbon along bottom edge
  ctx.fillStyle = mixHex(fillColor, 0.58);
  ctx.beginPath();
  ctx.moveTo(-4, wStart * 0.24);
  ctx.quadraticCurveTo(len * 0.48, wMidPeak * 0.44, len + 4, wEnd * 0.22);
  ctx.lineTo(len + 6, wMidPeak * 1.5);
  ctx.lineTo(-6, wMidPeak * 1.5);
  ctx.closePath();
  ctx.fill();

  // Vivid stage rim light ribbon along lit upper edge
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = Math.max(2.6, wMidPeak * 0.22);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(len * 0.1, -wStart * 0.85);
  ctx.quadraticCurveTo(len * 0.46, -wMidPeak * 0.98, len * 0.86, -wEnd * 0.85);
  ctx.stroke();

  // Muscular bicep/forearm tendon groove ink line
  if (isBareSkin && len > 24) {
    ctx.strokeStyle = 'rgba(11, 13, 18, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(len * 0.18, -wMidPeak * 0.12);
    ctx.quadraticCurveTo(len * 0.5, wMidPeak * 0.14, len * 0.8, -wEnd * 0.08);
    ctx.stroke();
  }
  ctx.restore();

  // Variable-weight outer comic ink silhouette
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

/** Draws a full 2-segment articulated Street Fighter muscular arm (Deltoid -> Bicep -> Forearm -> Wrist Tape -> Glove). */
export function drawAnatomicalArm(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  gx: number,
  gy: number,
  gScale: number,
  opts: {
    side: 'left' | 'right';
    upperColor: string;
    forearmColor: string;
    gloveColor: string;
    trimColor: string;
    gloveStyle: BoxerProfile['gloveStyle'] | 'boss';
    facing: 'front' | 'back';
    lighting: StageLightingPalette;
    bulkyMul?: number;
    bareForearm?: boolean;
    wristTape?: boolean;
    bossGloveFlair?: 'classic' | 'classic_ink' | 'flame_cuff' | 'spiked' | 'metal_knuckles' | 'neon_trim' | 'taped_wraps';
    accentColor?: string;
    energyAura?: string | null;
  },
) {
  const bulk = opts.bulkyMul ?? 1;
  const dist = Math.hypot(gx - sx, gy - sy);
  const upperLen = Math.max(46, Math.min(78, dist * 0.56 + 18)) * (0.94 + bulk * 0.08);
  const foreLen = Math.max(44, Math.min(76, dist * 0.54 + 14)) * (0.94 + bulk * 0.08);

  // Outward anatomical elbow bend (left elbows bend left/down, right elbows bend right/down)
  const bendSign: -1 | 1 = opts.side === 'left' ? -1 : 1;
  const elbow = solveElbow2D(sx, sy, gx, gy, upperLen, foreLen, bendSign);
  const rimCol = opts.side === 'left' ? opts.lighting.rimLeft : opts.lighting.rimRight;

  // 1. Upper arm (bicep/tricep)
  drawSculptedLimbSegment(
    ctx,
    sx,
    sy,
    elbow.x,
    elbow.y,
    14 * bulk,
    17 * bulk,
    11.5 * bulk,
    opts.upperColor,
    rimCol,
    opts.bareForearm ?? true,
  );

  // 2. Sculpted Deltoid shoulder cap
  ctx.save();
  ctx.translate(sx, sy);
  const dGrad = ctx.createRadialGradient(-5, -6, 2, 0, 0, 22 * bulk);
  dGrad.addColorStop(0, mixHex(opts.upperColor, 1.28));
  dGrad.addColorStop(0.55, opts.upperColor);
  dGrad.addColorStop(1, mixHex(opts.upperColor, 0.62));
  ctx.fillStyle = dGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 19 * bulk, 21 * bulk, opts.side === 'left' ? -0.24 : 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Deltoid rim highlight arc
  ctx.strokeStyle = rimCol;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, 14.5 * bulk, opts.side === 'left' ? Math.PI * 0.9 : -Math.PI * 0.35, opts.side === 'left' ? Math.PI * 1.55 : Math.PI * 0.2);
  ctx.stroke();

  // Anterior/medial deltoid separation groove
  ctx.strokeStyle = 'rgba(11, 13, 18, 0.36)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(opts.side === 'left' ? 4 : -4, 4, 11 * bulk, 0.4, Math.PI * 0.82);
  ctx.stroke();
  ctx.restore();

  // 3. Forearm (brachioradialis tapering to wrist)
  drawSculptedLimbSegment(
    ctx,
    elbow.x,
    elbow.y,
    gx,
    gy,
    12.5 * bulk,
    14.5 * bulk,
    8.5 * bulk,
    opts.forearmColor,
    rimCol,
    opts.bareForearm ?? true,
  );

  // Athletic white wrist tape wrap right behind glove cuff
  if (opts.wristTape !== false) {
    const fAng = Math.atan2(gy - elbow.y, gx - elbow.x);
    const wx = gx - Math.cos(fAng) * (18 * gScale);
    const wy = gy - Math.sin(fAng) * (18 * gScale);
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(fAng);
    ctx.fillStyle = '#F1F5F9';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-8, -9.5 * bulk, 16, 19 * bulk, 3);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(15,23,42,0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-2, -9 * bulk);
    ctx.lineTo(-2, 9 * bulk);
    ctx.moveTo(3, -9 * bulk);
    ctx.lineTo(3, 9 * bulk);
    ctx.stroke();
    ctx.restore();
  }

  // 4. Pro 3D Leather Boxing Glove
  const gloveRot = (opts.side === 'left' ? 0.14 : -0.14) + Math.atan2(gy - elbow.y, gx - elbow.x) * 0.08;
  drawProGlove(
    ctx,
    gx,
    gy,
    (opts.facing === 'front' ? 32 : 29) * gScale,
    opts.gloveColor,
    opts.trimColor,
    opts.gloveStyle,
    opts.facing,
    gloveRot,
    opts.bossGloveFlair,
    opts.accentColor,
    opts.energyAura,
  );
}

/** High-craft Street Fighter 3D-shaded leather boxing glove with knuckle ridge, thumb seam & laces. */
export function drawProGlove(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  trimColor: string,
  style: BoxerProfile['gloveStyle'] | 'boss',
  facing: 'front' | 'back',
  rot = 0,
  bossFlair?: 'classic' | 'classic_ink' | 'flame_cuff' | 'spiked' | 'metal_knuckles' | 'neon_trim' | 'taped_wraps',
  accentColor = '#F59E0B',
  energyAura?: string | null,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Fiery/electric Street Fighter Super Art aura around glove when active
  if (energyAura) {
    const aura = ctx.createRadialGradient(0, -r * 0.1, r * 0.2, 0, -r * 0.1, r * 1.9);
    aura.addColorStop(0, 'rgba(255,255,255,0.85)');
    aura.addColorStop(0.35, energyAura);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -r * 0.1, r * 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Padded leather glove body with 3D radial shading
  const gGrad = ctx.createRadialGradient(-r * 0.34, -r * 0.36, r * 0.08, 0, 0, r * 1.18);
  gGrad.addColorStop(0, mixHex(color, 1.42));
  gGrad.addColorStop(0.38, color);
  gGrad.addColorStop(0.78, mixHex(color, 0.64));
  gGrad.addColorStop(1, mixHex(color, 0.42));

  ctx.fillStyle = gGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(3.2, r * 0.13);
  ctx.beginPath();
  // Sculpted knuckle silhouette (wider across upper knuckles, tapered at wrist)
  ctx.moveTo(-r * 0.98, -r * 0.18);
  ctx.bezierCurveTo(-r * 1.04, -r * 0.88, -r * 0.42, -r * 1.04, 0, -r * 1.0);
  ctx.bezierCurveTo(r * 0.46, -r * 1.04, r * 1.06, -r * 0.82, r * 1.0, -r * 0.12);
  ctx.bezierCurveTo(r * 0.96, r * 0.46, r * 0.68, r * 0.72, 0, r * 0.72);
  ctx.bezierCurveTo(-r * 0.68, r * 0.72, -r * 0.94, r * 0.44, -r * 0.98, -r * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hard anime bottom crescent cel-shadow for punchy volume
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(8, 10, 18, 0.32)';
  ctx.beginPath();
  ctx.ellipse(r * 0.24, r * 0.32, r * 0.88, r * 0.56, 0.22, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted knuckle fold & stitched leather seam line
  ctx.strokeStyle = 'rgba(0,0,0,0.48)';
  ctx.lineWidth = Math.max(1.8, r * 0.065);
  ctx.beginPath();
  ctx.moveTo(-r * 0.74, -r * 0.14);
  ctx.quadraticCurveTo(0, -r * 0.34, r * 0.74, -r * 0.12);
  ctx.stroke();

  // Glossy curved leather specular highlight band
  ctx.fillStyle = 'rgba(255,255,255,0.44)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.28, -r * 0.52, r * 0.42, r * 0.16, -0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.44, -r * 0.56, r * 0.14, r * 0.07, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Player glove style art
  if (style === 'tiger') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(2.6, r * 0.1);
    ctx.beginPath();
    ctx.moveTo(-r * 0.58, -r * 0.32);
    ctx.lineTo(-r * 0.12, -r * 0.06);
    ctx.moveTo(r * 0.08, -r * 0.62);
    ctx.lineTo(r * 0.24, -r * 0.14);
    ctx.moveTo(r * 0.54, -r * 0.28);
    ctx.lineTo(r * 0.26, r * 0.14);
    ctx.stroke();
  } else if (style === 'thunder') {
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.58);
    ctx.lineTo(-r * 0.26, 0);
    ctx.lineTo(r * 0.04, 0);
    ctx.lineTo(-r * 0.18, r * 0.46);
    ctx.lineTo(r * 0.32, -r * 0.14);
    ctx.lineTo(0, -r * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (style === 'heavy-ink') {
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.44, -r * 0.42);
    ctx.lineTo(r * 0.34, -r * 0.24);
    ctx.moveTo(-r * 0.48, r * 0.02);
    ctx.lineTo(r * 0.28, r * 0.18);
    ctx.stroke();
  }
  ctx.restore();

  // Articulated thumb lock pocket
  const thumbX = facing === 'front' ? -r * 0.72 : r * 0.68;
  const tGrad = ctx.createRadialGradient(thumbX - r * 0.08, r * 0.02, 2, thumbX, r * 0.16, r * 0.46);
  tGrad.addColorStop(0, mixHex(color, 1.32));
  tGrad.addColorStop(0.55, color);
  tGrad.addColorStop(1, mixHex(color, 0.55));
  ctx.fillStyle = tGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2.6, r * 0.11);
  ctx.beginPath();
  ctx.ellipse(thumbX, r * 0.16, r * 0.34, r * 0.44, facing === 'front' ? -0.42 : 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pro padded cuff collar with metallic highlight + criss-cross laces
  const cuffColor = style === 'gold-tape' ? '#F59E0B' : trimColor;
  const cGrad = ctx.createLinearGradient(-r * 0.66, 0, r * 0.66, 0);
  cGrad.addColorStop(0, mixHex(cuffColor, 0.78));
  cGrad.addColorStop(0.35, mixHex(cuffColor, 1.24));
  cGrad.addColorStop(0.75, cuffColor);
  cGrad.addColorStop(1, mixHex(cuffColor, 0.62));
  ctx.fillStyle = cGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2.5, r * 0.11);
  ctx.beginPath();
  ctx.roundRect(-r * 0.64, r * 0.52, r * 1.28, r * 0.5, 6);
  ctx.fill();
  ctx.stroke();

  // Crisp stitched white laces
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = Math.max(1.8, r * 0.07);
  ctx.beginPath();
  ctx.moveTo(-r * 0.24, r * 0.6);
  ctx.lineTo(r * 0.24, r * 0.75);
  ctx.moveTo(r * 0.24, r * 0.6);
  ctx.lineTo(-r * 0.24, r * 0.75);
  ctx.moveTo(-r * 0.22, r * 0.79);
  ctx.lineTo(r * 0.22, r * 0.93);
  ctx.moveTo(r * 0.22, r * 0.79);
  ctx.lineTo(-r * 0.22, r * 0.93);
  ctx.stroke();

  // Boss signature glove flourishes
  if (bossFlair === 'spiked') {
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    [-r * 0.42, 0, r * 0.42].forEach((ox) => {
      ctx.beginPath();
      ctx.moveTo(ox - r * 0.15, -r * 0.55);
      ctx.lineTo(ox, -r * 1.12);
      ctx.lineTo(ox + r * 0.15, -r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  } else if (bossFlair === 'metal_knuckles') {
    const mGrad = ctx.createLinearGradient(-r * 0.6, -r * 0.3, r * 0.6, r * 0.15);
    mGrad.addColorStop(0, '#E2E8F0');
    mGrad.addColorStop(0.5, '#64748B');
    mGrad.addColorStop(1, '#CBD5E1');
    ctx.fillStyle = mGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-r * 0.66, -r * 0.32, r * 1.32, r * 0.38, 5);
    ctx.fill();
    ctx.stroke();
  } else if (bossFlair === 'neon_trim') {
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -r * 0.08, r * 0.74, -Math.PI * 0.85, Math.PI * 0.2);
    ctx.stroke();
  } else if (bossFlair === 'taped_wraps') {
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.56, r * 0.24);
    ctx.lineTo(r * 0.56, r * 0.48);
    ctx.moveTo(r * 0.56, r * 0.24);
    ctx.lineTo(-r * 0.56, r * 0.48);
    ctx.stroke();
  }

  ctx.restore();
}

/** Sculpted heroic Street Fighter V-taper torso for Boss fighters (replaces flat trapezoids!). */
export function drawSculptedBossTorso(
  ctx: CanvasRenderingContext2D,
  boss: Opponent,
  shoulderW: number,
  waistW: number,
  lighting: StageLightingPalette,
  isBareChest: boolean,
  hpRatio: number,
) {
  const baseCol = isBareChest ? boss.skinColor : boss.suitColor;

  // 1. Sloping muscular trapezius + neck collar mount
  const trapGrad = ctx.createLinearGradient(-shoulderW * 0.55, -206, shoulderW * 0.55, -172);
  trapGrad.addColorStop(0, mixHex(boss.skinColor, 1.15));
  trapGrad.addColorStop(0.55, boss.skinColor);
  trapGrad.addColorStop(1, mixHex(boss.skinColor, 0.72));
  ctx.fillStyle = trapGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(-shoulderW * 0.64, -178);
  ctx.quadraticCurveTo(-24, -206, -18, -214);
  ctx.lineTo(18, -214);
  ctx.quadraticCurveTo(24, -206, shoulderW * 0.64, -178);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 2. Main anatomical V-taper torso silhouette (deltoid flare -> latissimus curve -> serratus/waist)
  const torsoGrad = ctx.createLinearGradient(-shoulderW, -188, shoulderW, -64);
  torsoGrad.addColorStop(0, mixHex(baseCol, 1.26));
  torsoGrad.addColorStop(0.42, baseCol);
  torsoGrad.addColorStop(0.76, mixHex(baseCol, 0.7));
  torsoGrad.addColorStop(1, mixHex(baseCol, 0.52));

  ctx.beginPath();
  ctx.moveTo(-shoulderW, -174);
  ctx.bezierCurveTo(-shoulderW * 0.65, -202, shoulderW * 0.65, -202, shoulderW, -174);
  // Right latissimus dorsi flare curving cleanly into obliques
  ctx.bezierCurveTo(shoulderW * 1.04, -138, waistW * 1.18, -104, waistW * 0.96, -58);
  ctx.lineTo(-waistW * 0.96, -58);
  // Left latissimus dorsi flare
  ctx.bezierCurveTo(-waistW * 1.18, -104, -shoulderW * 1.04, -138, -shoulderW, -174);
  ctx.closePath();

  ctx.fillStyle = torsoGrad;
  ctx.fill();

  // Clip interior for Capcom anime cel-shading planes, pectorals, abs & rim lighting
  ctx.save();
  ctx.clip();

  // Deep Street Fighter right-side core shadow plane
  ctx.fillStyle = mixHex(baseCol, 0.54);
  ctx.beginPath();
  ctx.moveTo(shoulderW * 0.24, -202);
  ctx.bezierCurveTo(shoulderW * 0.42, -148, waistW * 0.28, -102, waistW * 0.18, -54);
  ctx.lineTo(shoulderW * 1.2, -54);
  ctx.lineTo(shoulderW * 1.2, -206);
  ctx.closePath();
  ctx.fill();

  // Lit upper-left chest specular plane
  ctx.fillStyle = mixHex(baseCol, 1.22);
  ctx.globalAlpha = 0.52;
  ctx.beginPath();
  ctx.ellipse(-shoulderW * 0.34, -158, shoulderW * 0.38, 26, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Sculpted pectoral under-shelf shadows (huge 3D volume boost!)
  const pecShade = mixHex(baseCol, 0.62);
  ctx.fillStyle = pecShade;
  [-1, 1].forEach((dir) => {
    ctx.beginPath();
    ctx.moveTo(dir * 4, -138);
    ctx.quadraticCurveTo(dir * shoulderW * 0.36, -120, dir * shoulderW * 0.64, -138);
    ctx.quadraticCurveTo(dir * shoulderW * 0.34, -131, dir * 4, -144);
    ctx.closePath();
    ctx.fill();
  });

  // Sculpted 6-pack abs / serratus rib definition (lean/broad) or heavy barrel chest (titan)
  ctx.strokeStyle = 'rgba(11, 13, 18, 0.46)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  // Collarbones
  ctx.moveTo(-shoulderW * 0.46, -176);
  ctx.quadraticCurveTo(-16, -172, -4, -178);
  ctx.moveTo(shoulderW * 0.46, -176);
  ctx.quadraticCurveTo(16, -172, 4, -178);
  // Pectoral outlines
  ctx.moveTo(-shoulderW * 0.62, -142);
  ctx.quadraticCurveTo(-shoulderW * 0.26, -122, -4, -138);
  ctx.lineTo(-3, -156);
  ctx.moveTo(shoulderW * 0.62, -142);
  ctx.quadraticCurveTo(shoulderW * 0.26, -122, 4, -138);
  ctx.lineTo(3, -156);
  // Center linea alba + ab blocks
  ctx.moveTo(0, -134);
  ctx.lineTo(0, -70);
  if (boss.build !== 'titan') {
    [-114, -95, -78].forEach((ay, idx) => {
      const aw = waistW * (0.44 - idx * 0.04);
      ctx.moveTo(-aw, ay);
      ctx.quadraticCurveTo(-aw * 0.45, ay + 4, -3, ay + 1);
      ctx.moveTo(aw, ay);
      ctx.quadraticCurveTo(aw * 0.45, ay + 4, 3, ay + 1);
    });
  } else {
    // Heavy powerhouse oblique & rib bands
    ctx.moveTo(-waistW * 0.56, -110);
    ctx.quadraticCurveTo(0, -96, waistW * 0.56, -110);
    ctx.moveTo(-waistW * 0.48, -86);
    ctx.quadraticCurveTo(0, -76, waistW * 0.48, -86);
  }
  ctx.stroke();

  // Glistening sweat streaks on chest when damaged (< 65% HP)
  if (hpRatio < 0.65) {
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.52)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.36, -162);
    ctx.lineTo(-shoulderW * 0.32, -142);
    ctx.moveTo(shoulderW * 0.22, -154);
    ctx.lineTo(shoulderW * 0.19, -136);
    ctx.stroke();
  }

  // Sharp Capcom dual-stage rim lights on left and right edges!
  ctx.strokeStyle = lighting.rimLeft;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-shoulderW + 4, -172);
  ctx.bezierCurveTo(-shoulderW * 0.96, -136, -waistW * 1.1, -104, -waistW * 0.9, -64);
  ctx.stroke();

  ctx.strokeStyle = lighting.rimRight;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(shoulderW - 4, -170);
  ctx.bezierCurveTo(shoulderW * 0.96, -138, waistW * 1.08, -104, waistW * 0.92, -68);
  ctx.stroke();

  ctx.restore();

  // Bold exterior comic ink torso silhouette
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6.2;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** Sculpted muscular legs, pleated satin trunks & laced high-top boxing boots for Boss. */
export function drawSculptedBossLegs(
  ctx: CanvasRenderingContext2D,
  boss: Opponent,
  waistW: number,
  lighting: StageLightingPalette,
  bootsBlastedOff: boolean,
) {
  // Muscular thighs/calves + ribbed athletic socks + high-top laced boxing boots
  [-waistW * 0.5, waistW * 0.5].forEach((lx, idx) => {
    const legGrad = ctx.createLinearGradient(lx - 18, -28, lx + 18, 6);
    legGrad.addColorStop(0, mixHex(boss.skinColor, 1.18));
    legGrad.addColorStop(0.55, boss.skinColor);
    legGrad.addColorStop(1, mixHex(boss.skinColor, 0.66));

    // Tapered calf & knee contour
    ctx.fillStyle = legGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(lx - 16, -28);
    ctx.bezierCurveTo(lx - 19, -12, lx - 14, -4, lx - 12, 4);
    ctx.lineTo(lx + 12, 4);
    ctx.bezierCurveTo(lx + 14, -4, lx + 19, -12, lx + 16, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sculpted kneecap shading
    ctx.strokeStyle = mixHex(boss.skinColor, 0.62);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(lx, -18, 7.5, 0.15, Math.PI - 0.15);
    ctx.stroke();

    // Ribbed crew sock with twin stripes
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.roundRect(lx - 15, -7, 30, 13, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = boss.accentColor;
    ctx.fillRect(lx - 13, -3.5, 26, 3);
    ctx.fillRect(lx - 13, 1.5, 26, 2);

    if (!bootsBlastedOff) {
      // Sculpted high-top laced boxing boot with glossy leather toe cap & tread sole
      const bx = lx + (idx === 0 ? -4 : 4);
      const bGrad = ctx.createRadialGradient(bx - 6, 4, 2, bx, 10, 26);
      bGrad.addColorStop(0, mixHex(boss.gloveColor, 1.38));
      bGrad.addColorStop(0.55, boss.gloveColor);
      bGrad.addColorStop(1, mixHex(boss.gloveColor, 0.52));

      ctx.fillStyle = bGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.ellipse(bx, 11, 24, 12.5, idx === 0 ? -0.08 : 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rubber sole rim
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.ellipse(bx, 18.5, 21, 4.2, 0, 0, Math.PI);
      ctx.fill();
      ctx.stroke();

      // Toe specular shine
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      ctx.beginPath();
      ctx.ellipse(bx + (idx === 0 ? -8 : -2), 6, 9, 4, -0.25, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Bare cartoon toes after ULTRA KO boot-blast!
      ctx.fillStyle = boss.skinColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.ellipse(lx, 11, 14, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });

  // Pleated satin boxing shorts with 3D vertical sheen & fold shadows
  const shortsGrad = ctx.createLinearGradient(-waistW, -68, waistW, -16);
  shortsGrad.addColorStop(0, mixHex(boss.suitColor, 1.26));
  shortsGrad.addColorStop(0.38, boss.suitColor);
  shortsGrad.addColorStop(0.75, mixHex(boss.suitColor, 0.66));
  shortsGrad.addColorStop(1, mixHex(boss.suitColor, 0.48));

  ctx.fillStyle = shortsGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.6;
  ctx.beginPath();
  ctx.roundRect(-waistW * 0.96, -68, waistW * 0.9, 54, 11);
  ctx.roundRect(waistW * 0.06, -68, waistW * 0.9, 54, 11);
  ctx.fill();
  ctx.stroke();

  // Satin pleat shadow creases
  ctx.strokeStyle = 'rgba(11, 13, 18, 0.34)';
  ctx.lineWidth = 2.4;
  [-waistW * 0.62, -waistW * 0.3, waistW * 0.3, waistW * 0.62].forEach((px) => {
    ctx.beginPath();
    ctx.moveTo(px, -58);
    ctx.lineTo(px + (px < 0 ? -4 : 4), -22);
    ctx.stroke();
  });

  // Rim highlight on left leg hem
  ctx.strokeStyle = lighting.rimLeft;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-waistW * 0.92, -62);
  ctx.lineTo(-waistW * 0.92, -22);
  ctx.stroke();

  // Metallic trim hem bands
  ctx.fillStyle = boss.trimColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.fillRect(-waistW * 0.92, -24, waistW * 0.82, 9);
  ctx.strokeRect(-waistW * 0.92, -24, waistW * 0.82, 9);
  ctx.fillRect(waistW * 0.1, -24, waistW * 0.82, 9);
  ctx.strokeRect(waistW * 0.1, -24, waistW * 0.82, 9);

  // Satin drawstring bow
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(0, -64);
  ctx.quadraticCurveTo(-12, -52, -7, -45);
  ctx.moveTo(0, -64);
  ctx.quadraticCurveTo(12, -52, 7, -45);
  ctx.stroke();
}

/** Sculpted foreground Hero back-view torso & satin trunks! */
/** Legs, socks and boots for the full front view. Ground sits about 78 units below the shorts. */
export function drawHeroLegs(
  ctx: CanvasRenderingContext2D,
  boxer: BoxerProfile,
  skin: string,
  lighting: StageLightingPalette,
) {
  [-25, 25].forEach((lx, idx) => {
    const dir = idx === 0 ? -1 : 1;
    const g = ctx.createLinearGradient(lx - 18, 0, lx + 18, 0);
    g.addColorStop(0, mixHex(skin, 1.2));
    g.addColorStop(0.5, skin);
    g.addColorStop(1, mixHex(skin, 0.62));
    ctx.fillStyle = g;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(lx - 19, -8);
    ctx.bezierCurveTo(lx - 21, 14, lx - 14, 22, lx - 15 + dir * 2, 32);
    ctx.bezierCurveTo(lx - 19 + dir * 3, 42, lx - 13 + dir * 3, 56, lx - 11 + dir * 3, 62);
    ctx.lineTo(lx + 11 + dir * 3, 62);
    ctx.bezierCurveTo(lx + 13 + dir * 3, 56, lx + 19 + dir * 3, 42, lx + 15 + dir * 2, 32);
    ctx.bezierCurveTo(lx + 14, 22, lx + 21, 14, lx + 19, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Kneecap and calf
    ctx.strokeStyle = 'rgba(11, 13, 18, 0.4)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(lx + dir, 24, 7, 0.2, Math.PI - 0.2);
    ctx.moveTo(lx + dir * 11, 36);
    ctx.quadraticCurveTo(lx + dir * 13, 46, lx + dir * 7, 54);
    ctx.stroke();
    ctx.strokeStyle = idx === 0 ? lighting.rimLeft : lighting.rimRight;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(lx + dir * 16, 0);
    ctx.quadraticCurveTo(lx + dir * 18, 16, lx + dir * 14, 28);
    ctx.stroke();
    // High-top boot
    const bx = lx + dir * 3;
    const bg = ctx.createLinearGradient(bx - 16, 46, bx + 18, 84);
    bg.addColorStop(0, mixHex(boxer.gloveColor, 1.3));
    bg.addColorStop(0.5, boxer.gloveColor);
    bg.addColorStop(1, mixHex(boxer.gloveColor, 0.5));
    ctx.fillStyle = bg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.moveTo(bx - 14, 46);
    ctx.lineTo(bx + 14, 46);
    ctx.lineTo(bx + 14 + (dir > 0 ? 9 : 0), 72);
    ctx.quadraticCurveTo(bx + 16 + (dir > 0 ? 12 : 0), 84, bx + 6, 84);
    ctx.lineTo(bx - 6, 84);
    ctx.quadraticCurveTo(bx - 16 - (dir < 0 ? 12 : 0), 84, bx - 14 - (dir < 0 ? 9 : 0), 72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(bx - 15, 42, 30, 7);
    ctx.strokeRect(bx - 15, 42, 30, 7);
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let l = 0; l < 3; l++) {
      ctx.moveTo(bx - 7, 55 + l * 7);
      ctx.lineTo(bx + 7, 58 + l * 7);
    }
    ctx.stroke();
  });
}

export function drawSculptedHeroTorsoAndShorts(
  ctx: CanvasRenderingContext2D,
  boxer: BoxerProfile,
  torsoColor: string,
  lighting: StageLightingPalette,
  frontPreview: boolean,
  hpRatio: number,
  punchFlexL: number,
  punchFlexR: number,
) {
  // 1. Pleated Satin Boxing Shorts with rich metallic waistband & sheen
  const sGrad = ctx.createLinearGradient(-52, -68, 52, 0);
  sGrad.addColorStop(0, mixHex(boxer.shortsColor, 1.28));
  sGrad.addColorStop(0.4, boxer.shortsColor);
  sGrad.addColorStop(0.8, mixHex(boxer.shortsColor, 0.62));
  sGrad.addColorStop(1, mixHex(boxer.shortsColor, 0.45));

  ctx.fillStyle = sGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.6;
  ctx.beginPath();
  ctx.roundRect(-50, -68, 100, 70, 12);
  ctx.fill();
  ctx.stroke();

  // Waistband with metallic sheen gradient
  const wbGrad = ctx.createLinearGradient(-50, -68, 50, -50);
  wbGrad.addColorStop(0, mixHex(boxer.shortsTrim, 1.3));
  wbGrad.addColorStop(0.5, boxer.shortsTrim);
  wbGrad.addColorStop(1, mixHex(boxer.shortsTrim, 0.72));
  ctx.fillStyle = wbGrad;
  ctx.fillRect(-50, -68, 100, 17);
  ctx.strokeRect(-50, -68, 100, 17);

  // Shorts side/pattern motifs
  ctx.fillStyle = boxer.shortsTrim;
  if (boxer.shortsStyle === 'stripe') {
    ctx.fillRect(-45, -51, 14, 48);
    ctx.fillRect(31, -51, 14, 48);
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

  // Satin pleat folds on shorts
  ctx.strokeStyle = 'rgba(0,0,0,0.34)';
  ctx.lineWidth = 2.4;
  [-24, 0, 24].forEach((px) => {
    ctx.beginPath();
    ctx.moveTo(px, -48);
    ctx.lineTo(px + (px === 0 ? 0 : px < 0 ? -4 : 4), -6);
    ctx.stroke();
  });

  // 2. Sculpted Trapezius Hood connecting back to neck
  const trapGrad = ctx.createLinearGradient(-46, -166, 46, -144);
  trapGrad.addColorStop(0, mixHex(torsoColor, 1.24));
  trapGrad.addColorStop(0.55, torsoColor);
  trapGrad.addColorStop(1, mixHex(torsoColor, 0.68));
  ctx.fillStyle = trapGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-48, -146);
  ctx.quadraticCurveTo(-20, -172, -14, -178);
  ctx.lineTo(14, -178);
  ctx.quadraticCurveTo(20, -172, 48, -146);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 3. Athletic Sculpted Back / Chest Torso (iconic V-taper lats & obliques!)
  const tGrad = ctx.createLinearGradient(-64, -154, 64, -66);
  tGrad.addColorStop(0, mixHex(torsoColor, 1.28));
  tGrad.addColorStop(0.4, torsoColor);
  tGrad.addColorStop(0.75, mixHex(torsoColor, 0.72));
  tGrad.addColorStop(1, mixHex(torsoColor, 0.56));

  ctx.beginPath();
  ctx.moveTo(-64, -146);
  ctx.bezierCurveTo(-40, -168, 40, -168, 64, -146);
  // Flared right lat curving down into oblique/waist
  ctx.bezierCurveTo(68, -116, 52, -92, 44, -64);
  ctx.lineTo(-44, -64);
  // Flared left lat curving down into oblique/waist
  ctx.bezierCurveTo(-52, -92, -68, -116, -64, -146);
  ctx.closePath();
  ctx.fillStyle = tGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Hard anime shadow flank on right side of back
  ctx.fillStyle = mixHex(torsoColor, 0.62);
  ctx.beginPath();
  ctx.moveTo(16, -168);
  ctx.bezierCurveTo(28, -124, 18, -94, 12, -60);
  ctx.lineTo(74, -60);
  ctx.lineTo(74, -168);
  ctx.closePath();
  ctx.fill();

  if (!frontPreview) {
    // Deep central spinal furrow shadow trough
    ctx.fillStyle = 'rgba(11, 13, 18, 0.22)';
    ctx.beginPath();
    ctx.moveTo(-4, -156);
    ctx.lineTo(4, -156);
    ctx.lineTo(6, -68);
    ctx.lineTo(-6, -68);
    ctx.closePath();
    ctx.fill();

    // Dynamic sculpted shoulder blades (scapulae) that shift as you punch!
    const lShift = -punchFlexL * 6;
    const rShift = punchFlexR * 6;
    ctx.fillStyle = mixHex(torsoColor, 1.18);
    ctx.beginPath();
    ctx.ellipse(-25 + lShift, -126, 17, 22, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = mixHex(torsoColor, 0.84);
    ctx.beginPath();
    ctx.ellipse(25 + rShift, -126, 17, 22, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Crisp Capcom anime back anatomy ink lines (spine, scapulae, rear traps, lat wings, lower-back erectors)
    ctx.strokeStyle = 'rgba(11, 13, 18, 0.44)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    // Spinal column groove
    ctx.moveTo(0, -154);
    ctx.lineTo(0, -72);
    // Trapezius diamond
    ctx.moveTo(-26, -152);
    ctx.quadraticCurveTo(0, -134, 26, -152);
    // Left & right scapulae curves
    ctx.moveTo(-44 + lShift, -138);
    ctx.quadraticCurveTo(-18 + lShift, -118, -28 + lShift, -98);
    ctx.moveTo(44 + rShift, -138);
    ctx.quadraticCurveTo(18 + rShift, -118, 28 + rShift, -98);
    // Lower back erector dimples
    ctx.moveTo(-16, -78);
    ctx.quadraticCurveTo(-12, -70, -8, -74);
    ctx.moveTo(16, -78);
    ctx.quadraticCurveTo(12, -70, 8, -74);
    ctx.stroke();

    // Sweat sheen highlights on Hero back when fighting hard (< 70% HP)
    if (hpRatio < 0.7) {
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.beginPath();
      ctx.ellipse(-28, -136, 7, 14, -0.3, 0, Math.PI * 2);
      ctx.ellipse(-18, -104, 4, 8, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Front preview chest pecs & abs
    ctx.strokeStyle = 'rgba(11, 13, 18, 0.44)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-36, -124);
    ctx.quadraticCurveTo(-16, -112, -3, -124);
    ctx.moveTo(36, -124);
    ctx.quadraticCurveTo(16, -112, 3, -124);
    ctx.moveTo(0, -120);
    ctx.lineTo(0, -72);
    ctx.moveTo(-18, -102);
    ctx.lineTo(18, -102);
    ctx.moveTo(-16, -86);
    ctx.lineTo(16, -86);
    ctx.stroke();
  }

  // Intense Street Fighter overhead + left/right stage rim light tracing Hero's shoulders & lats!
  ctx.strokeStyle = lighting.rimLeft;
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-60, -144);
  ctx.bezierCurveTo(-36, -164, -10, -164, 4, -162);
  ctx.moveTo(-60, -142);
  ctx.bezierCurveTo(-63, -116, -48, -94, -42, -68);
  ctx.stroke();

  ctx.strokeStyle = lighting.rimRight;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(58, -144);
  ctx.bezierCurveTo(62, -118, 48, -94, 42, -70);
  ctx.stroke();

  ctx.restore();

  // Crisp exterior ink silhouette
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.6;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** Sculpted 3D-shaded Street Fighter head base with cheekbones, jaw shading, neck tendons & battle bruises! */
export function drawSculptedBossHeadBase(
  ctx: CanvasRenderingContext2D,
  boss: Opponent,
  headShape: string,
  lighting: StageLightingPalette,
  hpRatio: number,
  isHurtOrStunned: boolean,
) {
  // Muscular neck with sternocleidomastoid tendons & cast chin shadow
  const neckGrad = ctx.createLinearGradient(-24, 8, 24, 42);
  neckGrad.addColorStop(0, mixHex(boss.skinColor, 1.05));
  neckGrad.addColorStop(0.55, mixHex(boss.skinColor, 0.86));
  neckGrad.addColorStop(1, mixHex(boss.skinColor, 0.62));
  ctx.fillStyle = neckGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-22, 10);
  ctx.lineTo(22, 10);
  ctx.lineTo(26, 44);
  ctx.lineTo(-26, 44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cast shadow beneath jaw on neck + neck V-tendons
  ctx.fillStyle = 'rgba(11, 13, 18, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 18, 22, 11, 0, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = 'rgba(11, 13, 18, 0.32)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-14, 18);
  ctx.lineTo(-5, 42);
  ctx.moveTo(14, 18);
  ctx.lineTo(5, 42);
  ctx.stroke();

  // Sculpted ears with inner helix shading
  [-47, 47].forEach((ex, ei) => {
    const eGrad = ctx.createRadialGradient(ex, -10, 2, ex, -8, 16);
    eGrad.addColorStop(0, mixHex(boss.skinColor, 1.15));
    eGrad.addColorStop(1, mixHex(boss.skinColor, 0.72));
    ctx.fillStyle = eGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(ex, -8, 13, 17, ei === 0 ? -0.18 : 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = mixHex(boss.skinColor, 0.56);
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(ex + (ei === 0 ? 3 : -3), -8, 6.5, ei === 0 ? -0.8 : Math.PI - 0.8, ei === 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  });

  // Sculpted cranial & jaw head silhouette
  const faceGrad = ctx.createRadialGradient(-18, -32, 6, 4, -8, 66);
  faceGrad.addColorStop(0, mixHex(boss.skinColor, 1.24));
  faceGrad.addColorStop(0.52, boss.skinColor);
  faceGrad.addColorStop(0.84, mixHex(boss.skinColor, 0.76));
  faceGrad.addColorStop(1, mixHex(boss.skinColor, 0.6));

  ctx.beginPath();
  if (headShape === 'square') {
    ctx.moveTo(-46, -46);
    ctx.quadraticCurveTo(0, -60, 46, -46);
    ctx.lineTo(48, 8);
    ctx.quadraticCurveTo(46, 30, 24, 34);
    ctx.lineTo(-24, 34);
    ctx.quadraticCurveTo(-46, 30, -48, 8);
    ctx.closePath();
  } else if (headShape === 'jaw') {
    ctx.moveTo(-40, -52);
    ctx.quadraticCurveTo(0, -62, 40, -52);
    ctx.lineTo(46, -6);
    ctx.lineTo(52, 12);
    ctx.lineTo(26, 34);
    ctx.lineTo(-26, 34);
    ctx.lineTo(-52, 12);
    ctx.lineTo(-46, -6);
    ctx.closePath();
  } else if (headShape === 'round') {
    ctx.ellipse(0, -13, 47, 46, 0, 0, Math.PI * 2);
  } else if (headShape === 'tall') {
    ctx.roundRect(-38, -64, 76, 98, 28);
  } else if (headShape === 'alien_wide') {
    ctx.moveTo(-54, -40);
    ctx.quadraticCurveTo(0, -72, 54, -40);
    ctx.lineTo(38, 22);
    ctx.quadraticCurveTo(0, 38, -38, 22);
    ctx.closePath();
  } else {
    // Classic Street Fighter chiseled boxer jaw silhouette!
    ctx.moveTo(-44, -44);
    ctx.bezierCurveTo(-44, -64, 44, -64, 44, -44);
    ctx.bezierCurveTo(47, -14, 45, 8, 34, 22);
    ctx.quadraticCurveTo(16, 36, 0, 36);
    ctx.quadraticCurveTo(-16, 36, -34, 22);
    ctx.bezierCurveTo(-45, 8, -47, -14, -44, -44);
    ctx.closePath();
  }

  ctx.fillStyle = faceGrad;
  ctx.fill();

  // Clip interior facial planes: brow-ridge shadow, right cheek core shadow, cheekbone highlights, rim light & battle bruises!
  ctx.save();
  ctx.clip();

  // Right-side anime face core shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.19)';
  ctx.beginPath();
  ctx.moveTo(18, -66);
  ctx.quadraticCurveTo(32, -10, 12, 42);
  ctx.lineTo(62, 42);
  ctx.lineTo(62, -66);
  ctx.closePath();
  ctx.fill();

  // Dramatic brow-ridge cast shadow across upper eyes
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.fillRect(-52, -28, 104, 11);

  // Cheekbone specular planes + nose bridge glow
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.ellipse(-24, -1, 12, 6, -0.2, 0, Math.PI * 2);
  ctx.ellipse(-12, -40, 16, 8, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Stage rim light along left temple/jaw
  ctx.strokeStyle = lighting.rimLeft;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-42, -42);
  ctx.quadraticCurveTo(-46, -6, -32, 22);
  ctx.stroke();

  // Chin cleft & jaw contour shade
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 26, 26, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Progressive LIVE BATTLE DAMAGE as boss HP drops!
  if (hpRatio < 0.55) {
    // Rosy heat flush & cheek scuff marks
    ctx.fillStyle = isHurtOrStunned ? 'rgba(220, 38, 38, 0.42)' : 'rgba(239, 68, 68, 0.26)';
    ctx.beginPath();
    ctx.ellipse(-28, 2, 12, 7, -0.15, 0, Math.PI * 2);
    ctx.ellipse(28, 2, 12, 7, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Comic battle scuff hatch lines on cheek
    ctx.strokeStyle = 'rgba(127, 29, 29, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-34, -2);
    ctx.lineTo(-22, 2);
    ctx.moveTo(-32, 3);
    ctx.lineTo(-20, 6);
    ctx.stroke();
  }
  if (hpRatio < 0.28) {
    // Deep comic purple shiner / swollen brow bruise + cross band-aid!
    ctx.fillStyle = 'rgba(88, 28, 135, 0.42)';
    ctx.beginPath();
    ctx.ellipse(22, -8, 15, 10, 0.18, 0, Math.PI * 2);
    ctx.fill();

    // Slanted bruised brow band-aid on temple
    ctx.save();
    ctx.translate(-26, -36);
    ctx.rotate(-0.35);
    ctx.fillStyle = '#FEF3C7';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.fillRect(-10, -4, 20, 8);
    ctx.strokeRect(-10, -4, 20, 8);
    ctx.restore();
  }

  ctx.restore();

  // Bold exterior head ink outline
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.6;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** Draws a Capcom Street Fighter expressive eye with upper-lid shadow, colored iris & dual catchlights. */
export function drawAnimeEye(
  ctx: CanvasRenderingContext2D,
  ex: number,
  ey: number,
  sideIndex: number,
  eyeW: number,
  eyeH: number,
  scleraColor: string,
  irisColor: string,
  pupilShiftX: number,
  wideShock: boolean,
  narrowSlit: boolean,
) {
  ctx.save();
  ctx.translate(ex, ey);
  const tilt = narrowSlit ? (sideIndex === 0 ? 0.22 : -0.22) : 0;
  ctx.rotate(tilt);

  // Sclera
  ctx.fillStyle = scleraColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, eyeW, eyeH, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Upper eyelid cast shadow over top of eyeball (huge instant realism/anime depth!)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.fillRect(-eyeW - 2, -eyeH - 2, eyeW * 2 + 4, eyeH * 0.62);

  // Colored iris ring + sharp pupil
  const irisR = wideShock ? (sideIndex === 0 ? 4.8 : 5.8) : 5.6;
  ctx.fillStyle = irisColor;
  ctx.beginPath();
  ctx.arc(pupilShiftX, 0.5, irisR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(pupilShiftX, 0.5, irisR * 0.56, 0, Math.PI * 2);
  ctx.fill();

  // Dual anime white catchlights
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(pupilShiftX - irisR * 0.34, -irisR * 0.34, 2.2, 0, Math.PI * 2);
  ctx.arc(pupilShiftX + irisR * 0.28, irisR * 0.28, 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Heavy upper lash line + crisp eye outline
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, eyeW, eyeH, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, eyeW, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();

  ctx.restore();
}
