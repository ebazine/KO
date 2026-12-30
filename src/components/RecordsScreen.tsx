import {ArrowRight, RotateCcw} from 'lucide-react';
import {getOpponentTierLabel} from '../game/difficulty';
import {computeLevelInfo, isStageUnlocked} from '../game/progression';
import {CIRCUITS, getOpponentIdsForStage, OPPONENTS} from '../game/roster';
import {formatKoTime} from '../game/storage';
import type {Opponent, PlayerProgress} from '../game/types';

interface RecordsScreenProps {
  progress: PlayerProgress;
  onChallenge: (opponent: Opponent) => void;
  onResetRecords: () => void;
  onToggleReducedMotion: () => void;
}

export function RecordsScreen({
  progress,
  onChallenge,
  onResetRecords,
  onToggleReducedMotion,
}: RecordsScreenProps) {
  const clearedCount = OPPONENTS.filter((o) => (progress.records[o.id]?.wins ?? 0) > 0).length;
  const levelInfo = computeLevelInfo(progress.totalXp ?? 0);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h1 className="print-brass text-6xl font-black leading-[0.86]">
            THE RECORD
          </h1>
          <p className="mt-1 text-sm text-mist">
            Every opponent, every result. Saved on this device.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 border border-line bg-panel px-3.5 text-xs font-bold text-cream rounded-lg">
            <input
              type="checkbox"
              checked={progress.reducedMotion}
              onChange={onToggleReducedMotion}
              className="h-4 w-4 accent-[#DC2626]"
            />
            Reduce Shake &amp; Flashes
          </label>
          <button
            type="button"
            onClick={onResetRecords}
            className="touch-btn inline-flex min-h-[42px] items-center gap-1.5 border border-line bg-panel px-4 text-xs font-bold text-ember hover:bg-[#FEF2F2] rounded-lg"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Career
          </button>
        </div>
      </div>

      {/* Summary Row */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="border border-line bg-panel p-4 manga-shadow-sm rounded-lg">
          <p className="text-xs font-semibold text-mist">Boxer Level</p>
          <p className="mt-1 font-mono-num text-3xl font-bold text-cream">
            Lv {levelInfo.level}
          </p>
        </div>
        <div className="border border-line bg-panel p-4 manga-shadow-sm rounded-lg">
          <p className="text-xs font-semibold text-mist">Career W / L</p>
          <p className="mt-1 font-mono-num text-3xl font-bold text-cream">
            {progress.totalWins}-{progress.totalLosses}
          </p>
        </div>
        <div className="border border-line bg-panel p-4 manga-shadow-sm rounded-lg">
          <p className="text-xs font-semibold text-mist">Fighters Beaten</p>
          <p className="mt-1 font-mono-num text-3xl font-bold text-cream">
            {clearedCount}/{OPPONENTS.length}
          </p>
        </div>
        <div className="border border-line bg-panel p-4 manga-shadow-sm rounded-lg">
          <p className="text-xs font-semibold text-mist">Total Career XP</p>
          <p className="mt-1 font-mono-num text-3xl font-bold text-ember">
            {levelInfo.totalXp}
          </p>
        </div>
      </div>

      {/* Records Table */}
      <div className="mt-8 overflow-x-auto border border-line bg-panel manga-shadow rounded-lg">
        <table className="w-full min-w-[700px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-[#0C1226] text-xs font-semibold text-white">
              <th className="px-4 py-3">Opponent</th>
              <th className="px-4 py-3">Stage</th>
              <th className="px-4 py-3">Origin</th>
              <th className="px-4 py-3">Tier</th>
              <th className="px-4 py-3">W / L</th>
              <th className="px-4 py-3">Best Win</th>
              <th className="px-4 py-3">Grade</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {OPPONENTS.map((fighter) => {
              const rec = progress.records[fighter.id];
              const stageName = CIRCUITS.find((c) => c.id === fighter.stage)?.shortName ?? fighter.stage;
              const unlocked = isStageUnlocked(fighter.stage, progress, getOpponentIdsForStage);
              return (
                <tr key={fighter.id} className="border-b border-line/60 last:border-b-0">
                  <td className="px-4 py-3.5 font-bold text-cream">{fighter.name}</td>
                  <td className="px-4 py-3.5 text-mist">{stageName}</td>
                  <td className="px-4 py-3.5 text-xs text-mist">
                    {fighter.city} ({fighter.countryCode})
                  </td>
                  <td className="px-4 py-3.5 text-xs font-bold text-mist">
                    {getOpponentTierLabel(fighter.difficulty)}
                  </td>
                  <td className="px-4 py-3.5 font-mono-num text-cream">
                    {rec?.wins ?? 0} - {rec?.losses ?? 0}
                  </td>
                  <td className="px-4 py-3.5 font-mono-num text-cream">
                    {rec?.bestKoMs != null ? formatKoTime(rec.bestKoMs) : '—'}
                  </td>
                  <td className="px-4 py-3.5 font-mono-num font-bold text-ember">
                    {rec?.bestGrade ?? '—'}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => onChallenge(fighter)}
                        className="touch-btn inline-flex min-h-[36px] items-center gap-1 text-xs font-bold text-ember hover:underline"
                      >
                        Fight
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : (
                      <span className="text-xs text-mist/70">Locked</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
