import {ArrowRight, Lock, Star, Trophy} from 'lucide-react';
import {useState} from 'react';
import {DIFFICULTY_TIERS, getOpponentTierLabel} from '../game/difficulty';
import {
  countWinsInStage,
  isStageUnlocked,
  WINS_PER_STAGE_TO_UNLOCK,
} from '../game/progression';
import {
  CIRCUITS,
  getCircuitMeta,
  getOpponentIdsForStage,
  getOpponentsByCircuit,
} from '../game/roster';
import {formatKoTime} from '../game/storage';
import {getOpponentFightStyle} from '../game/styles';
import type {DifficultyTier, Opponent, PlayerProgress, StageId} from '../game/types';
import {BossPortrait} from './BossPortrait';

interface CircuitSelectScreenProps {
  selectedCircuit: StageId;
  onChangeCircuit: (stage: StageId) => void;
  difficultyTier: DifficultyTier;
  onChangeDifficulty: (tier: DifficultyTier) => void;
  progress: PlayerProgress;
  onSelectOpponent: (opponent: Opponent) => void;
}

export function CircuitSelectScreen({
  selectedCircuit,
  onChangeCircuit,
  difficultyTier,
  onChangeDifficulty,
  progress,
  onSelectOpponent,
}: CircuitSelectScreenProps) {
  const [bannerError, setBannerError] = useState(false);
  const stage = getCircuitMeta(selectedCircuit);
  const stageFighters = getOpponentsByCircuit(selectedCircuit);
  const stageWins = countWinsInStage(
    selectedCircuit,
    progress,
    getOpponentIdsForStage(selectedCircuit),
  );
  const unlocked = isStageUnlocked(selectedCircuit, progress, getOpponentIdsForStage);
  const prevStage = stage.stageNumber > 1 ? CIRCUITS[stage.stageNumber - 2] : null;
  const activeDiff = DIFFICULTY_TIERS.find((d) => d.id === difficultyTier) ?? DIFFICULTY_TIERS[1];
  const worldComplete = progress.journeyCompleted || (progress.records['wld-dmitri-kuznetsov']?.wins ?? 0) > 0;

  return (
    <div className="mx-auto w-full max-w-6xl pb-12 md:px-6 md:pt-5">
      <section className="relative overflow-hidden md:rounded-xl">
        {!bannerError ? (
          <img
            src={stage.bannerUrl}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBannerError(true)}
            className={`h-[250px] w-full object-cover object-[50%_40%] md:h-[320px] ${unlocked ? '' : 'opacity-50 grayscale'}`}
          />
        ) : (
          <div className="h-[250px] bg-panel2" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-night via-night/45 to-night/10" />
        <div className="absolute inset-x-0 bottom-0 px-4 pb-4 md:px-7">
          <h1 className="print-red text-[clamp(3.4rem,17vw,6.4rem)] font-black leading-[0.84]">{stage.name.toUpperCase()}</h1>
          <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-cream/90">{stage.description}</p>
          <p className="mt-1.5 text-sm font-semibold text-brass">
            {worldComplete
              ? 'You hold the world title. Every rematch pays.'
              : !unlocked
                ? `Win ${WINS_PER_STAGE_TO_UNLOCK} bouts in ${prevStage?.name ?? 'the venue before'} to get in.`
                : stage.id === 'world'
                  ? `${stageWins} of ${stageFighters.length} beaten. Dmitri Kuznetsov holds the belt.`
                  : stageWins >= WINS_PER_STAGE_TO_UNLOCK
                    ? `${stageWins} of ${stageFighters.length} beaten. The next venue is open.`
                    : `${stageWins} of ${stageFighters.length} beaten. ${WINS_PER_STAGE_TO_UNLOCK - stageWins} more to move up.`}
          </p>
        </div>
        {worldComplete && <Trophy className="absolute right-4 top-4 h-9 w-9 text-brass" aria-label="World champion" />}
      </section>

      <div className="px-4 md:px-0">
        <div role="tablist" aria-label="Venues" className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
          {CIRCUITS.map((s) => {
            const active = s.id === selectedCircuit;
            const open = isStageUnlocked(s.id, progress, getOpponentIdsForStage);
            return (
              <button
                key={s.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setBannerError(false);
                  onChangeCircuit(s.id);
                }}
                className={`touch-btn flex min-h-[46px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-4 font-display text-lg font-extrabold ${
                  active ? 'bg-cream text-ink' : open ? 'bg-panel2 text-cream hover:bg-panel3' : 'bg-panel text-mist'
                }`}
              >
                {s.shortName}
                {!open && <Lock className="h-3.5 w-3.5" aria-label="Locked" />}
              </button>
            );
          })}
        </div>

        <div className="mt-3 rounded-xl bg-panel p-3 manga-shadow-sm md:flex md:items-center md:gap-5">
          <div className="grid grid-cols-5 gap-1.5 md:w-[460px] md:shrink-0" role="radiogroup" aria-label="Difficulty">
            {DIFFICULTY_TIERS.map((tier) => {
              const selected = tier.id === difficultyTier;
              return (
                <button
                  key={tier.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onChangeDifficulty(tier.id)}
                  className={`touch-btn min-h-[44px] rounded-lg px-1 text-xs font-bold leading-tight ${
                    selected ? 'bg-cream text-ink' : 'bg-panel2 text-mist hover:text-cream'
                  }`}
                >
                  {tier.shortLabel}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-sm text-mist md:mt-0">
            {activeDiff.description} Pays {activeDiff.scoreMul.toFixed(1)}× XP.
          </p>
        </div>
      </div>

      {/* Stage Fighters Grid */}
      <div className="mt-5 grid gap-4 px-4 sm:grid-cols-2 md:px-0 lg:grid-cols-3">
        {stageFighters.map((fighter) => {
          const rec = progress.records[fighter.id];
          const defeated = (rec?.wins ?? 0) > 0;
          const tierLabel = getOpponentTierLabel(fighter.difficulty);
          const fightStyle = getOpponentFightStyle(fighter);
          const isFinalBoss = fighter.id === 'wld-dmitri-kuznetsov';

          return (
            <article
              key={fighter.id}
              className={`flex flex-col overflow-hidden border border-line bg-panel manga-shadow rounded-lg ${
                isFinalBoss ? 'ring-2 ring-[#EAB308] ring-offset-2' : ''
              }`}
            >
              <div className="relative aspect-[22/16] w-full overflow-hidden border-b border-line bg-[#0F1730]">
                <BossPortrait opponent={fighter} />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs font-semibold text-white">
                  <span>
                    Bout {fighter.rank} · {fighter.countryCode}
                  </span>
                  <span className="flex items-center gap-0.5 text-brass" aria-label={`Difficulty ${tierLabel}`}>
                    {Array.from({length: 5}).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < fighter.difficulty ? 'fill-[#F59E0B] text-brass' : 'text-white/30'
                        }`}
                      />
                    ))}
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-3xl font-black leading-none text-cream">
                      {fighter.name}
                    </h3>
                    {defeated && (
                      <span className="font-mono-num text-xs font-bold text-leaf">
                        Win ({rec?.bestGrade})
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-semibold text-mist">
                    {fighter.title} · {fighter.city} ({fighter.country}) · {fighter.record}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-cream/85">{fighter.tagline}</p>
                  <p className="mt-2.5 border-t border-line/60 pt-2.5 text-xs text-mist">
                    Style:{' '}
                    <strong style={{color: fightStyle.accentColor}}>{fightStyle.label}</strong>
                    {' · '}Tell: <strong className="text-cream">{fightStyle.tellLabel}</strong>
                    {' · '}Move: <strong className="text-cream">{fighter.signatureMove}</strong>
                  </p>
                  {rec?.bestKoMs != null && (
                    <p className="mt-1 font-mono-num text-xs text-mist">
                      Best Win: <strong className="text-cream">{formatKoTime(rec.bestKoMs)}</strong>
                    </p>
                  )}
                  {(() => {
                    const scout = progress.scoutNotes?.[fighter.id];
                    const hasIntel =
                      scout &&
                      (scout.observedMoves.length > 0 ||
                        scout.playerNote.trim().length > 0 ||
                        scout.tacticalTags.length > 0);
                    if (!hasIntel) return null;
                    return (
                      <p className="mt-1.5 border-t border-line/50 pt-1.5 text-[11px] text-cream/85">
                        <span className="font-mono-num font-bold text-ember">
                          Tape {scout.observedMoves.length}/{fighter.patterns.length}
                        </span>
                        {scout.playerNote.trim() ? (
                          <span className="text-mist">
                            {' · '}
                            &ldquo;{scout.playerNote.trim().slice(0, 72)}
                            {scout.playerNote.trim().length > 72 ? '…' : ''}&rdquo;
                          </span>
                        ) : scout.tacticalTags.length > 0 ? (
                          <span className="text-mist">
                            {' · '}
                            {scout.tacticalTags.slice(0, 2).join(' · ')}
                          </span>
                        ) : null}
                      </p>
                    );
                  })()}
                </div>

                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectOpponent(fighter)}
                  className={`touch-btn mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 px-4 py-2 font-display text-xl font-extrabold transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0 rounded-lg ${
                    !unlocked
                      ? 'bg-panel text-mist'
                      : defeated
                        ? 'bg-panel3 text-cream hover:bg-[#33437A]'
                        : isFinalBoss
                          ? 'bg-[#EAB308] text-ink hover:bg-[#CA8A04]'
                          : 'bg-crimson text-white hover:bg-[#E93A50]'
                  }`}
                >
                  {!unlocked ? (
                    <>
                      <Lock className="h-4 w-4" aria-hidden="true" />
                      Locked
                    </>
                  ) : defeated ? (
                    <>
                      Fight him again
                    </>
                  ) : isFinalBoss ? (
                    <>
                      Fight for the title
                    </>
                  ) : (
                    <>
                      Fight him
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
