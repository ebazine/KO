import {ArrowRight, Shield, Trophy, User} from 'lucide-react';
import {useState} from 'react';
import {CIRCUITS, HERO_KEYART_URL, OPPONENTS} from '../game/roster';
import type {BoxerProfile, CircuitId, PlayerProgress} from '../game/types';
import {HeroPreviewCanvas} from './BossPortrait';
import {PWAInstallButton} from './PWAInstallButton';

interface TitleScreenProps {
  boxer: BoxerProfile;
  progress: PlayerProgress;
  onStartQuickFight: () => void;
  onSelectCircuit: (circuit: CircuitId) => void;
  onOpenStudio: () => void;
  onOpenRecords: () => void;
}

export function TitleScreen({
  boxer,
  progress,
  onStartQuickFight,
  onSelectCircuit,
  onOpenStudio,
  onOpenRecords,
}: TitleScreenProps) {
  const [heroImgError, setHeroImgError] = useState(false);
  const [bannerErrors, setBannerErrors] = useState<Record<string, boolean>>({});
  const defeatedCount = OPPONENTS.filter((o) => (progress.records[o.id]?.wins ?? 0) > 0).length;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-10">
      {/* Hero Split Poster */}
      <section className="grid items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between border-2 border-[#10131A] bg-white p-6 manga-shadow sm:p-8 lg:col-span-6">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#525866]">
              Arcade Manga Boxing · Android &amp; Desktop
            </p>
            <h1 className="mt-3 font-display text-5xl font-black leading-[0.92] tracking-tight text-[#10131A] text-balance sm:text-7xl">
              Dodge sharp. Counter hard. Take the crown.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#232836]">
              Design your own boxer and punch your way through three escalating comic-book villain
              circuits with explosive speed lines, hit-stop impacts, and responsive thumb controls.
            </p>
          </div>

          <div className="mt-8 space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStartQuickFight}
                className="touch-btn inline-flex min-h-[48px] items-center gap-2.5 whitespace-nowrap shrink-0 border-2 border-[#10131A] bg-[#DC2626] px-6 py-3 text-sm font-bold text-white manga-shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-[#B91C1C] active:translate-y-0"
              >
                Enter Ring
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenStudio}
                className="touch-btn inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap shrink-0 border-2 border-[#10131A] bg-[#F4F1EA] px-5 py-3 text-sm font-bold text-[#10131A] transition-colors hover:bg-[#E7E2D7]"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                Boxer Studio
              </button>
              <PWAInstallButton />
            </div>

            {/* Clean unboxed metadata row */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#10131A]/15 pt-4 text-xs font-medium text-[#525866]">
              <span>
                Fighter: <strong className="text-[#10131A]">{boxer.name}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                Record: <strong className="text-[#10131A]">{progress.totalWins}W-{progress.totalLosses}L</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                Bosses KO&apos;d: <strong className="text-[#10131A]">{defeatedCount}/{OPPONENTS.length}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Visual Anchor Key Art */}
        <div className="relative min-h-[260px] overflow-hidden border-2 border-[#10131A] bg-[#10131A] manga-shadow lg:col-span-6">
          {!heroImgError ? (
            <img
              src={HERO_KEYART_URL}
              alt="Dynamic manga boxing clash with red glove impact and radial speed lines"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#14171F] p-8 text-center text-white">
              <div>
                <p className="font-display text-5xl font-black text-[#F59E0B]">IRON INK KO</p>
                <p className="mt-2 text-sm text-white/70">Manga Boxing Championship</p>
              </div>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#F59E0B]">Active Corner</p>
              <p className="font-display text-3xl font-black tracking-tight text-white">
                {boxer.name}
              </p>
              <p className="text-xs text-white/80">
                {boxer.nickname} · Power {boxer.stats.power} / Speed {boxer.stats.speed}
              </p>
            </div>
            <div className="hidden h-24 w-24 shrink-0 overflow-hidden border-2 border-white bg-[#F4F1EA] sm:block">
              <HeroPreviewCanvas boxer={boxer} punchTrigger={0} />
            </div>
          </div>
        </div>
      </section>

      {/* Three Villain Circuits Strip */}
      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#10131A] pb-3">
          <div>
            <h2 className="font-display text-4xl font-black tracking-tight text-[#10131A]">
              Choose Your Villain Circuit
            </h2>
            <p className="mt-1 text-sm text-[#525866]">
              {OPPONENTS.length} over-the-top comic-book bosses across Easy to Impossible difficulty tiers.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenRecords}
            className="touch-btn inline-flex min-h-[40px] items-center gap-1.5 text-xs font-bold text-[#10131A] underline decoration-[#10131A]/30 underline-offset-4 hover:decoration-[#DC2626]"
          >
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            View Records
          </button>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {CIRCUITS.map((circuit, index) => {
            const circuitBosses = OPPONENTS.filter((o) => o.circuit === circuit.id);
            const wins = circuitBosses.filter((o) => (progress.records[o.id]?.wins ?? 0) > 0).length;
            const hasErr = bannerErrors[circuit.id];

            return (
              <button
                key={circuit.id}
                type="button"
                onClick={() => onSelectCircuit(circuit.id)}
                className="group flex flex-col overflow-hidden border-2 border-[#10131A] bg-white text-left manga-shadow transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626]"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden border-b-2 border-[#10131A] bg-[#14171F]">
                  {!hasErr ? (
                    <img
                      src={circuit.bannerUrl}
                      alt={`${circuit.name} comic-book boxing boss artwork`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBannerErrors((prev) => ({...prev, [circuit.id]: true}))
                      }
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#14171F] text-white">
                      <Shield className="h-10 w-10 text-[#F59E0B]" />
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <p className="absolute bottom-3 left-4 text-xs font-semibold text-[#F59E0B]">
                    0{index + 1}. {circuit.tierLabel}
                  </p>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h3 className="font-display text-3xl font-black tracking-tight text-[#10131A]">
                      {circuit.name}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#525866]">
                      {circuit.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#10131A]/12 pt-3 text-xs font-semibold">
                    <span className="font-mono-num text-[#525866]">
                      Cleared: <strong className="text-[#10131A]">{wins}/3</strong>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#DC2626] transition-transform group-hover:translate-x-0.5">
                      Open Roster
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
