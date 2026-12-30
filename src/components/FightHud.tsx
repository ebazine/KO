import {ClipboardList, ListChecks, Pause, Play, Star, Volume2, VolumeX} from 'lucide-react';
import type {BoxerProfile, HudSnapshot, Opponent} from '../game/types';
import {BossPortrait, HeroBust} from './BossPortrait';

interface FightHudProps {
  hud: HudSnapshot;
  boxer: BoxerProfile;
  opponent: Opponent;
  maxRounds: number;
  paused: boolean;
  muted: boolean;
  onScout: () => void;
  onCombos: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
}

const pct = (value: number, max: number) => Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));

function clock(sec: number): string {
  return `${Math.floor(sec / 60)}:${(sec % 60).toString().padStart(2, '0')}`;
}

/** Health bar with a pale trail that shows how much the last exchange cost. */
function HealthBar({value, tone, flip, urgent}: {value: number; tone: string; flip?: boolean; urgent?: boolean}) {
  return (
    <div className={`hud-bar ${flip ? 'hud-bar-flip' : ''}`}>
      <div className="hud-bar-trail" style={{transform: `scaleX(${value / 100})`}} />
      <div
        className={`hud-bar-fill ${urgent ? 'hud-bar-urgent' : ''}`}
        style={{transform: `scaleX(${value / 100})`, backgroundImage: tone}}
      />
      <div className="hud-bar-ticks" />
    </div>
  );
}

function ThinBar({value, color, flip}: {value: number; color: string; flip?: boolean}) {
  return (
    <div className={`hud-thin ${flip ? 'hud-bar-flip' : ''}`}>
      <div style={{transform: `scaleX(${value / 100})`, backgroundColor: color}} />
    </div>
  );
}

/** Surname only on a phone, where the full name would be cut off. */
function Name({full}: {full: string}) {
  const words = full.split(' ');
  return (
    <>
      <span className="hidden sm:inline">{words.slice(0, -1).join(' ')} </span>
      {words[words.length - 1]}
    </>
  );
}

const HERO_TONE = 'linear-gradient(180deg, #FF9A7B 0%, #E5303F 45%, #A5162B 100%)';
const BOSS_TONE = 'linear-gradient(180deg, #8FC0FF 0%, #2F6FE4 45%, #1B3F97 100%)';
const LOW_TONE = 'linear-gradient(180deg, #FFE9A8 0%, #F2B83B 45%, #B4730C 100%)';
const ULTRA_TONE = 'linear-gradient(90deg, #7C3AED, #D946EF, #FDE047)';

export function FightHud({
  hud,
  boxer,
  opponent,
  maxRounds,
  paused,
  muted,
  onScout,
  onCombos,
  onToggleMute,
  onTogglePause,
}: FightHudProps) {
  const heroPct = pct(hud.heroHp, hud.heroMaxHp);
  const bossPct = pct(hud.bossHp, hud.bossMaxHp);
  const ultra = hud.bossHp >= 1 && hud.bossHp <= 3;
  const read = Math.round((hud.bossRead ?? 0) * 5);
  const rounds = hud.maxRounds ?? maxRounds;
  const label = hud.bossFatigued
    ? 'Gassed'
    : hud.bossStateLabel.charAt(0) + hud.bossStateLabel.slice(1).toLowerCase();
  const danger = ['INCOMING', 'COMBO!', 'DIRTY!', 'STRIKE'].includes(hud.bossStateLabel);
  const open = ['STUNNED', 'OPEN!', 'LOW BLOW!'].includes(hud.bossStateLabel) || hud.bossFatigued;

  return (
    <header className="hud pt-safe">
      <div className="mx-auto max-w-5xl px-2 pb-1.5 pt-1.5 sm:px-4">
        <div className="flex items-start gap-1.5 sm:gap-3">
          <div className={`hud-face hud-face-red ${heroPct < 30 ? 'hud-face-hurt' : ''}`}>
            <HeroBust boxer={boxer} />
          </div>
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex items-baseline justify-between gap-1">
              <span className="truncate font-display text-[17px] font-extrabold leading-none text-cream sm:text-xl"><Name full={boxer.name} /></span>
              <span className="text-[11px] font-bold tabular-nums leading-none text-mist">{hud.heroHp}</span>
            </div>
            <div className="mt-1"><HealthBar value={heroPct} tone={heroPct < 30 ? LOW_TONE : HERO_TONE} urgent={heroPct < 30} /></div>
            <div className="mt-1">
              <ThinBar value={pct(hud.heroStamina, hud.heroMaxStamina)} color={hud.heroFatigued ? '#FF5C63' : '#FFD37A'} />
            </div>
          </div>

          <div className={`hud-clock ${hud.roundTimeLeft <= 5 && !hud.roundBreakActive ? 'hud-clock-late' : ''}`}>
            <span className="text-[10px] font-bold leading-none text-mist">
              {hud.roundBreakActive ? 'Corner' : `Round ${hud.round}`}
            </span>
            <span className="font-display text-[26px] font-black leading-none tabular-nums text-cream sm:text-3xl">
              {hud.roundBreakActive ? `0:0${Math.max(1, hud.roundBreakTimeLeft ?? 1)}` : clock(hud.roundTimeLeft)}
            </span>
            <span className="mt-0.5 flex gap-1" aria-label="Rounds won">
              {Array.from({length: rounds}).map((_, idx) => {
                const winner = hud.roundWinners?.[idx];
                return (
                  <i
                    key={idx}
                    className={`block h-1.5 ${rounds > 5 ? 'w-1' : 'w-2.5'} ${
                      winner === 'hero'
                        ? 'bg-ember'
                        : winner === 'boss'
                          ? 'bg-corner'
                          : winner === 'even'
                            ? 'bg-brass'
                            : idx === hud.round - 1
                              ? 'bg-cream'
                              : 'bg-white/20'
                    }`}
                  />
                );
              })}
            </span>
          </div>

          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex items-baseline justify-between gap-1">
              <span className={`text-[11px] font-bold tabular-nums leading-none ${ultra ? 'text-brass' : 'text-mist'}`}>{hud.bossHp}</span>
              <span className="truncate font-display text-[17px] font-extrabold leading-none text-cream sm:text-xl"><Name full={opponent.name} /></span>
            </div>
            <div className="mt-1">
              <HealthBar flip value={bossPct} tone={ultra ? ULTRA_TONE : bossPct <= 25 ? LOW_TONE : BOSS_TONE} urgent={ultra || bossPct <= 25} />
            </div>
            <div className="mt-1">
              <ThinBar flip value={pct(hud.bossStamina, hud.bossMaxStamina)} color={hud.bossFatigued ? '#FF5C63' : '#9CC2FF'} />
            </div>
          </div>
          <div className={`hud-face hud-face-blue ${hud.bossEnraged ? 'hud-face-rage' : ''}`}>
            <BossPortrait opponent={opponent} />
          </div>
        </div>

        <div className="mt-1.5 flex items-center gap-2 text-[11px] font-bold">
          <span className="flex items-center gap-0.5" aria-label={`${hud.heroStars} stars`}>
            {[0, 1, 2].map((i) => (
              <Star key={i} className={`h-4 w-4 ${i < hud.heroStars ? 'fill-brass text-brass' : 'text-white/25'}`} strokeWidth={2.4} />
            ))}
          </span>
          <span className="tabular-nums text-mist">
            Cards {hud.judgeHeroScore ?? 10}–{hud.judgeBossScore ?? 10}
          </span>
          {(hud.heroFouls ?? 0) > 0 && <span className="text-ember">Fouls {hud.heroFouls}/3</span>}

          <span className="ml-auto flex items-center gap-1.5">
            <span className={`max-w-[96px] truncate ${open ? 'text-brass' : danger ? 'text-ember' : 'text-[#9CC2FF]'}`}>{label}</span>
            {hud.bossKnockdowns > 0 && <span className="text-mist">Down {hud.bossKnockdowns}</span>}
            <span
              className="flex items-center gap-1"
              title="How well he reads you. Mix your punches to bring it down."
              aria-label={`He reads you ${read} out of 5`}
            >
              <span className={read >= 4 ? 'text-ember' : 'text-mist'}>Reads</span>
              <span className="flex gap-[2px]">
                {[0, 1, 2, 3, 4].map((i) => (
                  <i key={i} className={`block h-3 w-1 ${i < read ? (read >= 4 ? 'bg-ember' : 'bg-[#B48CFF]') : 'bg-white/15'}`} />
                ))}
              </span>
            </span>
          </span>
          <span className="flex items-center gap-1">
            <button type="button" onClick={onScout} aria-label="Open strategy and scout notebook" className="hud-btn hidden sm:flex">
              <ClipboardList className="h-4 w-4" />
            </button>
            <button type="button" onClick={onCombos} aria-label="Show combo list" className="hud-btn hidden sm:flex">
              <ListChecks className="h-4 w-4" />
            </button>
            <button type="button" onClick={onToggleMute} aria-label={muted ? 'Unmute audio' : 'Mute audio'} className="hud-btn">
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button type="button" onClick={onTogglePause} aria-label={paused ? 'Resume fight' : 'Pause fight'} className="hud-btn">
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          </span>
        </div>
      </div>
    </header>
  );
}
