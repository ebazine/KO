import {Check, ClipboardList, Shield, Target} from 'lucide-react';
import {useEffect, useState} from 'react';
import {
  QUICK_STRATEGY_TAGS,
  formatAvoidHint,
  formatGuardZoneLabel,
  getTacticalGuardProfile,
  normalizeScoutEntry,
  type OpponentScoutEntry,
} from '../game/scouting';
import {getOpponentFightStyle} from '../game/styles';
import type {Opponent} from '../game/types';

interface StrategyNotebookPanelProps {
  opponent: Opponent;
  entry?: OpponentScoutEntry | null;
  onSave: (next: OpponentScoutEntry) => void;
  /** 'dark' for in-ring overlays & intro dark panels, 'light' for paper cards */
  variant?: 'dark' | 'light';
  compact?: boolean;
}

export function StrategyNotebookPanel({
  opponent,
  entry,
  onSave,
  variant = 'light',
  compact = false,
}: StrategyNotebookPanelProps) {
  const normalized = normalizeScoutEntry(opponent.id, entry);
  const style = getOpponentFightStyle(opponent);
  const guardProf = getTacticalGuardProfile(style.id);

  const [noteText, setNoteText] = useState(normalized.playerNote);
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    setNoteText(normalized.playerNote);
  }, [opponent.id, normalized.playerNote]);

  const toggleTag = (tag: string) => {
    const exists = normalized.tacticalTags.includes(tag);
    const nextTags = exists
      ? normalized.tacticalTags.filter((t) => t !== tag)
      : [...normalized.tacticalTags, tag].slice(0, 8);
    onSave({
      ...normalized,
      tacticalTags: nextTags,
      playerNote: noteText,
      updatedAt: Date.now(),
    });
  };

  const handleSaveNote = () => {
    onSave({
      ...normalized,
      playerNote: noteText.trim(),
      updatedAt: Date.now(),
    });
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1400);
  };

  const isDark = variant === 'dark';

  return (
    <div
      className={
        isDark
          ? 'space-y-3 text-white'
          : 'space-y-3 border-2 border-[#10131A] bg-[#F4F1EA] p-4 text-[#10131A]'
      }
    >
      {/* Header */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b pb-2 ${
          isDark ? 'border-white/15' : 'border-[#10131A]/15'
        }`}
      >
        <div className="flex items-center gap-2">
          <ClipboardList
            className={`h-4 w-4 shrink-0 ${isDark ? 'text-[#F59E0B]' : 'text-[#DC2626]'}`}
            aria-hidden="true"
          />
          <h3 className="font-display text-2xl font-black leading-none tracking-tight">
            FIGHT TAPE &amp; STRATEGY LOG
          </h3>
        </div>
        <span
          className={`font-mono-num text-[11px] font-bold ${
            isDark ? 'text-white/65' : 'text-[#525866]'
          }`}
        >
          {normalized.observedMoves.length}/{opponent.patterns.length} moves scouted
          {normalized.boutsLogged > 0 ? ` · ${normalized.boutsLogged} bouts` : ''}
        </span>
      </div>

      {/* Auto-Recorded Opponent Habits */}
      <div
        className={`border p-3 text-xs ${
          isDark
            ? 'border-white/15 bg-[#0C0E14] text-white/85'
            : 'border-[#10131A]/20 bg-white text-[#232836]'
        }`}
      >
        <div className="flex items-center gap-1.5 font-bold">
          <Shield
            className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#38BDF8]' : 'text-[#0284C7]'}`}
            aria-hidden="true"
          />
          <span>Defense &amp; Guard Tendencies</span>
        </div>
        <p className="mt-1 leading-relaxed">
          <strong>Default Guard:</strong>{' '}
          {formatGuardZoneLabel(normalized.observedGuardHabit ?? guardProf.defaultGuard)} —{' '}
          {guardProf.guardHabitLabel}.
        </p>
        <p className={`mt-1 leading-relaxed ${isDark ? 'text-[#FDE047]' : 'text-[#B45309]'}`}>
          <strong>How to Crack:</strong> {guardProf.breakPlan}
        </p>
        {(normalized.observedCheckCounters > 0 ||
          normalized.observedFeints > 0 ||
          normalized.observedRage ||
          normalized.observedLowBlows) && (
          <p
            className={`mt-1.5 border-t pt-1.5 font-mono-num text-[11px] ${
              isDark
                ? 'border-white/10 text-white/75'
                : 'border-[#10131A]/10 text-[#525866]'
            }`}
          >
            Recorded Live:
            {normalized.observedCheckCounters > 0 &&
              ` Check-Counters (${normalized.observedCheckCounters}×)`}
            {normalized.observedFeints > 0 && ` · Feints (${normalized.observedFeints}×)`}
            {normalized.observedRage && ' · Enrages <45% HP'}
            {normalized.observedLowBlows && ' · Throws Dirty Low Blows'}
          </p>
        )}
      </div>

      {/* Auto-Recorded Attack Patterns Witnessed */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`flex items-center gap-1.5 text-xs font-bold ${
              isDark ? 'text-[#F59E0B]' : 'text-[#10131A]'
            }`}
          >
            <Target className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Observed Attacks (Auto-Logged In Ring)
          </span>
        </div>
        {normalized.observedMoves.length === 0 ? (
          <p
            className={`mt-1 text-xs ${isDark ? 'text-white/60' : 'text-[#525866]'}`}
          >
            Step into the ring to auto-record {opponent.name}&apos;s attack sequence, evade directions, and feint traps here.
          </p>
        ) : (
          <div
            className={`mt-1.5 divide-y border ${
              isDark
                ? 'divide-white/10 border-white/15 bg-[#0C0E14]'
                : 'divide-[#10131A]/10 border-[#10131A]/20 bg-white'
            }`}
          >
            {normalized.observedMoves.map((mv) => (
              <div
                key={mv.patternId}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-bold">{mv.label}</span>
                  {mv.feintsSeen > 0 && (
                    <span
                      className={`ml-2 font-mono-num text-[10px] font-bold ${
                        isDark ? 'text-[#F59E0B]' : 'text-[#D97706]'
                      }`}
                    >
                      FEINTS {mv.feintsSeen}×
                    </span>
                  )}
                </div>
                <span
                  className={`shrink-0 font-mono-num text-[11px] font-bold ${
                    isDark ? 'text-[#38BDF8]' : 'text-[#DC2626]'
                  }`}
                >
                  {formatAvoidHint(mv.avoid)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Player Strategy Quick-Tags */}
      <div>
        <p
          className={`text-xs font-bold ${isDark ? 'text-[#F59E0B]' : 'text-[#10131A]'}`}
        >
          Your Gameplan Checkpoints
        </p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {QUICK_STRATEGY_TAGS.map((tag) => {
            const active = normalized.tacticalTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`touch-btn min-h-[30px] border px-2 py-0.5 text-[11px] font-bold transition-colors ${
                  active
                    ? isDark
                      ? 'border-[#FDE047] bg-[#F59E0B] text-[#10131A]'
                      : 'border-[#10131A] bg-[#10131A] text-[#FDE047]'
                    : isDark
                      ? 'border-white/20 bg-white/5 text-white/75 hover:border-white/50 hover:text-white'
                      : 'border-[#10131A]/25 bg-white text-[#525866] hover:border-[#10131A] hover:text-[#10131A]'
                }`}
              >
                {active ? '✓ ' : '+ '}
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Player Custom Recorded Strategy Note */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`scout-note-${opponent.id}-${variant}`}
            className={`text-xs font-bold ${isDark ? 'text-white' : 'text-[#10131A]'}`}
          >
            Your Recorded Strategy Notes for {opponent.name}
          </label>
          {savedFlash && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#10B981]">
              <Check className="h-3 w-3" aria-hidden="true" />
              Saved
            </span>
          )}
        </div>
        <textarea
          id={`scout-note-${opponent.id}-${variant}`}
          value={noteText}
          onChange={(ev) => setNoteText(ev.target.value)}
          onBlur={handleSaveNote}
          rows={compact ? 2 : 3}
          maxLength={420}
          placeholder={`Write what ${opponent.name} does & how to beat him (e.g. "Keeps gloves high, blocks jabs & check-counters. Dig L-Hook to ribs first, wait out his feint, then counter Cross.")`}
          className={`mt-1.5 w-full resize-none border-2 p-2.5 text-xs leading-relaxed focus:outline-none ${
            isDark
              ? 'border-white/25 bg-[#0C0E14] text-white placeholder:text-white/40 focus:border-[#F59E0B]'
              : 'border-[#10131A] bg-white text-[#10131A] placeholder:text-[#525866]/70 focus:border-[#DC2626]'
          }`}
        />
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <span
            className={`text-[10px] ${isDark ? 'text-white/55' : 'text-[#525866]'}`}
          >
            Saved automatically to your Fight Tape per opponent.
          </span>
          <button
            type="button"
            onClick={handleSaveNote}
            className={`touch-btn min-h-[32px] border-2 px-3 text-xs font-bold transition-colors ${
              isDark
                ? 'border-[#F59E0B] bg-[#F59E0B] text-[#10131A] hover:bg-[#FBBF24]'
                : 'border-[#10131A] bg-[#DC2626] text-white hover:bg-[#B91C1C]'
            }`}
          >
            Save Note
          </button>
        </div>
      </div>
    </div>
  );
}
