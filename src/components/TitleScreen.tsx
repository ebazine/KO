import {Check, Lock} from 'lucide-react';
import {useEffect, useRef} from 'react';
import {castBoss, castHero} from '../game/castings';
import {getHomeCoachLine} from '../game/coach';
import {
  computeLevelInfo,
  countWinsInStage,
  getJourneyTitle,
  getOverallRating,
  getUnspentAttributePoints,
  isStageUnlocked,
  WINS_PER_STAGE_TO_UNLOCK,
} from '../game/progression';
import {CIRCUITS, getCircuitMeta, getOpponentIdsForStage, OPPONENTS} from '../game/roster';
import {
  drawBeams,
  drawCrowd,
  drawFlashes,
  drawRingFloor,
  drawSmoke,
  drawVenue,
} from '../game/stagecraft';
import type {BoxerProfile, Opponent, PlayerProgress, StageId} from '../game/types';
import {CoachCard} from './CoachCard';
import {PWAInstallButton} from './PWAInstallButton';

interface TitleScreenProps {
  boxer: BoxerProfile;
  progress: PlayerProgress;
  nextOpponent: Opponent;
  onStartQuickFight: () => void;
  onSelectCircuit: (stage: StageId) => void;
  onOpenTraining: () => void;
  onOpenStudio: () => void;
  onOpenRecords: () => void;
}

/** Tonight's main event, live: the player and the next man, waiting in the ring. */
function MainEvent({boxer, opponent, still}: {boxer: BoxerProfile; opponent: Opponent; still: boolean}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const circuit = getCircuitMeta(opponent.circuit);
    let raf = 0;
    let last = 0;
    let w = 0;
    let h = 0;
    const size = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(280, rect.width);
      h = Math.max(200, rect.height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const paint = (t: number) => {
      const wide = w > h * 1.5;
      const floor = h * 0.8;
      drawVenue(ctx, w, h, circuit, {dim: 0.36, zoom: 1.1, focusY: 0.35});
      drawBeams(ctx, w, h, t, ['#FF8794', '#FFFFFF', '#8CB8FF'], {count: wide ? 9 : 5, strength: 0.22});
      drawCrowd(ctx, w, floor - h * 0.17, t, {energy: 0.5, rows: 3, phones: circuit.stageNumber >= 3, size: wide ? 1.2 : 0.85});
      drawFlashes(ctx, w, h * 0.1, floor - h * 0.15, t, 1.2);
      drawRingFloor(ctx, w, h, floor, circuit, {glowStrength: 0.36});
      const scale = Math.min((h * 0.73) / 290, (w * (wide ? 0.3 : 0.47)) / 190);
      const gap = Math.min(w * 0.25, 118 * scale);
      castBoss(ctx, w * 0.5 + gap, h * 0.93, scale, opponent, circuit, 'FACEOFF', {
        time: t,
        layer: 'home',
        rig: {rimLeft: 'rgba(255, 112, 128, 0.85)', rimRight: 'rgba(130, 184, 255, 0.95)', rim: 2.6},
      });
      castHero(ctx, w * 0.5 - gap, h * 0.955, scale, boxer, circuit, 'FACEOFF', {
        time: t + 0.8,
        layer: 'home',
        rig: {rimLeft: 'rgba(255, 190, 110, 0.95)', rimRight: 'rgba(130, 176, 255, 0.85)', rim: 2.6},
      });
      drawSmoke(ctx, w, h * 0.98, t, '#C9D6F2', 0.22, h * 0.13);
      const fade = ctx.createLinearGradient(0, h * 0.82, 0, h);
      fade.addColorStop(0, 'rgba(10, 15, 30, 0)');
      fade.addColorStop(1, 'rgba(10, 15, 30, 0.96)');
      ctx.fillStyle = fade;
      ctx.fillRect(0, h * 0.82, w, h * 0.2);
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      // A poster does not need sixty frames a second.
      if (now - last < 40 || document.hidden) return;
      last = now;
      paint(now / 1000);
    };
    if (still) {
      paint(1.2);
      const retry = window.setInterval(() => paint(1.2), 700);
      const stop = window.setTimeout(() => window.clearInterval(retry), 4000);
      return () => {
        window.clearInterval(retry);
        window.clearTimeout(stop);
      };
    }
    raf = requestAnimationFrame(loop);
    const obs = new ResizeObserver(size);
    obs.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      obs.disconnect();
    };
  }, [boxer, opponent, still]);

  return <canvas ref={ref} aria-label={`${boxer.name} faces ${opponent.name}`} className="block h-full w-full" />;
}

export function TitleScreen({
  boxer,
  progress,
  nextOpponent,
  onStartQuickFight,
  onSelectCircuit,
  onOpenTraining,
  onOpenStudio,
  onOpenRecords,
}: TitleScreenProps) {
  const beaten = OPPONENTS.filter((o) => (progress.records[o.id]?.wins ?? 0) > 0).length;
  const level = computeLevelInfo(progress.totalXp ?? 0);
  const points = getUnspentAttributePoints(boxer.stats, progress, getOpponentIdsForStage, boxer.skills);
  const champion = (progress.records['wld-dmitri-kuznetsov']?.wins ?? 0) > 0;
  const coach = getHomeCoachLine(progress, points, level.level, champion);
  const stage = getCircuitMeta(nextOpponent.circuit);

  return (
    <div className="pb-14">
      <section className="relative">
        <div className="h-[54vh] max-h-[600px] min-h-[360px] w-full sm:h-[62vh]">
          <MainEvent boxer={boxer} opponent={nextOpponent} still={progress.reducedMotion} />
        </div>
        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-night/80 to-transparent px-4 pb-12 pt-3 text-center">
          <p className="text-sm font-semibold text-cream">
            Next bout, {stage.name}
          </p>
          <h1 className="mx-auto mt-0.5 max-w-3xl font-display text-[clamp(2rem,9.6vw,4.6rem)] font-black leading-[0.88]">
            <span className="print-red block whitespace-nowrap">{boxer.name.toUpperCase()}</span>
            <span className="block whitespace-nowrap">
              <span className="text-brass">V</span> <span className="print-blue">{nextOpponent.name.toUpperCase()}</span>
            </span>
          </h1>
        </div>
      </section>

      <div className="mx-auto -mt-5 max-w-5xl px-4 sm:px-6">
        <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button type="button" onClick={onStartQuickFight} className="touch-btn btn-glove min-h-[62px] w-full text-[1.75rem] sm:w-auto sm:px-14">
            Fight {nextOpponent.name.split(' ')[0]}
          </button>
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <button type="button" onClick={onOpenTraining} className="touch-btn btn-glove btn-corner">
              {progress.trainingCompleted ? 'Train' : 'Learn to box'}
            </button>
            <button type="button" onClick={onOpenStudio} className={`touch-btn btn-glove ${points > 0 ? 'btn-brass' : 'btn-corner'}`}>
              {points > 0 ? `Spend ${points} points` : 'Your boxer'}
            </button>
          </div>
        </div>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-panel p-4 manga-shadow">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="font-display text-2xl font-extrabold leading-none">{getJourneyTitle(progress, getOpponentIdsForStage, champion)}</p>
                <p className="mt-1 text-sm text-mist">
                  Level {level.level}, rated {getOverallRating(boxer.stats, boxer.skills)}
                </p>
              </div>
              <button type="button" onClick={onOpenRecords} className="touch-btn text-right">
                <span className="block font-display text-4xl font-black leading-none tabular-nums">
                  {progress.totalWins}–{progress.totalLosses}
                </span>
                <span className="text-sm text-mist underline decoration-mist/40 underline-offset-4">
                  {beaten} of {OPPONENTS.length} beaten
                </span>
              </button>
            </div>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#060A15]" role="progressbar" aria-label="Progress to next level" aria-valuenow={Math.round(level.progressRatio * 100)} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-gradient-to-r from-crimson to-brass" style={{width: `${Math.max(2, Math.round(level.progressRatio * 100))}%`}} />
            </div>
            <p className="mt-1.5 text-xs text-mist tabular-nums">
              {level.xpNeeded - level.xpIntoLevel} XP to level {level.level + 1}
            </p>
          </div>
          <CoachCard text={coach.text} mood={coach.mood} />
        </section>

        <section className="mt-9">
          <div className="flex items-end justify-between gap-4">
            <h2 className="print-brass text-4xl font-black leading-none">ROAD TO THE TITLE</h2>
            <PWAInstallButton />
          </div>
          <p className="mt-2 text-sm text-mist">Win {WINS_PER_STAGE_TO_UNLOCK} bouts in a venue to move up.</p>

          <ol className="mt-4 space-y-2.5">
            {CIRCUITS.map((s) => {
              const ids = getOpponentIdsForStage(s.id);
              const wins = countWinsInStage(s.id, progress, ids);
              const unlocked = isStageUnlocked(s.id, progress, getOpponentIdsForStage);
              const current = s.id === stage.id;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCircuit(s.id)}
                    className={`touch-btn group relative flex min-h-[92px] w-full items-center overflow-hidden rounded-xl text-left manga-shadow ${
                      current ? 'outline-2 -outline-offset-2 outline-brass' : ''
                    }`}
                  >
                    <img
                      src={s.bannerUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      className={`absolute inset-0 h-full w-full object-cover object-[50%_38%] transition-transform duration-300 group-hover:scale-[1.03] ${
                        unlocked ? '' : 'opacity-35 grayscale'
                      }`}
                    />
                    <span className="absolute inset-0 bg-gradient-to-r from-night/95 via-night/70 to-night/15" />
                    <span className="relative flex w-full items-center gap-4 px-4 py-3">
                      <span className="w-9 shrink-0 text-center font-display text-5xl font-black leading-none text-cream/85">{s.stageNumber}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-[27px] font-extrabold leading-none">{s.name}</span>
                        <span className="mt-1 block truncate text-sm text-mist">{unlocked ? s.subtitle : `Locked until you win ${WINS_PER_STAGE_TO_UNLOCK} bouts before it`}</span>
                      </span>
                      {!unlocked ? (
                        <Lock className="h-5 w-5 shrink-0 text-mist" aria-label="Locked" />
                      ) : wins >= ids.length ? (
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-leaf text-ink">
                          <Check className="h-5 w-5" strokeWidth={3} aria-label="All beaten" />
                        </span>
                      ) : (
                        <span className="shrink-0 font-display text-2xl font-extrabold tabular-nums">
                          {wins}/{ids.length}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </div>
  );
}
