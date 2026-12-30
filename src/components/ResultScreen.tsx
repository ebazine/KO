import {useEffect, useRef, useState} from 'react';
import {castBoss, castHero} from '../game/castings';
import {getPostFightCoachDebrief} from '../game/coach';
import {formatCash} from '../game/gear';
import {getCircuitMeta, getNextOpponent} from '../game/roster';
import type {OpponentScoutEntry} from '../game/scouting';
import {drawBeams, drawConfetti, drawCrowd, drawRingFloor, drawVenue} from '../game/stagecraft';
import {formatKoTime} from '../game/storage';
import type {BoxerProfile, FightResult, Opponent} from '../game/types';
import {CoachCard} from './CoachCard';
import {StrategyNotebookPanel} from './StrategyNotebookPanel';

interface ResultScreenProps {
  boxer: BoxerProfile;
  opponent: Opponent;
  result: FightResult;
  scoutEntry?: OpponentScoutEntry | null;
  onSaveScoutEntry?: (next: OpponentScoutEntry) => void;
  onRematch: () => void;
  onNextOpponent: (next: Opponent) => void;
  onOpenStudio: () => void;
  onOpenShop: () => void;
  onBackToCircuits: () => void;
}

const last = (name: string) => name.split(' ').slice(-1)[0];

function headline(result: FightResult, boxer: BoxerProfile, opponent: Opponent): string {
  const h = last(boxer.name).toUpperCase();
  const o = last(opponent.name).toUpperCase();
  if (result.journeyCompletedNow) return `${h} RULES THE WORLD`;
  if (result.method === 'DQ') return `${h} THROWN OUT`;
  if (result.victory) {
    if (result.method === 'ULTRA KO') return `${h} BLASTS ${o} OUT OF HIS BOOTS`;
    if (result.method === 'DECISION') return `${h} OUTPOINTS ${o}`;
    if (result.round === 1) return `${h} FLATTENS ${o} IN ONE`;
    return result.heroKnockdowns > 0 ? `${h} GETS UP TO STOP ${o}` : `${h} STOPS ${o}`;
  }
  if (result.decisionType) return `${o} EDGES ${h} ON POINTS`;
  return result.round === 1 ? `${o} WRECKS ${h} IN ONE` : `${o} STOPS ${h}`;
}

function story(result: FightResult, boxer: BoxerProfile, opponent: Opponent): string {
  const time = formatKoTime(result.elapsedMs);
  const h = last(boxer.name);
  const o = last(opponent.name);
  if (result.method === 'DQ') {
    return `The referee had seen enough. After repeated fouls against ${o}, he waved it off and sent ${h} back to the dressing room.`;
  }
  const down = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
  if (result.victory) {
    const floor = result.bossKnockdowns > 0 ? ` ${o} was down ${down(result.bossKnockdowns)}.` : '';
    const drama = result.heroKnockdowns > 0 ? ` ${h} had to climb off the canvas ${down(result.heroKnockdowns)} to do it.` : ` ${h} never touched the canvas.`;
    return `It took ${time}.${floor}${drama}${result.isNewBest ? ` It is his best performance against ${o} so far.` : ''}`;
  }
  return result.decisionType
    ? `${h} heard the final bell, but the judges preferred ${o}. The rematch is there if he wants it.`
    : `${h} was down ${down(Math.max(1, result.heroKnockdowns))} before it was stopped at ${time}. His corner says the timing is close.`;
}

/** The picture on the front page, taken a second after the hand went up. */
function PressPhoto({boxer, opponent, result}: {boxer: BoxerProfile; opponent: Opponent; result: FightResult}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const circuit = getCircuitMeta(opponent.circuit);
    const w = 600;
    const h = 420;
    canvas.width = w * 1.5;
    canvas.height = h * 1.5;
    ctx.setTransform(1.5, 0, 0, 1.5, 0, 0);
    drawVenue(ctx, w, h, circuit, {dim: 0.12, zoom: 1.2, focusY: 0.3});
    drawBeams(ctx, w, h, 2, ['#FFFFFF'], {count: 5, strength: 0.4});
    drawCrowd(ctx, w, 235, 2.4, {energy: 1, rows: 3, size: 1.4});
    drawRingFloor(ctx, w, h, 330, circuit, {glow: '#FFFFFF', glowStrength: 0.7});
    const rig = {rimLeft: 'rgba(255, 255, 255, 0.9)', rimRight: 'rgba(255, 255, 255, 0.9)', rim: 3};
    if (result.victory) {
      castBoss(ctx, 505, 372, 0.72, opponent, circuit, 'BEATEN', {time: 1.2, hp: 0.1, layer: 'press', rig});
      castHero(ctx, 250, 468, 1.34, boxer, circuit, 'VICTORY', {time: 1.36, raise: 1, layer: 'press', rig});
      drawConfetti(ctx, w, h, 2.2, ['#FFFFFF', '#DDDDDD', '#888888'], 90);
    } else {
      castHero(ctx, 500, 385, 0.78, boxer, circuit, 'BEATEN', {time: 1.2, hp: 0.1, layer: 'press', rig});
      castBoss(ctx, 245, 462, 1.24, opponent, circuit, 'VICTORY', {time: 1.36, raise: 1, layer: 'press', rig});
    }
  }, [boxer, opponent, result]);
  return (
    <div className="halftone-photo relative overflow-hidden border-2 border-[#1A1814]">
      <canvas ref={ref} aria-label={result.victory ? `${boxer.name} celebrates` : `${opponent.name} celebrates`} className="block w-full" />
    </div>
  );
}

/** Counts up once, so earnings feel paid out. */
function CountUp({to, format = String, still}: {to: number; format?: (n: number) => string; still?: boolean}) {
  const [value, setValue] = useState(still ? to : 0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(to);
      return;
    }
    let raf = 0;
    const start = performance.now() + 650;
    const tick = (now: number) => {
      const p = Math.max(0, Math.min(1, (now - start) / 800));
      setValue(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{format(value)}</>;
}

export function ResultScreen({
  boxer,
  opponent,
  result,
  scoutEntry,
  onSaveScoutEntry,
  onRematch,
  onNextOpponent,
  onOpenStudio,
  onOpenShop,
  onBackToCircuits,
}: ResultScreenProps) {
  const next = result.victory ? getNextOpponent(opponent.id) : null;
  const unlocked = result.stageUnlocked ? getCircuitMeta(result.stageUnlocked) : null;
  const points = result.pointsGained ?? 0;
  const venue = getCircuitMeta(opponent.circuit);
  const stats: [string, string][] = [
    ['Counters', String(result.countersLanded)],
    ['Longest combo', String(result.maxCombo ?? 0)],
    ['Combos finished', String(result.combosCompleted ?? 0)],
    ['Knockdowns', `${result.bossKnockdowns}–${result.heroKnockdowns}`],
  ];

  return (
    <div className="mx-auto w-full max-w-5xl px-3 pb-10 pt-4 sm:px-6">
      <div className="grid items-start gap-5 lg:grid-cols-[1.25fr_1fr]">
        <article className="newsprint paper-in relative px-4 pb-4 pt-3 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)] sm:px-6">
          <header className="flex items-end justify-between border-b-[3px] border-double border-[#1A1814] pb-1.5">
            <p className="font-display text-[26px] font-black leading-none">The Iron Ink Post</p>
            <p className="text-right text-xs font-semibold leading-tight">
              Late edition
              <br />
              {venue.name}
            </p>
          </header>
          <h1 className="py-2.5 text-[clamp(2.7rem,14.5vw,5rem)] font-black leading-[0.84] text-balance">
            {headline(result, boxer, opponent)}
          </h1>
          <div className="relative">
            <PressPhoto boxer={boxer} opponent={opponent} result={result} />
            <div
              className={`stamp-in absolute -bottom-6 right-2 flex h-[98px] w-[98px] flex-col items-center justify-center rounded-full border-[5px] ${
                result.victory ? 'border-[#B3192E] text-[#B3192E]' : 'border-[#1D47A8] text-[#1D47A8]'
              } bg-[#E9E2D0]/90`}
              aria-label={`Grade ${result.grade}`}
            >
              <span className="font-display text-[58px] font-black leading-[0.8]">{result.grade}</span>
              <span className="text-[11px] font-bold leading-none">Grade</span>
            </div>
          </div>
          <p className="mt-3 max-w-[62ch] pr-24 text-[15px] font-medium leading-relaxed">{story(result, boxer, opponent)}</p>

          <dl className="mt-3 grid grid-cols-2 gap-x-5 border-t-2 border-[#1A1814] sm:grid-cols-4">
            {stats.map(([label, value]) => (
              <div key={label} className="border-b border-[#1A1814]/30 py-1.5">
                <dd className="font-display text-3xl font-black leading-none tabular-nums">{value}</dd>
                <dt className="text-xs font-semibold text-[#5E5644]">{label}</dt>
              </div>
            ))}
          </dl>

          {result.judgeTotals && result.judgeTotals.length > 0 && result.decisionType && (
            <div className="mt-3">
              <p className="text-sm font-bold">How the judges had it</p>
              <div className="mt-1 grid grid-cols-3 gap-3">
                {result.judgeTotals.map((card) => (
                  <p key={card.judge} className="border-t-2 border-[#1A1814] pt-1 text-xs font-semibold text-[#5E5644]">
                    {card.judge}
                    <span className="block font-display text-2xl font-black leading-none text-[#1A1814] tabular-nums">
                      {card.hero}–{card.boss}
                    </span>
                  </p>
                ))}
              </div>
            </div>
          )}
        </article>

        <div className="space-y-4">
          <section className="rounded-xl bg-panel p-4 manga-shadow">
            <h2 className="font-display text-2xl font-extrabold leading-none">Your purse</h2>
            <div className="mt-2 flex items-end gap-6">
              <p className="font-display text-5xl font-black leading-none text-brass tabular-nums">
                <CountUp to={result.cashEarned ?? 0} format={formatCash} />
              </p>
              <p className="pb-0.5 font-display text-2xl font-extrabold leading-none tabular-nums">
                +<CountUp to={result.xpGained ?? 0} /> XP
              </p>
            </div>
            <ul className="mt-3 space-y-1.5 text-sm">
              {result.leveledUp && (
                <li className="font-semibold text-brass">
                  Level {result.newLevel} reached{points > 0 ? `, ${points} skill points to spend` : ''}.
                </li>
              )}
              {unlocked && <li className="font-semibold text-leaf">{unlocked.name} is open to you now.</li>}
              {(result.foulCount ?? 0) > 0 && (
                <li className="text-ember">
                  {result.foulCount} {result.foulCount === 1 ? 'foul' : 'fouls'} called
                  {(result.heroPenaltyPts ?? 0) > 0 ? `, ${result.heroPenaltyPts} off your card` : ''}.
                </li>
              )}
              <li className="text-mist tabular-nums">Score {result.score.toLocaleString('en-US')}</li>
            </ul>
          </section>

          <div className="grid grid-cols-2 gap-3">
            {next ? (
              <button type="button" onClick={() => onNextOpponent(next)} className="touch-btn btn-glove col-span-2 min-h-[60px]">
                Next: {next.name}
              </button>
            ) : (
              <button type="button" onClick={result.victory ? onBackToCircuits : onRematch} className="touch-btn btn-glove col-span-2 min-h-[60px]">
                {result.victory ? 'See all fights' : `Fight ${last(opponent.name)} again`}
              </button>
            )}
            <button type="button" onClick={onOpenStudio} className={`touch-btn btn-glove text-xl ${points > 0 ? 'btn-brass' : 'btn-corner'}`}>
              {points > 0 ? `Spend ${points} points` : 'Your boxer'}
            </button>
            <button type="button" onClick={onOpenShop} className="touch-btn btn-glove btn-corner text-xl">
              Gear shop
            </button>
            <button
              type="button"
              onClick={result.victory ? onRematch : onBackToCircuits}
              className="touch-btn col-span-2 min-h-[44px] text-sm font-semibold text-mist underline decoration-mist/40 underline-offset-4 hover:text-cream"
            >
              {result.victory ? `Fight ${last(opponent.name)} again` : 'See all fights'}
            </button>
          </div>

          <CoachCard {...getPostFightCoachDebrief(result, opponent)} label="In the dressing room" />

          {onSaveScoutEntry && (
            <details className="rounded-xl bg-panel p-4 manga-shadow">
              <summary className="cursor-pointer font-display text-2xl font-extrabold leading-none">Your notes on him</summary>
              <div className="mt-3">
                <StrategyNotebookPanel opponent={opponent} entry={scoutEntry} onSave={onSaveScoutEntry} variant="dark" compact />
              </div>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
