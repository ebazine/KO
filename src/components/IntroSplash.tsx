import {ChevronLeft} from 'lucide-react';
import {getPreFightCoachBrief} from '../game/coach';
import {SIGNATURE_COMBOS, SLIP_COMBOS, formatComboSequence} from '../game/combos';
import {DIFFICULTY_TIERS, getDifficultyConfig, getOpponentTierLabel} from '../game/difficulty';
import {ROUND_DURATION_SEC, computeBoxerGearModifiers, getBoutRoundConfig} from '../game/gear';
import {getCircuitMeta} from '../game/roster';
import {getFighterArchetype} from '../game/skills';
import type {OpponentScoutEntry} from '../game/scouting';
import {getOpponentFightStyle} from '../game/styles';
import type {BoxerProfile, DifficultyTier, Opponent} from '../game/types';
import {BossPortrait, HeroBust} from './BossPortrait';
import {CoachCard} from './CoachCard';
import {StrategyNotebookPanel} from './StrategyNotebookPanel';

interface IntroSplashProps {
  boxer: BoxerProfile;
  opponent: Opponent;
  heroRecord: string;
  difficultyTier: DifficultyTier;
  scoutEntry?: OpponentScoutEntry | null;
  onSaveScoutEntry?: (next: OpponentScoutEntry) => void;
  onChangeDifficulty: (tier: DifficultyTier) => void;
  onStartFight: () => void;
  onBack: () => void;
}

/** Name set in the largest wood type that fits its half of the bill. */
function BillName({name, color}: {name: string; color: string}) {
  const words = name.toUpperCase().split(' ');
  const last = words.pop() ?? '';
  const size = `${Math.min(38, 178 / Math.max(4, last.length)).toFixed(1)}cqw`;
  return (
    <p className="font-display font-black leading-[0.84]" style={{color}}>
      <span className="block text-[15cqw] font-extrabold">{words.join(' ')}</span>
      <span className="block whitespace-nowrap" style={{fontSize: size}}>{last}</span>
    </p>
  );
}

export function IntroSplash({
  boxer,
  opponent,
  heroRecord,
  difficultyTier,
  scoutEntry,
  onSaveScoutEntry,
  onChangeDifficulty,
  onStartFight,
  onBack,
}: IntroSplashProps) {
  const stage = getCircuitMeta(opponent.circuit);
  const style = getOpponentFightStyle(opponent);
  const rounds = getBoutRoundConfig(opponent.stage);
  const heat = computeBoxerGearModifiers(boxer.equippedGear).refSuspicion;
  const tier = getDifficultyConfig(difficultyTier);
  const title = opponent.rank >= 6;
  const rows: [string, string, string][] = [
    [heroRecord, 'Record', opponent.record],
    [getFighterArchetype(boxer.skills), 'Style', style.label],
    [boxer.nickname, 'Known as', opponent.title],
  ];

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-32 pt-3 sm:px-6 md:pb-10">
      <button type="button" onClick={onBack} className="touch-btn -ml-1 inline-flex min-h-[40px] items-center gap-1 pr-3 text-sm font-semibold text-mist hover:text-cream">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        All fights
      </button>

      <div className="grid items-start gap-5 lg:grid-cols-[1.12fr_1fr]">
        {/* The fight bill */}
        <section className="newsprint relative p-3 shadow-[0_24px_50px_-18px_rgba(0,0,0,0.85)]">
          <div className="border-[3px] border-[#1A1814] px-3 pb-3 pt-2.5">
            <div className="flex items-end justify-between gap-3 border-b-[3px] border-[#1A1814] pb-1.5">
              <p className="font-display text-xl font-extrabold leading-none">{stage.name}</p>
              <p className="font-display text-xl font-extrabold leading-none">Bout {opponent.rank}</p>
            </div>
            <h1 className="py-2 text-center text-[clamp(2.4rem,13vw,4.6rem)] font-black leading-[0.86] text-[#A51C31]">
              {title ? 'FOR THE TITLE' : 'TONIGHT'}
            </h1>
            <div className="grid grid-cols-2 gap-3">
              <div className="@container">
                <div className="aspect-square overflow-hidden border-[3px] border-[#1A1814]"><HeroBust boxer={boxer} /></div>
                <div className="mt-2"><BillName name={boxer.name} color="#A51C31" /></div>
              </div>
              <div className="@container text-right">
                <div className="aspect-square overflow-hidden border-[3px] border-[#1A1814]"><BossPortrait opponent={opponent} /></div>
                <div className="mt-2"><BillName name={opponent.name} color="#1D47A8" /></div>
              </div>
            </div>
            <dl className="mt-3 border-t-[3px] border-[#1A1814]">
              {rows.map(([left, label, right]) => (
                <div key={label} className="grid grid-cols-[1fr_auto_1fr] items-baseline gap-2 border-b border-[#1A1814]/35 py-1.5">
                  <dd className="font-display text-lg font-extrabold leading-tight">{left}</dd>
                  <dt className="text-xs font-semibold text-[#5E5644]">{label}</dt>
                  <dd className="text-right font-display text-lg font-extrabold leading-tight">{right}</dd>
                </div>
              ))}
            </dl>
            <p className="pt-2 text-center text-sm font-semibold">
              {rounds.maxRounds} rounds of {ROUND_DURATION_SEC} seconds. Three knockdowns in a round ends it.
            </p>
          </div>
        </section>

        <div className="space-y-4">
          <CoachCard {...getPreFightCoachBrief(opponent, style, boxer)} label="Tonight's plan" />

          <section className="rounded-xl bg-panel p-4 manga-shadow">
            <h2 className="font-display text-2xl font-extrabold leading-none">How he fights</h2>
            <p className="mt-2 text-sm text-mist">
              {getOpponentTierLabel(opponent.difficulty)} opponent. {style.traitBadge.replace(' · ', ', ')}.
            </p>
            <ul className="mt-3 space-y-2.5 text-sm leading-relaxed">
              <li><strong className="text-brass">Before he punches:</strong> {style.tellCue}.</li>
              <li><strong className="text-brass">To beat him:</strong> {style.strategyTip}</li>
              <li><strong className="text-brass">Watch for:</strong> {opponent.tellHint}</li>
              <li><strong className="text-brass">He learns:</strong> repeat a punch and he will slip it. Mix hands and levels to keep his read low.</li>
            </ul>
            {heat > 0 && <p className="mt-3 text-sm font-semibold text-ember">Your banned gear has the referee {heat}% suspicious.</p>}
          </section>

          <section className="rounded-xl bg-panel p-4 manga-shadow">
            <h2 className="font-display text-2xl font-extrabold leading-none">Difficulty</h2>
            <div className="mt-3 grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Difficulty">
              {DIFFICULTY_TIERS.map((option) => {
                const selected = option.id === difficultyTier;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onChangeDifficulty(option.id)}
                    className={`touch-btn min-h-[44px] rounded-lg px-1 text-xs font-bold leading-tight ${
                      selected ? 'bg-cream text-ink' : 'bg-panel2 text-mist hover:text-cream'
                    }`}
                  >
                    {option.shortLabel}
                  </button>
                );
              })}
            </div>
            <p className="mt-2.5 text-sm text-mist">{tier.description}</p>
          </section>

          <details className="group rounded-xl bg-panel p-4 manga-shadow">
            <summary className="cursor-pointer font-display text-2xl font-extrabold leading-none">Combos worth knowing</summary>
            <ul className="mt-3 space-y-1.5 text-sm">
              {[...SLIP_COMBOS.slice(0, 2), ...SIGNATURE_COMBOS.slice(0, 3)].map((combo) => (
                <li key={combo.id} className="flex justify-between gap-3">
                  <span className="font-semibold">{combo.name}</span>
                  <span className="text-right text-mist">{formatComboSequence(combo.sequence)}</span>
                </li>
              ))}
            </ul>
          </details>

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

      <div className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom,0px))] z-20 bg-gradient-to-t from-night via-night/90 to-transparent px-4 pb-3 pt-6 md:static md:mt-6 md:bg-none md:p-0">
        <button type="button" onClick={onStartFight} className="touch-btn btn-glove min-h-[60px] w-full text-[1.75rem] md:mx-auto md:flex md:w-auto md:px-20">
          Walk to the ring
        </button>
      </div>
    </div>
  );
}
