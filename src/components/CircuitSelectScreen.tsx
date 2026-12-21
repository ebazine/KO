import {ArrowRight, Star} from 'lucide-react';
import {useState} from 'react';
import {DIFFICULTY_TIERS, getOpponentTierLabel} from '../game/difficulty';
import {CIRCUITS, getCircuitMeta, getOpponentsByCircuit} from '../game/roster';
import {formatKoTime} from '../game/storage';
import {getOpponentFightStyle} from '../game/styles';
import type {CircuitId, DifficultyTier, Opponent, PlayerProgress} from '../game/types';
import {BossPortrait} from './BossPortrait';

interface CircuitSelectScreenProps {
  selectedCircuit: CircuitId;
  onChangeCircuit: (circuit: CircuitId) => void;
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
  const [tierFilter, setTierFilter] = useState<0 | 1 | 2 | 3 | 4 | 5>(0);
  const circuit = getCircuitMeta(selectedCircuit);
  const allBosses = getOpponentsByCircuit(selectedCircuit);
  const bosses = tierFilter === 0 ? allBosses : allBosses.filter((b) => b.difficulty === tierFilter);
  const activeDiff = DIFFICULTY_TIERS.find((d) => d.id === difficultyTier) ?? DIFFICULTY_TIERS[1];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#10131A] pb-4">
        <div>
          <h1 className="font-display text-5xl font-black tracking-tight text-[#10131A]">
            Villain Circuits
          </h1>
          <p className="mt-1 text-sm text-[#525866]">
            {allBosses.length} fighters in {circuit.shortName} · Set your ring difficulty and climb to Impossible.
          </p>
        </div>

        {/* Interactive Mode Filter Tabs */}
        <div
          role="tablist"
          aria-label="Villain game modes"
          className="flex items-center gap-1 border-2 border-[#10131A] bg-white p-1"
        >
          {CIRCUITS.map((c) => {
            const active = c.id === selectedCircuit;
            return (
              <button
                key={c.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setBannerError(false);
                  setTierFilter(0);
                  onChangeCircuit(c.id);
                }}
                className={`touch-btn min-h-[40px] whitespace-nowrap shrink-0 px-3.5 py-2 text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[#10131A] text-white'
                    : 'text-[#525866] hover:bg-[#F4F1EA] hover:text-[#10131A]'
                }`}
              >
                {c.shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ring Difficulty Selector (Easy -> Impossible) */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-2 border-[#10131A] bg-white p-3 manga-shadow-sm">
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#10131A]">
            Ring Difficulty:{' '}
            <span style={{color: activeDiff.accentColor}}>{activeDiff.label}</span>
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

      {/* Circuit Stage Header */}
      <div className="mt-5 grid overflow-hidden border-2 border-[#10131A] bg-[#14171F] manga-shadow md:grid-cols-12">
        <div className="flex flex-col justify-center p-6 text-white md:col-span-5">
          <p className="text-xs font-semibold text-[#F59E0B]">{circuit.tierLabel}</p>
          <h2 className="mt-1 font-display text-4xl font-black tracking-tight sm:text-5xl">
            {circuit.name}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-white/80">{circuit.description}</p>
        </div>
        <div className="relative min-h-[180px] border-t-2 border-[#10131A] md:col-span-7 md:border-l-2 md:border-t-0">
          {!bannerError ? (
            <img
              src={circuit.bannerUrl}
              alt={`${circuit.name} featured stage art`}
              referrerPolicy="no-referrer"
              onError={() => setBannerError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#1E2536] p-6 text-white/60">
              {circuit.subtitle}
            </div>
          )}
        </div>
      </div>

      {/* Roster Rank Filter */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-bold text-[#525866]">
          Showing <strong className="text-[#10131A]">{bosses.length}</strong> of {allBosses.length} villains
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {([0, 1, 2, 3, 4, 5] as const).map((lvl) => {
            const active = tierFilter === lvl;
            const label = lvl === 0 ? 'All' : getOpponentTierLabel(lvl);
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => setTierFilter(lvl)}
                className={`touch-btn min-h-[34px] border px-2.5 text-xs font-bold transition-colors ${
                  active
                    ? 'border-[#10131A] bg-[#10131A] text-white'
                    : 'border-[#10131A]/25 bg-white text-[#525866] hover:text-[#10131A]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Opponents Grid */}
      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {bosses.map((boss) => {
          const rec = progress.records[boss.id];
          const defeated = (rec?.wins ?? 0) > 0;
          const tierLabel = getOpponentTierLabel(boss.difficulty);
          const fightStyle = getOpponentFightStyle(boss);

          return (
            <article
              key={boss.id}
              className="flex flex-col overflow-hidden border-2 border-[#10131A] bg-white manga-shadow"
            >
              <div className="relative aspect-[22/16] w-full overflow-hidden border-b-2 border-[#10131A] bg-[#14171F]">
                <BossPortrait opponent={boss} />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs font-semibold text-white">
                  <span>
                    Bout {boss.rank} · {tierLabel}
                  </span>
                  <span className="flex items-center gap-0.5 text-[#F59E0B]" aria-label={`Difficulty ${tierLabel}`}>
                    {Array.from({length: 5}).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < boss.difficulty ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-white/30'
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
                      {boss.name}
                    </h3>
                    {defeated && (
                      <span className="font-mono-num text-xs font-bold text-[#059669]">
                        KO&apos;d ({rec?.bestGrade})
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#525866]">
                    {boss.title} · {boss.weight} · {boss.record}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#232836]">{boss.tagline}</p>
                  <p className="mt-2.5 border-t border-[#10131A]/12 pt-2.5 text-xs text-[#525866]">
                    Style:{' '}
                    <strong style={{color: fightStyle.accentColor}}>{fightStyle.label}</strong>
                    {' · '}Signature: <strong className="text-[#10131A]">{boss.signatureMove}</strong>
                  </p>
                  {rec?.bestKoMs != null && (
                    <p className="mt-1 font-mono-num text-xs text-[#525866]">
                      Best KO: <strong className="text-[#10131A]">{formatKoTime(rec.bestKoMs)}</strong>
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectOpponent(boss)}
                  className={`touch-btn mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 border-2 border-[#10131A] px-4 py-2 text-sm font-bold transition-transform hover:-translate-y-0.5 active:translate-y-0 ${
                    defeated
                      ? 'bg-[#10131A] text-white hover:bg-[#232836]'
                      : 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                  }`}
                >
                  {defeated ? 'Rematch Fighter' : 'Challenge Fighter'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
