import {useState} from 'react';
import {AlertTriangle, Check, Shield, ShoppingBag, Skull, Sparkles, Zap} from 'lucide-react';
import {soundEngine} from '../game/audio';
import {
  DEFAULT_EQUIPPED_GEAR,
  DEFAULT_OWNED_GEAR,
  GEAR_CATALOG,
  MAX_ACTIVE_CHEATS,
  STARTING_CASH,
  computeBoxerGearModifiers,
  formatCash,
  getGearById,
  type CheatId,
  type EquippedGear,
  type GearCategory,
  type GearId,
  type GearItem,
} from '../game/gear';
import type {BoxerProfile, PlayerProgress} from '../game/types';
import {HeroPreviewCanvas} from './BossPortrait';

interface GearShopScreenProps {
  boxer: BoxerProfile;
  progress: PlayerProgress;
  onBuyAndEquip: (item: GearItem) => void;
  onToggleEquip: (item: GearItem) => void;
  onEnterRing: () => void;
}

const TABS: {id: GearCategory; label: string; badge?: string}[] = [
  {id: 'gloves', label: 'Gloves'},
  {id: 'apparel', label: 'Shorts & Boots'},
  {id: 'protection', label: 'Protection'},
  {id: 'cheat', label: 'Back-Alley Cheats', badge: 'ILLEGAL'},
];

export function GearShopScreen({
  boxer,
  progress,
  onBuyAndEquip,
  onToggleEquip,
  onEnterRing,
}: GearShopScreenProps) {
  const [tab, setTab] = useState<GearCategory>('gloves');
  const [previewTick, setPreviewTick] = useState(0);

  const cash = typeof progress.cash === 'number' ? progress.cash : STARTING_CASH;
  const owned = new Set<GearId>(progress.ownedGear ?? DEFAULT_OWNED_GEAR);
  const equipped: EquippedGear = progress.equippedGear ?? DEFAULT_EQUIPPED_GEAR;
  const mods = computeBoxerGearModifiers(equipped);

  const items = GEAR_CATALOG.filter((g) => g.category === tab);

  const isItemEquipped = (item: GearItem): boolean => {
    if (item.category === 'gloves') return equipped.gloves === item.id;
    if (item.category === 'apparel') return equipped.apparel === item.id;
    if (item.category === 'protection') return equipped.protection === item.id;
    return equipped.cheats.includes(item.id as CheatId);
  };

  const handleAction = (item: GearItem) => {
    if (owned.has(item.id)) {
      soundEngine.dodge();
      onToggleEquip(item);
      setPreviewTick((n) => n + 1);
      return;
    }
    if (cash < item.price) {
      soundEngine.blocked();
      return;
    }
    soundEngine.cashRegister();
    onBuyAndEquip(item);
    setPreviewTick((n) => n + 1);
  };

  const heatLabel =
    mods.refSuspicion >= 65
      ? 'EXTREME'
      : mods.refSuspicion >= 40
        ? 'HIGH'
        : mods.refSuspicion >= 18
          ? 'MEDIUM'
          : mods.refSuspicion > 0
            ? 'LOW'
            : 'CLEAN';

  const heatBarColor =
    mods.refSuspicion >= 65
      ? 'bg-[#DC2626]'
      : mods.refSuspicion >= 40
        ? 'bg-[#F97316]'
        : mods.refSuspicion >= 18
          ? 'bg-[#F59E0B]'
          : 'bg-[#16A34A]';

  const boxerPreview: BoxerProfile = {
    ...boxer,
    equippedGear: equipped,
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Shop Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-2 border-[#10131A] bg-[#10131A] p-5 text-white manga-shadow">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            Fight Gear &amp; Back-Alley Corner
          </p>
          <h1 className="mt-0.5 font-display text-4xl font-black leading-none tracking-tight sm:text-5xl">
            LOCKER ROOM SHOP
          </h1>
          <p className="mt-1.5 text-xs text-white/70">
            Upgrade legal gloves &amp; ultralight kits for pure speed, or sneak up to{' '}
            <strong className="text-[#FB7185]">{MAX_ACTIVE_CHEATS} illegal cheats</strong> past the Referee!
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="border-2 border-[#F59E0B] bg-[#181C26] px-4 py-2 text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">Fight Purse</p>
            <p className="font-mono-num text-2xl font-black leading-none text-[#FDE047]">
              {formatCash(cash)}
            </p>
          </div>
          <button
            type="button"
            onClick={onEnterRing}
            className="touch-btn min-h-[48px] border-2 border-[#10131A] bg-[#DC2626] px-5 text-sm font-bold text-white transition-transform hover:-translate-y-0.5 hover:bg-[#B91C1C]"
          >
            Enter Ring
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: Live Boxer Preview + Loadout Summary + Ref Heat */}
        <div className="space-y-4 lg:col-span-4">
          <div className="overflow-hidden border-2 border-[#10131A] bg-white manga-shadow-sm">
            <div className="flex items-center justify-between border-b-2 border-[#10131A] bg-[#F4F1EA] px-4 py-2">
              <span className="text-xs font-black uppercase tracking-wider text-[#10131A]">
                {boxer.name}
              </span>
              <span className="font-mono-num text-[11px] font-bold text-[#525866]">
                {mods.activeCheatCount}/{MAX_ACTIVE_CHEATS} Cheats
              </span>
            </div>
            <div className="relative h-56 w-full bg-[#14171F]">
              <HeroPreviewCanvas boxer={boxerPreview} punchTrigger={previewTick} />
              {mods.hasSuperLube && (
                <span className="absolute left-2 top-2 border border-[#38BDF8] bg-[#0C4A6E]/90 px-2 py-0.5 text-[10px] font-bold text-[#BAE6FD]">
                  LUBED UP
                </span>
              )}
              {mods.hasSpikes && (
                <span className="absolute right-2 top-2 border border-[#EF4444] bg-[#7F1D1D]/90 px-2 py-0.5 text-[10px] font-bold text-[#FECACA]">
                  SPIKED
                </span>
              )}
            </div>

            {/* Active Multipliers */}
            <div className="grid grid-cols-2 gap-2 border-t-2 border-[#10131A] p-3 text-xs">
              <div className="border border-[#10131A]/15 bg-[#F4F1EA] p-2">
                <p className="text-[10px] font-semibold text-[#525866]">Power Bonus</p>
                <p className="font-mono-num text-base font-black text-[#DC2626]">
                  +{Math.round((mods.powerMul - 1) * 100)}%
                </p>
              </div>
              <div className="border border-[#10131A]/15 bg-[#F4F1EA] p-2">
                <p className="text-[10px] font-semibold text-[#525866]">Speed Bonus</p>
                <p className="font-mono-num text-base font-black text-[#0284C7]">
                  +{Math.round((mods.speedMul - 1) * 100)}%
                </p>
              </div>
              <div className="border border-[#10131A]/15 bg-[#F4F1EA] p-2">
                <p className="text-[10px] font-semibold text-[#525866]">Max HP / STA</p>
                <p className="font-mono-num text-sm font-black text-[#10131A]">
                  +{mods.hpMaxBonus} / +{mods.staminaMaxBonus}
                </p>
              </div>
              <div className="border border-[#10131A]/15 bg-[#F4F1EA] p-2">
                <p className="text-[10px] font-semibold text-[#525866]">Guard Crush</p>
                <p className="font-mono-num text-base font-black text-[#D97706]">
                  +{Math.round((mods.guardCrushMul - 1) * 100)}%
                </p>
              </div>
            </div>

            {/* Referee Suspicion Meter */}
            <div className="border-t-2 border-[#10131A] bg-[#14171F] p-3 text-white">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="flex items-center gap-1.5 text-[#F59E0B]">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  Referee Heat
                </span>
                <span className="font-mono-num">
                  {heatLabel} ({mods.refSuspicion}%)
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden border border-white/25 bg-[#0C0E14]">
                <div
                  className={`h-full transition-[width] duration-300 ${heatBarColor}`}
                  style={{width: `${Math.max(4, mods.refSuspicion)}%`}}
                />
              </div>
              <p className="mt-1.5 text-[10px] leading-snug text-white/65">
                {mods.refSuspicion === 0
                  ? '100% Commission legal. Zero risk of ref inspection.'
                  : 'High heat draws ref inspections. 3 fouls (low blows or caught cheats) = DQ Loss!'}
              </p>
            </div>
          </div>

          {/* Equipped Summary */}
          <div className="border-2 border-[#10131A] bg-white p-3.5 text-xs manga-shadow-sm">
            <p className="font-black uppercase tracking-wider text-[#10131A]">Equipped Loadout</p>
            <div className="mt-2 space-y-1.5 text-[#525866]">
              <div className="flex justify-between gap-2">
                <span>Gloves</span>
                <strong className="text-[#10131A]">{getGearById(equipped.gloves).name}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span>Kit</span>
                <strong className="text-[#10131A]">{getGearById(equipped.apparel).name}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span>Protection</span>
                <strong className="text-[#10131A]">{getGearById(equipped.protection).name}</strong>
              </div>
              <div className="border-t border-[#10131A]/15 pt-1.5">
                <span className="font-semibold text-[#DC2626]">Active Cheats:</span>
                {equipped.cheats.length === 0 ? (
                  <p className="mt-0.5 text-[11px] text-[#525866]">None equipped</p>
                ) : (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {equipped.cheats.map((cid) => (
                      <span
                        key={cid}
                        className="border border-[#DC2626] bg-[#FEF2F2] px-1.5 py-0.5 text-[10px] font-bold text-[#991B1B]"
                      >
                        {getGearById(cid).name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Category Tabs & Items Grid */}
        <div className="lg:col-span-8">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`touch-btn flex min-h-[46px] flex-col items-center justify-center border-2 border-[#10131A] px-2 text-xs font-black transition-colors ${
                    active
                      ? t.id === 'cheat'
                        ? 'bg-[#7F1D1D] text-[#FDE047] manga-shadow-sm'
                        : 'bg-[#10131A] text-white manga-shadow-sm'
                      : t.id === 'cheat'
                        ? 'bg-[#FEF2F2] text-[#991B1B] hover:bg-[#FEE2E2]'
                        : 'bg-white text-[#10131A] hover:bg-[#F4F1EA]'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    {t.id === 'cheat' && <Skull className="h-3.5 w-3.5" aria-hidden="true" />}
                    {t.label}
                  </span>
                  {t.badge && (
                    <span className={`text-[9px] tracking-wider ${active ? 'text-[#FCA5A5]' : 'text-[#DC2626]'}`}>
                      {t.badge} ({equipped.cheats.length}/{MAX_ACTIVE_CHEATS})
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {tab === 'cheat' && (
            <div className="mt-3 flex items-start gap-2.5 border-2 border-[#DC2626] bg-[#1F1215] p-3 text-xs text-white/85">
              <Skull className="mt-0.5 h-4 w-4 shrink-0 text-[#FB7185]" aria-hidden="true" />
              <p className="leading-snug">
                <strong className="text-[#FDE047]">Contraband Warning:</strong> Stack up to{' '}
                {MAX_ACTIVE_CHEATS} cheats! Every foul or ref inspection adds a warning.{' '}
                <strong className="text-white">Foul 1 = Warning</strong> ·{' '}
                <strong className="text-[#F59E0B]">Foul 2 = -1 Judge Point</strong> ·{' '}
                <strong className="text-[#EF4444]">Foul 3 = Disqualification (DQ)</strong>!
                Tip: Duck + Body Punch throws an illegal low blow to the groin!
              </p>
            </div>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {items.map((item) => {
              const isOwned = owned.has(item.id);
              const isEq = isItemEquipped(item);
              const canAfford = cash >= item.price;
              const cheatsFull =
                item.category === 'cheat' && !isEq && equipped.cheats.length >= MAX_ACTIVE_CHEATS;

              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between border-2 border-[#10131A] p-4 transition-transform ${
                    isEq
                      ? item.isIllegal
                        ? 'bg-[#2A1419] text-white manga-shadow-sm'
                        : 'bg-[#10131A] text-white manga-shadow-sm'
                      : 'bg-white text-[#10131A]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className="inline-flex items-center gap-1 border border-current/25 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider"
                          style={{color: isEq ? '#FDE047' : item.accentColor}}
                        >
                          {item.isIllegal ? (
                            <Skull className="h-2.5 w-2.5" aria-hidden="true" />
                          ) : item.category === 'apparel' ? (
                            <Zap className="h-2.5 w-2.5" aria-hidden="true" />
                          ) : item.category === 'protection' ? (
                            <Shield className="h-2.5 w-2.5" aria-hidden="true" />
                          ) : (
                            <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                          )}
                          {item.shortTag}
                        </span>
                        <h3 className="mt-1.5 font-display text-2xl font-black leading-none tracking-tight">
                          {item.name}
                        </h3>
                      </div>
                      <span
                        className={`shrink-0 font-mono-num text-sm font-black ${
                          isOwned
                            ? isEq
                              ? 'text-[#4ADE80]'
                              : 'text-[#059669]'
                            : canAfford
                              ? isEq
                                ? 'text-[#FDE047]'
                                : 'text-[#10131A]'
                              : 'text-[#DC2626]'
                        }`}
                      >
                        {isOwned ? (isEq ? 'EQUIPPED' : 'OWNED') : formatCash(item.price)}
                      </span>
                    </div>

                    <p className={`mt-2 text-xs leading-snug ${isEq ? 'text-white/80' : 'text-[#525866]'}`}>
                      {item.description}
                    </p>

                    <p
                      className={`mt-2.5 text-[11px] font-bold ${
                        isEq ? 'text-[#38BDF8]' : item.isIllegal ? 'text-[#B45309]' : 'text-[#059669]'
                      }`}
                    >
                      {item.perkLabel}
                    </p>
                    {item.riskLabel && (
                      <p className={`mt-0.5 text-[10px] font-semibold ${isEq ? 'text-[#FCA5A5]' : 'text-[#DC2626]'}`}>
                        Risk: {item.riskLabel}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={(!isOwned && !canAfford) || cheatsFull}
                    onClick={() => handleAction(item)}
                    className={`touch-btn mt-4 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 border-2 border-[#10131A] px-3 text-xs font-black transition-colors disabled:opacity-45 ${
                      isEq
                        ? item.category === 'cheat'
                          ? 'bg-[#F59E0B] text-[#10131A] hover:bg-[#FDE047]'
                          : 'bg-[#16A34A] text-white'
                        : isOwned
                          ? 'bg-[#F4F1EA] text-[#10131A] hover:bg-[#E7E2D7]'
                          : item.isIllegal
                            ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                            : 'bg-[#10131A] text-white hover:bg-[#232836]'
                    }`}
                  >
                    {isEq ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.category === 'cheat' ? 'Active (Tap to Remove)' : 'Equipped'}
                      </>
                    ) : isOwned ? (
                      cheatsFull ? `Max ${MAX_ACTIVE_CHEATS} Cheats Active` : item.category === 'cheat' ? 'Sneak Into Ring' : 'Equip'
                    ) : canAfford ? (
                      cheatsFull ? `Unequip a Cheat First` : `Buy · ${formatCash(item.price)}`
                    ) : (
                      `Need ${formatCash(item.price - cash)} more`
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
