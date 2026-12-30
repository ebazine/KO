import {castBoss, castHero} from './castings';
import {COACH_PORTRAIT_URL} from './coach';
import type {CornerBreakRenderState} from './renderer';
import {
  TEXT_FONT,
  clamp01,
  drawBeams,
  drawCornerVignette,
  drawCrowd,
  drawVenue,
  easeOut,
  fitFont,
  hash,
  printType,
} from './stagecraft';
import type {BoxerProfile, CircuitMeta, Opponent} from './types';

/** Sixty seconds on the stool, shortened to five: water, breath, and one thing to fix. */

let coachImage: HTMLImageElement | null = null;

function getCoach(): HTMLImageElement | null {
  if (!coachImage) {
    coachImage = new Image();
    coachImage.src = COACH_PORTRAIT_URL;
  }
  return coachImage.complete && coachImage.naturalWidth > 0 ? coachImage : null;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else {
      line = next;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  else if (lines.length === maxLines) lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.,]$/, '')}…`;
  return lines;
}

export function drawCornerBreakFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  circuit: CircuitMeta,
  boss: Opponent,
  boxer: BoxerProfile,
  state: CornerBreakRenderState,
) {
  const t = state.time;
  const wide = w > h * 1.25;
  const inP = easeOut(state.elapsed / 0.45);
  ctx.save();
  drawVenue(ctx, w, h, circuit, {dim: 0.66, zoom: 1.35, focusY: 0.35});
  drawBeams(ctx, w, h, t, ['#FFFFFF', '#FFE2A8'], {count: 4, strength: 0.15});

  // Across the ring: how the other man looks
  const rope = h * (wide ? 0.52 : 0.4);
  drawCrowd(ctx, w, rope - 40, t, {energy: 0.3, rows: 3, phones: circuit.stageNumber >= 3, size: 0.8});
  const far = Math.min((h * 0.34) / 290, 0.55);
  castBoss(ctx, w * (wide ? 0.7 : 0.82), rope + 26, far, boss, circuit, state.bossHpPct < 0.45 ? 'BEATEN' : 'FACEOFF', {
    time: t,
    hp: state.bossHpPct,
    exposure: 0.55,
    layer: 'loser',
    rig: {rim: 1.6},
  });
  const floor = ctx.createLinearGradient(0, rope, 0, h);
  floor.addColorStop(0, '#22335E');
  floor.addColorStop(1, '#0B1122');
  ctx.globalCompositeOperation = 'destination-over';
  ctx.globalCompositeOperation = 'source-over';
  [0, 1, 2].forEach((i) => {
    const y = rope - 62 + i * 30;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(-10, y + 12);
    ctx.quadraticCurveTo(w * 0.5, y - 6, w + 10, y + 4);
    ctx.stroke();
    ctx.strokeStyle = i === 1 ? '#EDE7DA' : circuit.ropeColor;
    ctx.lineWidth = 7;
    ctx.stroke();
  });
  ctx.fillStyle = floor;
  ctx.fillRect(0, rope + 26, w, h);

  // The player, close, breathing hard
  const heroX = w * (wide ? 0.3 : 0.4);
  const near = Math.min((h * (wide ? 0.78 : 0.62)) / 240, (w * 0.62) / 190);
  const breath = Math.sin(t * 4.4) * 4 * (1 - state.elapsed / state.duration * 0.5);
  castHero(ctx, heroX, h * (wide ? 1.12 : 1.0) + (1 - inP) * 60 + breath, near, boxer, circuit, 'FACEOFF', {
    time: t,
    hp: state.heroHpPct,
    layer: 'winner',
    rig: {rimLeft: 'rgba(255, 210, 140, 0.95)', rimRight: 'rgba(140, 185, 255, 0.85)', rim: 3},
  });

  // Cutman's bottle comes in from the right and pours
  const headX = heroX;
  const headY = h * (wide ? 1.12 : 1.0) - (84 + 200) * near + breath;
  const pour = clamp01((state.elapsed - 0.5) / 0.3) * clamp01((state.duration - 0.9 - state.elapsed) / 0.3);
  const bx = headX + (70 + (1 - pour) * 190) * near;
  const by = headY - (58 + (1 - pour) * 20) * near;
  ctx.save();
  ctx.translate(bx, by);
  ctx.scale(near, near);
  ctx.strokeStyle = '#0B0D12';
  ctx.lineCap = 'round';
  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.moveTo(26, 6);
  // The arm runs all the way off the edge of the frame
  const reach = (w - bx) / near + 60;
  ctx.lineTo(reach, 6 + reach * 0.26);
  ctx.stroke();
  ctx.strokeStyle = '#E9E2D0';
  ctx.lineWidth = 24;
  ctx.stroke();
  ctx.fillStyle = '#F1C19C';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#0B0D12';
  ctx.beginPath();
  ctx.arc(20, 4, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.rotate(-2.05);
  ctx.fillStyle = '#3E8BFF';
  ctx.beginPath();
  ctx.roundRect(-13, -14, 26, 52, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.fillRect(-7, -6, 5, 34);
  ctx.fillStyle = '#F3EAD6';
  ctx.beginPath();
  ctx.roundRect(-8, 36, 16, 12, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  if (pour > 0.6) {
    ctx.fillStyle = 'rgba(190, 226, 255, 0.92)';
    for (let i = 0; i < 26; i++) {
      const p = (t * 1.9 + hash(i)) % 1;
      const spread = (hash(i + 30) - 0.5) * 86 * near * (0.25 + p);
      const x = headX + 18 * near * (1 - p) + spread;
      const y = headY - 46 * near + p * p * 150 * near;
      ctx.beginPath();
      ctx.ellipse(x, y, 2.3 * near, (4 + p * 5) * near, spread * 0.004, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawCornerVignette(ctx, w, h, 0.55);

  // Round result, top
  const won = state.lastCard.hero > state.lastCard.boss;
  const even = state.lastCard.hero === state.lastCard.boss;
  const head = even ? 'Even round' : won ? 'Your round' : 'His round';
  ctx.save();
  ctx.globalAlpha = inP;
  const top = h * (wide ? 0.15 : 0.115);
  printType(ctx, head.toUpperCase(), 16, top, w * 0.6, Math.min(58, h * 0.12), '#F3EAD6', even ? '#B4730C' : won ? '#D7263D' : '#2F6FE4', 'left');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#F3EAD6';
  ctx.font = `700 14px ${TEXT_FONT}`;
  ctx.fillText(`Round ${state.completedRound}: ${state.lastCard.hero}–${state.lastCard.boss} on the card`, 17, top + 24);
  ctx.restore();

  // Coach
  const cw = Math.min(w - 20, 560);
  const ch = wide ? 100 : 104;
  const cx = wide ? w - cw - 14 : (w - cw) / 2;
  const cy = h - ch - 62 + (1 - inP) * 120;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.fillRect(cx + 5, cy + 6, cw, ch);
  ctx.fillStyle = '#F3EAD6';
  ctx.fillRect(cx, cy, cw, ch);
  const img = getCoach();
  if (img) ctx.drawImage(img, img.naturalWidth * 0.16, img.naturalHeight * 0.02, img.naturalWidth * 0.7, img.naturalHeight * 0.7, cx + 7, cy + 7, ch - 14, ch - 14);
  const tx = cx + ch + 6;
  const tw = cw - ch - 18;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#14192B';
  let size = 16;
  let lines: string[] = [];
  do {
    ctx.font = `600 ${size}px ${TEXT_FONT}`;
    lines = wrap(ctx, state.advice, tw, 5);
    size -= 1;
  } while (size > 11 && lines.length * (size + 5) > ch - 20);
  const lh = size + 5.5;
  const y0 = cy + ch / 2 - (lines.length * lh) / 2 + size;
  lines.forEach((line, i) => ctx.fillText(line, tx, y0 + i * lh));

  // Recovery
  const by0 = h - 46;
  const bw = Math.max(90, Math.min(200, w * 0.27));
  ([
    ['Health', state.heroHpPct, '#E5303F'],
    ['Wind', state.heroStaminaPct, '#FFD37A'],
  ] as const).forEach(([label, value, color], i) => {
    const y = by0 + i * 19;
    ctx.fillStyle = '#F3EAD6';
    ctx.font = `700 12px ${TEXT_FONT}`;
    ctx.fillText(label, 14, y + 9);
    ctx.fillStyle = '#060A15';
    ctx.fillRect(60, y, bw, 10);
    ctx.fillStyle = color;
    ctx.fillRect(60, y, bw * clamp01(value), 10);
  });
  fitFont(ctx, '0', 20, 10);
  ctx.restore();
}
