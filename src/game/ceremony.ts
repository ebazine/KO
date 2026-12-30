import {castBoss, castHero} from './castings';
import {drawChampionshipBelt, drawInRingReferee, type CeremonyState, type RenderState} from './renderer';
import {
  TEXT_FONT,
  clamp01,
  drawBeams,
  drawConfetti,
  drawCornerVignette,
  drawCrowd,
  drawFirework,
  drawFlashes,
  drawFountain,
  drawRingFloor,
  drawSmoke,
  drawVenue,
  easeInOut,
  easeOut,
  fitFont,
  hash,
  printType,
  slam,
  withAlpha,
} from './stagecraft';
import {drawLit} from './lighting';
import type {BoxerProfile, CircuitMeta, Opponent} from './types';

/**
 * After the bell: scorecards if the bout went the distance, then the raised hand.
 * The party grows with the venue. A basement win gets a few scraps of paper and the
 * neighbours; the World Finals get fireworks.
 */

export const JUDGES_SEC = 6.2;
export const CARD_TIMES = [0.9, 2.2, 3.5];
export const VERDICT_AT = 4.8;

const PAPER = '#F3EAD6';
const NAVY = '#14192B';
const RED = '#D7263D';
const BLUE = '#2F6FE4';
const GOLD = '#F2B83B';

export function drawCeremonyFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  circuit: CircuitMeta,
  boss: Opponent,
  boxer: BoxerProfile,
  state: CeremonyState,
) {
  ctx.save();
  if (state.isDecision && state.elapsed < JUDGES_SEC) {
    drawJudges(ctx, w, h, circuit, state);
  } else {
    const local = state.isDecision ? state.elapsed - JUDGES_SEC : state.elapsed;
    if (state.victory) drawCelebration(ctx, w, h, circuit, boss, boxer, state, local);
    else drawDefeat(ctx, w, h, circuit, boss, boxer, state, local);
    const open = clamp01(1 - local / 0.3);
    if (open > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${open * (state.reducedMotion ? 0.25 : 0.9)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ judges */

function drawJudges(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  circuit: CircuitMeta,
  state: CeremonyState,
) {
  const t = state.time;
  const e = state.elapsed;
  const tall = h > w * 1.05;
  drawVenue(ctx, w, h, circuit, {dim: 0.8, zoom: 1.2, focusY: 0.3});
  drawBeams(ctx, w, h, t, ['#FFFFFF', '#FFE2A8'], {count: 3, strength: 0.22, reach: 0.8});
  drawCrowd(ctx, w, h * (tall ? 0.36 : 0.36), t, {energy: 0.12, rows: 3, phones: true, size: tall ? 0.8 : 1});

  // Ringside table, seen from the judge's chair
  const top = h * (tall ? 0.47 : 0.5);
  const table = ctx.createLinearGradient(0, top, 0, h);
  table.addColorStop(0, '#3A2416');
  table.addColorStop(0.12, '#6A4226');
  table.addColorStop(1, '#21130B');
  ctx.fillStyle = table;
  ctx.fillRect(0, top, w, h - top);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = top + (h - top) * Math.pow((i + 1) / 9, 1.6);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(w * 0.5, y + Math.sin(i * 3) * 7, w, y + 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 233, 190, 0.35)';
  ctx.fillRect(0, top, w, 2);

  drawCornerVignette(ctx, w, h, 0.6);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  printType(ctx, 'TO THE SCORECARDS', w * 0.5, h * (tall ? 0.13 : 0.17), w * 0.9, Math.min(76, h * 0.13), PAPER, RED);

  const cards = state.judgeTotals.slice(0, 3);
  const gap = tall ? 10 : 26;
  const cw = Math.min(tall ? 150 : 200, (w - 28 - gap * 2) / 3);
  const rounds = state.judgeCards.slice(0, tall ? 6 : 5);
  const ch = Math.min(h * 0.56, 112 + rounds.length * 24 + 84);
  const row = h * (tall ? 0.6 : 0.62);
  const heroShort = state.heroName.split(' ')[0];
  const bossShort = state.opponentName.split(' ').slice(-1)[0];

  cards.forEach((card, i) => {
    const at = CARD_TIMES[i];
    const deal = easeOut((e - 0.12 - i * 0.12) / 0.4);
    const flip = clamp01((e - at) / 0.32);
    const x = w * 0.5 + (i - 1) * (cw + gap);
    const y = row + (1 - deal) * h * 0.6 - Math.sin(flip * Math.PI) * 26;
    const shown = flip >= 0.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((i - 1) * 0.035 + (1 - deal) * 0.4);
    ctx.scale(Math.max(0.04, Math.abs(Math.cos(flip * Math.PI))), 1);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fillRect(-cw / 2 + 5, -ch / 2 + 9, cw, ch);
    ctx.fillStyle = shown ? PAPER : '#1C2745';
    ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
    if (!shown) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2;
      ctx.strokeRect(-cw / 2 + 7, -ch / 2 + 7, cw - 14, ch - 14);
      ctx.fillStyle = GOLD;
      fitFont(ctx, card.judge, cw - 34, 30, 800);
      ctx.fillText(card.judge, 0, 4);
      ctx.font = `600 12px ${TEXT_FONT}`;
      ctx.fillStyle = 'rgba(243, 234, 214, 0.75)';
      ctx.fillText('Judge', 0, 24);
    } else {
      const heroAhead = card.hero > card.boss;
      const even = card.hero === card.boss;
      let yy = -ch / 2 + 26;
      ctx.fillStyle = NAVY;
      fitFont(ctx, `Judge ${card.judge}`, cw - 22, 21, 800);
      ctx.fillText(`Judge ${card.judge}`, 0, yy);
      yy += 9;
      ctx.fillRect(-cw / 2 + 10, yy, cw - 20, 1.6);
      yy += 19;
      ctx.font = `700 11px ${TEXT_FONT}`;
      ctx.fillStyle = '#A51C31';
      ctx.fillText(heroShort, -cw * 0.24, yy, cw * 0.44);
      ctx.fillStyle = '#1D47A8';
      ctx.fillText(bossShort, cw * 0.24, yy, cw * 0.44);
      yy += 6;
      rounds.forEach((r) => {
        yy += 22;
        ctx.fillStyle = 'rgba(20, 25, 43, 0.16)';
        ctx.fillRect(-cw / 2 + 10, yy + 6, cw - 20, 1);
        ctx.font = `600 10px ${TEXT_FONT}`;
        ctx.fillStyle = '#8A8674';
        ctx.fillText(String(r.round), 0, yy);
        ctx.font = `600 17px ${TEXT_FONT}`;
        ctx.fillStyle = NAVY;
        ctx.fillText(String(r.hero), -cw * 0.24, yy);
        ctx.fillText(String(r.boss), cw * 0.24, yy);
      });
      const ty = ch / 2 - 20;
      const size = Math.min(48, cw * 0.36);
      ctx.fillStyle = NAVY;
      ctx.fillRect(-cw / 2 + 10, ty - size * 0.92 - 8, cw - 20, 1.6);
      fitFont(ctx, '100', cw * 0.42, size);
      ctx.fillStyle = heroAhead || even ? '#A51C31' : '#7C8194';
      ctx.fillText(String(card.hero), -cw * 0.24, ty);
      ctx.fillStyle = !heroAhead || even ? '#1D47A8' : '#7C8194';
      ctx.fillText(String(card.boss), cw * 0.24, ty);
      // Pen ring around the winner, drawn after the card lands
      const pen = easeInOut((e - at - 0.3) / 0.45);
      if (pen > 0 && !even) {
        ctx.strokeStyle = heroAhead ? RED : BLUE;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.ellipse((heroAhead ? -1 : 1) * cw * 0.24, ty - size * 0.35, cw * 0.22, size * 0.62, -0.12, -2, -2 + Math.PI * 2.1 * pen);
        ctx.stroke();
      }
    }
    ctx.restore();
  });

  if (e >= VERDICT_AT) {
    const p = slam((e - VERDICT_AT) / 0.3);
    const label =
      state.decisionType === 'DRAW' ? 'A DRAW' : `${state.decisionType ?? 'UNANIMOUS'} DECISION`;
    ctx.save();
    ctx.fillStyle = `rgba(4, 6, 14, ${0.55 * clamp01(p)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(1.7 - p * 0.7, 1.7 - p * 0.7);
    ctx.fillStyle = state.victory ? '#A51C31' : '#1C3F96';
    const bh = Math.min(120, h * 0.2);
    ctx.beginPath();
    ctx.moveTo(-w, -bh / 2 + 10);
    ctx.lineTo(w, -bh / 2 - 10);
    ctx.lineTo(w, bh / 2 - 10);
    ctx.lineTo(-w, bh / 2 + 10);
    ctx.closePath();
    ctx.fill();
    printType(ctx, label, 0, bh * 0.2, w * 0.9, bh * 0.72, PAPER, NAVY);
    ctx.restore();
  }
}

/* ------------------------------------------------------------- celebration */

function venuePalette(circuit: CircuitMeta, champion: boolean, boxer: BoxerProfile): string[] {
  if (champion) return ['#F2B83B', '#FFE9A8', '#FFFFFF', '#D7263D', '#F2B83B'];
  return [boxer.gloveColor, boxer.shortsTrim, '#FFFFFF', circuit.accentColor, '#F2B83B'];
}

/** Hand-painted signs held up behind the ropes. */
function drawBanners(ctx: CanvasRenderingContext2D, w: number, y: number, t: number, name: string, n: number) {
  const first = name.split(' ')[0].toUpperCase();
  const signs = [first, 'CHAMP!', `GO ${first}`, 'K.O.'];
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n) + (hash(i) - 0.5) * 20;
    const sw = Math.min(104, (w / n) * 0.8);
    const sh = sw * 0.4;
    ctx.save();
    ctx.translate(x, y - Math.abs(Math.sin(t * 3 + i * 1.7)) * 9);
    ctx.rotate(Math.sin(t * 2.1 + i) * 0.07);
    ctx.fillStyle = '#0B0F1D';
    ctx.fillRect(-2, 0, 4, 40);
    ctx.fillStyle = i % 2 ? '#E4DCCB' : PAPER;
    ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
    ctx.fillStyle = i % 2 ? '#1D47A8' : '#A51C31';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitFont(ctx, signs[i % signs.length], sw * 0.84, sh * 0.78);
    ctx.fillText(signs[i % signs.length], 0, 1);
    ctx.restore();
  }
}

function drawStool(ctx: CanvasRenderingContext2D, x: number, ground: number, height: number, width: number) {
  ctx.strokeStyle = '#0B0D12';
  ctx.lineWidth = 3;
  ctx.fillStyle = '#7A4A26';
  [-0.38, 0.3].forEach((o) => {
    ctx.fillRect(x + width * o, ground - height, width * 0.1, height);
    ctx.strokeRect(x + width * o, ground - height, width * 0.1, height);
  });
  ctx.fillStyle = '#C23A34';
  ctx.beginPath();
  ctx.roundRect(x - width / 2, ground - height - 5, width, 11, 5);
  ctx.fill();
  ctx.stroke();
}

function refState(t: number, pose: RenderState['refPose'], raise: number): RenderState {
  return {
    time: t,
    refPose: pose,
    raise,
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
    speedLineColor: '#FFFFFF',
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

function headline(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  local: number,
  top: string,
  name: string,
  detail: string,
  second: string,
  tall: boolean,
) {
  const p = slam((local - 0.5) / 0.34);
  if (p > 0) {
    ctx.save();
    ctx.globalAlpha = clamp01(p * 1.4);
    ctx.translate(w * (tall ? 0.5 : 0.25), h * (tall ? 0.165 : 0.3));
    ctx.rotate(-0.028);
    ctx.scale(1.8 - p * 0.8, 1.8 - p * 0.8);
    const size = printType(ctx, name.toUpperCase(), 0, 0, w * (tall ? 0.93 : 0.45), tall ? w * 0.27 : h * 0.3, PAPER, second);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = GOLD;
    fitFont(ctx, top, w * (tall ? 0.86 : 0.42), Math.min(size * 0.52, 44), 800);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(11, 15, 29, 0.9)';
    ctx.strokeText(top, 0, -size * 0.92);
    ctx.fillText(top, 0, -size * 0.92);
    ctx.restore();
  }
  const q = easeOut((local - 0.95) / 0.35);
  if (q > 0) {
    ctx.save();
    ctx.globalAlpha = q;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const size = Math.min(22, w * 0.052);
    ctx.font = `700 ${size}px ${TEXT_FONT}`;
    const width = Math.min(w - 24, ctx.measureText(detail).width + 34);
    const y = h * (tall ? 0.205 : 0.39);
    const cx = w * (tall ? 0.5 : 0.25);
    ctx.fillStyle = 'rgba(8, 12, 26, 0.86)';
    ctx.fillRect(cx - (width / 2) * q, y - size * 0.95, width * q, size * 1.9);
    ctx.fillStyle = PAPER;
    ctx.fillText(detail, cx, y + 1, width - 20);
    ctx.restore();
  }
}

function describeFinish(state: CeremonyState): string {
  if (state.isDecision) {
    const type = (state.decisionType ?? 'UNANIMOUS').toLowerCase();
    return type === 'draw' ? 'Even on the cards' : `By ${type} decision`;
  }
  if (state.method === 'DQ') return 'By disqualification';
  const round = state.round ? ` in round ${state.round}` : '';
  if (state.method === 'ULTRA KO') return `By ultra knockout${round}`;
  if (state.method === 'TKO') return `By technical knockout${round}`;
  return `By knockout${round}`;
}

function drawCelebration(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  circuit: CircuitMeta,
  boss: Opponent,
  boxer: BoxerProfile,
  state: CeremonyState,
  local: number,
) {
  const t = state.time;
  const tall = h > w * 1.05;
  const stage = circuit.stageNumber;
  const champ = state.isChampionship;
  const palette = venuePalette(circuit, champ, boxer);
  const raise = easeOut((local - 0.32) / 0.5);
  const party = clamp01((local - 0.6) / 0.3);
  const floor = h * (tall ? 0.7 : 0.72);
  const paper = Math.round((tall ? 0.75 : 1.1) * (26 + stage * 16 + (champ ? 70 : 0)));

  drawVenue(ctx, w, h, circuit, {
    dim: 0.42 - party * 0.14,
    zoom: 1.12 + local * 0.01,
    focusY: 0.3,
    tint: champ ? 'rgba(242, 184, 59, 0.3)' : withAlpha(circuit.accentColor, 0.14),
  });

  if (stage >= 6 || (champ && stage >= 4)) {
    for (let i = 0; i < 9; i++) {
      const at = 0.8 + i * 0.52;
      drawFirework(ctx, w * (0.12 + hash(i) * 0.76), h * (0.09 + hash(i + 4) * 0.27), Math.min(w, h) * (0.2 + hash(i + 2) * 0.12), local - at, palette[i % palette.length]);
    }
  }
  drawBeams(ctx, w, h, t * 1.5, champ ? ['#FFD978', '#FFFFFF', '#FFB13D'] : ['#FFFFFF', palette[0], '#FFE2A8'], {
    count: tall ? 5 : 10,
    strength: 0.16 + party * 0.18,
  });
  drawCrowd(ctx, w, floor - h * (tall ? 0.14 : 0.2), t * 1.25, {
    energy: 0.3 + party * 0.7,
    rows: 3,
    phones: stage >= 3,
    size: tall ? 0.95 : 1.25,
  });
  if (party > 0) drawBanners(ctx, w, floor - h * (tall ? 0.175 : 0.24) + (1 - party) * 60, t, state.heroName, tall ? 3 : 6);
  drawFlashes(ctx, w, h * 0.22, floor - h * 0.1, t, 1 + stage * 0.35);
  drawRingFloor(ctx, w, h, floor, circuit, {
    glow: champ ? '#FFCB55' : '#FFE9B8',
    glowStrength: 0.3 + party * 0.35,
  });
  drawConfetti(ctx, w, h, local - 0.62, palette, paper, {cannons: stage >= 2, streamers: stage >= 3 ? 8 : 0, front: false});

  // Beaten opponent back in his corner
  const small = Math.min((h * 0.24) / 290, (w * 0.28) / 210);
  castBoss(ctx, w * (tall ? 0.115 : 0.93), floor + h * 0.02, small, boss, circuit, 'BEATEN', {
    time: t,
    hp: 0.12,
    exposure: 0.42,
    layer: 'loser',
    rig: {rim: 1.6},
  });

  if (stage >= 3) {
    const reach = h * (tall ? 0.27 : 0.4);
    [0.6, 2.4, 4.2].forEach((at, i) => {
      const spread = i === 1 ? 0.13 : 0.045;
      drawFountain(ctx, w * spread, floor + h * 0.02, reach, local - at, champ ? '#FFC24A' : '#FF9A4A', 0.95);
      drawFountain(ctx, w * (1 - spread), floor + h * 0.02, reach, local - at, champ ? '#FFC24A' : '#FF9A4A', 0.95);
    });
  }
  drawSmoke(ctx, w, floor + h * 0.05, t, champ ? '#FFD98A' : '#BFD0F5', 0.22, h * 0.1);

  // Winner and referee
  const scale = Math.min((h * (tall ? 0.44 : 0.7)) / 300, (w * (tall ? 0.97 : 0.44)) / 372);
  const ground = floor + (h - floor) * (tall ? 0.42 : 0.62);
  const heroX = tall ? w * 0.5 - 44 * scale : w * 0.64;
  const refScale = scale * 0.86;
  const stool = 62 * scale;
  const wristX = heroX + 100 * scale;
  const refX = wristX + 90 * refScale;
  drawStool(ctx, refX, ground, stool - 4 * refScale, 78 * scale);
  drawLit(ctx, 'castRef', {rimLeft: 'rgba(255, 226, 168, 0.7)', rimRight: 'rgba(255, 255, 255, 0.6)', rim: 2}, (c) =>
    drawInRingReferee(c, refX, ground - stool - 14 * refScale, refScale, refState(t, 'RAISE_LEFT', raise)),
  );
  const beltIn = champ ? easeOut((local - 1.7) / 0.7) : 0;
  if (champ && beltIn > 0) {
    // Halo behind the champion
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, floor);
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(heroX, ground - 200 * scale);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + t * 0.22;
      ctx.fillStyle = `rgba(255, 205, 96, ${0.13 * beltIn})`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - 0.07) * h * 0.5, Math.sin(a - 0.07) * h * 0.5);
      ctx.lineTo(Math.cos(a + 0.07) * h * 0.5, Math.sin(a + 0.07) * h * 0.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  castHero(ctx, heroX, ground, scale, boxer, circuit, 'VICTORY', {
    time: t,
    raise,
    layer: 'winner',
    rig: {
      rimLeft: champ ? 'rgba(255, 210, 110, 0.95)' : 'rgba(255, 224, 170, 0.9)',
      rimRight: withAlpha(champ ? '#FFFFFF' : '#9CC2FF', 0.85),
      rim: 3,
    },
  });
  if (champ && beltIn > 0) {
    const bob = -Math.abs(Math.sin(t * 4.6)) * 9 * raise * scale * beltIn;
    drawChampionshipBelt(ctx, heroX, ground - (142 + (1 - beltIn) * 330) * scale + bob, scale * (0.62 + (1 - beltIn) * 0.5), t);
  }
  drawConfetti(ctx, w, h, local - 0.62, palette, paper, {cannons: stage >= 2, front: true});
  drawCornerVignette(ctx, w, h, 0.42);

  headline(
    ctx, w, h, local,
    champ ? (circuit.id === 'world' ? 'Undisputed world champion' : `${circuit.shortName} champion`) : 'The winner',
    state.heroName,
    describeFinish(state),
    champ ? '#B4730C' : RED,
    tall,
  );
}

/* ------------------------------------------------------------------ defeat */

function drawDefeat(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  circuit: CircuitMeta,
  boss: Opponent,
  boxer: BoxerProfile,
  state: CeremonyState,
  local: number,
) {
  const t = state.time;
  const tall = h > w * 1.05;
  const raise = easeOut((local - 0.32) / 0.5);
  const floor = h * (tall ? 0.62 : 0.66);

  drawVenue(ctx, w, h, circuit, {dim: 0.6, zoom: 1.12 + local * 0.01, focusY: 0.3, tint: 'rgba(24, 52, 130, 0.5)'});
  drawBeams(ctx, w, h, t, ['#8FB8FF', '#FFFFFF'], {count: tall ? 4 : 7, strength: 0.2, target: 0.66});
  drawCrowd(ctx, w, floor - h * 0.14, t, {energy: 0.5, rows: 3, phones: circuit.stageNumber >= 3, size: tall ? 0.9 : 1.2});
  drawFlashes(ctx, w, h * 0.24, floor - h * 0.1, t, 1.2);
  drawRingFloor(ctx, w, h, floor, circuit, {glow: '#8FB8FF', glowStrength: 0.3});

  const scale = Math.min((h * (tall ? 0.36 : 0.6)) / 300, (w * (tall ? 0.8 : 0.4)) / (150 + 270 * (0.72 + boss.scale * 0.28)));
  const ground = floor + (h - floor) * 0.18;
  const bossX = tall ? w - 45 * scale - 86 * scale * 0.8 - 116 * castBossSize(boss, scale) : w * 0.66;
  const real = castBossSize(boss, scale);
  const refScale = scale * 0.8;
  const stool = 64 * scale;
  const refX = bossX + 110 * real + 86 * refScale;
  drawStool(ctx, refX, ground, stool - 4 * refScale, 74 * scale);
  drawInRingReferee(ctx, refX, ground - stool - 14 * refScale, refScale, refState(t, 'RAISE_LEFT', raise));
  castBoss(ctx, bossX, ground, scale, boss, circuit, 'VICTORY', {time: t, raise, layer: 'winner', rig: {rim: 2.8}});
  if (state.isChampionship) {
    const beltIn = easeOut((local - 1.5) / 0.6);
    if (beltIn > 0) drawChampionshipBelt(ctx, bossX, ground - (86 + (1 - beltIn) * 260) * real, real * 0.62, t);
  }

  // The player, in the foreground and out of the light
  const near = Math.min((h * 0.36) / 300, (w * 0.5) / 200) * (tall ? 1 : 1.35);
  castHero(ctx, w * (tall ? 0.29 : 0.24), h * (tall ? 0.95 : 0.97), near, boxer, circuit, 'BEATEN', {
    time: t,
    hp: 0.1,
    exposure: 0.7,
    layer: 'loser',
    rig: {rimLeft: 'rgba(120, 160, 255, 0.5)', rimRight: 'rgba(190, 215, 255, 0.95)', rim: 3},
  });
  drawCornerVignette(ctx, w, h, 0.7);
  headline(ctx, w, h, local, state.isChampionship ? 'Still champion' : 'The winner', state.opponentName, describeFinish(state), BLUE, tall);
}

function castBossSize(boss: Opponent, scale: number): number {
  return scale * (0.72 + boss.scale * 0.28);
}
