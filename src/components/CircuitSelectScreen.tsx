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
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#10131A] pb-4">
        <div>
          <h1 className="font-display text-5xl font-black tracking-tight text-[#10131A]">
            Boxing Journey
          </h1>
          <p className="mt-1 text-sm text-[#525866]">
            {worldComplete
              ? 'Undisputed Champion! All seven stages conquered—rematch anyone for higher XP and S grades.'
              : `Stage ${stage.stageNumber} of 7 · Win ${WINS_PER_STAGE_TO_UNLOCK} bouts per stage to unlock the next tier.`}
          </p>
        </div>
        {worldComplete && (
          <div className="inline-flex items-center gap-2 border-2 border-[#10131A] bg-[#F59E0B] px-4 py-2 text-xs font-bold text-[#10131A]">
            <Trophy className="h-4 w-4" aria-hidden="true" />
            Passed All Stages
          </div>
        )}
      </div>

      {/* 7-Stage Stepper Tabs */}
      <div
        role="tablist"
        aria-label="Journey stages"
        className="mt-5 flex gap-1.5 overflow-x-auto pb-1"
      >
        {CIRCUITS.map((s) => {
          const active = s.id === selectedCircuit;
          const sUnlocked = isStageUnlocked(s.id, progress, getOpponentIdsForStage);
          const sIds = getOpponentIdsForStage(s.id);
          const sWins = countWinsInStage(s.id, progress, sIds);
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
              className={`touch-btn flex min-h-[46px] shrink-0 items-center gap-2 whitespace-nowrap border-2 border-[#10131A] px-3.5 py-2 text-xs font-bold transition-colors ${
                active
                  ? 'bg-[#10131A] text-white'
                  : sUnlocked
                    ? 'bg-white text-[#10131A] hover:bg-[#F4F1EA]'
                    : 'bg-[#E7E2D7] text-[#525866]'
              }`}
            >
              <span className="font-mono-num">{s.stageNumber}.</span>
              <span>{s.shortName}</span>
              <span className={`font-mono-num text-[11px] ${active ? 'text-[#F59E0B]' : 'text-[#525866]'}`}>
                {sUnlocked ? `${sWins}/${sIds.length}` : ''}
              </span>
              {!sUnlocked && <Lock className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      {/* Ring Difficulty Selector (Easy -> Impossible) */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-2 border-[#10131A] bg-white p-3 manga-shadow-sm">
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#10131A]">
            Ring Difficulty:{' '}
            <span style={{color: activeDiff.accentColor}}>{activeDiff.label}</span>
            <span className="ml-2 font-mono-num text-[#525866]">({activeDiff.scoreMul.toFixed(1)}× XP)</span>
          </p>
          <p className="text-xs text-[#525866]">{activeDiff.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {DIFFICULTY_TIERS.map((tier) => {
            const selected = tier.id === difficultyTier;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => onChangeDifficulty(tier.id)}
                className={`touch-btn min-h-[38px] whitespace-nowrap border-2 px-3 text-xs font-bold transition-colors ${
                  selected
                    ? 'border-[#10131A] text-white'
                    : 'border-[#10131A]/25 bg-[#F4F1EA] text-[#232836] hover:border-[#10131A]'
                }`}
                style={selected ? {backgroundColor: tier.accentColor} : undefined}
              >
                {tier.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Stage Banner */}
      <div className="mt-5 grid overflow-hidden border-2 border-[#10131A] bg-[#14171F] manga-shadow md:grid-cols-12">
        <div className="flex flex-col justify-center p-6 text-white md:col-span-5">
          <p className="text-xs font-semibold text-[#F59E0B]">
            {stage.tierLabel} · {stage.scopeLabel}
          </p>
          <h2 className="mt-1 font-display text-4xl font-black tracking-tight sm:text-5xl">
            {stage.name}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-white/80">{stage.description}</p>
          <p className="mt-4 border-t border-white/15 pt-3 font-mono-num text-xs text-white/85">
            {unlocked ? (
              stage.id === 'world' ? (
                <>Stage progress: {stageWins}/{stageFighters.length} wins · Defeat Dmitri Kuznetsov to pass all!</>
              ) : (
                <>Stage progress: {stageWins}/{stageFighters.length} wins · {Math.max(0, WINS_PER_STAGE_TO_UNLOCK - stageWins)} more to unlock next stage</>
              )
            ) : (
              <>Locked · Beat {WINS_PER_STAGE_TO_UNLOCK} fighters in {prevStage?.name ?? 'the previous stage'} to unlock</>
            )}
          </p>
        </div>
        <div className="relative min-h-[180px] border-t-2 border-[#10131A] md:col-span-7 md:border-l-2 md:border-t-0">
          {!bannerError ? (
            <img
              src={stage.bannerUrl}
              alt={`${stage.name} arena view`}
              referrerPolicy="no-referrer"
              onError={() => setBannerError(true)}
              className={`h-full w-full object-cover ${!unlocked ? 'grayscale opacity-70' : ''}`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#1E2536] p-6 text-white/60">
              {stage.subtitle}
            </div>
          )}
        </div>
      </div>

      {/* Stage Fighters Grid */}
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {stageFighters.map((fighter) => {
          const rec = progress.records[fighter.id];
          const defeated = (rec?.wins ?? 0) > 0;
          const tierLabel = getOpponentTierLabel(fighter.difficulty);
          const fightStyle = getOpponentFightStyle(fighter);
          const isFinalBoss = fighter.id === 'wld-dmitri-kuznetsov';

          return (
            <article
              key={fighter.id}
              className={`flex flex-col overflow-hidden border-2 border-[#10131A] bg-white manga-shadow ${
                isFinalBoss ? 'ring-2 ring-[#EAB308] ring-offset-2' : ''
              }`}
            >
              <div className="relative aspect-[22/16] w-full overflow-hidden border-b-2 border-[#10131A] bg-[#14171F]">
                <BossPortrait opponent={fighter} />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs font-semibold text-white">
                  <span>
                    Bout {fighter.rank} · {fighter.countryCode}
                  </span>
                  <span className="flex items-center gap-0.5 text-[#F59E0B]" aria-label={`Difficulty ${tierLabel}`}>
                    {Array.from({length: 5}).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < fighter.difficulty ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-white/30'
                        }`}
                      />
                    ))}
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-3xl font-black leading-none text-[#10131A]">
                      {fighter.name}
                    </h3>
                    {defeated && (
                      <span className="font-mono-num text-xs font-bold text-[#059669]">
                        Win ({rec?.bestGrade})
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#525866]">
                    {fighter.title} · {fighter.city} ({fighter.country}) · {fighter.record}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#232836]">{fighter.tagline}</p>
                  <p className="mt-2.5 border-t border-[#10131A]/12 pt-2.5 text-xs text-[#525866]">
                    Style:{' '}
                    <strong style={{color: fightStyle.accentColor}}>{fightStyle.label}</strong>
                    {' · '}Tell: <strong className="text-[#10131A]">{fightStyle.tellLabel}</strong>
                    {' · '}Move: <strong className="text-[#10131A]">{fighter.signatureMove}</strong>
                  </p>
                  {rec?.bestKoMs != null && (
                    <p className="mt-1 font-mono-num text-xs text-[#525866]">
                      Best Win: <strong className="text-[#10131A]">{formatKoTime(rec.bestKoMs)}</strong>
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
                      <p className="mt-1.5 border-t border-[#10131A]/10 pt-1.5 text-[11px] text-[#232836]">
                        <span className="font-mono-num font-bold text-[#DC2626]">
                          Tape {scout.observedMoves.length}/{fighter.patterns.length}
                        </span>
                        {scout.playerNote.trim() ? (
                          <span className="text-[#525866]">
                            {' · '}
                            &ldquo;{scout.playerNote.trim().slice(0, 72)}
                            {scout.playerNote.trim().length > 72 ? '…' : ''}&rdquo;
                          </span>
                        ) : scout.tacticalTags.length > 0 ? (
                          <span className="text-[#525866]">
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
                  className={`touch-btn mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 border-2 border-[#10131A] px-4 py-2 text-sm font-bold transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0 ${
                    !unlocked
                      ? 'bg-[#E7E2D7] text-[#525866]'
                      : defeated
                        ? 'bg-[#10131A] text-white hover:bg-[#232836]'
                        : isFinalBoss
                          ? 'bg-[#EAB308] text-[#10131A] hover:bg-[#CA8A04]'
                          : 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                  }`}
                >
                  {!unlocked ? (
                    <>
                      <Lock className="h-4 w-4" aria-hidden="true" />
                      Unlock Previous Stage
                    </>
                  ) : defeated ? (
                    <>
                      Rematch Fighter
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  ) : isFinalBoss ? (
                    <>
                      Title Fight
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      Challenge Fighter
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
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
