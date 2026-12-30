import {Check, Lock, Minus, Plus, RotateCcw, Sparkles} from 'lucide-react';
import {useMemo, useState} from 'react';
import {soundEngine} from '../game/audio';
import {
  BASE_STAT_VALUE,
  computeLevelInfo,
  getOverallRating,
  getTotalAttributePool,
  getUsedAttributePoints,
  MAX_STAT_VALUE,
  POINTS_PER_LEVEL,
  POINTS_PER_STAGE_UNLOCK,
} from '../game/progression';
import {
  ACCENT_COLORS,
  DEFAULT_BOXER,
  getOpponentIdsForStage,
  GLOVE_OPTIONS,
  HAIR_COLORS,
  HAIR_OPTIONS,
  SKIN_TONES,
} from '../game/roster';
import {
  canDecreaseSkill,
  DEFAULT_BOXER_SKILLS,
  getFighterArchetype,
  getSkillRankCost,
  getTopMasteredSkills,
  getUsedTechniquePoints,
  isSkillUnlocked,
  MAX_SKILL_RANK,
  normalizeSkills,
  SKILL_BRANCHES,
  SKILL_DEFINITIONS,
  type SkillBranchId,
  type SkillId,
} from '../game/skills';
import type {BoxerProfile, BoxerStats, BrowStyle, PlayerProgress, ShortsStyle} from '../game/types';
import {HeroPreviewCanvas} from './BossPortrait';

interface BoxerStudioScreenProps {
  boxer: BoxerProfile;
  progress: PlayerProgress;
  onSave: (next: BoxerProfile) => void;
  onEnterRing: (next: BoxerProfile) => void;
}

type StudioTab = 'skills' | 'attributes' | 'look';
type BranchFilter = 'all' | SkillBranchId;

const STAT_META: {key: keyof BoxerStats; label: string; hint: string}[] = [
  {key: 'power', label: 'Power', hint: 'Increases baseline damage on every jab, hook, and uppercut.'},
  {key: 'speed', label: 'Speed', hint: 'Faster punch snaps and quicker combo rhythm.'},
  {key: 'stamina', label: 'Stamina', hint: 'Higher max stamina bar and less fatigue.'},
  {key: 'chin', label: 'Chin', hint: 'Boosts max HP to absorb championship shots.'},
  {key: 'guard', label: 'Guard', hint: 'Wider parry window and less chip damage on block.'},
  {key: 'reflex', label: 'Reflex', hint: 'Wider perfect-slip window and sharper dodge speed.'},
];

const BROW_OPTIONS: {id: BrowStyle; label: string}[] = [
  {id: 'fierce', label: 'Fierce'},
  {id: 'calm', label: 'Focused'},
  {id: 'cocky', label: 'Cocky'},
  {id: 'unibrow', label: 'Heavy'},
];

const SHORTS_OPTIONS: {id: ShortsStyle; label: string}[] = [
  {id: 'stripe', label: 'Side Stripe'},
  {id: 'flame', label: 'Flame'},
  {id: 'chevron', label: 'Chevron'},
  {id: 'classic', label: 'Classic'},
];

export function BoxerStudioScreen({boxer, progress, onSave, onEnterRing}: BoxerStudioScreenProps) {
  const [draft, setDraft] = useState<BoxerProfile>(() => ({
    ...boxer,
    skills: normalizeSkills(boxer.skills),
  }));
  const [activeTab, setActiveTab] = useState<StudioTab>('skills');
  const [branchFilter, setBranchFilter] = useState<BranchFilter>('all');
  const [punchTrigger, setPunchTrigger] = useState(0);
  const [comboTrigger, setComboTrigger] = useState(0);
  const [savedNote, setSavedNote] = useState(false);

  const skills = useMemo(() => normalizeSkills(draft.skills), [draft.skills]);
  const levelInfo = computeLevelInfo(progress.totalXp ?? 0);
  const totalPool = getTotalAttributePool(progress, getOpponentIdsForStage);
  const usedTechPts = getUsedTechniquePoints(skills);
  const usedTotalPts = getUsedAttributePoints(draft.stats, skills);
  const usedStatPts = Math.max(0, usedTotalPts - usedTechPts);
  const remaining = Math.max(0, totalPool - usedTotalPts);
  const ovr = getOverallRating(draft.stats, skills);
  const archetype = getFighterArchetype(skills);
  const topSkills = useMemo(() => getTopMasteredSkills(skills, 3), [skills]);

  const visibleSkills = useMemo(
    () =>
      branchFilter === 'all'
        ? SKILL_DEFINITIONS
        : SKILL_DEFINITIONS.filter((s) => s.branch === branchFilter),
    [branchFilter],
  );

  const triggerPreviewPunch = () => {
    setPunchTrigger((n) => n + 1);
    soundEngine.swoosh();
  };

  const triggerComboPreview = () => {
    setComboTrigger((n) => n + 1);
    soundEngine.swoosh();
    window.setTimeout(() => soundEngine.comboStep(2), 260);
    window.setTimeout(() => soundEngine.comboStep(3), 520);
    window.setTimeout(() => soundEngine.comboFinisher(4), 780);
  };

  const updateField = <K extends keyof BoxerProfile>(key: K, value: BoxerProfile[K], punch = false) => {
    setSavedNote(false);
    setDraft((prev) => ({...prev, [key]: value}));
    if (punch) triggerPreviewPunch();
  };

  const adjustStat = (key: keyof BoxerStats, delta: number) => {
    setSavedNote(false);
    setDraft((prev) => {
      const current = prev.stats[key];
      const nextVal = current + delta;
      if (nextVal < BASE_STAT_VALUE || nextVal > MAX_STAT_VALUE) return prev;
      if (delta > 0 && remaining < 1) return prev;
      return {
        ...prev,
        stats: {
          ...prev.stats,
          [key]: nextVal,
        },
      };
    });
  };

  const adjustSkill = (skillId: SkillId, delta: 1 | -1) => {
    setSavedNote(false);
    setDraft((prev) => {
      const curSkills = normalizeSkills(prev.skills);
      const currentRank = curSkills[skillId];
      if (delta > 0) {
        if (currentRank >= MAX_SKILL_RANK) return prev;
        if (!isSkillUnlocked(skillId, curSkills)) return prev;
        const cost = getSkillRankCost(currentRank + 1);
        const curUsed = getUsedAttributePoints(prev.stats, curSkills);
        if (totalPool - curUsed < cost) return prev;
        if (currentRank + 1 === 3 || currentRank + 1 === 5) {
          soundEngine.starGain();
        } else {
          soundEngine.swoosh();
        }
        return {
          ...prev,
          skills: {
            ...curSkills,
            [skillId]: currentRank + 1,
          },
        };
      }
      if (!canDecreaseSkill(skillId, curSkills)) return prev;
      return {
        ...prev,
        skills: {
          ...curSkills,
          [skillId]: currentRank - 1,
        },
      };
    });
  };

  const handleResetSkillsOnly = () => {
    setSavedNote(false);
    setDraft((prev) => ({
      ...prev,
      skills: {...DEFAULT_BOXER_SKILLS},
    }));
  };

  const handleResetAllPoints = () => {
    setSavedNote(false);
    setDraft((prev) => ({
      ...prev,
      stats: {
        power: BASE_STAT_VALUE,
        speed: BASE_STAT_VALUE,
        stamina: BASE_STAT_VALUE,
        chin: BASE_STAT_VALUE,
        guard: BASE_STAT_VALUE,
        reflex: BASE_STAT_VALUE,
      },
      skills: {...DEFAULT_BOXER_SKILLS},
    }));
  };

  const handleSave = () => {
    const clean: BoxerProfile = {
      ...draft,
      name: draft.name.trim() || DEFAULT_BOXER.name,
      nickname: draft.nickname.trim() || DEFAULT_BOXER.nickname,
      skills: normalizeSkills(draft.skills),
    };
    setDraft(clean);
    onSave(clean);
    setSavedNote(true);
    triggerPreviewPunch();
  };

  const handleEnterRing = () => {
    const clean: BoxerProfile = {
      ...draft,
      name: draft.name.trim() || DEFAULT_BOXER.name,
      nickname: draft.nickname.trim() || DEFAULT_BOXER.nickname,
      skills: normalizeSkills(draft.skills),
    };
    onSave(clean);
    onEnterRing(clean);
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h1 className="print-red text-6xl font-black leading-[0.86]">
            YOUR BOXER
          </h1>
          <p className="mt-2 text-sm text-mist">
            Level {levelInfo.level}, rated {ovr}. {archetype}. Each level pays {POINTS_PER_LEVEL} skill points and each new venue {POINTS_PER_STAGE_UNLOCK} more.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setDraft((prev) => ({
                ...DEFAULT_BOXER,
                stats: prev.stats,
                skills: normalizeSkills(prev.skills),
              }));
              setSavedNote(false);
            }}
            className="touch-btn inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap border border-line bg-panel px-4 py-2 text-xs font-bold text-cream hover:bg-panel3 rounded-lg"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Default Look
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="touch-btn inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap border border-line bg-[#0C1226] px-4 py-2 text-xs font-bold text-white hover:bg-panel3 rounded-lg"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            {savedNote ? 'Saved' : 'Save Fighter'}
          </button>
          <button
            type="button"
            onClick={handleEnterRing}
            className="touch-btn inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap border border-line bg-crimson px-5 py-2 text-xs font-bold text-white manga-shadow-sm hover:bg-[#E93A50] rounded-lg"
          >
            Fight Now
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Sticky Preview & Skill Point Bank Column */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
          <div className="overflow-hidden border border-line bg-panel2 manga-shadow rounded-lg">
            <div className="flex items-center justify-between gap-2 border-b border-line bg-panel px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-display text-2xl font-black leading-none text-cream">
                  {draft.name || 'Unnamed Fighter'}
                </p>
                <p className="mt-0.5 truncate text-xs text-mist">
                  Lv {levelInfo.level} · {archetype}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={triggerPreviewPunch}
                  className="touch-btn inline-flex min-h-[38px] items-center gap-1 whitespace-nowrap border border-line bg-panel2 px-2.5 py-1 text-xs font-bold text-cream active:scale-95 rounded-lg"
                >
                  Punch
                </button>
                <button
                  type="button"
                  onClick={triggerComboPreview}
                  className="touch-btn inline-flex min-h-[38px] items-center gap-1 whitespace-nowrap border border-line bg-brass px-2.5 py-1 text-xs font-bold text-ink active:scale-95 rounded-lg"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Combo
                </button>
              </div>
            </div>
            <div className="aspect-[16/14] w-full">
              <HeroPreviewCanvas
                boxer={draft}
                punchTrigger={punchTrigger}
                comboTrigger={comboTrigger}
              />
            </div>
          </div>

          {/* Skill Point Pool & Build Summary */}
          <div className="border border-line bg-panel p-5 manga-shadow rounded-lg">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-3xl font-black leading-none text-cream">
                  Skill Points
                </h2>
                <p className="mt-1 font-mono-num text-[11px] text-mist">
                  XP {levelInfo.xpIntoLevel}/{levelInfo.xpNeeded} to Lv {levelInfo.level + 1}
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono-num text-2xl font-black leading-none text-ember">
                  {remaining}
                  <span className="text-xs font-bold text-mist">/{totalPool}</span>
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-mist">Available</p>
              </div>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden border border-line bg-panel2 rounded-lg">
              <div
                className="h-full bg-crimson transition-[width] duration-300"
                style={{width: `${Math.round(levelInfo.progressRatio * 100)}%`}}
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 border-y border-line/60 py-3 text-center">
              <div>
                <p className="text-[11px] font-semibold text-mist">Techniques</p>
                <p className="font-mono-num text-base font-black text-cream">{usedTechPts} pts</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-mist">Attributes</p>
                <p className="font-mono-num text-base font-black text-cream">{usedStatPts} pts</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-mist">OVR</p>
                <p className="font-mono-num text-base font-black text-ember">{ovr}</p>
              </div>
            </div>

            <div className="mt-3.5">
              <p className="text-xs font-bold text-cream">Signature Mastery</p>
              {topSkills.length > 0 ? (
                <div className="mt-1.5 space-y-1 text-xs text-cream/85">
                  {topSkills.map((item) => (
                    <div key={item.id} className="flex items-center justify-between font-mono-num">
                      <span className="font-semibold text-cream">{item.name}</span>
                      <span className={item.rank >= 5 ? 'font-black text-brass' : 'font-bold text-mist'}>
                        Lv {item.rank}/{MAX_SKILL_RANK}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-xs text-mist">
                  Spend points on Jab, Right Hook, Uppercut, or Slip techniques to shape your fighting style.
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-line/60 pt-3 text-xs">
              <button
                type="button"
                onClick={handleResetSkillsOnly}
                disabled={usedTechPts === 0}
                className="font-bold text-mist underline hover:text-ember disabled:no-underline disabled:opacity-40"
              >
                Reset skills
              </button>
              <button
                type="button"
                onClick={handleResetAllPoints}
                disabled={usedTotalPts === 0}
                className="font-bold text-mist underline hover:text-ember disabled:no-underline disabled:opacity-40"
              >
                Respec all points
              </button>
            </div>
          </div>
        </div>

        {/* Main Workspace Column */}
        <div className="space-y-5 lg:col-span-8">
          {/* Primary Studio Section Switcher */}
          <div
            role="tablist"
            aria-label="Boxer Studio sections"
            className="grid grid-cols-3 gap-2 border border-line bg-panel p-1.5 manga-shadow-sm rounded-lg"
          >
            {(
              [
                {id: 'skills', label: `Boxing Skills (${usedTechPts} pts)`},
                {id: 'attributes', label: `Core Attributes (${usedStatPts} pts)`},
                {id: 'look', label: 'Look & Gear'},
              ] as {id: StudioTab; label: string}[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`touch-btn min-h-[42px] truncate px-3 text-xs font-bold transition-colors ${
                  activeTab === tab.id
                    ? 'bg-cream text-ink'
                    : 'bg-panel2 text-cream hover:bg-panel3'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: BOXING TECHNIQUE SKILL TREE */}
          {activeTab === 'skills' && (
            <div className="space-y-4">
              {/* Discipline Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border border-line bg-panel px-4 py-3 rounded-lg">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBranchFilter('all')}
                    className={`touch-btn min-h-[36px] whitespace-nowrap border border-line px-3 text-xs font-bold transition-colors rounded-lg ${
                      branchFilter === 'all'
                        ? 'bg-crimson text-white'
                        : 'bg-panel2 text-cream hover:bg-panel3'
                    }`}
                  >
                    All Techniques
                  </button>
                  {SKILL_BRANCHES.map((branch) => (
                    <button
                      key={branch.id}
                      type="button"
                      onClick={() => setBranchFilter(branch.id)}
                      className={`touch-btn min-h-[36px] whitespace-nowrap border border-line px-3 text-xs font-bold transition-colors rounded-lg ${
                        branchFilter === branch.id
                          ? 'bg-cream text-ink'
                          : 'bg-panel2 text-cream hover:bg-panel3'
                      }`}
                    >
                      {branch.label}
                    </button>
                  ))}
                </div>
                <p className="font-mono-num text-[11px] font-semibold text-mist">
                  Lv 1–3: 1 pt · Lv 4–5 Mastery: 2 pts
                </p>
              </div>

              {/* Technique Skill Cards Grid */}
              <div className="grid gap-4 sm:grid-cols-2">
                {visibleSkills.map((def) => {
                  const rank = skills[def.id];
                  const unlocked = isSkillUnlocked(def.id, skills);
                  const nextCost = rank < MAX_SKILL_RANK ? getSkillRankCost(rank + 1) : 0;
                  const canUpgrade = unlocked && rank < MAX_SKILL_RANK && remaining >= nextCost;
                  const canDowngrade = canDecreaseSkill(def.id, skills);
                  const isMaxed = rank >= MAX_SKILL_RANK;

                  return (
                    <article
                      key={def.id}
                      className={`flex flex-col justify-between border border-line p-4 transition-colors manga-shadow-sm rounded-lg ${
                        !unlocked
                          ? 'bg-[#EBE7DD] text-mist'
                          : isMaxed
                            ? 'bg-[#FFFDF5]'
                            : 'bg-panel'
                      }`}
                    >
                      <div>
                        {/* Card Header: Title + Unboxed Move Metadata */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-mist">
                              {def.moveTag} · {def.inputHint}
                            </p>
                            <h3 className="mt-0.5 font-display text-2xl font-black leading-none text-cream">
                              {def.name}
                            </h3>
                          </div>
                          <span
                            className={`font-mono-num shrink-0 text-sm font-black ${
                              isMaxed
                                ? 'text-brass'
                                : rank > 0
                                  ? 'text-ember'
                                  : 'text-mist'
                            }`}
                          >
                            Lv {rank}/{MAX_SKILL_RANK}
                          </span>
                        </div>

                        {/* 5-Rank Segmented Mastery Bar */}
                        <div
                          className="mt-2.5 grid grid-cols-5 gap-1"
                          aria-label={`${def.name} rank ${rank} of ${MAX_SKILL_RANK}`}
                        >
                          {[1, 2, 3, 4, 5].map((seg) => {
                            const filled = rank >= seg;
                            const isMasterySeg = seg >= 4;
                            return (
                              <div
                                key={seg}
                                className={`h-2 border border-line transition-colors rounded-lg ${
                                  filled
                                    ? isMasterySeg
                                      ? 'bg-brass'
                                      : 'bg-crimson'
                                    : 'bg-panel2'
                                }`}
                              />
                            );
                          })}
                        </div>

                        <p className="mt-2.5 text-xs leading-relaxed text-cream/85">
                          {def.summary}
                        </p>

                        {/* Current Quantitative Scaling */}
                        <p className="mt-2 font-mono-num text-[11px] font-bold text-cream">
                          {def.perRankLine(rank)}
                        </p>

                        {/* Prerequisite Lock Notice */}
                        {!unlocked && def.prereq && (
                          <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-ember">
                            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{def.prereq.label}</span>
                          </p>
                        )}

                        {/* Lv 3 & Lv 5 Mastery Milestones */}
                        <div className="mt-3 space-y-2 border-t border-line/60 pt-2.5 text-[11px]">
                          <div className={rank >= 3 ? 'text-cream' : 'text-mist'}>
                            <div className="flex items-center justify-between gap-2 font-bold">
                              <span>Lv 3 · {def.milestone3Name}</span>
                              <span className="font-mono-num">
                                {rank >= 3 ? 'Active' : 'Locked'}
                              </span>
                            </div>
                            <p className="mt-0.5 leading-snug">{def.milestone3Desc}</p>
                          </div>

                          <div className={rank >= 5 ? 'text-cream' : 'text-mist'}>
                            <div className="flex items-center justify-between gap-2 font-bold">
                              <span>Lv 5 · {def.milestone5Name}</span>
                              <span className="font-mono-num">
                                {rank >= 5 ? 'Mastered' : 'Locked'}
                              </span>
                            </div>
                            <p className="mt-0.5 leading-snug">{def.milestone5Desc}</p>
                          </div>
                        </div>
                      </div>

                      {/* Upgrade / Downgrade Footer Controls */}
                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line/60 pt-3">
                        <button
                          type="button"
                          onClick={() => adjustSkill(def.id, -1)}
                          disabled={!canDowngrade}
                          aria-label={`Decrease ${def.name}`}
                          className="touch-btn flex h-10 w-10 items-center justify-center border border-line bg-panel2 text-cream hover:bg-panel3 disabled:opacity-35 rounded-lg"
                        >
                          <Minus className="h-4 w-4" />
                        </button>

                        <span className="font-mono-num text-[11px] font-bold text-mist">
                          {isMaxed
                            ? 'MAX RANK'
                            : !unlocked
                              ? 'PREREQ NEEDED'
                              : `Next rank: ${nextCost} ${nextCost === 1 ? 'pt' : 'pts'}`}
                        </span>

                        <button
                          type="button"
                          onClick={() => adjustSkill(def.id, 1)}
                          disabled={!canUpgrade}
                          aria-label={`Upgrade ${def.name}`}
                          className={`touch-btn inline-flex min-h-[40px] items-center gap-1 whitespace-nowrap border border-line px-3 text-xs font-bold transition-colors disabled:opacity-35 rounded-lg ${
                            rank >= 3 && !isMaxed
                              ? 'bg-brass text-ink hover:bg-[#FFCB57]'
                              : 'bg-crimson text-white hover:bg-[#E93A50]'
                          }`}
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isMaxed ? 'Max' : `+${nextCost}pt`}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: CORE PHYSICAL ATTRIBUTES */}
          {activeTab === 'attributes' && (
            <div className="border border-line bg-panel p-5 manga-shadow rounded-lg">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line/60 pb-3">
                <div>
                  <h2 className="font-display text-3xl font-black leading-none text-cream">
                    Core Physical Attributes
                  </h2>
                  <p className="mt-1 text-xs text-mist">
                    Shared Skill Point pool · 1 point per attribute rank (base {BASE_STAT_VALUE}, max {MAX_STAT_VALUE}).
                  </p>
                </div>
                <span className="font-mono-num text-xs font-bold text-cream">
                  Unspent: <strong className="text-ember">{remaining}</strong>/{totalPool}
                </span>
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                {STAT_META.map(({key, label, hint}) => {
                  const value = draft.stats[key];
                  const barPct = Math.min(100, Math.round((value / MAX_STAT_VALUE) * 100));
                  return (
                    <div key={key} className="border border-line/20 bg-[#FAF8F4] p-4 rounded-lg">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-sm font-bold text-cream">{label}</span>
                          <p className="mt-0.5 text-xs text-mist">{hint}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => adjustStat(key, -1)}
                            disabled={value <= BASE_STAT_VALUE}
                            aria-label={`Decrease ${label}`}
                            className="touch-btn flex h-9 w-9 items-center justify-center border border-line bg-panel text-cream disabled:opacity-35 rounded-lg"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="font-mono-num w-7 text-center text-sm font-bold text-cream">
                            {value}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustStat(key, 1)}
                            disabled={value >= MAX_STAT_VALUE || remaining <= 0}
                            aria-label={`Increase ${label}`}
                            className="touch-btn flex h-9 w-9 items-center justify-center border border-line bg-brass text-ink disabled:opacity-35 rounded-lg"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-3 h-2.5 w-full overflow-hidden border border-line bg-panel rounded-lg">
                        <div
                          className="h-full bg-crimson transition-[width] duration-200"
                          style={{width: `${barPct}%`}}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: RING IDENTITY, LOOK & GEAR */}
          {activeTab === 'look' && (
            <div className="space-y-6">
              {/* Identity */}
              <div className="border border-line bg-panel p-5 manga-shadow rounded-lg">
                <h2 className="font-display text-3xl font-black text-cream">Ring Identity</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-bold text-mist">Boxer Name</span>
                    <input
                      type="text"
                      maxLength={22}
                      value={draft.name}
                      onChange={(e) => updateField('name', e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full border border-line bg-panel2 px-3 py-2 text-sm font-semibold text-cream focus:bg-panel focus:outline-none focus:ring-2 focus:ring-[#DC2626] rounded-lg"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold text-mist">Ring Nickname</span>
                    <input
                      type="text"
                      maxLength={26}
                      value={draft.nickname}
                      onChange={(e) => updateField('nickname', e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full border border-line bg-panel2 px-3 py-2 text-sm font-semibold text-cream focus:bg-panel focus:outline-none focus:ring-2 focus:ring-[#DC2626] rounded-lg"
                    />
                  </label>
                </div>
              </div>

              {/* Look & Hair */}
              <div className="border border-line bg-panel p-5 manga-shadow rounded-lg">
                <h2 className="font-display text-3xl font-black text-cream">Look &amp; Expression</h2>

                <div className="mt-4">
                  <span className="text-xs font-bold text-mist">Skin Tone</span>
                  <div className="mt-2 flex flex-wrap gap-2.5">
                    {SKIN_TONES.map((tone) => (
                      <button
                        key={tone}
                        type="button"
                        aria-label={`Select skin tone ${tone}`}
                        onClick={() => updateField('skinTone', tone)}
                        className={`touch-btn h-11 w-11 border border-line transition-transform rounded-lg ${
                          draft.skinTone === tone ? 'scale-110 ring-2 ring-[#DC2626] ring-offset-2' : ''
                        }`}
                        style={{backgroundColor: tone}}
                      />
                    ))}
                  </div>
                </div>

                <div className="mt-5">
                  <span className="text-xs font-bold text-mist">Hair Style</span>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {HAIR_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateField('hairStyle', opt.id)}
                        className={`touch-btn min-h-[44px] border border-line px-3 py-2 text-xs font-bold transition-colors rounded-lg ${
                          draft.hairStyle === opt.id
                            ? 'bg-cream text-ink'
                            : 'bg-panel2 text-cream hover:bg-panel3'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div>
                    <span className="text-xs font-bold text-mist">Hair Color</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {HAIR_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          aria-label={`Select hair color ${c}`}
                          onClick={() => updateField('hairColor', c)}
                          className={`touch-btn h-10 w-10 border border-line rounded-lg ${
                            draft.hairColor === c ? 'ring-2 ring-[#DC2626] ring-offset-2' : ''
                          }`}
                          style={{backgroundColor: c}}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-mist">Brow Expression</span>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {BROW_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateField('browStyle', opt.id)}
                          className={`touch-btn min-h-[40px] border border-line px-2.5 text-xs font-bold rounded-lg ${
                            draft.browStyle === opt.id
                              ? 'bg-cream text-ink'
                              : 'bg-panel2 text-cream'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-line/60 pt-4">
                  <label className="inline-flex cursor-pointer items-center gap-3 text-sm font-bold text-cream">
                    <input
                      type="checkbox"
                      checked={draft.hasHeadband}
                      onChange={(e) => updateField('hasHeadband', e.target.checked)}
                      className="h-5 w-5 accent-[#DC2626]"
                    />
                    Wear Fighting Headband
                  </label>
                  {draft.hasHeadband && (
                    <div className="flex flex-wrap gap-2">
                      {ACCENT_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          aria-label={`Headband color ${c}`}
                          onClick={() => updateField('headbandColor', c)}
                          className={`touch-btn h-8 w-8 border border-line rounded-lg ${
                            draft.headbandColor === c ? 'ring-2 ring-brass' : ''
                          }`}
                          style={{backgroundColor: c}}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Gloves & Gear */}
              <div className="border border-line bg-panel p-5 manga-shadow rounded-lg">
                <h2 className="font-display text-3xl font-black text-cream">
                  Gloves, Shorts &amp; Aura
                </h2>

                <div className="mt-4">
                  <span className="text-xs font-bold text-mist">Signature Glove Design</span>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {GLOVE_OPTIONS.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => updateField('gloveStyle', g.id, true)}
                        className={`touch-btn flex min-h-[52px] flex-col items-start justify-center border border-line px-3.5 py-2 text-left transition-colors rounded-lg ${
                          draft.gloveStyle === g.id
                            ? 'bg-cream text-ink'
                            : 'bg-panel2 text-cream hover:bg-panel3'
                        }`}
                      >
                        <span className="text-xs font-bold">{g.label}</span>
                        <span
                          className={`text-[11px] ${
                            draft.gloveStyle === g.id ? 'text-white/75' : 'text-mist'
                          }`}
                        >
                          {g.desc}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-3">
                  <div>
                    <span className="text-xs font-bold text-mist">Glove Color</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {ACCENT_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          aria-label={`Glove color ${c}`}
                          onClick={() => updateField('gloveColor', c, true)}
                          className={`touch-btn h-9 w-9 border border-line rounded-lg ${
                            draft.gloveColor === c ? 'ring-2 ring-[#DC2626] ring-offset-2' : ''
                          }`}
                          style={{backgroundColor: c}}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-mist">Shorts Trim</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {ACCENT_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          aria-label={`Shorts trim ${c}`}
                          onClick={() => updateField('shortsTrim', c)}
                          className={`touch-btn h-9 w-9 border border-line rounded-lg ${
                            draft.shortsTrim === c ? 'ring-2 ring-[#DC2626] ring-offset-2' : ''
                          }`}
                          style={{backgroundColor: c}}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-mist">Swoosh Aura</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {ACCENT_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          aria-label={`Aura color ${c}`}
                          onClick={() => updateField('auraColor', c, true)}
                          className={`touch-btn h-9 w-9 border border-line rounded-lg ${
                            draft.auraColor === c ? 'ring-2 ring-[#DC2626] ring-offset-2' : ''
                          }`}
                          style={{backgroundColor: c}}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <span className="text-xs font-bold text-mist">Shorts Pattern</span>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {SHORTS_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateField('shortsStyle', opt.id)}
                        className={`touch-btn min-h-[42px] border border-line px-3 text-xs font-bold rounded-lg ${
                          draft.shortsStyle === opt.id
                            ? 'bg-cream text-ink'
                            : 'bg-panel2 text-cream'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
