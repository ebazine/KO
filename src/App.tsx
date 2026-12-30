/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {Dumbbell, House, ShoppingBag, Swords, Trophy, UserRound} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {BoxerStudioScreen} from './components/BoxerStudioScreen';
import {CircuitSelectScreen} from './components/CircuitSelectScreen';
import {FightArena} from './components/FightArena';
import {GearShopScreen} from './components/GearShopScreen';
import {IntroSplash} from './components/IntroSplash';
import {RecordsScreen} from './components/RecordsScreen';
import {ResultScreen} from './components/ResultScreen';
import {TitleScreen} from './components/TitleScreen';
import {TrainingGym} from './components/TrainingGym';
import {soundEngine} from './game/audio';
import {
  DEFAULT_EQUIPPED_GEAR,
  DEFAULT_OWNED_GEAR,
  MAX_ACTIVE_CHEATS,
  STARTING_CASH,
  formatCash,
  type CheatId,
  type EquippedGear,
  type GearItem,
} from './game/gear';
import {preloadStageBackdrops} from './game/renderer';
import {
  getUnspentAttributePoints,
  isStageUnlocked,
} from './game/progression';
import {
  DEFAULT_BOXER,
  getOpponentById,
  getOpponentIdsForStage,
  getOpponentsByCircuit,
  OPPONENTS,
} from './game/roster';
import {
  applyFightResult,
  loadBoxer,
  loadProgress,
  saveBoxer,
  saveProgress,
} from './game/storage';
import type {OpponentScoutEntry} from './game/scouting';
import type {
  BoxerProfile,
  DifficultyTier,
  FightResult,
  Opponent,
  PlayerProgress,
  ScreenId,
  StageId,
} from './game/types';

export default function App() {
  const [screen, setScreen] = useState<ScreenId>('TITLE');
  const [boxer, setBoxer] = useState<BoxerProfile>(() => loadBoxer());
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [selectedStage, setSelectedStage] = useState<StageId>('block');
  const [activeOpponent, setActiveOpponent] = useState<Opponent>(() => OPPONENTS[0]);
  const [lastResult, setLastResult] = useState<FightResult | null>(null);
  const [fightInstanceId, setFightInstanceId] = useState(1);
  const [shortIntro, setShortIntro] = useState(false);

  useEffect(() => {
    preloadStageBackdrops();
  }, []);

  // Every screen opens at the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);

  useEffect(() => {
    soundEngine.setMuted(progress.muted);
  }, [progress.muted]);

  const unspentPoints = getUnspentAttributePoints(
    boxer.stats,
    progress,
    getOpponentIdsForStage,
    boxer.skills,
  );
  const currentCash = typeof progress.cash === 'number' ? progress.cash : STARTING_CASH;
  const equippedGear: EquippedGear = progress.equippedGear ?? DEFAULT_EQUIPPED_GEAR;
  const activeBoxer = useMemo<BoxerProfile>(() => ({...boxer, equippedGear}), [boxer, equippedGear]);

  const applyGearSelection = (prevEq: EquippedGear, item: GearItem): EquippedGear => {
    if (item.category === 'gloves') return {...prevEq, gloves: item.id};
    if (item.category === 'apparel') return {...prevEq, apparel: item.id};
    if (item.category === 'protection') return {...prevEq, protection: item.id};
    const cid = item.id as CheatId;
    if (prevEq.cheats.includes(cid)) {
      return {...prevEq, cheats: prevEq.cheats.filter((c) => c !== cid)};
    }
    if (prevEq.cheats.length >= MAX_ACTIVE_CHEATS) return prevEq;
    return {...prevEq, cheats: [...prevEq.cheats, cid]};
  };

  const handleBuyAndEquipGear = (item: GearItem) => {
    setProgress((prev) => {
      const cash = typeof prev.cash === 'number' ? prev.cash : STARTING_CASH;
      const owned = prev.ownedGear ?? DEFAULT_OWNED_GEAR;
      if (owned.includes(item.id) || cash < item.price) return prev;
      const nextEq = applyGearSelection(prev.equippedGear ?? DEFAULT_EQUIPPED_GEAR, item);
      const next: PlayerProgress = {
        ...prev,
        cash: cash - item.price,
        ownedGear: [...owned, item.id],
        equippedGear: nextEq,
      };
      saveProgress(next);
      return next;
    });
  };

  const handleToggleEquipGear = (item: GearItem) => {
    setProgress((prev) => {
      const nextEq = applyGearSelection(prev.equippedGear ?? DEFAULT_EQUIPPED_GEAR, item);
      const next: PlayerProgress = {...prev, equippedGear: nextEq};
      saveProgress(next);
      return next;
    });
  };

  const handleSaveBoxer = (next: BoxerProfile) => {
    setBoxer(next);
    saveBoxer(next);
  };

  const handleChallengeOpponent = (opponent: Opponent) => {
    setSelectedStage(opponent.stage);
    setActiveOpponent(opponent);
    setScreen('INTRO');
  };

  const nextUndefeated = OPPONENTS.find(
    (o) =>
      isStageUnlocked(o.stage, progress, getOpponentIdsForStage) &&
      (progress.records[o.id]?.wins ?? 0) === 0,
  );
  const fallbackStage = isStageUnlocked(selectedStage, progress, getOpponentIdsForStage)
    ? selectedStage
    : 'block';
  const nextOpponent = nextUndefeated ?? getOpponentsByCircuit(fallbackStage)[0];

  const handleQuickFight = () => handleChallengeOpponent(nextOpponent);

  const handleFightFinish = (result: FightResult) => {
    const outcome = applyFightResult(progress, result);
    setProgress(outcome.nextProgress);
    setLastResult({
      ...result,
      isNewBest: outcome.isNewBest,
      xpGained: outcome.xpGained,
      cashEarned: outcome.cashEarned,
      leveledUp: outcome.leveledUp,
      newLevel: outcome.newLevel,
      pointsGained: outcome.pointsGained,
      stageUnlocked: outcome.stageUnlocked,
      journeyCompletedNow: outcome.journeyCompletedNow,
    });
    setScreen('RESULT');
  };

  const handleToggleMute = () => {
    setProgress((prev) => {
      const next = {...prev, muted: !prev.muted};
      saveProgress(next);
      return next;
    });
  };

  const handleToggleReducedMotion = () => {
    setProgress((prev) => {
      const next = {...prev, reducedMotion: !prev.reducedMotion};
      saveProgress(next);
      return next;
    });
  };

  const handleChangeDifficulty = (tier: DifficultyTier) => {
    setProgress((prev) => {
      const next = {...prev, difficultyTier: tier};
      saveProgress(next);
      return next;
    });
  };

  const handleSaveScoutEntry = (entry: OpponentScoutEntry) => {
    setProgress((prev) => {
      const next: PlayerProgress = {
        ...prev,
        scoutNotes: {
          ...(prev.scoutNotes ?? {}),
          [entry.opponentId]: entry,
        },
      };
      saveProgress(next);
      return next;
    });
  };

  const handleCompleteTraining = () => {
    setProgress((prev) => {
      if (prev.trainingCompleted) return prev;
      const next: PlayerProgress = {
        ...prev,
        trainingCompleted: true,
        totalXp: (prev.totalXp ?? 0) + 120,
        cash: (typeof prev.cash === 'number' ? prev.cash : STARTING_CASH) + 250,
      };
      saveProgress(next);
      return next;
    });
  };

  const handleResetRecords = () => {
    const next: PlayerProgress = {
      ...progress,
      records: {},
      totalWins: 0,
      totalLosses: 0,
      totalKnockdowns: 0,
      totalXp: 0,
      cash: STARTING_CASH,
      ownedGear: [...DEFAULT_OWNED_GEAR],
      equippedGear: {...DEFAULT_EQUIPPED_GEAR, cheats: []},
      journeyCompleted: false,
      trainingCompleted: false,
      scoutNotes: {},
    };
    setProgress(next);
    saveProgress(next);
    setBoxer(DEFAULT_BOXER);
    saveBoxer(DEFAULT_BOXER);
    setSelectedStage('block');
  };

  if (import.meta.env.DEV) {
    (window as unknown as Record<string, unknown>).__koApp = {
      fight: (id: string, tier: DifficultyTier) => {
        handleChangeDifficulty(tier);
        setActiveOpponent(getOpponentById(id));
        setFightInstanceId((n) => n + 1);
        setScreen('FIGHT');
      },
      go: (next: ScreenId, id?: string) => {
        if (id) setActiveOpponent(getOpponentById(id));
        setScreen(next);
      },
      result: handleFightFinish,
    };
  }

  if (screen === 'FIGHT') {
    return (
      <FightArena
        key={`${activeOpponent.id}-${fightInstanceId}`}
        boxer={activeBoxer}
        opponent={activeOpponent}
        difficultyTier={progress.difficultyTier}
        muted={progress.muted}
        reducedMotion={progress.reducedMotion}
        scoutEntry={progress.scoutNotes?.[activeOpponent.id] ?? null}
        onSaveScoutEntry={handleSaveScoutEntry}
        heroRecord={`${progress.totalWins}–${progress.totalLosses}`}
        shortIntro={shortIntro}
        onToggleMute={handleToggleMute}
        onExit={() => setScreen('CIRCUITS')}
        onFinish={handleFightFinish}
      />
    );
  }

  const tabs: {id: ScreenId; label: string; icon: typeof House; badge?: string}[] = [
    {id: 'TITLE', label: 'Home', icon: House},
    {id: 'CIRCUITS', label: 'Fights', icon: Swords},
    {id: 'TRAINING', label: 'Gym', icon: Dumbbell},
    {id: 'STUDIO', label: 'Boxer', icon: UserRound, badge: unspentPoints > 0 ? `+${unspentPoints}` : undefined},
    {id: 'SHOP', label: 'Shop', icon: ShoppingBag},
    {id: 'RECORDS', label: 'Record', icon: Trophy},
  ];

  return (
    <div className="house min-h-dvh pb-[76px] text-cream md:pb-0">
      <header className="pt-safe sticky top-0 z-30 bg-night/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setScreen('TITLE')}
            className="print-red shrink-0 whitespace-nowrap font-display text-[27px] font-black leading-none"
          >
            IRON INK KO
          </button>
          <nav aria-label="Main" className="hidden flex-1 items-center gap-1 md:flex">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-current={screen === tab.id ? 'page' : undefined}
                onClick={() => setScreen(tab.id)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                  screen === tab.id ? 'bg-panel3 text-cream' : 'text-mist hover:text-cream'
                }`}
              >
                {tab.label}
                {tab.badge && <span className="ml-1.5 font-bold text-brass">{tab.badge}</span>}
              </button>
            ))}
          </nav>
          <span className="ml-auto font-display text-xl font-extrabold text-brass" aria-label="Fight purse">
            {formatCash(currentCash)}
          </span>
        </div>
      </header>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 bg-[#101934]/95 pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-1px_0_rgba(255,255,255,0.1),0_-12px_24px_rgba(0,0,0,0.45)] backdrop-blur-md md:hidden"
      >
        {tabs.map((tab) => {
          const active = screen === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => setScreen(tab.id)}
              className={`touch-btn relative flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11px] font-bold ${
                active ? 'text-cream' : 'text-mist'
              }`}
            >
              {active && <span className="absolute inset-x-3 top-0 h-[3px] rounded-b bg-crimson" />}
              <Icon className={`h-[22px] w-[22px] ${active ? 'text-ember' : ''}`} strokeWidth={2.2} aria-hidden="true" />
              {tab.label}
              {tab.badge && (
                <span className="absolute right-1.5 top-1.5 rounded-full bg-brass px-1.5 text-[10px] font-extrabold text-ink">{tab.badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      <main>
        {screen === 'TITLE' && (
          <TitleScreen
            boxer={activeBoxer}
            progress={progress}
            nextOpponent={nextOpponent}
            onStartQuickFight={handleQuickFight}
            onSelectCircuit={(sid) => {
              setSelectedStage(sid);
              setScreen('CIRCUITS');
            }}
            onOpenTraining={() => setScreen('TRAINING')}
            onOpenStudio={() => setScreen('STUDIO')}
            onOpenRecords={() => setScreen('RECORDS')}
          />
        )}

        {screen === 'TRAINING' && (
          <TrainingGym
            boxer={activeBoxer}
            alreadyCompleted={Boolean(progress.trainingCompleted)}
            muted={progress.muted}
            reducedMotion={progress.reducedMotion}
            onToggleMute={handleToggleMute}
            onCompleteTraining={handleCompleteTraining}
            onExit={() => setScreen('TITLE')}
            onStartJourney={() => setScreen('CIRCUITS')}
          />
        )}

        {screen === 'SHOP' && (
          <GearShopScreen
            boxer={activeBoxer}
            progress={progress}
            onBuyAndEquip={handleBuyAndEquipGear}
            onToggleEquip={handleToggleEquipGear}
            onEnterRing={handleQuickFight}
          />
        )}

        {screen === 'CIRCUITS' && (
          <CircuitSelectScreen
            selectedCircuit={selectedStage}
            onChangeCircuit={setSelectedStage}
            difficultyTier={progress.difficultyTier}
            onChangeDifficulty={handleChangeDifficulty}
            progress={progress}
            onSelectOpponent={handleChallengeOpponent}
          />
        )}

        {screen === 'STUDIO' && (
          <BoxerStudioScreen
            boxer={activeBoxer}
            progress={progress}
            onSave={handleSaveBoxer}
            onEnterRing={(next) => {
              handleSaveBoxer(next);
              handleQuickFight();
            }}
          />
        )}

        {screen === 'RECORDS' && (
          <RecordsScreen
            progress={progress}
            onChallenge={handleChallengeOpponent}
            onResetRecords={handleResetRecords}
            onToggleReducedMotion={handleToggleReducedMotion}
          />
        )}

        {screen === 'INTRO' && (
          <IntroSplash
            boxer={activeBoxer}
            opponent={activeOpponent}
            heroRecord={`${progress.totalWins}–${progress.totalLosses}`}
            difficultyTier={progress.difficultyTier}
            scoutEntry={progress.scoutNotes?.[activeOpponent.id] ?? null}
            onSaveScoutEntry={handleSaveScoutEntry}
            onChangeDifficulty={handleChangeDifficulty}
            onStartFight={() => {
              setShortIntro(false);
              setFightInstanceId((n) => n + 1);
              setScreen('FIGHT');
            }}
            onBack={() => setScreen('CIRCUITS')}
          />
        )}

        {screen === 'RESULT' && lastResult && (
          <ResultScreen
            boxer={activeBoxer}
            opponent={getOpponentById(lastResult.opponentId)}
            result={lastResult}
            scoutEntry={progress.scoutNotes?.[lastResult.opponentId] ?? null}
            onSaveScoutEntry={handleSaveScoutEntry}
            onRematch={() => {
              setShortIntro(true);
              setFightInstanceId((n) => n + 1);
              setScreen('FIGHT');
            }}
            onNextOpponent={handleChallengeOpponent}
            onOpenStudio={() => setScreen('STUDIO')}
            onOpenShop={() => setScreen('SHOP')}
            onBackToCircuits={() => setScreen('CIRCUITS')}
          />
        )}
      </main>
    </div>
  );
}
