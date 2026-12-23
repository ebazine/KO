/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useEffect, useState} from 'react';
import {BoxerStudioScreen} from './components/BoxerStudioScreen';
import {CircuitSelectScreen} from './components/CircuitSelectScreen';
import {FightArena} from './components/FightArena';
import {IntroSplash} from './components/IntroSplash';
import {RecordsScreen} from './components/RecordsScreen';
import {ResultScreen} from './components/ResultScreen';
import {TitleScreen} from './components/TitleScreen';
import {TrainingGym} from './components/TrainingGym';
import {soundEngine} from './game/audio';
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

  useEffect(() => {
    preloadStageBackdrops();
  }, []);

  useEffect(() => {
    soundEngine.setMuted(progress.muted);
  }, [progress.muted]);

  const unspentPoints = getUnspentAttributePoints(boxer.stats, progress, getOpponentIdsForStage);

  const handleSaveBoxer = (next: BoxerProfile) => {
    setBoxer(next);
    saveBoxer(next);
  };

  const handleChallengeOpponent = (opponent: Opponent) => {
    setSelectedStage(opponent.stage);
    setActiveOpponent(opponent);
    setScreen('INTRO');
  };

  const handleQuickFight = () => {
    const nextUndefeated = OPPONENTS.find(
      (o) =>
        isStageUnlocked(o.stage, progress, getOpponentIdsForStage) &&
        (progress.records[o.id]?.wins ?? 0) === 0,
    );
    const fallbackStage = isStageUnlocked(selectedStage, progress, getOpponentIdsForStage)
      ? selectedStage
      : 'block';
    handleChallengeOpponent(nextUndefeated ?? getOpponentsByCircuit(fallbackStage)[0]);
  };

  const handleFightFinish = (result: FightResult) => {
    const outcome = applyFightResult(progress, result);
    setProgress(outcome.nextProgress);
    setLastResult({
      ...result,
      isNewBest: outcome.isNewBest,
      xpGained: outcome.xpGained,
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

  const handleCompleteTraining = () => {
    setProgress((prev) => {
      if (prev.trainingCompleted) return prev;
      const next: PlayerProgress = {
        ...prev,
        trainingCompleted: true,
        totalXp: (prev.totalXp ?? 0) + 120,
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
      journeyCompleted: false,
      trainingCompleted: false,
    };
    setProgress(next);
    saveProgress(next);
    setBoxer(DEFAULT_BOXER);
    saveBoxer(DEFAULT_BOXER);
    setSelectedStage('block');
  };

  if (screen === 'FIGHT') {
    return (
      <FightArena
        boxer={boxer}
        opponent={activeOpponent}
        difficultyTier={progress.difficultyTier}
        muted={progress.muted}
        reducedMotion={progress.reducedMotion}
        onToggleMute={handleToggleMute}
        onExit={() => setScreen('CIRCUITS')}
        onFinish={handleFightFinish}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-[#F4F1EA] manga-halftone text-[#10131A]">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b-2 border-[#10131A] bg-[#F4F1EA]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setScreen('TITLE')}
            className="font-display text-2xl font-black tracking-tight text-[#10131A] whitespace-nowrap shrink-0 sm:text-3xl"
          >
            IRON INK KO
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-sm font-semibold text-[#525866] md:flex"
          >
            <button
              type="button"
              onClick={() => setScreen('TITLE')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#10131A] ${
                screen === 'TITLE' ? 'text-[#10131A] underline decoration-[#DC2626] decoration-2 underline-offset-4' : ''
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => setScreen('CIRCUITS')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#10131A] ${
                screen === 'CIRCUITS' ? 'text-[#10131A] underline decoration-[#DC2626] decoration-2 underline-offset-4' : ''
              }`}
            >
              Journey
            </button>
            <button
              type="button"
              onClick={() => setScreen('TRAINING')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#10131A] ${
                screen === 'TRAINING' ? 'text-[#10131A] underline decoration-[#DC2626] decoration-2 underline-offset-4' : ''
              }`}
            >
              Training
            </button>
            <button
              type="button"
              onClick={() => setScreen('STUDIO')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#10131A] ${
                screen === 'STUDIO' ? 'text-[#10131A] underline decoration-[#DC2626] decoration-2 underline-offset-4' : ''
              }`}
            >
              {unspentPoints > 0 ? `Studio (+${unspentPoints})` : 'Studio'}
            </button>
            <button
              type="button"
              onClick={() => setScreen('RECORDS')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#10131A] ${
                screen === 'RECORDS' ? 'text-[#10131A] underline decoration-[#DC2626] decoration-2 underline-offset-4' : ''
              }`}
            >
              Records
            </button>
          </nav>

          <button
            type="button"
            onClick={handleQuickFight}
            className="touch-btn inline-flex min-h-[40px] items-center whitespace-nowrap shrink-0 border-2 border-[#10131A] bg-[#DC2626] px-4 py-1.5 text-xs font-bold text-white manga-shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-[#B91C1C]"
          >
            Next Bout
          </button>
        </div>

        {/* Compact Mobile Sub-nav */}
        <nav
          aria-label="Mobile navigation"
          className="grid grid-cols-5 border-t border-[#10131A]/15 bg-white text-[11px] font-bold md:hidden"
        >
          {(
            [
              ['TITLE', 'Home'],
              ['CIRCUITS', 'Journey'],
              ['TRAINING', 'Gym'],
              ['STUDIO', unspentPoints > 0 ? `Stat+${unspentPoints}` : 'Studio'],
              ['RECORDS', 'Stats'],
            ] as [ScreenId, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setScreen(id)}
              className={`touch-btn min-h-[42px] whitespace-nowrap transition-colors ${
                screen === id ? 'bg-[#10131A] text-white' : 'text-[#525866]'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="animate-manga-pop">
        {screen === 'TITLE' && (
          <TitleScreen
            boxer={boxer}
            progress={progress}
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
            boxer={boxer}
            alreadyCompleted={Boolean(progress.trainingCompleted)}
            muted={progress.muted}
            reducedMotion={progress.reducedMotion}
            onToggleMute={handleToggleMute}
            onCompleteTraining={handleCompleteTraining}
            onExit={() => setScreen('TITLE')}
            onStartJourney={() => setScreen('CIRCUITS')}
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
            boxer={boxer}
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
            boxer={boxer}
            opponent={activeOpponent}
            difficultyTier={progress.difficultyTier}
            onChangeDifficulty={handleChangeDifficulty}
            onStartFight={() => setScreen('FIGHT')}
            onBack={() => setScreen('CIRCUITS')}
          />
        )}

        {screen === 'RESULT' && lastResult && (
          <ResultScreen
            boxer={boxer}
            opponent={getOpponentById(lastResult.opponentId)}
            result={lastResult}
            onRematch={() => setScreen('FIGHT')}
            onNextOpponent={handleChallengeOpponent}
            onOpenStudio={() => setScreen('STUDIO')}
            onBackToCircuits={() => setScreen('CIRCUITS')}
          />
        )}
      </main>
    </div>
  );
}
