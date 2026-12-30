import {useEffect, useRef} from 'react';
import {drawLit} from '../game/lighting';
import {drawBossCharacter, drawHeroBackView, type RenderState} from '../game/renderer';
import type {BoxerProfile, Opponent} from '../game/types';

function makeStaticRenderState(time: number, heroPunch = false): RenderState {
  return {
    time,
    heroPose: heroPunch ? 'PUNCH_HR' : 'IDLE',
    heroPoseT: heroPunch ? (time * 2.5) % 1 : 0,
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
    speedLineIntensity: heroPunch ? 0.5 : 0,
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

export function BossPortrait({
  opponent,
  className = '',
}: {
  opponent: Opponent;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 220;
    const h = 210;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Blue corner, lit from above in his own colour
    const wall = ctx.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, '#24407F');
    wall.addColorStop(0.7, '#131D3C');
    wall.addColorStop(1, '#0C1226');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    [0.12, 0.5, 0.88].forEach((x, i) => {
      const beam = ctx.createLinearGradient(w * x, 0, w * 0.5, h);
      beam.addColorStop(0, i === 1 ? 'rgba(255, 255, 255, 0.34)' : opponent.accentColor + '66');
      beam.addColorStop(1, opponent.accentColor + '00');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(w * x - 3, 0);
      ctx.lineTo(w * x + 3, 0);
      ctx.lineTo(w * (x * 0.4 + 0.3) + 52, h);
      ctx.lineTo(w * (x * 0.4 + 0.3) - 52, h);
      ctx.fill();
    });
    ctx.restore();

    drawLit(ctx, 'portrait', {rimLeft: 'rgba(150, 196, 255, 0.95)', rimRight: 'rgba(255, 206, 130, 0.85)', rim: 2.2}, (c) =>
      drawBossCharacter(c, w * 0.5, h * 1.18, 0.79 / opponent.scale, opponent, makeStaticRenderState(0.4), true),
    );
  }, [opponent]);

  return (
    <canvas
      ref={ref}
      aria-label={`${opponent.name} portrait`}
      className={`block h-full w-full object-cover ${className}`}
    />
  );
}

/** Still head-and-gloves portrait of the player. */
export function HeroBust({boxer, pose = 'IDLE'}: {boxer: BoxerProfile; pose?: RenderState['heroPose']}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const w = 220;
    const h = 210;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.4, 10, w * 0.5, h * 0.45, 150);
    bg.addColorStop(0, '#B8324A');
    bg.addColorStop(1, '#2A0D1C');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    drawHeroBackView(ctx, w, h * 1.28, 1.14, boxer, {...makeStaticRenderState(0.4), heroPose: pose, raise: 1}, true);
  }, [boxer, pose]);

  return <canvas ref={ref} aria-label={`${boxer.name} portrait`} className="block h-full w-full object-cover" />;
}

export function HeroPreviewCanvas({
  boxer,
  punchTrigger,
  comboTrigger = 0,
  className = '',
}: {
  boxer: BoxerProfile;
  punchTrigger: number;
  comboTrigger?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const punchAtRef = useRef<number>(0);
  const comboAtRef = useRef<number>(0);

  useEffect(() => {
    if (punchTrigger > 0) {
      punchAtRef.current = performance.now();
    }
  }, [punchTrigger]);

  useEffect(() => {
    if (comboTrigger > 0) {
      comboAtRef.current = performance.now();
    }
  }, [comboTrigger]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const w = 320;
    const h = 300;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const comboSeq: {pose: RenderState['heroPose']; label: string}[] = [
      {pose: 'PUNCH_HL', label: 'JAB!'},
      {pose: 'PUNCH_HL', label: 'JAB!'},
      {pose: 'PUNCH_HR', label: 'CROSS!'},
      {pose: 'PUNCH_BL', label: 'HOOK!'},
    ];

    const render = (now: number) => {
      const t = now / 1000;
      const sinceCombo = (now - comboAtRef.current) / 260;
      const inCombo = comboAtRef.current > 0 && sinceCombo >= 0 && sinceCombo < comboSeq.length;
      const sincePunch = (now - punchAtRef.current) / 360;
      const punching = !inCombo && punchAtRef.current > 0 && sincePunch < 1;

      const active = inCombo || punching;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Red corner, lit from above
      const wall = ctx.createLinearGradient(0, 0, 0, h);
      wall.addColorStop(0, '#5A1730');
      wall.addColorStop(0.62, '#1B1330');
      wall.addColorStop(1, '#0C1226');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      [0.18, 0.5, 0.82].forEach((x, i) => {
        const aim = w * 0.5 + Math.sin(t * 0.6 + i * 2) * 40;
        const beam = ctx.createLinearGradient(w * x, 0, aim, h);
        beam.addColorStop(0, i === 1 ? 'rgba(255, 236, 200, 0.4)' : 'rgba(255, 110, 120, 0.3)');
        beam.addColorStop(1, 'rgba(255, 236, 200, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(w * x - 4, 0);
        ctx.lineTo(w * x + 4, 0);
        ctx.lineTo(aim + 74, h);
        ctx.lineTo(aim - 74, h);
        ctx.fill();
      });
      ctx.restore();
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.52, 18, w * 0.5, h * 0.52, 160);
      glow.addColorStop(0, boxer.auraColor + '66');
      glow.addColorStop(1, boxer.auraColor + '00');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      if (active) {
        ctx.save();
        ctx.translate(w * 0.5, h * 0.52);
        ctx.fillStyle = boxer.auraColor;
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * Math.PI * 2 + 0.08;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 60, Math.sin(a) * 60);
          ctx.lineTo(Math.cos(a - 0.04) * 200, Math.sin(a - 0.04) * 200);
          ctx.lineTo(Math.cos(a + 0.04) * 200, Math.sin(a + 0.04) * 200);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      const rs = makeStaticRenderState(t, active);
      let callout = 'SWOOSH!';
      if (inCombo) {
        const stepIdx = Math.floor(sinceCombo);
        rs.heroPose = comboSeq[stepIdx].pose;
        rs.heroPoseT = sinceCombo - stepIdx;
        callout = comboSeq[stepIdx].label;
      } else {
        rs.heroPose = punching ? 'PUNCH_HR' : 'IDLE';
        rs.heroPoseT = punching ? sincePunch : 0;
      }

      drawLit(ctx, 'preview', {rimLeft: 'rgba(255, 214, 140, 0.9)', rimRight: 'rgba(130, 176, 255, 0.8)', rim: 2.4}, (c) =>
        drawHeroBackView(c, w, h, 1.05, boxer, rs, true),
      );

      if (active) {
        ctx.save();
        ctx.translate(w * 0.72, h * 0.24);
        ctx.rotate(-0.14);
        ctx.font = '900 32px "Big Shoulders Display", sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#10131A';
        ctx.lineWidth = 5;
        ctx.strokeText(callout, 0, 0);
        ctx.fillStyle = boxer.auraColor;
        ctx.fillText(callout, 0, 0);
        ctx.restore();
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [boxer]);

  return (
    <canvas
      ref={ref}
      aria-label={`${boxer.name} live boxer preview`}
      className={`block h-full w-full ${className}`}
    />
  );
}
