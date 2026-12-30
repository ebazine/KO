import {ArrowRight, Star} from 'lucide-react';
import {getPreFightCoachBrief} from '../game/coach';
import {DIFFICULTY_TIERS, getOpponentTierLabel} from '../game/difficulty';
import {computeBoxerGearModifiers, getBoutRoundConfig} from '../game/gear';
import {getCircuitMeta} from '../game/roster';
import {getFighterArchetype, getTopMasteredSkills} from '../game/skills';
import type {OpponentScoutEntry} from '../game/scouting';
import {getOpponentFightStyle} from '../game/styles';
import type {BoxerProfile, DifficultyTier, Opponent} from '../game/types';
import {BossPortrait, HeroPreviewCanvas} from './BossPortrait';
import {CoachCard} from './CoachCard';
import {StrategyNotebookPanel} from './StrategyNotebookPanel';

interface IntroSplashProps {
  boxer: BoxerProfile;
  opponent: Opponent;
  difficultyTier: DifficultyTier;
  scoutEntry?: OpponentScoutEntry | null;
  onSaveScoutEntry?: (next: OpponentScoutEntry) => void;
  onChangeDifficulty: (tier: DifficultyTier) => void;
  onStartFight: () => void;
  onBack: () => void;
}

export function IntroSplash({
  boxer,
  opponent,
  difficultyTier,
  scoutEntry,
  onSaveScoutEntry,
  onChangeDifficulty,
  onStartFight,
  onBack,
}: IntroSplashProps) {
  const stage = getCircuitMeta(opponent.circuit);
  const fightStyle = getOpponentFightStyle(opponent);
  const roundCfg = getBoutRoundConfig(opponent.stage);
  const gearMods = computeBoxerGearModifiers(boxer.equippedGear);
  const heroArchetype = getFighterArchetype(boxer.skills);
  const heroTopSkills = getTopMasteredSkills(boxer.skills, 3);

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-76px)] w-full max-w-6xl flex-col justify-center px-4 py-8 sm:px-6 lg:px-8">
      <div className="overflow-hidden border-2 border-[#10131A] bg-[#10131A] manga-shadow">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#10131A] bg-[#F59E0B] px-5 py-2.5 text-xs font-bold text-[#10131A]">
          <span>
            Stage {stage.stageNumber}: {stage.name} · Bout {opponent.rank}
          </span>
          <span className="font-mono-num">
            {roundCfg.maxRounds} Rounds · 0:20 Each · 3-Knockdown TKO
            {gearMods.refSuspicion > 0 ? ` · Ref Heat ${gearMods.refSuspicion}%` : ''}
          </span>
        </div>

        <div className="grid gap-0 md:grid-cols-11">
          {/* Hero Side */}
          <div className="flex flex-col bg-[#F4F1EA] p-6 md:col-span-5">
            <div className="mx-auto aspect-square w-48 overflow-hidden border-2 border-[#10131A] bg-white manga-shadow-sm sm:w-56">
              <HeroPreviewCanvas boxer={boxer} punchTrigger={0} />
            </div>
            <div className="mt-5 text-center">
              <p className="text-xs font-bold text-[#DC2626]">Challenger</p>
              <h2 className="font-display text-4xl font-black leading-none text-[#10131A]">
                {boxer.name}
              </h2>
              <p className="mt-1 text-xs font-semibold text-[#525866]">
                {boxer.nickname} · {heroArchetype}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-x-3 gap-y-1 border-t border-[#10131A]/15 pt-3 font-mono-num text-xs text-[#232836]">
                <span>PWR {boxer.stats.power}</span>
                <span>SPD {boxer.stats.speed}</span>
                <span>STA {boxer.stats.stamina}</span>
                <span>CHN {boxer.stats.chin}</span>
                <span>GRD {boxer.stats.guard}</span>
                <span>RFX {boxer.stats.reflex}</span>
              </div>
              {heroTopSkills.length > 0 && (
                <p className="mt-2 font-mono-num text-[11px] font-bold text-[#DC2626]">
                  {heroTopSkills.map((sk) => `${sk.name} Lv ${sk.rank}`).join(' · ')}
                </p>
              )}
            </div>
          </div>

          {/* Center VS */}
          <div className="flex items-center justify-center bg-[#DC2626] px-4 py-4 md:col-span-1 md:py-0">
            <span className="font-display text-5xl font-black italic tracking-tight text-white">
              VS
            </span>
          </div>

          {/* Opponent Side */}
          <div className="flex flex-col bg-[#14171F] p-6 text-white md:col-span-5">
            <div className="mx-auto aspect-square w-48 overflow-hidden border-2 border-[#F59E0B] bg-[#10131A] sm:w-56">
              <BossPortrait opponent={opponent} />
            </div>
            <div className="mt-5 text-center">
              <p className="text-xs font-bold text-[#F59E0B]">
                {opponent.title} · {opponent.city} ({opponent.country}) · {opponent.record}
              </p>
              <h2 className="font-display text-4xl font-black leading-none text-white">
                {opponent.name}
              </h2>
              <div className="mt-2 flex items-center justify-center gap-0.5">
                {Array.from({length: 5}).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${
                      i < opponent.difficulty
                        ? 'fill-[#F59E0B] text-[#F59E0B]'
                        : 'text-white/25'
                    }`}
                  />
                ))}
                <span className="ml-2 text-xs font-bold text-[#F59E0B]">
                  {getOpponentTierLabel(opponent.difficulty)}
                </span>
              </div>
              <p className="mt-3 text-xs font-bold" style={{color: fightStyle.accentColor}}>
                Style: {fightStyle.label}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-white/70">
                {fightStyle.traitBadge}
              </p>
              <p className="mt-2 border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-white/85">
                <strong className="text-[#FDE047]">Punch Tell ({fightStyle.tellLabel}):</strong>{' '}
                {fightStyle.tellCue}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-white/80">
                <strong className="text-[#F59E0B]">Game Plan:</strong> {fightStyle.strategyTip}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/70">
                <strong className="text-[#F59E0B]">Corner Tip:</strong> {opponent.tellHint}
              </p>
            </div>
          </div>
        </div>

        <div className="min-w-0 border-t-2 border-[#10131A] bg-[#F4F1EA] px-3 py-3 sm:px-5">
          <CoachCard
            {...getPreFightCoachBrief(opponent, fightStyle, boxer)}
            label="Pre-Fight Game Plan"
          />
        </div>

        {onSaveScoutEntry && (
          <div className="border-t-2 border-[#10131A] bg-[#14171F] px-5 py-4 sm:px-6">
            <StrategyNotebookPanel
              opponent={opponent}
              entry={scoutEntry}
              onSave={onSaveScoutEntry}
              variant="dark"
              compact
            />
          </div>
        )}

        <div className="border-t-2 border-[#10131A] bg-[#14171F] px-6 py-3 text-white">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs">
            <span className="font-bold text-[#F59E0B]">Signature Combos</span>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-white/85">
              <span>
                <strong className="text-white">KO Finisher:</strong> Jab → Cross → Star (2.20× KO)
              </span>
              <span>
                <strong className="text-[#38BDF8]">Slip-Strike:</strong> Slip L → Cross → L Hook (2.05× · +1 Star)
              </span>
              <span>
                <strong className="text-[#F59E0B]">Dempsey Roll:</strong> L Hook → R Hook → L Hook → R Hook (2.30× · +1 Star)
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#10131A] bg-[#0E1117] px-6 py-3 text-white">
          <span className="text-xs font-bold text-white/80">Ring Difficulty</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {DIFFICULTY_TIERS.map((tier) => {
              const selected = tier.id === difficultyTier;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => onChangeDifficulty(tier.id)}
                  className={`touch-btn min-h-[34px] border px-2.5 text-xs font-bold transition-colors ${
                    selected
                      ? 'border-white text-white'
                      : 'border-white/20 bg-white/5 text-white/70 hover:text-white'
                  }`}
                  style={selected ? {backgroundColor: tier.accentColor} : undefined}
                >
                  {tier.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#10131A] bg-white px-6 py-4">
          <button
            type="button"
            onClick={onBack}
            className="touch-btn min-h-[44px] border-2 border-[#10131A] bg-[#F4F1EA] px-5 py-2 text-sm font-bold text-[#10131A] hover:bg-[#E7E2D7]"
          >
            Back to Journey
          </button>
          <button
            type="button"
            onClick={onStartFight}
            className="touch-btn inline-flex min-h-[48px] items-center gap-2 border-2 border-[#10131A] bg-[#DC2626] px-8 py-2.5 text-base font-bold text-white manga-shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-[#B91C1C]"
          >
            Ring the Bell
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
