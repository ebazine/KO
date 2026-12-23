import {useEffect, useRef} from 'react';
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

    // Stylized goofy manga card background
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 16, w * 0.5, h * 0.45, 140);
    bg.addColorStop(0, opponent.accentColor + '88');
    bg.addColorStop(0.65, '#1D2433');
    bg.addColorStop(1, '#10131A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Comic halftone dots behind portrait
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    for (let hy = 10; hy < h; hy += 14) {
      for (let hx = ((hy / 14) % 2) * 7; hx < w; hx += 14) {
        ctx.beginPath();
        ctx.arc(hx, hy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Punchy manga speed rays
    ctx.save();
    ctx.translate(w * 0.5, h * 0.48);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 46, Math.sin(a) * 46);
      ctx.lineTo(Math.cos(a - 0.06) * 150, Math.sin(a - 0.06) * 150);
      ctx.lineTo(Math.cos(a + 0.06) * 150, Math.sin(a + 0.06) * 150);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    drawBossCharacter(ctx, w * 0.5, h * 1.18, 0.79 / opponent.scale, opponent, makeStaticRenderState(0.4), true);
  }, [opponent]);

  return (
    <canvas
      ref={ref}
      aria-label={`${opponent.name} portrait`}
      className={`block h-full w-full object-cover ${className}`}
    />
  );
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

      // Manga paper aura card backdrop with comic halftone dots
      ctx.fillStyle = '#F4F1EA';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(16,19,26,0.06)';
      for (let hy = 8; hy < h; hy += 14) {
        for (let hx = ((hy / 14) % 2) * 7; hx < w; hx += 14) {
          ctx.beginPath();
          ctx.arc(hx, hy, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const glow = ctx.createRadialGradient(w * 0.5, h * 0.52, 18, w * 0.5, h * 0.52, 160);
      glow.addColorStop(0, boxer.auraColor + '55');
      glow.addColorStop(1, 'rgba(244,241,234,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Dynamic ink speed burst behind hero
      ctx.save();
      ctx.translate(w * 0.5, h * 0.52);
      const lines = active ? 26 : 14;
      for (let i = 0; i < lines; i++) {
        const a = (i / lines) * Math.PI * 2 + (active ? 0.08 : t * 0.15);
        ctx.fillStyle = active ? boxer.auraColor : 'rgba(16,19,26,0.09)';
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (active ? 50 : 72), Math.sin(a) * (active ? 50 : 72));
        ctx.lineTo(Math.cos(a - 0.045) * 185, Math.sin(a - 0.045) * 185);
        ctx.lineTo(Math.cos(a + 0.045) * 185, Math.sin(a + 0.045) * 185);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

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

      drawHeroBackView(ctx, w, h, 1.05, boxer, rs, true);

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
