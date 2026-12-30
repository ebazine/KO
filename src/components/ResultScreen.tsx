import {ArrowRight, RotateCcw, ShoppingBag, Trophy} from 'lucide-react';
import {getPostFightCoachDebrief} from '../game/coach';
import {formatCash} from '../game/gear';
import {getCircuitMeta, getNextOpponent} from '../game/roster';
import {formatKoTime} from '../game/storage';
import type {OpponentScoutEntry} from '../game/scouting';
import type {BoxerProfile, FightResult, Opponent} from '../game/types';
import {BossPortrait, HeroPreviewCanvas} from './BossPortrait';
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
  const nextOpponent = result.victory ? getNextOpponent(opponent.id) : null;
  const unlockedStageMeta = result.stageUnlocked ? getCircuitMeta(result.stageUnlocked) : null;
  const earnedPoints = result.pointsGained ?? 0;

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-76px)] w-full max-w-4xl flex-col justify-center px-4 py-8 sm:px-6">
      <div className="overflow-hidden border-2 border-[#10131A] bg-white manga-shadow">
        {/* Banner */}
        <div
          className={`border-b-2 border-[#10131A] px-6 py-5 text-white ${
            result.method === 'ULTRA KO'
              ? 'bg-gradient-to-r from-[#1E1B4B] via-[#4C1D95] to-[#991B1B]'
              : result.victory
                ? 'bg-[#10131A]'
                : 'bg-[#7F1D1D]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[#FDE047]">
                {result.method === 'ULTRA KO'
                  ? 'SUPER FINISHER · RING STOPPAGE'
                  : result.victory
                    ? 'Bout Won'
                    : 'Bout Lost'}{' '}
                · Round {result.round} · {result.method}
              </p>
              <h1 className="mt-1 font-display text-6xl font-black leading-none tracking-tight">
                {result.journeyCompletedNow
                  ? 'UNDISPUTED CHAMPION!'
                  : result.method === 'ULTRA KO'
                    ? 'ULTRA K.O.!!'
                    : result.method === 'DQ'
                      ? 'DISQUALIFIED!'
                      : result.victory
                        ? 'VICTORY!'
                        : result.decisionType
                          ? 'LOST BY DECISION'
                          : 'DOWN FOR TEN'}
              </h1>
            </div>
            <div className="flex flex-col items-center justify-center border-2 border-[#F59E0B] bg-[#14171F] px-5 py-2">
              <span className="text-[11px] font-semibold text-white/70">Grade</span>
              <span className="font-display text-5xl font-black leading-none text-[#F59E0B]">
                {result.grade}
              </span>
            </div>
          </div>
        </div>

        {/* XP / Cash Purse / Level Up / Stage Unlock Progression Banner */}
        {(result.xpGained || result.cashEarned || result.leveledUp || unlockedStageMeta || result.journeyCompletedNow) && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#10131A] bg-[#FEF3C7] px-6 py-3 text-xs font-bold text-[#10131A]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {result.xpGained != null && (
                <span className="font-mono-num text-[#B45309]">+{result.xpGained} XP</span>
              )}
              {result.cashEarned != null && (
                <span className="font-mono-num text-[#059669]">+{formatCash(result.cashEarned)} Purse</span>
              )}
              {(result.foulCount ?? 0) > 0 && (
                <span className="font-mono-num text-[#DC2626]">
                  Fouls: {result.foulCount}
                  {(result.heroPenaltyPts ?? 0) > 0 ? ` (-${result.heroPenaltyPts} pt)` : ''}
                </span>
              )}
              {result.leveledUp && (
                <span className="text-[#DC2626]">
                  Level Up! Now Level {result.newLevel}
                </span>
              )}
              {unlockedStageMeta && (
                <span className="text-[#059669]">
                  Stage Unlocked: {unlockedStageMeta.name}
                </span>
              )}
              {result.journeyCompletedNow && (
                <span className="text-[#10131A]">
                  Passed all 7 stages!
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {earnedPoints > 0 && (
                <button
                  type="button"
                  onClick={onOpenStudio}
                  className="touch-btn border-2 border-[#10131A] bg-[#DC2626] px-3 py-1 text-xs font-bold text-white hover:bg-[#B91C1C]"
                >
                  Spend +{earnedPoints} Points
                </button>
              )}
              <button
                type="button"
                onClick={onOpenShop}
                className="touch-btn inline-flex items-center gap-1 border-2 border-[#10131A] bg-[#10131A] px-3 py-1 text-xs font-bold text-[#FDE047]"
              >
                <ShoppingBag className="h-3 w-3" aria-hidden="true" />
                Gear Shop
              </button>
            </div>
          </div>
        )}

        <div className="grid gap-6 p-6 sm:grid-cols-12">
          <div className="flex items-center justify-center sm:col-span-4">
            <div className="h-44 w-44 overflow-hidden border-2 border-[#10131A] bg-[#F4F1EA]">
              {result.victory ? (
                <HeroPreviewCanvas boxer={boxer} punchTrigger={1} />
              ) : (
                <BossPortrait opponent={opponent} />
              )}
            </div>
          </div>

          <div className="flex flex-col justify-center sm:col-span-8">
            <p className="text-sm text-[#525866]">
              {result.method === 'ULTRA KO'
                ? `${boxer.name} obliterated ${opponent.name} (${opponent.country}) out of his boots with a Super Punch ULTRA K.O. in ${formatKoTime(result.elapsedMs)}!${result.isNewBest ? ' New personal best!' : ''}`
                : result.method === 'DQ'
                  ? `The referee waved off the bout and DISQUALIFIED ${boxer.name} for repeated fouls against ${opponent.name}! Watch the illegal low blows or ditch hot contraband before the next bout.`
                  : result.victory
                    ? `${boxer.name} defeated ${opponent.name} (${opponent.country}) in ${formatKoTime(result.elapsedMs)}.${result.isNewBest ? ' New personal best!' : ''}`
                    : `${opponent.name} caught ${boxer.name} off guard. Upgrade your gloves or ultralight kit in the Shop, train up your attributes, and come back stronger.`}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="border-2 border-[#10131A] bg-[#F4F1EA] p-3">
                <p className="text-[11px] font-semibold text-[#525866]">Time</p>
                <p className="font-mono-num text-xl font-bold text-[#10131A]">
                  {formatKoTime(result.elapsedMs)}
                </p>
              </div>
              <div className="border-2 border-[#10131A] bg-[#F4F1EA] p-3">
                <p className="text-[11px] font-semibold text-[#525866]">Counters</p>
                <p className="font-mono-num text-xl font-bold text-[#10131A]">
                  {result.countersLanded}
                </p>
              </div>
              <div className="border-2 border-[#10131A] bg-[#F4F1EA] p-3">
                <p className="text-[11px] font-semibold text-[#525866]">Max Combo</p>
                <p className="font-mono-num text-xl font-bold text-[#F59E0B]">
                  {result.maxCombo ?? 0} hit
                </p>
              </div>
              <div className="border-2 border-[#10131A] bg-[#F4F1EA] p-3">
                <p className="text-[11px] font-semibold text-[#525866]">Combos</p>
                <p className="font-mono-num text-xl font-bold text-[#10131A]">
                  {result.combosCompleted ?? 0}
                </p>
              </div>
              <div className="col-span-2 border-2 border-[#10131A] bg-[#F4F1EA] p-3 sm:col-span-1">
                <p className="text-[11px] font-semibold text-[#525866]">Score</p>
                <p className="font-mono-num text-xl font-bold text-[#DC2626]">{result.score}</p>
              </div>
            </div>

            {result.judgeTotals && result.judgeTotals.length > 0 && (
              <div className="mt-4 border-2 border-[#10131A] bg-[#14171F] p-3 text-white">
                <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#F59E0B]">
                    Official Judges&apos; Cards
                  </span>
                  <span className="text-[10px] font-bold text-white/75">
                    {result.method === 'ULTRA KO'
                      ? 'RING MEDIC CALLED — ULTRA K.O.!!'
                      : result.method === 'DECISION' && result.decisionType
                        ? `${result.decisionType} DECISION`
                        : result.method === 'TKO'
                          ? '3-KNOCKDOWN T.K.O.'
                          : result.method === 'KO'
                            ? 'STOPPED BY REF (K.O.)'
                            : 'BOUT RESULT'}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {result.judgeTotals.map((card) => (
                    <div
                      key={card.judge}
                      className="border border-white/15 bg-[#1D222E] px-2.5 py-1.5 text-center"
                    >
                      <p className="text-[10px] font-semibold text-white/65">Judge {card.judge}</p>
                      <p className="font-mono-num text-base font-bold text-white">
                        {card.hero}–{card.boss}
                      </p>
                    </div>
                  ))}
                </div>
                {result.judgeCards && result.judgeCards.length > 0 && (
                  <p className="mt-2 text-center font-mono-num text-[10px] text-white/60">
                    Rounds:{' '}
                    {result.judgeCards
                      .map((c) => `R${c.round} (${c.hero}–${c.boss})`)
                      .join(' · ')}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0 border-t-2 border-[#10131A] bg-white px-3 py-3 sm:px-6">
          <CoachCard
            {...getPostFightCoachDebrief(result, opponent)}
            label="Corner Debrief"
          />
        </div>

        {onSaveScoutEntry && (
          <div className="border-t-2 border-[#10131A] bg-[#F4F1EA] px-4 py-4 sm:px-6">
            <StrategyNotebookPanel
              opponent={opponent}
              entry={scoutEntry}
              onSave={onSaveScoutEntry}
              variant="light"
              compact
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#10131A] bg-[#F4F1EA] px-6 py-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onBackToCircuits}
              className="touch-btn min-h-[44px] border-2 border-[#10131A] bg-white px-4 py-2 text-xs font-bold text-[#10131A] hover:bg-[#E7E2D7]"
            >
              Journey Map
            </button>
            <button
              type="button"
              onClick={onOpenStudio}
              className="touch-btn min-h-[44px] border-2 border-[#10131A] bg-white px-4 py-2 text-xs font-bold text-[#10131A] hover:bg-[#E7E2D7]"
            >
              {earnedPoints > 0 ? `Spend Points (+${earnedPoints})` : 'Upgrade Stats'}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onRematch}
              className="touch-btn inline-flex min-h-[44px] items-center gap-1.5 border-2 border-[#10131A] bg-[#10131A] px-5 py-2 text-sm font-bold text-white hover:bg-[#232836]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Rematch
            </button>
            {nextOpponent ? (
              <button
                type="button"
                onClick={() => onNextOpponent(nextOpponent)}
                className="touch-btn inline-flex min-h-[44px] items-center gap-2 border-2 border-[#10131A] bg-[#DC2626] px-6 py-2 text-sm font-bold text-white manga-shadow-sm hover:bg-[#B91C1C]"
              >
                Next: {nextOpponent.name}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : result.victory ? (
              <button
                type="button"
                onClick={onBackToCircuits}
                className="touch-btn inline-flex min-h-[44px] items-center gap-2 border-2 border-[#10131A] bg-[#F59E0B] px-6 py-2 text-sm font-bold text-[#10131A]"
              >
                <Trophy className="h-4 w-4" aria-hidden="true" />
                Passed All!
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
