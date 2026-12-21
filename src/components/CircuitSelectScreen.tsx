import {ArrowRight, Star} from 'lucide-react';
import {useState} from 'react';
import {CIRCUITS, getCircuitMeta, getOpponentsByCircuit} from '../game/roster';
import {formatKoTime} from '../game/storage';
import type {CircuitId, Opponent, PlayerProgress} from '../game/types';
import {BossPortrait} from './BossPortrait';

interface CircuitSelectScreenProps {
  selectedCircuit: CircuitId;
  onChangeCircuit: (circuit: CircuitId) => void;
  progress: PlayerProgress;
  onSelectOpponent: (opponent: Opponent) => void;
}

export function CircuitSelectScreen({
  selectedCircuit,
  onChangeCircuit,
  progress,
  onSelectOpponent,
}: CircuitSelectScreenProps) {
  const [bannerError, setBannerError] = useState(false);
  const circuit = getCircuitMeta(selectedCircuit);
  const bosses = getOpponentsByCircuit(selectedCircuit);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#10131A] pb-4">
        <div>
          <h1 className="font-display text-5xl font-black tracking-tight text-[#10131A]">
            Villain Circuits
          </h1>
          <p className="mt-1 text-sm text-[#525866]">
            Select a mode and step into the ring. Higher-tier villains swing faster and hit harder.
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

      {/* Circuit Stage Header */}
      <div className="mt-6 grid overflow-hidden border-2 border-[#10131A] bg-[#14171F] manga-shadow md:grid-cols-12">
        <div className="flex flex-col justify-center p-6 text-white md:col-span-5">
          <p className="text-xs font-semibold text-[#F59E0B]">{circuit.tierLabel}</p>
          <h2 className="mt-1 font-display text-4xl font-black tracking-tight sm:text-5xl">
            {circuit.name}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-white/80">{circuit.description}</p>
        </div>
        <div className="relative min-h-[190px] border-t-2 border-[#10131A] md:col-span-7 md:border-l-2 md:border-t-0">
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

      {/* 3 Opponents Grid */}
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {bosses.map((boss) => {
          const rec = progress.records[boss.id];
          const defeated = (rec?.wins ?? 0) > 0;

          return (
            <article
              key={boss.id}
              className="flex flex-col overflow-hidden border-2 border-[#10131A] bg-white manga-shadow"
            >
              <div className="relative aspect-[22/18] w-full overflow-hidden border-b-2 border-[#10131A] bg-[#14171F]">
                <BossPortrait opponent={boss} />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs font-semibold text-white">
                  <span>Bout {boss.rank}</span>
                  <span className="flex items-center gap-0.5 text-[#F59E0B]" aria-label={`Difficulty ${boss.difficulty} out of 5`}>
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

              <div className="flex flex-1 flex-col justify-between p-5">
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
                  <p className="mt-3 text-sm leading-relaxed text-[#232836]">{boss.tagline}</p>
                  <p className="mt-3 border-t border-[#10131A]/12 pt-3 text-xs text-[#525866]">
                    Signature: <strong className="text-[#10131A]">{boss.signatureMove}</strong>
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
                  className={`touch-btn mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 border-2 border-[#10131A] px-4 py-2.5 text-sm font-bold transition-transform hover:-translate-y-0.5 active:translate-y-0 ${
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
