import {ArrowRight, Lock, Shield, Trophy, User} from 'lucide-react';
import {useState} from 'react';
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
import {
  CIRCUITS,
  getOpponentIdsForStage,
  HERO_KEYART_URL,
  OPPONENTS,
} from '../game/roster';
import type {BoxerProfile, PlayerProgress, StageId} from '../game/types';
import {HeroPreviewCanvas} from './BossPortrait';
import {CoachCard} from './CoachCard';
import {PWAInstallButton} from './PWAInstallButton';

interface TitleScreenProps {
  boxer: BoxerProfile;
  progress: PlayerProgress;
  onStartQuickFight: () => void;
  onSelectCircuit: (stage: StageId) => void;
  onOpenTraining: () => void;
  onOpenStudio: () => void;
  onOpenRecords: () => void;
}

export function TitleScreen({
  boxer,
  progress,
  onStartQuickFight,
  onSelectCircuit,
  onOpenTraining,
  onOpenStudio,
  onOpenRecords,
}: TitleScreenProps) {
  const [heroImgError, setHeroImgError] = useState(false);
  const [bannerErrors, setBannerErrors] = useState<Record<string, boolean>>({});
  const defeatedCount = OPPONENTS.filter((o) => (progress.records[o.id]?.wins ?? 0) > 0).length;
  const levelInfo = computeLevelInfo(progress.totalXp ?? 0);
  const unspentPoints = getUnspentAttributePoints(
    boxer.stats,
    progress,
    getOpponentIdsForStage,
    boxer.skills,
  );
  const worldChampWon = (progress.records['wld-dmitri-kuznetsov']?.wins ?? 0) > 0;
  const journeyTitle = getJourneyTitle(progress, getOpponentIdsForStage, worldChampWon);
  const ovr = getOverallRating(boxer.stats, boxer.skills);
  const coachMsg = getHomeCoachLine(progress, unspentPoints, levelInfo.level, worldChampWon);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-10">
      {/* Hero Split Poster */}
      <section className="grid items-stretch gap-6 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col justify-between border-2 border-[#10131A] bg-white p-4 manga-shadow sm:p-8 lg:col-span-6">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#525866]">
              Career Journey · Block to World Finals
            </p>
            <h1 className="mt-3 font-display text-5xl font-black leading-[0.92] tracking-tight text-[#10131A] text-balance sm:text-7xl">
              Rise from the block. Conquer the world.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#232836]">
              Start under a basement bulb and climb through seven escalating stages—from your local
              block and district halls to national arenas and international world championships. Level
              up after every bout to upgrade your speed, power, stamina, chin, guard, and reflex.
            </p>
          </div>

          <div className="mt-7 space-y-5">
            {/* Level & XP Strip */}
            <div className="border-2 border-[#10131A] bg-[#F4F1EA] p-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="font-bold text-[#10131A]">
                  Level {levelInfo.level} · {journeyTitle}
                </span>
                <span className="font-mono-num text-[#525866]">
                  {levelInfo.xpIntoLevel}/{levelInfo.xpNeeded} XP · OVR {ovr}
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden border border-[#10131A] bg-white">
                <div
                  className="h-full bg-[#DC2626] transition-[width] duration-300"
                  style={{width: `${Math.round(levelInfo.progressRatio * 100)}%`}}
                />
              </div>
              {unspentPoints > 0 && (
                <p className="mt-2 text-xs font-bold text-[#DC2626]">
                  {unspentPoints} skill {unspentPoints === 1 ? 'point' : 'points'} ready for Boxing Techniques &amp; Attributes
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStartQuickFight}
                className="touch-btn inline-flex min-h-[48px] items-center gap-2.5 whitespace-nowrap shrink-0 border-2 border-[#10131A] bg-[#DC2626] px-6 py-3 text-sm font-bold text-white manga-shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-[#B91C1C] active:translate-y-0"
              >
                Next Bout
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenTraining}
                className="touch-btn inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap shrink-0 border-2 border-[#10131A] bg-[#F59E0B] px-5 py-3 text-sm font-bold text-[#10131A] transition-colors hover:bg-[#D97706]"
              >
                {progress.trainingCompleted ? 'Training Gym' : 'Tutorial & Gym'}
              </button>
              <button
                type="button"
                onClick={onOpenStudio}
                className="touch-btn inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap shrink-0 border-2 border-[#10131A] bg-[#F4F1EA] px-5 py-3 text-sm font-bold text-[#10131A] transition-colors hover:bg-[#E7E2D7]"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                {unspentPoints > 0 ? `Upgrade Boxer (+${unspentPoints})` : 'Boxer Studio'}
              </button>
              <PWAInstallButton />
            </div>

            <CoachCard text={coachMsg.text} mood={coachMsg.mood} />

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
                Contenders KO&apos;d: <strong className="text-[#10131A]">{defeatedCount}/{OPPONENTS.length}</strong>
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
                <p className="mt-2 text-sm text-white/70">World Journey Boxing</p>
              </div>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#F59E0B]">
                Lv {levelInfo.level} · {journeyTitle}
              </p>
              <p className="font-display text-3xl font-black tracking-tight text-white">
                {boxer.name}
              </p>
              <p className="text-xs text-white/80 font-mono-num">
                PWR {boxer.stats.power} · SPD {boxer.stats.speed} · STA {boxer.stats.stamina} · CHN {boxer.stats.chin} · GRD {boxer.stats.guard} · RFX {boxer.stats.reflex}
              </p>
            </div>
            <div className="hidden h-24 w-24 shrink-0 overflow-hidden border-2 border-white bg-[#F4F1EA] sm:block">
              <HeroPreviewCanvas boxer={boxer} punchTrigger={0} />
            </div>
          </div>
        </div>
      </section>

      {/* 7-Stage Boxing Journey Map */}
      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#10131A] pb-3">
          <div>
            <h2 className="font-display text-4xl font-black tracking-tight text-[#10131A]">
              Road to the World Crown
            </h2>
            <p className="mt-1 text-sm text-[#525866]">
              Win {WINS_PER_STAGE_TO_UNLOCK} bouts in a stage to advance. Fight across {OPPONENTS.length} local and international boxers to pass them all.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenRecords}
            className="touch-btn inline-flex min-h-[40px] items-center gap-1.5 text-xs font-bold text-[#10131A] underline decoration-[#10131A]/30 underline-offset-4 hover:decoration-[#DC2626]"
          >
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            Career Records
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CIRCUITS.map((stage) => {
            const ids = getOpponentIdsForStage(stage.id);
            const wins = countWinsInStage(stage.id, progress, ids);
            const unlocked = isStageUnlocked(stage.id, progress, getOpponentIdsForStage);
            const clearedAll = wins >= ids.length;
            const hasErr = bannerErrors[stage.id];
            const isFinalStage = stage.id === 'world';

            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => onSelectCircuit(stage.id)}
                className={`group flex flex-col overflow-hidden border-2 border-[#10131A] bg-white text-left manga-shadow transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] ${
                  isFinalStage ? 'sm:col-span-2' : ''
                } ${!unlocked ? 'opacity-80' : ''}`}
              >
                <div className={`relative w-full overflow-hidden border-b-2 border-[#10131A] bg-[#14171F] ${isFinalStage ? 'aspect-[21/9]' : 'aspect-[16/9]'}`}>
                  {!hasErr ? (
                    <img
                      src={stage.bannerUrl}
                      alt={`${stage.name} boxing arena artwork`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBannerErrors((prev) => ({...prev, [stage.id]: true}))
                      }
                      className={`h-full w-full object-cover transition-transform duration-200 group-hover:scale-105 ${
                        !unlocked ? 'grayscale' : ''
                      }`}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#14171F] text-white">
                      <Shield className="h-9 w-9 text-[#F59E0B]" />
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#F59E0B]">
                      0{stage.stageNumber}. {stage.scopeLabel}
                    </span>
                    {!unlocked && (
                      <span className="inline-flex items-center gap-1 text-white/85">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        Locked
                      </span>
                    )}
                    {clearedAll && (
                      <span className="font-bold text-[#4ADE80]">Cleared</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="font-display text-3xl font-black leading-none tracking-tight text-[#10131A]">
                      {stage.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#525866]">
                      {stage.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#10131A]/12 pt-3 text-xs font-semibold">
                    <span className="font-mono-num text-[#525866]">
                      Wins: <strong className="text-[#10131A]">{wins}/{ids.length}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#DC2626] transition-transform group-hover:translate-x-0.5">
                      {unlocked ? 'View Bouts' : 'Preview'}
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
