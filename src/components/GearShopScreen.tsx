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
      ? 'bg-crimson'
      : mods.refSuspicion >= 40
        ? 'bg-[#F97316]'
        : mods.refSuspicion >= 18
          ? 'bg-brass'
          : 'bg-[#16A34A]';

  const boxerPreview: BoxerProfile = {
    ...boxer,
    equippedGear: equipped,
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Shop Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-line bg-[#0C1226] p-5 text-white manga-shadow rounded-lg">
        <div>
          <h1 className="print-brass text-6xl font-black leading-[0.86]">
            GEAR SHOP
          </h1>
          <p className="mt-2 text-sm text-mist">
            Better gloves and lighter kit, or up to{' '}
            <strong className="text-[#FFA3AC]">{MAX_ACTIVE_CHEATS} illegal cheats</strong> if you can get them past the referee.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-panel2 px-4 py-2">
            <p className="text-xs font-semibold text-mist">Your purse</p>
            <p className="font-mono-num text-2xl font-black leading-none text-brass">
              {formatCash(cash)}
            </p>
          </div>
          <button
            type="button"
            onClick={onEnterRing}
            className="touch-btn min-h-[48px] border border-line bg-crimson px-5 text-sm font-bold text-white transition-transform hover:-translate-y-0.5 hover:bg-[#E93A50] rounded-lg"
          >
            Enter Ring
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: Live Boxer Preview + Loadout Summary + Ref Heat */}
        <div className="space-y-4 lg:col-span-4">
          <div className="overflow-hidden border border-line bg-panel manga-shadow-sm rounded-lg">
            <div className="flex items-center justify-between border-b border-line bg-panel2 px-4 py-2">
              <span className="text-xs font-black uppercase tracking-wider text-cream">
                {boxer.name}
              </span>
              <span className="font-mono-num text-[11px] font-bold text-mist">
                {mods.activeCheatCount}/{MAX_ACTIVE_CHEATS} Cheats
              </span>
            </div>
            <div className="relative h-56 w-full bg-[#0F1730]">
              <HeroPreviewCanvas boxer={boxerPreview} punchTrigger={previewTick} />
              {mods.hasSuperLube && (
                <span className="absolute left-2 top-2 border border-[#38BDF8] bg-[#0C4A6E]/90 px-2 py-0.5 text-[10px] font-bold text-[#BAE6FD] rounded-lg">
                  LUBED UP
                </span>
              )}
              {mods.hasSpikes && (
                <span className="absolute right-2 top-2 border border-[#EF4444] bg-[#7F1D1D]/90 px-2 py-0.5 text-[10px] font-bold text-[#FECACA] rounded-lg">
                  SPIKED
                </span>
              )}
            </div>

            {/* Active Multipliers */}
            <div className="grid grid-cols-2 gap-2 border-t border-line p-3 text-xs">
              <div className="border border-line/60 bg-panel2 p-2 rounded-lg">
                <p className="text-[10px] font-semibold text-mist">Power Bonus</p>
                <p className="font-mono-num text-base font-black text-ember">
                  +{Math.round((mods.powerMul - 1) * 100)}%
                </p>
              </div>
              <div className="border border-line/60 bg-panel2 p-2 rounded-lg">
                <p className="text-[10px] font-semibold text-mist">Speed Bonus</p>
                <p className="font-mono-num text-base font-black text-[#7DB4FF]">
                  +{Math.round((mods.speedMul - 1) * 100)}%
                </p>
              </div>
              <div className="border border-line/60 bg-panel2 p-2 rounded-lg">
                <p className="text-[10px] font-semibold text-mist">Max HP / STA</p>
                <p className="font-mono-num text-sm font-black text-cream">
                  +{mods.hpMaxBonus} / +{mods.staminaMaxBonus}
                </p>
              </div>
              <div className="border border-line/60 bg-panel2 p-2 rounded-lg">
                <p className="text-[10px] font-semibold text-mist">Guard Crush</p>
                <p className="font-mono-num text-base font-black text-brass">
                  +{Math.round((mods.guardCrushMul - 1) * 100)}%
                </p>
              </div>
            </div>

            {/* Referee Suspicion Meter */}
            <div className="border-t border-line bg-[#0F1730] p-3 text-white">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="flex items-center gap-1.5 text-brass">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  Referee Heat
                </span>
                <span className="font-mono-num">
                  {heatLabel} ({mods.refSuspicion}%)
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden border border-white/25 bg-[#0C0E14] rounded-lg">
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
          <div className="border border-line bg-panel p-3.5 text-xs manga-shadow-sm rounded-lg">
            <p className="font-black uppercase tracking-wider text-cream">Equipped Loadout</p>
            <div className="mt-2 space-y-1.5 text-mist">
              <div className="flex justify-between gap-2">
                <span>Gloves</span>
                <strong className="text-cream">{getGearById(equipped.gloves).name}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span>Kit</span>
                <strong className="text-cream">{getGearById(equipped.apparel).name}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span>Protection</span>
                <strong className="text-cream">{getGearById(equipped.protection).name}</strong>
              </div>
              <div className="border-t border-line/60 pt-1.5">
                <span className="font-semibold text-ember">Active Cheats:</span>
                {equipped.cheats.length === 0 ? (
                  <p className="mt-0.5 text-[11px] text-mist">None equipped</p>
                ) : (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {equipped.cheats.map((cid) => (
                      <span
                        key={cid}
                        className="border border-[#DC2626] bg-[#FEF2F2] px-1.5 py-0.5 text-[10px] font-bold text-[#991B1B] rounded-lg"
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
                  className={`touch-btn flex min-h-[46px] flex-col items-center justify-center border border-line px-2 text-xs font-black transition-colors rounded-lg ${
                    active
                      ? t.id === 'cheat'
                        ? 'bg-[#7F1D1D] text-brass manga-shadow-sm'
                        : 'bg-cream text-ink manga-shadow-sm'
                      : t.id === 'cheat'
                        ? 'bg-[#331521] text-[#FFA3AC] hover:bg-[#451B2B]'
                        : 'bg-panel text-cream hover:bg-panel3'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    {t.id === 'cheat' && <Skull className="h-3.5 w-3.5" aria-hidden="true" />}
                    {t.label}
                  </span>
                  {t.badge && (
                    <span className={`text-[9px] tracking-wider ${active ? 'text-[#FCA5A5]' : 'text-ember'}`}>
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
                <strong className="text-brass">Contraband Warning:</strong> Stack up to{' '}
                {MAX_ACTIVE_CHEATS} cheats! Every foul or ref inspection adds a warning.{' '}
                <strong className="text-white">Foul 1 = Warning</strong> ·{' '}
                <strong className="text-brass">Foul 2 = -1 Judge Point</strong> ·{' '}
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
                  className={`flex flex-col justify-between border border-line p-4 transition-transform rounded-lg ${
                    isEq
                      ? item.isIllegal
                        ? 'bg-[#2A1419] text-white manga-shadow-sm'
                        : 'bg-panel3 text-cream ring-2 ring-brass'
                      : 'bg-panel text-cream'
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
                              : 'text-leaf'
                            : canAfford
                              ? isEq
                                ? 'text-brass'
                                : 'text-cream'
                              : 'text-ember'
                        }`}
                      >
                        {isOwned ? (isEq ? 'EQUIPPED' : 'OWNED') : formatCash(item.price)}
                      </span>
                    </div>

                    <p className={`mt-2 text-xs leading-snug ${isEq ? 'text-white/80' : 'text-mist'}`}>
                      {item.description}
                    </p>

                    <p
                      className={`mt-2.5 text-[11px] font-bold ${
                        isEq ? 'text-[#38BDF8]' : item.isIllegal ? 'text-brass' : 'text-leaf'
                      }`}
                    >
                      {item.perkLabel}
                    </p>
                    {item.riskLabel && (
                      <p className={`mt-0.5 text-[10px] font-semibold ${isEq ? 'text-[#FCA5A5]' : 'text-ember'}`}>
                        Risk: {item.riskLabel}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={(!isOwned && !canAfford) || cheatsFull}
                    onClick={() => handleAction(item)}
                    className={`touch-btn mt-4 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 border border-line px-3 text-xs font-black transition-colors disabled:opacity-45 rounded-lg ${
                      isEq
                        ? item.category === 'cheat'
                          ? 'bg-brass text-ink hover:bg-[#FDE047]'
                          : 'bg-[#16A34A] text-white'
                        : isOwned
                          ? 'bg-panel2 text-cream hover:bg-panel3'
                          : item.isIllegal
                            ? 'bg-crimson text-white hover:bg-[#E93A50]'
                            : 'bg-crimson text-white hover:bg-[#E93A50]'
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
