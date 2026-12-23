import {Check, Minus, Plus, RotateCcw, Sparkles} from 'lucide-react';
import {useState} from 'react';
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
import type {BoxerProfile, BoxerStats, BrowStyle, PlayerProgress, ShortsStyle} from '../game/types';
import {HeroPreviewCanvas} from './BossPortrait';

interface BoxerStudioScreenProps {
  boxer: BoxerProfile;
  progress: PlayerProgress;
  onSave: (next: BoxerProfile) => void;
  onEnterRing: (next: BoxerProfile) => void;
}

const STAT_META: {key: keyof BoxerStats; label: string; hint: string}[] = [
  {key: 'power', label: 'Power', hint: 'Increases jab, hook, body, and Star Uppercut damage.'},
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
  const [draft, setDraft] = useState<BoxerProfile>(boxer);
  const [punchTrigger, setPunchTrigger] = useState(0);
  const [comboTrigger, setComboTrigger] = useState(0);
  const [savedNote, setSavedNote] = useState(false);

  const levelInfo = computeLevelInfo(progress.totalXp ?? 0);
  const totalPool = getTotalAttributePool(progress, getOpponentIdsForStage);
  const usedPoints = getUsedAttributePoints(draft.stats);
  const remaining = Math.max(0, totalPool - usedPoints);
  const ovr = getOverallRating(draft.stats);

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
      if (delta > 0 && remaining <= 0) return prev;
      return {
        ...prev,
        stats: {
          ...prev.stats,
          [key]: nextVal,
        },
      };
    });
  };

  const handleResetStats = () => {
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
    }));
  };

  const handleSave = () => {
    const clean: BoxerProfile = {
      ...draft,
      name: draft.name.trim() || DEFAULT_BOXER.name,
      nickname: draft.nickname.trim() || DEFAULT_BOXER.nickname,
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
    };
    onSave(clean);
    onEnterRing(clean);
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#10131A] pb-4">
        <div>
          <h1 className="font-display text-5xl font-black tracking-tight text-[#10131A]">
            Boxer Studio
          </h1>
          <p className="mt-1 text-sm text-[#525866]">
            Level {levelInfo.level} · OVR {ovr} · Earn +{POINTS_PER_LEVEL} points per level up and +{POINTS_PER_STAGE_UNLOCK} on every stage unlock.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setDraft(DEFAULT_BOXER);
              setSavedNote(false);
            }}
            className="touch-btn inline-flex min-h-[42px] items-center gap-2 border-2 border-[#10131A] bg-white px-4 py-2 text-xs font-bold text-[#10131A] hover:bg-[#E7E2D7]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Default Look
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="touch-btn inline-flex min-h-[42px] items-center gap-2 border-2 border-[#10131A] bg-[#10131A] px-4 py-2 text-xs font-bold text-white hover:bg-[#232836]"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            {savedNote ? 'Saved' : 'Save Fighter'}
          </button>
          <button
            type="button"
            onClick={handleEnterRing}
            className="touch-btn inline-flex min-h-[42px] items-center gap-2 border-2 border-[#10131A] bg-[#DC2626] px-5 py-2 text-xs font-bold text-white manga-shadow-sm hover:bg-[#B91C1C]"
          >
            Fight Now
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Live Preview & Attributes Column */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
          <div className="overflow-hidden border-2 border-[#10131A] bg-[#F4F1EA] manga-shadow">
            <div className="flex items-center justify-between border-b-2 border-[#10131A] bg-white px-4 py-3">
              <div>
                <p className="font-display text-2xl font-black leading-none text-[#10131A]">
                  {draft.name || 'Unnamed Fighter'}
                </p>
                <p className="mt-0.5 text-xs text-[#525866]">
                  Lv {levelInfo.level} · {draft.nickname || 'Rising Contender'}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={triggerPreviewPunch}
                  className="touch-btn inline-flex min-h-[38px] items-center gap-1.5 border-2 border-[#10131A] bg-[#F4F1EA] px-2.5 py-1 text-xs font-bold text-[#10131A] active:scale-95"
                >
                  Punch
                </button>
                <button
                  type="button"
                  onClick={triggerComboPreview}
                  className="touch-btn inline-flex min-h-[38px] items-center gap-1.5 border-2 border-[#10131A] bg-[#F59E0B] px-3 py-1 text-xs font-bold text-[#10131A] active:scale-95"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Combo
                </button>
              </div>
            </div>
            <div className="aspect-[16/15] w-full">
              <HeroPreviewCanvas
                boxer={draft}
                punchTrigger={punchTrigger}
                comboTrigger={comboTrigger}
              />
            </div>
          </div>

          {/* Level & Attribute Allocation Card */}
          <div className="border-2 border-[#10131A] bg-white p-5 manga-shadow">
            <div className="flex items-baseline justify-between gap-2 border-b border-[#10131A]/15 pb-3">
              <div>
                <h2 className="font-display text-3xl font-black leading-none text-[#10131A]">
                  Attributes
                </h2>
                <p className="mt-1 font-mono-num text-[11px] text-[#525866]">
                  XP {levelInfo.xpIntoLevel}/{levelInfo.xpNeeded} to Lv {levelInfo.level + 1}
                </p>
              </div>
              <div className="text-right">
                <span className="font-mono-num text-xs font-bold text-[#525866]">
                  Unspent:{' '}
                  <strong className={remaining > 0 ? 'text-[#DC2626]' : 'text-[#10131A]'}>
                    {remaining}
                  </strong>
                  /{totalPool}
                </span>
                <button
                  type="button"
                  onClick={handleResetStats}
                  className="mt-1 block text-right text-[11px] font-bold text-[#525866] underline hover:text-[#DC2626]"
                >
                  Respec points
                </button>
              </div>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden border border-[#10131A] bg-[#F4F1EA]">
              <div
                className="h-full bg-[#DC2626] transition-[width] duration-300"
                style={{width: `${Math.round(levelInfo.progressRatio * 100)}%`}}
              />
            </div>

            <div className="mt-4 space-y-4">
              {STAT_META.map(({key, label, hint}) => {
                const value = draft.stats[key];
                const barPct = Math.min(100, Math.round((value / MAX_STAT_VALUE) * 100));
                return (
                  <div key={key}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-sm font-bold text-[#10131A]">{label}</span>
                        <p className="text-xs text-[#525866]">{hint}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => adjustStat(key, -1)}
                          disabled={value <= BASE_STAT_VALUE}
                          aria-label={`Decrease ${label}`}
                          className="touch-btn flex h-9 w-9 items-center justify-center border-2 border-[#10131A] bg-[#F4F1EA] text-[#10131A] disabled:opacity-35"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="font-mono-num w-7 text-center text-sm font-bold text-[#10131A]">
                          {value}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustStat(key, 1)}
                          disabled={value >= MAX_STAT_VALUE || remaining <= 0}
                          aria-label={`Increase ${label}`}
                          className="touch-btn flex h-9 w-9 items-center justify-center border-2 border-[#10131A] bg-[#F59E0B] text-[#10131A] disabled:opacity-35"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 h-2.5 w-full overflow-hidden border border-[#10131A] bg-[#F4F1EA]">
                      <div
                        className="h-full bg-[#DC2626] transition-[width] duration-200"
                        style={{width: `${barPct}%`}}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Customization Controls Column */}
        <div className="space-y-6 lg:col-span-7">
          {/* Identity */}
          <div className="border-2 border-[#10131A] bg-white p-5 manga-shadow">
            <h2 className="font-display text-3xl font-black text-[#10131A]">Ring Identity</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-bold text-[#525866]">Boxer Name</span>
                <input
                  type="text"
                  maxLength={22}
                  value={draft.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  className="mt-1.5 w-full min-h-[44px] border-2 border-[#10131A] bg-[#F4F1EA] px-3 py-2 text-sm font-semibold text-[#10131A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-[#525866]">Ring Nickname</span>
                <input
                  type="text"
                  maxLength={26}
                  value={draft.nickname}
                  onChange={(e) => updateField('nickname', e.target.value)}
                  className="mt-1.5 w-full min-h-[44px] border-2 border-[#10131A] bg-[#F4F1EA] px-3 py-2 text-sm font-semibold text-[#10131A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                />
              </label>
            </div>
          </div>

          {/* Look & Hair */}
          <div className="border-2 border-[#10131A] bg-white p-5 manga-shadow">
            <h2 className="font-display text-3xl font-black text-[#10131A]">Look &amp; Expression</h2>

            <div className="mt-4">
              <span className="text-xs font-bold text-[#525866]">Skin Tone</span>
              <div className="mt-2 flex flex-wrap gap-2.5">
                {SKIN_TONES.map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    aria-label={`Select skin tone ${tone}`}
                    onClick={() => updateField('skinTone', tone)}
                    className={`touch-btn h-11 w-11 border-2 border-[#10131A] transition-transform ${
                      draft.skinTone === tone ? 'scale-110 ring-2 ring-[#DC2626] ring-offset-2' : ''
                    }`}
                    style={{backgroundColor: tone}}
                  />
                ))}
              </div>
            </div>

            <div className="mt-5">
              <span className="text-xs font-bold text-[#525866]">Hair Style</span>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {HAIR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField('hairStyle', opt.id)}
                    className={`touch-btn min-h-[44px] border-2 border-[#10131A] px-3 py-2 text-xs font-bold transition-colors ${
                      draft.hairStyle === opt.id
                        ? 'bg-[#10131A] text-white'
                        : 'bg-[#F4F1EA] text-[#10131A] hover:bg-[#E7E2D7]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <span className="text-xs font-bold text-[#525866]">Hair Color</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {HAIR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Select hair color ${c}`}
                      onClick={() => updateField('hairColor', c)}
                      className={`touch-btn h-10 w-10 border-2 border-[#10131A] ${
                        draft.hairColor === c ? 'ring-2 ring-[#DC2626] ring-offset-2' : ''
                      }`}
                      style={{backgroundColor: c}}
                    />
                  ))}
                </div>
              </div>
              <div>
                <span className="text-xs font-bold text-[#525866]">Brow Expression</span>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {BROW_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateField('browStyle', opt.id)}
                      className={`touch-btn min-h-[40px] border-2 border-[#10131A] px-2.5 text-xs font-bold ${
                        draft.browStyle === opt.id
                          ? 'bg-[#10131A] text-white'
                          : 'bg-[#F4F1EA] text-[#10131A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#10131A]/12 pt-4">
              <label className="inline-flex cursor-pointer items-center gap-3 text-sm font-bold text-[#10131A]">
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
                      className={`touch-btn h-8 w-8 border-2 border-[#10131A] ${
                        draft.headbandColor === c ? 'ring-2 ring-[#10131A] ring-offset-2' : ''
                      }`}
                      style={{backgroundColor: c}}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Gloves & Gear */}
          <div className="border-2 border-[#10131A] bg-white p-5 manga-shadow">
            <h2 className="font-display text-3xl font-black text-[#10131A]">Gloves, Shorts &amp; Aura</h2>

            <div className="mt-4">
              <span className="text-xs font-bold text-[#525866]">Signature Glove Design</span>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {GLOVE_OPTIONS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => updateField('gloveStyle', g.id, true)}
                    className={`touch-btn flex min-h-[52px] flex-col items-start justify-center border-2 border-[#10131A] px-3.5 py-2 text-left transition-colors ${
                      draft.gloveStyle === g.id
                        ? 'bg-[#10131A] text-white'
                        : 'bg-[#F4F1EA] text-[#10131A] hover:bg-[#E7E2D7]'
                    }`}
                  >
                    <span className="text-xs font-bold">{g.label}</span>
                    <span
                      className={`text-[11px] ${
                        draft.gloveStyle === g.id ? 'text-white/75' : 'text-[#525866]'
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
                <span className="text-xs font-bold text-[#525866]">Glove Color</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ACCENT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Glove color ${c}`}
                      onClick={() => updateField('gloveColor', c, true)}
                      className={`touch-btn h-9 w-9 border-2 border-[#10131A] ${
                        draft.gloveColor === c ? 'ring-2 ring-[#DC2626] ring-offset-2' : ''
                      }`}
                      style={{backgroundColor: c}}
                    />
                  ))}
                </div>
              </div>
              <div>
                <span className="text-xs font-bold text-[#525866]">Shorts Trim</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ACCENT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Shorts trim ${c}`}
                      onClick={() => updateField('shortsTrim', c)}
                      className={`touch-btn h-9 w-9 border-2 border-[#10131A] ${
                        draft.shortsTrim === c ? 'ring-2 ring-[#DC2626] ring-offset-2' : ''
                      }`}
                      style={{backgroundColor: c}}
                    />
                  ))}
                </div>
              </div>
              <div>
                <span className="text-xs font-bold text-[#525866]">Swoosh Aura</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ACCENT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Aura color ${c}`}
                      onClick={() => updateField('auraColor', c, true)}
                      className={`touch-btn h-9 w-9 border-2 border-[#10131A] ${
                        draft.auraColor === c ? 'ring-2 ring-[#DC2626] ring-offset-2' : ''
                      }`}
                      style={{backgroundColor: c}}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5">
              <span className="text-xs font-bold text-[#525866]">Shorts Pattern</span>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {SHORTS_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField('shortsStyle', opt.id)}
                    className={`touch-btn min-h-[42px] border-2 border-[#10131A] px-3 text-xs font-bold ${
                      draft.shortsStyle === opt.id
                        ? 'bg-[#10131A] text-white'
                        : 'bg-[#F4F1EA] text-[#10131A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
