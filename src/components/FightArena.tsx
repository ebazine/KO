import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ListChecks,
  Pause,
  Play,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {soundEngine} from '../game/audio';
import {getLiveFightCoachTip} from '../game/coach';
import {CoachCard} from './CoachCard';
import {
  COMBO_WINDOW_SEC,
  MAX_HISTORY_LEN,
  MOVE_SHORT_LABEL,
  SIGNATURE_COMBOS,
  SLIP_BUFF_SEC,
  SLIP_COMBOS,
  formatComboSequence,
  getChainMultiplier,
  getNextFlowHint,
  matchCompletedCombo,
  matchSlipCombo,
  type FlowMove,
  type PunchMove,
  type SlipMove,
} from '../game/combos';
import {
  CHARGE_MIN_HOLD_SEC,
  CHARGE_OVERHOLD_MAX_SEC,
  CHARGE_STAMINA_DRAIN_PER_SEC,
  CHARGE_TIER2_THRESHOLD,
  CONTROL_GUIDE_GROUPS,
  EMPTY_GAMEPAD_SNAPSHOT,
  computeChargeRatio,
  getChargeProfile,
  isGuardKeyCode,
  isPunchAction,
  readGamepadSnapshot,
  resolveKeyCodeToCombatAction,
  triggerHaptic,
  type GamepadSnapshot,
  type PunchAction,
} from '../game/controls';
import {getDifficultyConfig} from '../game/difficulty';
import {
  drawCombatFrame,
  drawGroundAndPoundFrame,
  drawKoReplayFrame,
  preloadStageBackdrops,
  type BossPose,
  type ComicCallout,
  type GroundPoundState,
  type HeroPose,
  type KoReplayState,
  type MatSplat,
  type Particle,
  type RecordedMove,
  type RecordedPunch,
  type RenderState,
  type SmearArc,
} from '../game/renderer';
import {getCircuitMeta} from '../game/roster';
import {getOpponentFightStyle} from '../game/styles';
import type {
  AttackPattern,
  BoxerProfile,
  CombatAction,
  DifficultyTier,
  FightResult,
  HudSnapshot,
  JudgeRoundCard,
  JudgeTotalCard,
  Opponent,
} from '../game/types';

interface FightArenaProps {
  boxer: BoxerProfile;
  opponent: Opponent;
  difficultyTier: DifficultyTier;
  muted: boolean;
  reducedMotion: boolean;
  onToggleMute: () => void;
  onExit: () => void;
  onFinish: (result: FightResult) => void;
}

const ROUND_DURATION_SEC = 90;
const MAX_ROUNDS = 3;
const REPLAY_SHOT_DURATION_SEC = 1.38;
const MAX_RECORDED_PUNCHES = 5;
const ULTRA_KO_MIN_HP = 1;
const ULTRA_KO_MAX_HP = 3;

function isUltraKoHpRange(hp: number): boolean {
  const units = Math.ceil(hp);
  return units >= ULTRA_KO_MIN_HP && units <= ULTRA_KO_MAX_HP;
}

const RECORDED_MOVE_LABEL: Record<RecordedMove, string> = {
  HL: 'JAB',
  HR: 'CROSS',
  BL: 'L HOOK',
  BR: 'R HOOK',
  STAR: 'KO UPPER',
};

interface EngineState {
  time: number;
  paused: boolean;
  ended: boolean;
  hitStop: number;
  round: number;
  roundTimeLeft: number;
  totalElapsedMs: number;
  roundBanner: string | null;
  roundBannerTimer: number;

  heroHp: number;
  heroMaxHp: number;
  heroStamina: number;
  heroMaxStamina: number;
  heroFatigued: boolean;
  heroStars: number;
  heroKnockdowns: number;
  heroRoundKnockdowns: number;
  heroGuardHeld: boolean;
  heroGuardHoldTime: number;
  parryWindowTimer: number;
  heroCounterType: 'none' | 'slip' | 'roll' | 'parry';
  heroPose: HeroPose;
  heroPoseTimer: number;
  heroPoseDur: number;
  heroImpactApplied: boolean;
  heroChargeAction: PunchAction | null;
  heroChargeTime: number;
  heroChargeTierPlayed: 0 | 1 | 2;
  heroActiveChargeRatio: number;

  bossHp: number;
  bossMaxHp: number;
  bossStamina: number;
  bossMaxStamina: number;
  bossFatigued: boolean;
  bossKnockdowns: number;
  bossRoundKnockdowns: number;
  bossPose: BossPose;
  bossPoseTimer: number;
  bossPoseDur: number;
  bossNextAttackTimer: number;
  bossActivePattern: AttackPattern | null;
  bossStrikeApplied: boolean;
  bossStunHitsLeft: number;
  bossHitSide: 'left' | 'right' | 'center';
  bossHitZone: 'head' | 'body';
  bossGuardZone: 'high' | 'low' | 'full';
  bossDodgeDir: 'left' | 'right' | 'duck';
  bossNeutralHits: number;
  bossInStunChain: boolean;
  bossFatigue: number;
  bossGuardPressure: number;
  lastHeroMove: PunchMove | null;
  lastPunchSide: 'left' | 'right' | null;
  lastPunchZone: 'head' | 'body' | null;
  repeatMoveCount: number;
  bossGlintSoundPlayed: boolean;

  knockdownTarget: 'hero' | 'boss' | null;
  knockdownCount: number;
  knockdownTimer: number;
  bossRiseAt: number;
  koFallType: 'canvas' | 'ropes';
  koFallSide: -1 | 1;
  getupTaps: number;
  getupNeeded: number;
  heroDefeatDelayTimer: number;
  pendingWinMethod: FightResult['method'];

  comboCount: number;
  comboMultiplier: number;
  comboHistory: PunchMove[];
  flowHistory: FlowMove[];
  slipWindowTimer: number;
  slipDir: SlipMove | null;
  slipEvaded: boolean;
  heroSlipLean: 'left' | 'right' | 'duck' | null;
  activeSlipBonus: number;
  comboWindowTimer: number;
  comboNameBanner: string | null;
  comboNameTimer: number;
  lastCompletedComboId: string | null;
  comboGrantedStar: boolean;
  maxCombo: number;
  combosCompleted: number;

  countersLanded: number;
  starsUsed: number;
  bufferedAction: CombatAction | null;
  bufferedChargeRatio: number;
  bufferTimer: number;

  speedLineIntensity: number;
  speedLineColor: string;
  flashAlpha: number;
  flashColor: string;
  shakeMag: number;
  starCutIn: number;
  superFlash: number;
  ultraKoActive: boolean;
  ultraKoTimer: number;
  ultraKoSlamPlayed: boolean;
  ultraKoSoulPlayed: boolean;
  finishHimActive: boolean;
  finishHimTimer: number;
  finishHimDuration: number;
  finishHimPulseFreq: number;
  finishHimIntensity: number;
  brutalKoActive: boolean;
  brutalKoTimer: number;
  brutalKoBanner: string | null;
  impactInvert: number;
  koZoom: number;
  groundPoundActive: boolean;
  gpHits: number;
  gpMaxHits: number;
  gpLastHand: 'left' | 'right' | 'both';
  gpLastMove: RecordedMove;
  gpEscapeProgress: number;
  gpStrikeT: number;
  gpCooldown: number;
  gpHeadSnapX: number;
  gpHeadSnapY: number;
  gpHeadTilt: number;
  gpFinisherDone: boolean;
  gpFinisherTimer: number;
  gpSplats: MatSplat[];
  punchHistory: RecordedPunch[];
  punchSeqCounter: number;
  replayPunches: RecordedPunch[];
  replayActive: boolean;
  replayTimer: number;
  replayShot: number;
  replayImpactPlayed: boolean[];
  roundHeroDmg: number;
  roundBossDmg: number;
  roundHeroCounters: number;
  judgeCards: JudgeRoundCard[];
  refShiftX: number;
  particles: Particle[];
  callouts: ComicCallout[];
  smears: SmearArc[];
}

function scoreRoundCard(
  round: number,
  heroDmg: number,
  bossDmg: number,
  heroCounters: number,
  bossKds: number,
  heroKds: number,
): JudgeRoundCard {
  const heroEff = heroDmg + heroCounters * 12 + bossKds * 42;
  const bossEff = bossDmg + heroKds * 42;
  if (Math.abs(heroEff - bossEff) < 6 && bossKds === heroKds) {
    return {round, hero: 10, boss: 10};
  }
  const heroWon = heroEff >= bossEff;
  const diffGap = Math.abs(heroEff - bossEff);
  const dominantBonus = diffGap > 85 ? 1 : 0;
  if (heroWon) {
    const bossPts = Math.max(7, 9 - bossKds - dominantBonus);
    return {round, hero: 10, boss: bossPts};
  }
  const heroPts = Math.max(7, 9 - heroKds - dominantBonus);
  return {round, hero: heroPts, boss: 10};
}

function computeJudgeTotals(
  cards: JudgeRoundCard[],
  heroHpRatio: number,
  bossHpRatio: number,
): {totals: JudgeTotalCard[]; decisionType: FightResult['decisionType']; heroWins: boolean} {
  const baseHero = cards.reduce((sum, c) => sum + c.hero, 0);
  const baseBoss = cards.reduce((sum, c) => sum + c.boss, 0);
  const closeBout = Math.abs(baseHero - baseBoss) <= 1;
  const totals: JudgeTotalCard[] = [
    {judge: 'Sato', hero: baseHero, boss: baseBoss},
    {
      judge: 'Morales',
      hero: baseHero + (closeBout ? (heroHpRatio >= bossHpRatio ? 1 : 0) : 0),
      boss: baseBoss + (closeBout ? (heroHpRatio < bossHpRatio ? 1 : 0) : 0),
    },
    {
      judge: 'Reed',
      hero: baseHero + (closeBout ? (heroHpRatio > bossHpRatio + 0.08 ? 0 : -1) : 0),
      boss: baseBoss,
    },
  ].map((j) => ({
    ...j,
    hero: Math.max(cards.length * 7, Math.min(cards.length * 10, j.hero)),
    boss: Math.max(cards.length * 7, Math.min(cards.length * 10, j.boss)),
  }));

  let hVotes = 0;
  let bVotes = 0;
  totals.forEach((j) => {
    if (j.hero > j.boss) hVotes += 1;
    else if (j.boss > j.hero) bVotes += 1;
  });

  if (hVotes === 3) return {totals, decisionType: 'UNANIMOUS', heroWins: true};
  if (bVotes === 3) return {totals, decisionType: 'UNANIMOUS', heroWins: false};
  if (hVotes === 2 && bVotes === 1) return {totals, decisionType: 'SPLIT', heroWins: true};
  if (bVotes === 2 && hVotes === 1) return {totals, decisionType: 'SPLIT', heroWins: false};
  if (hVotes === 2) return {totals, decisionType: 'MAJORITY', heroWins: true};
  if (bVotes === 2) return {totals, decisionType: 'MAJORITY', heroWins: false};
  return {totals, decisionType: 'DRAW', heroWins: heroHpRatio >= bossHpRatio};
}

function makeEngine(
  boxer: BoxerProfile,
  opponent: Opponent,
  difficultyTier: DifficultyTier,
): EngineState {
  const diff = getDifficultyConfig(difficultyTier);
  const scaledBossMaxHp = Math.round(opponent.maxHp * diff.hpMul);
  const heroMaxHp = 85 + boxer.stats.chin * 13;
  const heroMaxStamina = 12 + Math.round(boxer.stats.stamina * 2.2);
  return {
    time: 0,
    paused: false,
    ended: false,
    hitStop: 0,
    round: 1,
    roundTimeLeft: ROUND_DURATION_SEC,
    totalElapsedMs: 0,
    roundBanner: 'ROUND 1 — FIGHT!',
    roundBannerTimer: 1.5,

    heroHp: heroMaxHp,
    heroMaxHp,
    heroStamina: heroMaxStamina,
    heroMaxStamina,
    heroFatigued: false,
    heroStars: 0,
    heroKnockdowns: 0,
    heroRoundKnockdowns: 0,
    heroGuardHeld: false,
    heroGuardHoldTime: 99,
    parryWindowTimer: 0,
    heroCounterType: 'none',
    heroPose: 'IDLE',
    heroPoseTimer: 0,
    heroPoseDur: 0.2,
    heroImpactApplied: false,
    heroChargeAction: null,
    heroChargeTime: 0,
    heroChargeTierPlayed: 0,
    heroActiveChargeRatio: 0,

    bossHp: scaledBossMaxHp,
    bossMaxHp: scaledBossMaxHp,
    bossStamina: 100,
    bossMaxStamina: 100,
    bossFatigued: false,
    bossKnockdowns: 0,
    bossRoundKnockdowns: 0,
    bossPose: 'TAUNT',
    bossPoseTimer: 0,
    bossPoseDur: 1.1,
    bossNextAttackTimer: Math.max(0.45, 1.35 * diff.delayMul),
    bossActivePattern: null,
    bossStrikeApplied: false,
    bossStunHitsLeft: Math.max(5, opponent.counterHitsAllowed + 2),
    bossHitSide: 'center',
    bossHitZone: 'head',
    bossGuardZone: 'high',
    bossDodgeDir: 'right',
    bossNeutralHits: 0,
    bossInStunChain: false,
    bossFatigue: 0,
    bossGuardPressure: 0,
    lastHeroMove: null,
    lastPunchSide: null,
    lastPunchZone: null,
    repeatMoveCount: 0,
    bossGlintSoundPlayed: false,

    knockdownTarget: null,
    knockdownCount: 0,
    knockdownTimer: 0,
    bossRiseAt: 5,
    koFallType: 'canvas',
    koFallSide: 1,
    getupTaps: 0,
    getupNeeded: 7,
    heroDefeatDelayTimer: 0,
    pendingWinMethod: 'KO',

    comboCount: 0,
    comboMultiplier: 1,
    comboHistory: [],
    flowHistory: [],
    slipWindowTimer: 0,
    slipDir: null,
    slipEvaded: false,
    heroSlipLean: null,
    activeSlipBonus: 1,
    comboWindowTimer: 0,
    comboNameBanner: null,
    comboNameTimer: 0,
    lastCompletedComboId: null,
    comboGrantedStar: false,
    maxCombo: 0,
    combosCompleted: 0,

    countersLanded: 0,
    starsUsed: 0,
    bufferedAction: null,
    bufferedChargeRatio: 0,
    bufferTimer: 0,

    speedLineIntensity: 0,
    speedLineColor: '#F59E0B',
    flashAlpha: 0,
    flashColor: '#FFFFFF',
    shakeMag: 0,
    starCutIn: 0,
    superFlash: 0,
    ultraKoActive: false,
    ultraKoTimer: 0,
    ultraKoSlamPlayed: false,
    ultraKoSoulPlayed: false,
    finishHimActive: false,
    finishHimTimer: 0,
    finishHimDuration: 2.05,
    finishHimPulseFreq: 1.45,
    finishHimIntensity: 0,
    brutalKoActive: false,
    brutalKoTimer: 0,
    brutalKoBanner: null,
    impactInvert: 0,
    koZoom: 0,
    groundPoundActive: false,
    gpHits: 0,
    gpMaxHits: 5,
    gpLastHand: 'right',
    gpLastMove: 'HR',
    gpEscapeProgress: 0,
    gpStrikeT: 0,
    gpCooldown: 0,
    gpHeadSnapX: 0,
    gpHeadSnapY: 0,
    gpHeadTilt: 0,
    gpFinisherDone: false,
    gpFinisherTimer: 0,
    gpSplats: [],
    punchHistory: [],
    punchSeqCounter: 0,
    replayPunches: [],
    replayActive: false,
    replayTimer: 0,
    replayShot: 0,
    replayImpactPlayed: [],
    roundHeroDmg: 0,
    roundBossDmg: 0,
    roundHeroCounters: 0,
    judgeCards: [],
    refShiftX: 0,
    particles: [],
    callouts: [],
    smears: [],
  };
}

function getBossStateLabel(e: EngineState): string {
  if (e.ultraKoActive) return 'ULTRA K.O.!';
  if (e.replayActive) return 'REPLAY';
  if (e.groundPoundActive) return e.gpFinisherDone ? 'K.O.!' : 'POUND!';
  if (e.brutalKoActive) return 'K.O.!';
  if (e.finishHimActive) return 'FINISH!';
  if (e.knockdownTarget === 'boss') return 'DOWN';
  if (e.bossPose === 'STUNNED') return 'STUNNED';
  if (e.bossPose === 'WINDUP') return 'INCOMING';
  if (e.bossPose === 'FEINT') return 'FEINT';
  if (e.bossPose === 'RECOVERY') return 'OPEN!';
  if (e.bossPose === 'BLOCK') return e.bossGuardZone === 'low' ? 'GUARD L' : 'GUARD H';
  if (e.bossPose === 'DODGE') return 'SLIP!';
  if (e.bossPose === 'STRIKE') return 'STRIKE';
  if (e.bossFatigued) return 'GASSED!';
  return 'READY';
}

function actionToMove(pose: HeroPose): PunchMove | null {
  if (pose === 'PUNCH_HL') return 'HL';
  if (pose === 'PUNCH_HR') return 'HR';
  if (pose === 'PUNCH_BL') return 'BL';
  if (pose === 'PUNCH_BR') return 'BR';
  if (pose === 'STAR_UPPER') return 'STAR';
  return null;
}

export function FightArena({
  boxer,
  opponent,
  difficultyTier,
  muted,
  reducedMotion,
  onToggleMute,
  onExit,
  onFinish,
}: FightArenaProps) {
  const circuit = getCircuitMeta(opponent.circuit);
  const diff = getDifficultyConfig(difficultyTier);
  const style = useMemo(() => getOpponentFightStyle(opponent), [opponent]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<EngineState>(makeEngine(boxer, opponent, difficultyTier));
  const lastHudPushRef = useRef(0);
  const touchStartRef = useRef<{
    x: number;
    y: number;
    t: number;
    quadAction: PunchAction;
    swiped: boolean;
  } | null>(null);
  const prevGamepadRef = useRef<GamepadSnapshot>(EMPTY_GAMEPAD_SNAPSHOT);
  const sizeRef = useRef({w: 500, h: 520});

  const [paused, setPaused] = useState(false);
  const [showComboSheet, setShowComboSheet] = useState(false);
  const [sheetTab, setSheetTab] = useState<'combos' | 'controls'>('combos');
  const [hud, setHud] = useState<HudSnapshot>(() => {
    const e = engineRef.current;
    return {
      heroHp: e.heroHp,
      heroMaxHp: e.heroMaxHp,
      heroStamina: e.heroStamina,
      heroMaxStamina: e.heroMaxStamina,
      heroFatigued: false,
      heroStars: 0,
      heroKnockdowns: 0,
      bossHp: e.bossHp,
      bossMaxHp: e.bossMaxHp,
      bossStamina: e.bossStamina,
      bossMaxStamina: e.bossMaxStamina,
      bossFatigued: false,
      bossKnockdowns: 0,
      bossStateLabel: 'READY',
      bossTellDir: null,
      round: 1,
      roundTimeLeft: ROUND_DURATION_SEC,
      paused: false,
      comboCount: 0,
      comboMultiplier: 1,
      comboWindowRatio: 0,
      comboSequence: [],
      comboNameBanner: null,
      comboNextHint: null,
      knockdownCountdown: null,
      knockdownTarget: null,
      roundBanner: 'ROUND 1 — FIGHT!',
      getupTaps: 0,
      getupNeeded: 7,
      koUpperReady: false,
      ultraKoReady: false,
      ultraKoActive: false,
      finishHimActive: false,
      groundPoundActive: false,
      replayActive: false,
    };
  });

  const spawnCallout = useCallback(
    (e: EngineState, text: string, xFrac: number, yFrac: number, color: string, bg: string, scale = 1) => {
      const {w, h} = sizeRef.current;
      e.callouts.push({
        text,
        x: w * xFrac + (Math.random() - 0.5) * 24,
        y: h * yFrac + (Math.random() - 0.5) * 16,
        color,
        bg,
        scale,
        rot: (Math.random() - 0.5) * 0.24,
        life: 0.62,
        maxLife: 0.62,
      });
    },
    [],
  );

  const spawnBurst = useCallback(
    (e: EngineState, xFrac: number, yFrac: number, count: number, color: string, kind: Particle['kind']) => {
      const {w, h} = sizeRef.current;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const speed = 120 + Math.random() * 280;
        e.particles.push({
          x: w * xFrac,
          y: h * yFrac,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 60,
          size: kind === 'star' ? 12 + Math.random() * 6 : 4 + Math.random() * 6,
          color,
          life: 0.35 + Math.random() * 0.3,
          maxLife: 0.65,
          kind,
        });
      }
    },
    [],
  );

  const spawnSmear = useCallback(
    (e: EngineState, side: 'left' | 'right', upper: boolean, color: string, widthBonus = 0) => {
      const {w, h} = sizeRef.current;
      const sx = side === 'left' ? w * 0.34 : w * 0.66;
      const ex = w * 0.5 + (side === 'left' ? -12 : 12);
      const ey = upper ? h * 0.34 : h * 0.49;
      e.smears.push({
        x1: sx,
        y1: h * 0.78,
        cx: side === 'left' ? w * 0.25 : w * 0.75,
        cy: upper ? h * 0.5 : h * 0.62,
        x2: ex,
        y2: ey,
        color,
        width: (upper ? 24 : 20) + widthBonus,
        life: 0.22,
        maxLife: 0.22,
      });
    },
    [],
  );

  const seedMatSplats = useCallback((e: EngineState, count: number, spread: number, sideDir: number) => {
    for (let i = 0; i < count; i++) {
      const baseAngle =
        sideDir === 0
          ? Math.random() * Math.PI * 2
          : (sideDir > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.45;
      const dist = (0.06 + Math.random() * spread);
      const rRoll = Math.random();
      e.gpSplats.push({
        x: Math.cos(baseAngle) * dist,
        y: Math.sin(baseAngle) * dist * 0.85,
        r: 4 + Math.random() * 14,
        kind: rRoll < 0.56 ? 'crimson' : rRoll < 0.84 ? 'sweat' : 'ink',
        rot: baseAngle,
        streakLen: 1.2 + Math.random() * 2.2,
      });
    }
    if (e.gpSplats.length > 90) {
      e.gpSplats = e.gpSplats.slice(-90);
    }
  }, []);

  const recordPunch = useCallback(
    (
      e: EngineState,
      entry: Omit<RecordedPunch, 'id' | 'label' | 'splatCount'>,
    ) => {
      e.punchSeqCounter += 1;
      if (entry.phase === 'standing') {
        e.roundHeroDmg += entry.damage;
        if (entry.isCounter) e.roundHeroCounters += 1;
      }
      e.punchHistory.push({
        ...entry,
        id: e.punchSeqCounter,
        label: RECORDED_MOVE_LABEL[entry.move],
        splatCount: e.gpSplats.length,
      });
      if (e.punchHistory.length > MAX_RECORDED_PUNCHES) {
        e.punchHistory = e.punchHistory.slice(-MAX_RECORDED_PUNCHES);
      }
    },
    [],
  );

  const drainBossStamina = useCallback(
    (e: EngineState, amount: number, isBodyShot: boolean) => {
      const wasFatigued = e.bossFatigued;
      e.bossStamina = Math.max(0, e.bossStamina - amount);
      e.bossFatigue = Math.min(100, 100 - (e.bossStamina / Math.max(1, e.bossMaxStamina)) * 100);
      if (e.bossStamina <= 14) {
        e.bossFatigued = true;
      }
      if (isBodyShot) {
        soundEngine.bodyThud(amount >= 16);
      }
      if (!wasFatigued && e.bossFatigued) {
        spawnBurst(e, 0.5, 0.44, 14, '#38BDF8', 'drop');
        spawnCallout(e, 'GASSED!!', 0.5, 0.25, '#10131A', '#38BDF8', 1.24);
      }
    },
    [spawnBurst, spawnCallout],
  );

  const enterUltraKo = useCallback(
    (e: EngineState) => {
      e.finishHimActive = false;
      e.groundPoundActive = false;
      e.brutalKoActive = false;
      e.knockdownTarget = null;
      e.bossActivePattern = null;
      e.bossInStunChain = false;
      e.bufferedAction = null;
      e.bufferTimer = 0;
      e.heroGuardHeld = false;
      e.pendingWinMethod = 'ULTRA KO';
      e.ultraKoActive = true;
      e.ultraKoTimer = 0;
      e.ultraKoSlamPlayed = false;
      e.ultraKoSoulPlayed = false;
      e.bossHp = 0;
      e.bossStamina = 0;
      e.bossFatigue = 100;
      e.bossFatigued = true;
      e.bossKnockdowns += 1;
      e.bossRoundKnockdowns += 1;
      e.bossPose = 'ULTRA_KO';
      e.bossPoseTimer = 0;
      e.bossPoseDur = 3.65;
      e.koFallType = 'canvas';
      e.koFallSide = Math.random() < 0.5 ? -1 : 1;
      e.brutalKoBanner = 'ULTRA K.O.!!';
      e.roundBanner = null;
      e.roundBannerTimer = 0;
      e.superFlash = 1.0;
      e.starCutIn = 0;
      e.impactInvert = reducedMotion ? 0.22 : 0.92;
      e.hitStop = 0.24;
      e.koZoom = 0.9;
      e.shakeMag = reducedMotion ? 0 : 36;
      e.flashAlpha = reducedMotion ? 0.16 : 0.84;
      e.flashColor = '#FEF08A';
      e.speedLineIntensity = 1;
      e.speedLineColor = '#38BDF8';
      soundEngine.superFlash();
      spawnBurst(e, 0.5, 0.34, 24, '#38BDF8', 'star');
      spawnBurst(e, 0.5, 0.36, 22, '#FDE047', 'spark');
      spawnBurst(e, 0.5, 0.38, 16, '#DC2626', 'spark');
      spawnCallout(e, 'ULTRA K.O.!!', 0.5, 0.32, '#10131A', '#FDE047', 1.55);
    },
    [reducedMotion, spawnBurst, spawnCallout],
  );

  const escapeFromGroundAndPound = useCallback(
    (e: EngineState) => {
      e.groundPoundActive = false;
      e.gpEscapeProgress = 0;
      e.gpStrikeT = 0;
      e.gpHits = 0;
      e.gpFinisherDone = false;
      e.gpFinisherTimer = 0;
      e.bufferedAction = null;
      e.bufferTimer = 0;
      e.bossPose = 'GETUP';
      e.bossPoseTimer = 0;
      e.bossPoseDur = 0.72;
      e.bossHp = Math.round(e.bossMaxHp * Math.min(0.5, 0.32 + diff.hpMul * 0.055));
      e.bossStamina = Math.round(e.bossMaxStamina * 0.6);
      e.bossFatigue = 40;
      e.bossFatigued = false;
      e.bossInStunChain = false;
      e.bossActivePattern = null;
      e.bossNextAttackTimer = Math.max(0.42, 0.88 * diff.delayMul);
      e.heroPose = 'IDLE';
      e.heroStamina = Math.max(4, Math.floor(e.heroStamina * 0.7));
      e.roundBanner = "THROWN OFF — HE'S BACK!";
      e.roundBannerTimer = 1.65;
      e.flashAlpha = reducedMotion ? 0.1 : 0.45;
      e.flashColor = '#DC2626';
      e.shakeMag = reducedMotion ? 0 : 22;
      e.speedLineIntensity = 0.9;
      e.speedLineColor = '#DC2626';
      soundEngine.heroHurt();
      spawnBurst(e, 0.5, 0.44, 14, '#F59E0B', 'spark');
      spawnCallout(e, 'ESCAPED!!', 0.5, 0.36, '#FFFFFF', '#DC2626', 1.32);
    },
    [diff.delayMul, diff.hpMul, reducedMotion, spawnBurst, spawnCallout],
  );

  const enterGroundAndPound = useCallback(
    (e: EngineState) => {
      e.finishHimActive = false;
      e.brutalKoActive = false;
      e.groundPoundActive = true;
      e.bufferedAction = null;
      e.bufferTimer = 0;
      e.heroGuardHeld = false;
      e.bossActivePattern = null;
      e.bossInStunChain = false;
      e.pendingWinMethod = 'KO';
      e.gpHits = 0;
      e.gpMaxHits = 5;
      e.gpLastHand = 'right';
      e.gpLastMove = 'HR';
      e.gpEscapeProgress = 0.22;
      e.gpStrikeT = 0;
      e.gpCooldown = 0.1;
      e.gpHeadSnapX = 0;
      e.gpHeadSnapY = 0;
      e.gpHeadTilt = 0;
      e.gpFinisherDone = false;
      e.gpFinisherTimer = 0;
      e.gpSplats = [];
      e.bossHp = 0;
      e.bossKnockdowns += 1;
      e.bossRoundKnockdowns += 1;
      e.particles = [];
      e.callouts = [];
      e.smears = [];
      e.heroStars = 0;
      e.roundBanner = null;
      e.flashAlpha = reducedMotion ? 0.14 : 0.72;
      e.flashColor = '#DC2626';
      e.shakeMag = reducedMotion ? 0 : 26;
      e.impactInvert = reducedMotion ? 0.2 : 0.85;
      soundEngine.groundPoundDrop();
      seedMatSplats(e, 10, 0.22, 0);
      spawnBurst(e, 0.5, 0.42, 22, '#DC2626', 'drop');
      spawnBurst(e, 0.5, 0.4, 14, '#FFFFFF', 'drop');
      spawnCallout(e, 'PUNCH NOW!!', 0.5, 0.24, '#FDE047', '#DC2626', 1.28);
    },
    [reducedMotion, seedMatSplats, spawnBurst, spawnCallout],
  );

  const triggerGroundPoundHit = useCallback(
    (e: EngineState, move: RecordedMove) => {
      if (!e.groundPoundActive || e.gpFinisherDone || e.gpCooldown > 0) return;
      e.gpHits += 1;
      const isFinal = e.gpHits >= e.gpMaxHits;
      const isHook = move === 'BL' || move === 'BR';
      const isStarMove = move === 'STAR';
      const hand: 'left' | 'right' | 'both' =
        isFinal || isStarMove
          ? 'both'
          : move === 'HL' || move === 'BL'
            ? 'left'
            : 'right';
      const dir = hand === 'both' ? 0 : hand === 'left' ? 1 : -1;
      e.gpLastHand = hand;
      e.gpLastMove = move;
      e.gpStrikeT = 0.02;
      e.gpCooldown = isFinal ? 99 : 0.16;
      // Push villain escape meter back down on every real punch you land!
      const pushback = isStarMove ? 0.34 : isHook ? 0.25 : 0.2;
      e.gpEscapeProgress = Math.max(0, e.gpEscapeProgress - pushback);
      e.gpHeadSnapX = isFinal ? 0 : dir * (isHook ? 1.25 : 0.95);
      e.gpHeadSnapY = isFinal ? 0.85 : isHook ? 0.28 : 0.42;
      e.gpHeadTilt = isFinal ? 0.92 : dir * (isHook ? 1.2 : 0.88);

      const moveDmg = isStarMove ? 42 : isHook ? 28 : move === 'HR' ? 22 : 18;
      const words = isHook ? ['CRACK!', 'WHIP!', 'SNAP!'] : ['CRUNCH!', 'SMASH!', 'BASH!'];
      const word = isFinal ? 'OBLITERATED!!' : isStarMove ? 'CRUSHED!!' : words[(e.gpHits - 1) % words.length];

      if (isFinal) {
        e.gpFinisherDone = true;
        e.gpFinisherTimer = 0;
        e.impactInvert = reducedMotion ? 0.25 : 1.0;
        e.hitStop = 0.26;
        e.shakeMag = reducedMotion ? 0 : 40;
        e.flashAlpha = reducedMotion ? 0.18 : 0.88;
        e.flashColor = '#FFFFFF';
        soundEngine.brutalKo();
        seedMatSplats(e, 24, 0.42, 0);
        spawnBurst(e, 0.5, 0.42, 30, '#DC2626', 'drop');
        spawnBurst(e, 0.5, 0.4, 24, '#FFFFFF', 'drop');
        spawnBurst(e, 0.5, 0.38, 12, '#FFFFFF', 'spark');
        spawnBurst(e, 0.5, 0.36, 18, '#FDE047', 'star');
        spawnCallout(e, word, 0.5, 0.54, '#10131A', '#FDE047', 1.42);
      } else {
        e.impactInvert = reducedMotion ? 0.12 : 0.72;
        e.hitStop = isHook || isStarMove ? 0.095 : 0.07;
        e.shakeMag = reducedMotion ? 0 : (isStarMove ? 30 : isHook ? 24 : 18) + e.gpHits * 2;
        e.flashAlpha = reducedMotion ? 0.1 : 0.5;
        e.flashColor = e.gpHits % 2 === 0 ? '#DC2626' : '#FFFFFF';
        soundEngine.groundPoundHit(e.gpHits);
        seedMatSplats(e, 8 + e.gpHits * 2, 0.26 + e.gpHits * 0.04, dir);
        spawnBurst(e, 0.5 + dir * 0.08, 0.42, isHook ? 18 : 13, '#DC2626', 'drop');
        spawnBurst(e, 0.5 + dir * 0.08, 0.38, 10, '#FFFFFF', 'drop');
        spawnBurst(e, 0.5 + dir * 0.1, 0.4, 5, '#FFFFFF', 'spark');
        spawnCallout(
          e,
          word,
          0.5 + dir * 0.14,
          0.32 + (e.gpHits % 2) * 0.12,
          '#FFFFFF',
          '#DC2626',
          1.12 + e.gpHits * 0.06,
        );
      }

      recordPunch(e, {
        phase: 'ground-pound',
        move,
        zone: 'head',
        side: hand === 'both' ? 'center' : hand,
        damage: moveDmg,
        comboStep: e.gpHits,
        isCounter: false,
        isFinisher: isFinal,
        headSnapX: e.gpHeadSnapX,
        headSnapY: e.gpHeadSnapY,
        hitsAtTime: e.gpHits,
      });
    },
    [recordPunch, reducedMotion, seedMatSplats, spawnBurst, spawnCallout],
  );

  const resetCombo = useCallback((e: EngineState) => {
    e.comboCount = 0;
    e.comboMultiplier = 1;
    e.comboHistory = [];
    e.flowHistory = [];
    e.comboWindowTimer = 0;
    e.lastCompletedComboId = null;
    e.comboGrantedStar = false;
    e.lastPunchSide = null;
    e.lastPunchZone = null;
  }, []);

  const registerComboHit = useCallback(
    (e: EngineState, move: PunchMove) => {
      if (e.comboWindowTimer <= 0 && e.slipWindowTimer <= 0) {
        e.comboCount = 0;
        e.comboHistory = [];
        e.flowHistory = [];
        e.lastCompletedComboId = null;
        e.comboGrantedStar = false;
      }

      e.comboCount += 1;
      if (e.comboCount > e.maxCombo) e.maxCombo = e.comboCount;
      e.comboHistory = [...e.comboHistory, move].slice(-MAX_HISTORY_LEN);
      e.flowHistory = [...e.flowHistory, move].slice(-MAX_HISTORY_LEN);
      e.comboWindowTimer = COMBO_WINDOW_SEC;

      // Reward clean 3-hit combos with +1 Star so players can chain straight into a Super Uppercut KO!
      if (move !== 'STAR' && e.comboCount >= 3 && !e.comboGrantedStar && e.heroStars < 3) {
        e.heroStars = Math.min(3, e.heroStars + 1);
        e.comboGrantedStar = true;
        soundEngine.starGain();
        spawnCallout(e, '+1 STAR! KO READY', 0.5, 0.22, '#10131A', '#FDE047', 1.0);
      }

      const completedStrike = matchCompletedCombo(e.comboHistory);
      const completedSlip = matchSlipCombo(e.flowHistory);
      const completed =
        completedStrike && completedSlip
          ? completedStrike.multiplier >= completedSlip.multiplier
            ? completedStrike
            : completedSlip
          : (completedStrike ?? completedSlip);

      const baseChainMult = getChainMultiplier(e.comboCount);
      const slipBoost = e.activeSlipBonus;
      e.activeSlipBonus = 1;

      if (completed) {
        e.comboMultiplier = Number(
          Math.max(baseChainMult * slipBoost, completed.multiplier * (slipBoost > 1.25 ? 1.1 : 1)).toFixed(2),
        );
        e.comboNameBanner = completed.name;
        e.comboNameTimer = 1.2;
        if (completed.id !== e.lastCompletedComboId) {
          e.combosCompleted += 1;
          e.lastCompletedComboId = completed.id;
        }
        if (completed.bonusStars > 0) {
          e.heroStars = Math.min(3, e.heroStars + completed.bonusStars);
        }
        return completed;
      }

      e.comboMultiplier = Number((baseChainMult * slipBoost).toFixed(2));
      if (e.comboCount >= 2) {
        soundEngine.comboStep(e.comboCount);
      }
      return null;
    },
    [spawnCallout],
  );

  const finishBout = useCallback(
    (e: EngineState, victory: boolean, method: FightResult['method']) => {
      if (e.ended) return;
      e.ended = true;
      const timeBonus = victory ? Math.max(0, 3000 - Math.floor(e.totalElapsedMs / 35)) : 0;
      const ultraBonus = method === 'ULTRA KO' ? 1600 : 0;
      const score =
        (victory ? 5000 : 800) +
        timeBonus +
        ultraBonus +
        e.countersLanded * 350 +
        e.bossKnockdowns * 600 +
        e.starsUsed * 250 +
        e.combosCompleted * 420 +
        e.maxCombo * 120 -
        e.heroKnockdowns * 400;

      let grade: FightResult['grade'] = 'C';
      if (victory) {
        if (method === 'ULTRA KO' && e.heroKnockdowns <= 1) grade = 'S';
        else if (e.heroKnockdowns === 0 && e.totalElapsedMs < 65000) grade = 'S';
        else if (e.heroKnockdowns <= 1 && e.totalElapsedMs < 115000) grade = 'A';
        else grade = 'B';
      }

      if (victory) soundEngine.victory();
      else soundEngine.knockdown();

      // Include current in-progress round card for the official scorecard
      const finalCards = [...e.judgeCards];
      if (!finalCards.some((c) => c.round === e.round)) {
        finalCards.push(
          scoreRoundCard(
            e.round,
            e.roundHeroDmg,
            e.roundBossDmg,
            e.roundHeroCounters,
            e.bossRoundKnockdowns,
            e.heroRoundKnockdowns,
          ),
        );
      }
      const judgeOutcome = computeJudgeTotals(
        finalCards,
        e.heroHp / Math.max(1, e.heroMaxHp),
        e.bossHp / Math.max(1, e.bossMaxHp),
      );

      onFinish({
        opponentId: opponent.id,
        victory,
        method,
        elapsedMs: Math.round(e.totalElapsedMs),
        round: e.round,
        heroKnockdowns: e.heroKnockdowns,
        bossKnockdowns: e.bossKnockdowns,
        countersLanded: e.countersLanded,
        starsUsed: e.starsUsed,
        maxCombo: e.maxCombo,
        combosCompleted: e.combosCompleted,
        grade,
        isNewBest: false,
        score: Math.max(0, Math.round(score * diff.scoreMul)),
        judgeCards: finalCards,
        judgeTotals: judgeOutcome.totals,
        decisionType: method === 'DECISION' ? judgeOutcome.decisionType : undefined,
      });
    },
    [diff.scoreMul, onFinish, opponent.id],
  );

  const cancelCharge = useCallback((e: EngineState) => {
    e.heroChargeAction = null;
    e.heroChargeTime = 0;
    e.heroChargeTierPlayed = 0;
  }, []);

  const dispatchAction = useCallback(
    (action: CombatAction, chargeRatio = 0) => {
      const e = engineRef.current;
      if (e.paused || e.ended) return;

      // Tap recovery mini-game while hero is knocked down (blocked if 3-KD TKO defeat is pending!)
      if (e.knockdownTarget === 'hero') {
        if (e.heroDefeatDelayTimer > 0 || e.heroRoundKnockdowns >= 3) return;
        if (action !== 'GUARD_END') {
          e.getupTaps += 1;
          soundEngine.dodge();
          e.shakeMag = reducedMotion ? 0 : 4;
          if (e.getupTaps >= e.getupNeeded) {
            e.knockdownTarget = null;
            e.heroPose = 'IDLE';
            e.heroHp = Math.round(e.heroMaxHp * Math.max(0.35, 0.7 - e.heroRoundKnockdowns * 0.14));
            e.heroStamina = e.heroMaxStamina;
            e.heroFatigued = false;
            e.bufferedAction = null;
            e.bufferTimer = 0;
            e.roundBanner = 'BACK UP — FIGHT!';
            e.roundBannerTimer = 1.0;
            e.bossNextAttackTimer = 0.9;
            spawnCallout(e, 'RISE!', 0.5, 0.6, '#10131A', '#F59E0B', 1.15);
            soundEngine.starGain();
          }
        }
        return;
      }

      // Allow skipping Ultra KO sequence once the soul ascent has played out
      if (e.ultraKoActive) {
        if (action !== 'GUARD_END' && e.ultraKoTimer >= 2.4) {
          e.ultraKoActive = false;
          finishBout(e, true, 'ULTRA KO');
        }
        return;
      }

      // Allow tapping a button after brief lock to skip the slow-mo replay
      if (e.replayActive) {
        if (action !== 'GUARD_END' && e.replayTimer >= 0.55) {
          e.replayActive = false;
          finishBout(e, true, e.pendingWinMethod);
        }
        return;
      }

      // Interactive brutal Ground-and-Pound strikes — ONLY real punch inputs strike!
      if (e.groundPoundActive) {
        const gpMove: RecordedMove | null =
          action === 'PUNCH_HL'
            ? 'HL'
            : action === 'PUNCH_HR'
              ? 'HR'
              : action === 'PUNCH_BL'
                ? 'BL'
                : action === 'PUNCH_BR'
                  ? 'BR'
                  : action === 'STAR_UPPER'
                    ? 'STAR'
                    : null;
        if (gpMove) {
          triggerGroundPoundHit(e, gpMove);
        }
        return;
      }

      if (e.knockdownTarget === 'boss' || e.brutalKoActive) return;

      if (action === 'GUARD_START') {
        cancelCharge(e);
        if (!e.heroGuardHeld) {
          e.heroGuardHoldTime = 0;
        }
        e.heroGuardHeld = true;
        if (e.heroPose === 'IDLE' || e.heroPose === 'FATIGUED') {
          e.heroPose = 'GUARD';
          e.heroPoseTimer = 0;
          e.heroPoseDur = 99;
        }
        return;
      }
      if (action === 'GUARD_END') {
        e.heroGuardHeld = false;
        e.heroGuardHoldTime = 99;
        if (e.heroPose === 'GUARD') {
          e.heroPose = e.heroFatigued ? 'FATIGUED' : 'IDLE';
          e.heroPoseTimer = 0;
        }
        return;
      }

      const isPunchAction =
        action === 'PUNCH_HL' ||
        action === 'PUNCH_HR' ||
        action === 'PUNCH_BL' ||
        action === 'PUNCH_BR' ||
        action === 'STAR_UPPER';

      const inSlipPose =
        e.heroPose === 'DODGE_L' || e.heroPose === 'DODGE_R' || e.heroPose === 'DUCK';
      const inNormalPunchPose =
        e.heroPose === 'PUNCH_HL' ||
        e.heroPose === 'PUNCH_HR' ||
        e.heroPose === 'PUNCH_BL' ||
        e.heroPose === 'PUNCH_BR';

      // Fluid punch-to-punch combo cancel, slip-to-strike cancel & uppercut KO cancel!
      const canSlipCancel = inSlipPose && isPunchAction && e.heroPoseTimer >= e.heroPoseDur * 0.28;
      const canFlowCancel =
        inNormalPunchPose &&
        isPunchAction &&
        action !== 'STAR_UPPER' &&
        e.heroImpactApplied &&
        e.heroPoseTimer >= e.heroPoseDur * 0.56;
      const canUppercutCancel =
        action === 'STAR_UPPER' &&
        e.heroStars > 0 &&
        inNormalPunchPose &&
        e.heroImpactApplied &&
        e.heroPoseTimer >= e.heroPoseDur * 0.45;
      const canActNow =
        e.heroPose === 'IDLE' ||
        e.heroPose === 'GUARD' ||
        e.heroPose === 'FATIGUED' ||
        canSlipCancel ||
        canFlowCancel ||
        canUppercutCancel;

      if (!canActNow) {
        if (e.heroPoseTimer >= e.heroPoseDur * 0.25) {
          e.bufferedAction = action;
          e.bufferedChargeRatio = chargeRatio;
          e.bufferTimer = 0.26;
        }
        return;
      }

      const dodgeDur = Math.max(
        0.21,
        0.42 - boxer.stats.speed * 0.01 - Math.max(0, boxer.stats.reflex - 3) * 0.004,
      );
      const isJab = action === 'PUNCH_HL';
      const isCross = action === 'PUNCH_HR';
      const incomingSide: 'left' | 'right' | null =
        action === 'PUNCH_HL' || action === 'PUNCH_BL'
          ? 'left'
          : action === 'PUNCH_HR' || action === 'PUNCH_BR'
            ? 'right'
            : null;
      const isAlternating =
        canFlowCancel && incomingSide !== null && e.lastPunchSide !== null && e.lastPunchSide !== incomingSide;
      const isLowWind = e.heroStamina < e.heroMaxStamina * 0.3;
      const windSlowMul = isLowWind ? 1.16 : 1;
      const basePunch = Math.max(0.11, 0.27 - boxer.stats.speed * 0.008) * windSlowMul;
      const chargeProf = getChargeProfile(chargeRatio);
      const punchDur =
        (isJab ? basePunch * 0.86 : isCross ? basePunch * 0.94 : basePunch * 1.04) *
        (canSlipCancel || e.slipWindowTimer > 0 ? 0.88 : isAlternating ? 0.84 : canFlowCancel ? 0.92 : 1) *
        chargeProf.punchDurMul;

      if (action === 'DODGE_L' || action === 'DODGE_R' || action === 'DUCK') {
        cancelCharge(e);
        e.heroActiveChargeRatio = 0;
        e.heroPose = action;
        e.heroPoseTimer = 0;
        e.heroPoseDur = dodgeDur;
        e.heroImpactApplied = false;
        e.heroSlipLean = null;
        e.slipWindowTimer = SLIP_BUFF_SEC;
        e.slipEvaded = false;
        const slipMove: SlipMove =
          action === 'DODGE_L' ? 'SLIP_L' : action === 'DODGE_R' ? 'SLIP_R' : 'DUCK';
        e.slipDir = slipMove;
        e.flowHistory = [...e.flowHistory, slipMove].slice(-MAX_HISTORY_LEN);
        e.comboWindowTimer = Math.max(e.comboWindowTimer, 1.0);
        soundEngine.dodge();
        if (e.heroFatigued) {
          e.heroStamina = Math.min(e.heroMaxStamina, e.heroStamina + 2);
          if (e.heroStamina >= 4) e.heroFatigued = false;
        }
        return;
      }

      if (e.heroFatigued) {
        soundEngine.blocked();
        spawnCallout(e, 'TIRED!', 0.5, 0.72, '#FFFFFF', '#475569', 0.85);
        return;
      }

      // Carry slip weave lean & authentic counter type into punches fired out of defense!
      if (canSlipCancel || e.slipWindowTimer > 0) {
        const sDir = e.slipDir;
        e.heroSlipLean = sDir === 'SLIP_L' ? 'left' : sDir === 'SLIP_R' ? 'right' : sDir === 'DUCK' ? 'duck' : null;
        e.activeSlipBonus = e.slipEvaded ? 1.4 : 1.2;
        if (e.slipEvaded) {
          e.heroCounterType = sDir === 'DUCK' ? 'roll' : 'slip';
        } else if (e.parryWindowTimer > 0) {
          e.heroCounterType = 'parry';
        } else {
          e.heroCounterType = 'none';
        }
        e.slipWindowTimer = 0;
        e.slipEvaded = false;
        e.parryWindowTimer = 0;
      } else if (e.parryWindowTimer > 0) {
        e.heroSlipLean = null;
        e.activeSlipBonus = 1.38;
        e.heroCounterType = 'parry';
        e.parryWindowTimer = 0;
      } else {
        e.heroSlipLean = null;
        e.activeSlipBonus = 1;
        e.heroCounterType = 'none';
      }

      if (action === 'STAR_UPPER') {
        if (e.heroStars <= 0) return;
        cancelCharge(e);
        e.heroActiveChargeRatio = 0;
        e.heroStamina = Math.max(0, e.heroStamina - 0.5);
        e.heroPose = 'STAR_UPPER';
        e.heroPoseTimer = 0;
        e.heroPoseDur = 0.42;
        e.heroImpactApplied = false;
        e.starCutIn = 0.58;
        e.superFlash = 0.75;
        e.speedLineIntensity = 1;
        e.speedLineColor = '#38BDF8';
        soundEngine.superFlash();
        spawnSmear(e, 'right', true, '#38BDF8', 12);
        return;
      }

      // Realistic punch stamina expenditure + charged power-blow exertion cost!
      const swingCost = (isJab ? 0.55 : isCross ? 0.85 : 1.05) + chargeProf.launchStaminaExtra;
      e.heroStamina = Math.max(0, e.heroStamina - swingCost);
      if (e.heroStamina <= 0) e.heroFatigued = true;

      e.heroActiveChargeRatio = chargeProf.ratio;
      e.heroPose = action;
      e.heroPoseTimer = 0;
      e.heroPoseDur = punchDur;
      e.heroImpactApplied = false;
      if (chargeProf.tier >= 1) {
        soundEngine.heavyRelease(chargeProf.ratio);
      } else {
        soundEngine.swoosh();
      }
      const isLeft = action === 'PUNCH_HL' || action === 'PUNCH_BL';
      const isHead = action === 'PUNCH_HL' || action === 'PUNCH_HR';
      const smearColor =
        chargeProf.tier >= 2
          ? chargeProf.accentColor
          : chargeProf.tier === 1
            ? '#F59E0B'
            : e.heroSlipLean
              ? '#F59E0B'
              : boxer.auraColor;
      spawnSmear(
        e,
        isLeft ? 'left' : 'right',
        isHead,
        smearColor,
        Math.min(16, e.comboCount * 2 + (e.heroSlipLean ? 4 : 0) + chargeProf.tier * 5),
      );
    },
    [boxer.auraColor, boxer.stats.speed, cancelCharge, reducedMotion, spawnCallout, spawnSmear, triggerGroundPoundHit],
  );

  const startPunchHold = useCallback(
    (action: PunchAction) => {
      const e = engineRef.current;
      if (e.paused || e.ended) return;
      // Instant zero-latency press during knockdown rise, Ground & Pound, Finish Him, replays, or fatigued feedback
      if (
        e.knockdownTarget === 'hero' ||
        e.ultraKoActive ||
        e.replayActive ||
        e.groundPoundActive ||
        e.finishHimActive ||
        e.heroFatigued
      ) {
        dispatchAction(action, 0);
        return;
      }
      if (e.knockdownTarget === 'boss' || e.brutalKoActive) return;

      e.heroChargeAction = action;
      e.heroChargeTime = 0;
      e.heroChargeTierPlayed = 0;
    },
    [dispatchAction],
  );

  const releasePunchHold = useCallback(
    (action?: PunchAction) => {
      const e = engineRef.current;
      if (!e.heroChargeAction) return;
      if (action && e.heroChargeAction !== action) return;
      const fired = e.heroChargeAction;
      const ratio = computeChargeRatio(e.heroChargeTime);
      cancelCharge(e);
      dispatchAction(fired, ratio);
    },
    [cancelCharge, dispatchAction],
  );

  useEffect(() => {
    preloadStageBackdrops();
    engineRef.current.ended = false;
    soundEngine.bell(1);
    return () => {
      engineRef.current.ended = true;
    };
  }, []);

  const setPausedState = useCallback(
    (nextPaused: boolean) => {
      const e = engineRef.current;
      if (nextPaused) {
        cancelCharge(e);
        e.heroGuardHeld = false;
        if (e.heroPose === 'GUARD') {
          e.heroPose = e.heroFatigued ? 'FATIGUED' : 'IDLE';
          e.heroPoseTimer = 0;
        }
      }
      e.paused = nextPaused;
      setPaused(nextPaused);
    },
    [cancelCharge],
  );

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.repeat) return;
      if (ev.code === 'KeyP' || ev.code === 'Escape') {
        ev.preventDefault();
        if (showComboSheet) {
          setShowComboSheet(false);
          setPausedState(false);
        } else {
          setPausedState(!engineRef.current.paused);
        }
        return;
      }
      if (ev.code === 'Tab' || ev.code === 'KeyH') {
        ev.preventDefault();
        setShowComboSheet((prev) => {
          const next = !prev;
          if (next) setSheetTab('controls');
          setPausedState(next);
          return next;
        });
        return;
      }
      const action = resolveKeyCodeToCombatAction(ev.code);
      if (!action) return;
      if (ev.code === 'Space' || ev.code === 'Enter' || ev.code.startsWith('Arrow')) {
        ev.preventDefault();
      }
      if (isPunchAction(action)) {
        startPunchHold(action);
      } else {
        dispatchAction(action);
      }
    };
    const onKeyUp = (ev: KeyboardEvent) => {
      if (isGuardKeyCode(ev.code)) {
        dispatchAction('GUARD_END');
        return;
      }
      const action = resolveKeyCodeToCombatAction(ev.code);
      if (action && isPunchAction(action)) {
        releasePunchHold(action);
      }
    };
    const onWindowBlur = () => {
      const e = engineRef.current;
      cancelCharge(e);
      if (e.heroGuardHeld) dispatchAction('GUARD_END');
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [cancelCharge, dispatchAction, releasePunchHold, setPausedState, showComboSheet, startPunchHold]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(260, Math.floor(rect.height));
      sizeRef.current = {w, h};
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    };

    resize();
    const obs = new ResizeObserver(resize);
    obs.observe(container);
    return () => obs.disconnect();
  }, []);

  // Main 60fps Game Loop
  useEffect(() => {
    let raf = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const e = engineRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');

      // Plug-and-Play Gamepad API polling with edge detection & hold-to-charge support
      const gp = readGamepadSnapshot();
      if (gp) {
        const prev = prevGamepadRef.current;
        if (gp.pause && !prev.pause) {
          setPausedState(!e.paused);
        }
        if (!e.paused && !e.ended) {
          if (gp.dodgeL && !prev.dodgeL) dispatchAction('DODGE_L');
          if (gp.dodgeR && !prev.dodgeR) dispatchAction('DODGE_R');
          if (gp.duck && !prev.duck) dispatchAction('DUCK');
          if (gp.guard && !prev.guard) dispatchAction('GUARD_START');
          if (!gp.guard && prev.guard) dispatchAction('GUARD_END');
          if (gp.star && !prev.star) dispatchAction('STAR_UPPER');
          if (gp.punchHL && !prev.punchHL) startPunchHold('PUNCH_HL');
          if (!gp.punchHL && prev.punchHL) releasePunchHold('PUNCH_HL');
          if (gp.punchHR && !prev.punchHR) startPunchHold('PUNCH_HR');
          if (!gp.punchHR && prev.punchHR) releasePunchHold('PUNCH_HR');
          if (gp.punchBL && !prev.punchBL) startPunchHold('PUNCH_BL');
          if (!gp.punchBL && prev.punchBL) releasePunchHold('PUNCH_BL');
          if (gp.punchBR && !prev.punchBR) startPunchHold('PUNCH_BR');
          if (!gp.punchBR && prev.punchBR) releasePunchHold('PUNCH_BR');
        }
        prevGamepadRef.current = gp;
      }

      if (!e.paused && !e.ended) {
        e.time += rawDt;

        e.speedLineIntensity = Math.max(0, e.speedLineIntensity - rawDt * 2.2);
        e.flashAlpha = Math.max(0, e.flashAlpha - rawDt * 4.5);
        e.shakeMag = Math.max(0, e.shakeMag - rawDt * 38);
        e.starCutIn = Math.max(0, e.starCutIn - rawDt * 1.45);
        e.superFlash = Math.max(0, e.superFlash - rawDt * 1.55);
        e.impactInvert = Math.max(0, e.impactInvert - rawDt * 3.8);

        // Smoothly drive the crimson "FINISH HIM!" arena eclipse & KO zoom
        const targetEclipse = e.finishHimActive || e.brutalKoActive ? 1 : 0;
        e.finishHimIntensity += (targetEclipse - e.finishHimIntensity) * Math.min(1, rawDt * 5.2);
        if (!e.brutalKoActive && !e.ultraKoActive) {
          e.koZoom = Math.max(0, e.koZoom - rawDt * 2.5);
        }

        const particleDt = e.brutalKoActive || e.ultraKoActive ? rawDt * 0.55 : rawDt;
        e.particles = e.particles.filter((pt) => {
          pt.life -= particleDt;
          pt.x += pt.vx * particleDt;
          pt.y += pt.vy * particleDt;
          pt.vy += 420 * particleDt;
          return pt.life > 0;
        });
        e.callouts = e.callouts.filter((c) => {
          c.life -= particleDt;
          c.y -= 28 * particleDt;
          return c.life > 0;
        });
        e.smears = e.smears.filter((s) => {
          s.life -= particleDt;
          return s.life > 0;
        });

        if (e.hitStop > 0) {
          e.hitStop -= rawDt;
        } else {
          const dt = rawDt;

          // Engine-managed pause-safe hero 3-KD TKO defeat delay (fixes unsafe setTimeout bug!)
          if (e.heroDefeatDelayTimer > 0) {
            e.heroDefeatDelayTimer -= dt;
            e.heroPoseTimer = Math.min(e.heroPoseDur, e.heroPoseTimer + dt);
            if (e.heroDefeatDelayTimer <= 0) {
              finishBout(e, false, 'DEFEAT');
            }
          }

          // 3-phase Street Fighter ULTRA K.O.!! sequence (Super Flash -> Blasted out of boots -> Soul floats up!)
          if (e.ultraKoActive) {
            e.ultraKoTimer += dt;
            e.bossPoseTimer = e.ultraKoTimer;
            const up = Math.min(1, e.ultraKoTimer / 3.65);
            if (up < 0.24) {
              e.superFlash = Math.max(e.superFlash, 0.95);
              e.koZoom = Math.min(1, 0.72 + up * 1.1);
            } else {
              e.koZoom = Math.max(0.22, e.koZoom - dt * 0.45);
            }
            if (!e.ultraKoSlamPlayed && e.ultraKoTimer >= 0.74) {
              e.ultraKoSlamPlayed = true;
              e.shakeMag = reducedMotion ? 0 : 38;
              e.flashAlpha = reducedMotion ? 0.14 : 0.72;
              e.flashColor = '#FFFFFF';
              e.speedLineIntensity = 1;
              e.speedLineColor = '#FDE047';
              soundEngine.brutalKo();
              spawnBurst(e, 0.5, 0.56, 20, '#38BDF8', 'spark');
              spawnBurst(e, 0.5, 0.64, 18, '#FDE047', 'star');
              spawnBurst(e, 0.5, 0.66, 16, '#E2E8F0', 'drop');
            }
            if (!e.ultraKoSoulPlayed && e.ultraKoTimer >= 1.88) {
              e.ultraKoSoulPlayed = true;
              soundEngine.ultraKoSoul();
              spawnBurst(e, 0.5, 0.55, 16, '#E0F2FE', 'star');
              spawnCallout(e, 'R.I.P.!!', 0.5, 0.36, '#10131A', '#E0F2FE', 1.35);
            }
            if (e.ultraKoTimer >= 3.65) {
              e.ultraKoActive = false;
              finishBout(e, true, 'ULTRA KO');
            }
          }

          // "FINISH HIM!" timeout: if you DON'T punch, the villain recovers and fights back!
          if (e.finishHimActive) {
            e.finishHimTimer -= dt;
            if (e.finishHimTimer <= 0) {
              e.finishHimActive = false;
              e.bufferedAction = null;
              e.bufferTimer = 0;
              e.bossPose = 'GETUP';
              e.bossPoseTimer = 0;
              e.bossPoseDur = 0.72;
              e.bossHp = Math.round(e.bossMaxHp * Math.min(0.5, 0.32 + diff.hpMul * 0.055));
              e.bossStamina = Math.round(e.bossMaxStamina * 0.65);
              e.bossFatigue = 35;
              e.bossFatigued = false;
              e.bossInStunChain = false;
              e.bossActivePattern = null;
              e.bossNextAttackTimer = Math.max(0.45, 0.9 * diff.delayMul);
              e.roundBanner = 'HE RECOVERED — KEEP FIGHTING!';
              e.roundBannerTimer = 1.6;
              soundEngine.heroHurt();
              spawnCallout(e, 'RALLY!!', 0.5, 0.36, '#FFFFFF', '#DC2626', 1.28);
            }
          }

          // Interactive overhead manga Ground-and-Pound update loop — ZERO auto-punching!
          if (e.groundPoundActive) {
            e.gpCooldown = Math.max(0, e.gpCooldown - dt);
            e.gpHeadSnapX *= Math.pow(0.06, dt);
            e.gpHeadSnapY *= Math.pow(0.08, dt);
            e.gpHeadTilt *= Math.pow(0.08, dt);
            if (e.gpStrikeT > 0) {
              e.gpStrikeT = Math.min(1, e.gpStrikeT + dt * (e.gpFinisherDone ? 2.4 : 4.8));
              if (e.gpStrikeT >= 1 && !e.gpFinisherDone) {
                e.gpStrikeT = 0;
              }
            }
            if (!e.gpFinisherDone) {
              // Villain fights back and tries to shove you off if you stop punching!
              const escapeRate = 0.26 + diff.hpMul * 0.14;
              e.gpEscapeProgress = Math.min(1, e.gpEscapeProgress + dt * escapeRate);
              if (e.gpEscapeProgress >= 1) {
                escapeFromGroundAndPound(e);
              }
            } else {
              e.gpFinisherTimer += dt;
              if (e.gpFinisherTimer >= 1.9) {
                e.groundPoundActive = false;
                e.replayPunches = e.punchHistory.slice(-MAX_RECORDED_PUNCHES);
                e.replayActive = true;
                e.replayTimer = 0;
                e.replayShot = 0;
                e.replayImpactPlayed = e.replayPunches.map(() => false);
                e.flashAlpha = 0.35;
                e.flashColor = '#FFFFFF';
                e.roundBanner = null;
                soundEngine.finishHimGong();
              }
            }
          }

          // Real last-5-punch slow-motion multi-angle KO replay
          if (e.replayActive) {
            const totalShots = Math.max(1, e.replayPunches.length);
            const totalDuration = totalShots * REPLAY_SHOT_DURATION_SEC;
            e.replayTimer += dt;
            const rawShot = Math.min(
              totalShots - 1,
              Math.floor(e.replayTimer / REPLAY_SHOT_DURATION_SEC),
            );
            e.replayShot = rawShot;
            const shotProgress =
              (e.replayTimer - rawShot * REPLAY_SHOT_DURATION_SEC) / REPLAY_SHOT_DURATION_SEC;
            if (shotProgress >= 0.44 && !e.replayImpactPlayed[rawShot]) {
              e.replayImpactPlayed[rawShot] = true;
              const rec = e.replayPunches[rawShot];
              if (rawShot === totalShots - 1) {
                soundEngine.brutalKo();
              } else if (rec?.move === 'STAR') {
                soundEngine.starUppercut();
              } else if (rec?.phase === 'standing') {
                soundEngine.punchHit(rec.isCounter || rec.zone === 'head');
              } else {
                soundEngine.groundPoundHit(Math.max(1, rawShot + 1));
              }
            }
            if (e.replayTimer >= totalDuration) {
              e.replayActive = false;
              finishBout(e, true, e.pendingWinMethod);
            }
          }

          // Slow-mo brutal knockout playback before victory screen
          if (e.brutalKoActive) {
            e.brutalKoTimer += dt;
            e.bossPoseTimer = e.brutalKoTimer;
            e.koZoom = Math.min(1, e.brutalKoTimer * 1.4);
            e.speedLineIntensity = Math.max(0.55, 1 - e.brutalKoTimer * 0.22);
            if (e.brutalKoTimer >= 1.95) {
              e.brutalKoActive = false;
              finishBout(e, true, e.pendingWinMethod);
            }
          }

          if (e.roundBannerTimer > 0) {
            e.roundBannerTimer -= dt;
            if (e.roundBannerTimer <= 0) e.roundBanner = null;
          }

          if (e.comboNameTimer > 0) {
            e.comboNameTimer -= dt;
            if (e.comboNameTimer <= 0) e.comboNameBanner = null;
          }

          if (e.slipWindowTimer > 0) {
            e.slipWindowTimer = Math.max(0, e.slipWindowTimer - dt);
            if (e.slipWindowTimer <= 0) {
              e.slipEvaded = false;
            }
          }

          if (e.parryWindowTimer > 0) {
            e.parryWindowTimer = Math.max(0, e.parryWindowTimer - dt);
          }

          if (e.heroPose === 'GUARD' && e.heroGuardHeld) {
            e.heroGuardHoldTime += dt;
          }

          if (e.comboWindowTimer > 0) {
            e.comboWindowTimer = Math.max(0, e.comboWindowTimer - dt);
            if (e.comboWindowTimer <= 0 && e.slipWindowTimer <= 0) {
              resetCombo(e);
            }
          }

          if (e.bufferTimer > 0) {
            e.bufferTimer -= dt;
            if (e.bufferTimer <= 0) e.bufferedAction = null;
          }

          if (
            !e.knockdownTarget &&
            !e.finishHimActive &&
            !e.brutalKoActive &&
            !e.ultraKoActive &&
            !e.groundPoundActive &&
            !e.replayActive &&
            e.heroDefeatDelayTimer <= 0
          ) {
            e.totalElapsedMs += dt * 1000;
            e.roundTimeLeft = Math.max(0, e.roundTimeLeft - dt);
            // Hold-to-Charge Power Blow tick: visibly coils punch while steadily draining stamina!
            const isChargingNow =
              e.heroChargeAction !== null &&
              (e.heroPose === 'IDLE' || e.heroPose === 'GUARD');
            if (isChargingNow && e.heroChargeAction) {
              if (e.heroPose === 'GUARD') {
                e.heroGuardHeld = false;
                e.heroPose = 'IDLE';
                e.heroPoseTimer = 0;
              }
              e.heroChargeTime += dt;
              if (e.heroChargeTime >= CHARGE_MIN_HOLD_SEC) {
                const chargeDrain = dt * CHARGE_STAMINA_DRAIN_PER_SEC;
                e.heroStamina = Math.max(0, e.heroStamina - chargeDrain);
                const cRatio = computeChargeRatio(e.heroChargeTime);
                if (cRatio >= 0.04 && e.heroChargeTierPlayed < 1) {
                  e.heroChargeTierPlayed = 1;
                  soundEngine.chargeTick(1);
                  triggerHaptic(12);
                }
                if (cRatio >= CHARGE_TIER2_THRESHOLD && e.heroChargeTierPlayed < 2) {
                  e.heroChargeTierPlayed = 2;
                  soundEngine.chargeTick(2);
                  triggerHaptic([16, 18, 22]);
                  const isLeftC = e.heroChargeAction === 'PUNCH_HL' || e.heroChargeAction === 'PUNCH_BL';
                  spawnBurst(e, isLeftC ? 0.36 : 0.64, 0.72, 10, '#FDE047', 'spark');
                }
                // Auto-unleash if stamina hits empty or max peak-hold window expires!
                if (e.heroStamina <= 0.15 || e.heroChargeTime >= CHARGE_OVERHOLD_MAX_SEC) {
                  const fired = e.heroChargeAction;
                  cancelCharge(e);
                  dispatchAction(fired, cRatio);
                }
              }
            } else {
              // Holding tight shell guard dramatically slows stamina recovery (realistic breathing!)
              const regenRate = e.heroPose === 'GUARD' ? 0.08 : e.heroPose === 'IDLE' ? 0.72 : 0.35;
              e.heroStamina = Math.min(e.heroMaxStamina, e.heroStamina + dt * regenRate);
            }
            // Opponent slowly catches breath when idle, but tires fast under body work!
            if (e.bossPose === 'IDLE') {
              const bossRegen = e.bossFatigued ? 5.6 : 4.2;
              e.bossStamina = Math.min(e.bossMaxStamina, e.bossStamina + dt * bossRegen);
              e.bossFatigue = Math.max(0, 100 - (e.bossStamina / Math.max(1, e.bossMaxStamina)) * 100);
              if (e.bossFatigued && e.bossStamina >= 34) {
                e.bossFatigued = false;
              }
              e.bossGuardPressure = Math.max(0, e.bossGuardPressure - dt * 0.7);
            }
            if (e.heroFatigued && e.heroStamina >= 4.5) {
              e.heroFatigued = false;
            }

            if (e.roundTimeLeft <= 0) {
              const card = scoreRoundCard(
                e.round,
                e.roundHeroDmg,
                e.roundBossDmg,
                e.roundHeroCounters,
                e.bossRoundKnockdowns,
                e.heroRoundKnockdowns,
              );
              e.judgeCards.push(card);

              if (e.round >= MAX_ROUNDS) {
                const outcome = computeJudgeTotals(
                  e.judgeCards,
                  e.heroHp / Math.max(1, e.heroMaxHp),
                  e.bossHp / Math.max(1, e.bossMaxHp),
                );
                finishBout(e, outcome.heroWins, outcome.heroWins ? 'DECISION' : 'DEFEAT');
              } else {
                e.round += 1;
                e.roundTimeLeft = ROUND_DURATION_SEC;
                e.heroRoundKnockdowns = 0;
                e.bossRoundKnockdowns = 0;
                e.roundHeroDmg = 0;
                e.roundBossDmg = 0;
                e.roundHeroCounters = 0;
                e.heroHp = Math.min(e.heroMaxHp, e.heroHp + Math.round(e.heroMaxHp * 0.28));
                e.bossHp = Math.min(e.bossMaxHp, e.bossHp + Math.round(e.bossMaxHp * 0.16));
                e.heroStamina = e.heroMaxStamina;
                e.heroFatigued = false;
                e.bossStamina = Math.min(e.bossMaxStamina, e.bossStamina + 55);
                e.bossFatigue = Math.max(0, 100 - (e.bossStamina / Math.max(1, e.bossMaxStamina)) * 100);
                e.bossFatigued = false;
                e.bossGuardPressure = 0;
                resetCombo(e);
                e.bossPose = 'TAUNT';
                e.bossPoseTimer = 0;
                e.bossPoseDur = 1.1;
                e.bossNextAttackTimer = 1.3;
                e.roundBanner = `JUDGE: ${card.hero}-${card.boss} · ROUND ${e.round}!`;
                e.roundBannerTimer = 1.9;
                soundEngine.bell(2);
              }
            }
          }

          if (e.knockdownTarget && e.heroDefeatDelayTimer <= 0 && !e.ultraKoActive) {
            if (e.knockdownTarget === 'boss') {
              const prevT = e.bossPoseTimer;
              e.bossPoseTimer = Math.min(e.bossPoseDur, e.bossPoseTimer + dt);
              const impactT = e.bossPoseDur * (e.koFallType === 'ropes' ? 0.52 : 0.62);
              if (prevT < impactT && e.bossPoseTimer >= impactT) {
                e.shakeMag = Math.max(e.shakeMag, reducedMotion ? 0 : e.koFallType === 'ropes' ? 14 : 20);
                soundEngine.blocked();
                spawnBurst(
                  e,
                  e.koFallType === 'ropes' ? 0.5 + e.koFallSide * 0.22 : 0.5 + e.koFallSide * 0.06,
                  e.koFallType === 'ropes' ? 0.52 : 0.68,
                  14,
                  '#E2E8F0',
                  'drop',
                );
              }
            } else {
              const prevT = e.heroPoseTimer;
              e.heroPoseTimer = Math.min(e.heroPoseDur, e.heroPoseTimer + dt);
              const impactT = e.heroPoseDur * 0.64;
              if (prevT < impactT && e.heroPoseTimer >= impactT) {
                e.shakeMag = Math.max(e.shakeMag, reducedMotion ? 0 : 18);
                soundEngine.blocked();
                spawnBurst(e, 0.5, 0.84, 14, '#E2E8F0', 'drop');
              }
            }
            e.knockdownTimer += dt;
            if (e.knockdownTimer >= 0.85) {
              e.knockdownTimer = 0;
              e.knockdownCount += 1;
              soundEngine.blocked();

              if (e.knockdownTarget === 'boss') {
                spawnCallout(e, `${e.knockdownCount}!`, 0.5, 0.34, '#FFFFFF', '#DC2626', 1.25);
                if (e.bossRoundKnockdowns >= 3 && e.knockdownCount >= 3) {
                  e.pendingWinMethod = 'TKO';
                  finishBout(e, true, 'TKO');
                } else if (e.knockdownCount >= 10) {
                  e.pendingWinMethod = 'KO';
                  finishBout(e, true, 'KO');
                } else if (e.knockdownCount >= e.bossRiseAt && e.bossRoundKnockdowns < 3) {
                  e.knockdownTarget = null;
                  e.bossPose = 'GETUP';
                  e.bossPoseTimer = 0;
                  e.bossPoseDur = 0.7;
                  e.bossHp = Math.round(e.bossMaxHp * Math.max(0.28, 0.62 - e.bossKnockdowns * 0.14));
                  e.bossStamina = Math.round(e.bossMaxStamina * 0.65);
                  e.bossFatigue = 35;
                  e.bossFatigued = false;
                  e.bossActivePattern = null;
                  e.bossInStunChain = false;
                  e.bufferedAction = null;
                  e.bufferTimer = 0;
                  e.bossNextAttackTimer = 1.1;
                  e.roundBanner = 'UP — KEEP SWINGING!';
                  e.roundBannerTimer = 1.1;
                  spawnCallout(e, 'AGAIN!', 0.5, 0.38, '#10131A', '#F59E0B', 1.0);
                }
              } else {
                spawnCallout(e, `${e.knockdownCount}!`, 0.5, 0.34, '#FFFFFF', '#10131A', 1.25);
                if (e.knockdownCount >= 10) {
                  finishBout(e, false, 'DEFEAT');
                }
              }
            }
          } else if (!e.ultraKoActive && !e.groundPoundActive && !e.replayActive && !e.brutalKoActive && e.heroDefeatDelayTimer <= 0) {
            // HERO POSE UPDATE
            if (e.heroPose !== 'IDLE' && e.heroPose !== 'FATIGUED' && e.heroPose !== 'GUARD') {
              e.heroPoseTimer += dt;

              const move = actionToMove(e.heroPose);
              if (move && !e.heroImpactApplied && e.heroPoseTimer >= e.heroPoseDur * 0.44) {
                e.heroImpactApplied = true;
                const isStar = move === 'STAR';
                const isHead = move === 'HL' || move === 'HR' || isStar;
                const hitSide: 'left' | 'right' = move === 'HL' || move === 'BL' ? 'left' : 'right';

                const windPowerMul = e.heroStamina < e.heroMaxStamina * 0.3 ? 0.86 : 1;
                const bossGassedDmgMul = e.bossFatigued ? 1.15 : 1;
                const chargeProf = getChargeProfile(isStar ? 0 : e.heroActiveChargeRatio);
                const powerMul =
                  (0.8 + boxer.stats.power * 0.088) *
                  windPowerMul *
                  bossGassedDmgMul *
                  chargeProf.damageMul;
                const preHitBossHp = e.bossHp;
                const bossOpen =
                  e.bossPose === 'RECOVERY' ||
                  e.bossPose === 'STUNNED' ||
                  (e.bossPose === 'HIT' && e.bossInStunChain) ||
                  e.bossPose === 'TAUNT';
                const bossCounterWindow =
                  e.bossPose === 'WINDUP' &&
                  e.bossActivePattern &&
                  e.bossPoseTimer / Math.max(0.18, e.bossPoseDur) >=
                    e.bossActivePattern.glintTiming - 0.12;

                if (e.finishHimActive) {
                  // Timed sweet-spot execution: normal strike -> Ground & Pound, Star Uppercut -> ULTRA K.O.!!
                  const elapsed = Math.max(0, e.finishHimDuration - e.finishHimTimer);
                  const phase = (elapsed * e.finishHimPulseFreq) % 1;
                  const sweetStart = isStar ? 0.42 : 0.58;
                  const sweetEnd = isStar ? 0.98 : 0.92;
                  const hitSweetSpot = phase >= sweetStart && phase <= sweetEnd;

                  if (hitSweetSpot) {
                    const spentStars = isStar ? Math.max(1, e.heroStars) : 0;
                    if (isStar) {
                      e.heroStars = 0;
                      e.starsUsed += spentStars;
                    }
                    recordPunch(e, {
                      phase: 'standing',
                      move,
                      zone: isHead ? 'head' : 'body',
                      side: isStar ? 'center' : hitSide,
                      damage: isStar ? 56 : 24,
                      comboStep: Math.max(1, e.comboCount + 1),
                      isCounter: false,
                      isFinisher: isStar,
                      headSnapX: hitSide === 'left' ? 1 : -1,
                      headSnapY: 0.45,
                      hitsAtTime: 0,
                    });
                    if (isStar && isUltraKoHpRange(preHitBossHp)) {
                      enterUltraKo(e);
                    } else {
                      enterGroundAndPound(e);
                    }
                  } else {
                    // Mistimed swing drains time off the tight daze window!
                    e.finishHimTimer = Math.max(0.01, e.finishHimTimer - 0.36);
                    e.heroStamina = Math.max(0, e.heroStamina - 2);
                    e.hitStop = 0.04;
                    e.shakeMag = reducedMotion ? 0 : 10;
                    e.flashAlpha = reducedMotion ? 0.06 : 0.22;
                    e.flashColor = '#F59E0B';
                    soundEngine.blocked();
                    spawnBurst(e, 0.5, 0.36, 6, '#94A3B8', 'spark');
                    spawnCallout(
                      e,
                      phase < sweetStart ? 'EARLY!' : 'LATE!',
                      0.5,
                      0.26,
                      '#10131A',
                      '#F59E0B',
                      1.15,
                    );
                  }
                } else if (isStar) {
                  const starsSpent = Math.max(1, e.heroStars);
                  const priorHits = e.comboCount;
                  const isComboKo = priorHits >= 2;
                  const brokeGuard = e.bossPose === 'BLOCK';
                  e.heroStars = 0;
                  e.starsUsed += starsSpent;
                  e.bossNeutralHits = 0;
                  e.bossInStunChain = false;
                  e.repeatMoveCount = 0;
                  const completed = registerComboHit(e, 'STAR');
                  const comboMul = e.comboMultiplier;
                  // Combo-to-Super-Uppercut KO scaling!
                  const koPowerMul =
                    priorHits <= 0
                      ? 1
                      : priorHits === 1
                        ? 1.25
                        : priorHits === 2
                          ? 1.48
                          : priorHits === 3
                            ? 1.7
                            : 1.92;
                  const dmg = Math.round((34 + starsSpent * 16) * powerMul * comboMul * koPowerMul);
                  e.bossHp = Math.max(0, e.bossHp - dmg);
                  drainBossStamina(e, 24, false);
                  recordPunch(e, {
                    phase: 'standing',
                    move: 'STAR',
                    zone: 'head',
                    side: 'center',
                    damage: dmg,
                    comboStep: e.comboCount,
                    isCounter: false,
                    isFinisher: false,
                    headSnapX: 0,
                    headSnapY: 0.85,
                    hitsAtTime: 0,
                  });

                  // ULTRA K.O.!! Strictly available ONLY when opponent has 1–3 units of life remaining!
                  if (isUltraKoHpRange(preHitBossHp)) {
                    enterUltraKo(e);
                  } else {
                    // Knockout threshold: combo finishers execute low-HP opponents for a dramatic KO!
                    const koThreshold =
                      priorHits >= 4
                        ? e.bossMaxHp * 0.2
                        : priorHits >= 3
                          ? e.bossMaxHp * 0.14
                          : priorHits >= 2
                            ? e.bossMaxHp * 0.08
                            : 0;
                    if (e.bossHp > 0 && e.bossHp <= koThreshold) {
                      e.bossHp = 0;
                    }
                    e.bossPose = 'HIT';
                    e.bossPoseTimer = 0;
                    e.bossPoseDur = isComboKo ? 0.56 : 0.44;
                    e.bossHitSide = 'center';
                    e.bossHitZone = 'head';
                    e.bossActivePattern = null;
                    e.hitStop = isComboKo ? 0.18 : completed ? 0.14 : 0.12;
                    e.shakeMag = reducedMotion ? 0 : isComboKo ? 26 : 20;
                    e.flashAlpha = reducedMotion ? 0.12 : isComboKo ? 0.62 : 0.48;
                    e.flashColor = isComboKo ? '#FFFFFF' : boxer.auraColor;
                    e.speedLineIntensity = 1;
                    e.speedLineColor = isComboKo ? '#F59E0B' : '#38BDF8';
                    soundEngine.starUppercut();
                    spawnBurst(e, 0.5, 0.34, isComboKo ? 28 : 20, '#38BDF8', 'star');
                    spawnBurst(e, 0.5, 0.36, 14, '#FDE047', 'spark');
                    spawnCallout(
                      e,
                      completed
                        ? completed.callout
                        : isComboKo
                          ? e.bossHp <= 0
                            ? 'UPPERCUT K.O.!!'
                            : 'SUPER UPPER!!'
                          : brokeGuard
                            ? 'GUARD BREAK!!'
                            : starsSpent >= 3
                              ? 'MAX K.O.!'
                              : 'WHAM!!',
                      0.5,
                      0.28,
                      '#10131A',
                      '#F59E0B',
                      isComboKo ? 1.52 : completed ? 1.4 : 1.32,
                    );
                  }
                } else if (bossCounterWindow) {
                  const completed = registerComboHit(e, move);
                  const comboMul = e.comboMultiplier;
                  const bodyMul = !isHead ? style.bodyVulnMul : 1;
                  const dmg = Math.round(19 * powerMul * comboMul * bodyMul);
                  e.bossHp = Math.max(0, e.bossHp - dmg);
                  drainBossStamina(
                    e,
                    Math.round((!isHead ? 24 : 9) * chargeProf.bossStaminaMul),
                    !isHead,
                  );
                  e.heroStamina = Math.min(e.heroMaxStamina, e.heroStamina + 2.2);
                  e.heroFatigued = false;
                  e.heroCounterType = 'none';
                  recordPunch(e, {
                    phase: 'standing',
                    move,
                    zone: isHead ? 'head' : 'body',
                    side: hitSide,
                    damage: dmg,
                    comboStep: e.comboCount,
                    isCounter: true,
                    isFinisher: chargeProf.tier >= 2,
                    headSnapX: hitSide === 'left' ? 1 : -1,
                    headSnapY: 0.35 + chargeProf.ratio * 0.25,
                    hitsAtTime: 0,
                  });
                  e.bossPose = 'STUNNED';
                  e.bossPoseTimer = 0;
                  e.bossPoseDur =
                    2.25 +
                    style.stunExtendBonus +
                    (completed?.stunExtendSec ?? 0) +
                    (chargeProf.tier >= 2 ? 0.45 : chargeProf.tier === 1 ? 0.2 : 0);
                  e.bossStunHitsLeft = Math.max(5, opponent.counterHitsAllowed + 2);
                  e.bossInStunChain = true;
                  e.bossActivePattern = null;
                  e.bossHitSide = hitSide;
                  e.bossHitZone = isHead ? 'head' : 'body';
                  e.heroStars = Math.min(3, e.heroStars + 1);
                  e.countersLanded += 1;
                  e.hitStop = (completed ? 0.11 : 0.09) + chargeProf.hitStopBonus;
                  e.shakeMag = reducedMotion ? 0 : 14 + chargeProf.shakeBonus;
                  e.flashAlpha = reducedMotion ? 0.08 : Math.min(0.55, 0.32 + chargeProf.tier * 0.1);
                  e.flashColor = chargeProf.tier >= 2 ? '#FDE047' : '#FEF08A';
                  e.speedLineIntensity = 0.94;
                  e.speedLineColor =
                    chargeProf.tier >= 1 ? chargeProf.accentColor : completed?.accentColor ?? '#F59E0B';
                  soundEngine.starGain();
                  soundEngine.punchHit(true);
                  if (chargeProf.tier >= 1) triggerHaptic(chargeProf.tier === 2 ? 32 : 18);
                  spawnBurst(e, 0.5, 0.38, 14 + chargeProf.tier * 5, '#F59E0B', 'star');
                  spawnCallout(
                    e,
                    chargeProf.callout ?? (completed ? completed.callout : 'INTERCEPT!'),
                    0.5,
                    0.28,
                    '#10131A',
                    chargeProf.tier >= 1 ? chargeProf.accentColor : '#F59E0B',
                    (completed ? 1.28 : 1.18) + chargeProf.tier * 0.12,
                  );
                } else if (bossOpen) {
                  const wasRecovery = e.bossPose === 'RECOVERY';
                  const counterKind = e.heroCounterType;
                  e.heroCounterType = 'none';
                  const isEarnedCounter = wasRecovery && counterKind !== 'none';
                  const completed = registerComboHit(e, move);
                  const comboMul = e.comboMultiplier;
                  const baseMoveDmg = move === 'HL' ? 10 : move === 'HR' ? 11.5 : 12.5;
                  const bodyMul = !isHead ? style.bodyVulnMul : 1;
                  const counterBonus = isEarnedCounter ? 1.22 : 1;
                  const dmg = Math.round(baseMoveDmg * powerMul * comboMul * bodyMul * counterBonus);
                  e.bossHp = Math.max(0, e.bossHp - dmg);
                  drainBossStamina(
                    e,
                    Math.round((!isHead ? 19 : 6) * chargeProf.bossStaminaMul),
                    !isHead,
                  );
                  recordPunch(e, {
                    phase: 'standing',
                    move,
                    zone: isHead ? 'head' : 'body',
                    side: hitSide,
                    damage: dmg,
                    comboStep: e.comboCount,
                    isCounter: isEarnedCounter,
                    isFinisher: false,
                    headSnapX: hitSide === 'left' ? 0.9 : -0.9,
                    headSnapY: 0.28,
                    hitsAtTime: 0,
                  });
                  e.bossHitSide = hitSide;
                  e.bossHitZone = isHead ? 'head' : 'body';

                  if (wasRecovery) {
                    const counterLabel =
                      counterKind === 'parry'
                        ? 'PARRY COUNTER!'
                        : counterKind === 'roll'
                          ? !isHead
                            ? 'BODY RIP!'
                            : 'WEAVE COUNTER!'
                          : counterKind === 'slip'
                            ? move === 'HL'
                              ? 'CHECK HOOK!'
                              : 'PULL COUNTER!'
                            : 'COUNTER!';
                    e.bossPose = 'STUNNED';
                    e.bossPoseTimer = 0;
                    e.bossPoseDur = 2.25 + style.stunExtendBonus + (completed?.stunExtendSec ?? 0);
                    e.bossStunHitsLeft = Math.max(5, opponent.counterHitsAllowed + 2);
                    e.bossInStunChain = true;
                    e.heroStars = Math.min(3, e.heroStars + 1);
                    e.heroStamina = Math.min(e.heroMaxStamina, e.heroStamina + (isEarnedCounter ? 2.4 : 1.2));
                    e.heroFatigued = false;
                    e.countersLanded += 1;
                    soundEngine.starGain();
                    spawnCallout(
                      e,
                      completed ? completed.callout : counterLabel,
                      0.5,
                      0.3,
                      '#10131A',
                      counterKind === 'parry' ? '#38BDF8' : '#F59E0B',
                      isEarnedCounter ? 1.22 : 1.12,
                    );
                  } else if (e.bossPose === 'STUNNED' || e.bossPose === 'HIT') {
                    if (e.bossPose === 'STUNNED') {
                      e.bossStunHitsLeft -= 1;
                    } else if (e.bossStunHitsLeft > 0) {
                      e.bossStunHitsLeft -= 1;
                    }
                    if (completed) {
                      // Rewarding combo finisher! Extends stagger slightly & erupts with juice
                      e.bossPose = 'STUNNED';
                      e.bossPoseTimer = 0;
                      e.bossPoseDur = 0.9 + completed.stunExtendSec;
                      e.bossStunHitsLeft = Math.max(e.bossStunHitsLeft, completed.sequence.length >= 4 ? 2 : 1);
                      soundEngine.comboFinisher(completed.sequence.length);
                      spawnBurst(e, 0.5, 0.36, completed.sequence.length >= 4 ? 16 : 10, completed.accentColor, 'star');
                      spawnCallout(
                        e,
                        completed.callout,
                        0.5,
                        0.3,
                        '#10131A',
                        completed.accentColor,
                        completed.sequence.length >= 4 ? 1.32 : 1.12,
                      );
                    } else if (e.bossStunHitsLeft <= 0) {
                      e.bossPose = 'IDLE';
                      e.bossInStunChain = false;
                      e.bossNextAttackTimer = Math.max(
                        0.24,
                        (opponent.attackDelayMin * diff.delayMul * style.delayMul) / 1000,
                      );
                      spawnCallout(e, isHead ? 'BAM!' : 'THUD!', 0.5 + (hitSide === 'left' ? -0.1 : 0.1), 0.38, '#FFFFFF', '#DC2626', 0.96);
                    } else {
                      e.bossPose = 'HIT';
                      e.bossPoseTimer = 0;
                      e.bossPoseDur = 0.36;
                      spawnCallout(
                        e,
                        `${dmg}!`,
                        0.5 + (hitSide === 'left' ? -0.1 : 0.1),
                        0.38,
                        '#FFFFFF',
                        e.comboCount >= 3 ? '#F59E0B' : '#DC2626',
                        0.88 + Math.min(0.28, e.comboCount * 0.05),
                      );
                    }
                  } else {
                    e.bossPose = 'HIT';
                    e.bossPoseTimer = 0;
                    e.bossPoseDur = 0.28;
                    spawnCallout(e, completed ? completed.callout : 'POW!', 0.5, 0.38, '#FFFFFF', '#DC2626', 0.94);
                  }

                  e.hitStop =
                    (completed ? (completed.sequence.length >= 4 ? 0.1 : 0.075) : 0.045) +
                    chargeProf.hitStopBonus;
                  e.shakeMag =
                    reducedMotion
                      ? 0
                      : (completed ? 13 : 6 + Math.min(5, e.comboCount)) + chargeProf.shakeBonus;
                  e.speedLineIntensity =
                    chargeProf.tier >= 2
                      ? 0.96
                      : completed
                        ? 0.92
                        : Math.min(0.85, 0.45 + e.comboCount * 0.09 + chargeProf.tier * 0.22);
                  e.speedLineColor =
                    chargeProf.tier >= 1
                      ? chargeProf.accentColor
                      : completed
                        ? completed.accentColor
                        : boxer.auraColor;
                  soundEngine.punchHit(Boolean(completed) || isHead || chargeProf.tier >= 1);
                  if (chargeProf.tier >= 1) {
                    triggerHaptic(chargeProf.tier === 2 ? 28 : 14);
                    spawnCallout(
                      e,
                      chargeProf.callout ?? 'POWER!',
                      0.5,
                      0.26,
                      '#10131A',
                      chargeProf.accentColor,
                      chargeProf.tier === 2 ? 1.32 : 1.14,
                    );
                  }
                  spawnBurst(
                    e,
                    0.5,
                    isHead ? 0.34 : 0.5,
                    (completed ? 12 : 8) + chargeProf.tier * 6,
                    chargeProf.tier >= 1 ? chargeProf.accentColor : completed ? completed.accentColor : '#F4F1EA',
                    chargeProf.tier >= 2 ? 'star' : 'drop',
                  );
                } else {
                  // Track repeated patterns, alternating-hand rhythm, and head/body level changes!
                  const incomingZone: 'head' | 'body' = isHead ? 'head' : 'body';
                  const isLevelChange =
                    e.comboCount >= 1 && e.lastPunchZone !== null && e.lastPunchZone !== incomingZone;
                  const isAlternatingHit =
                    e.comboCount >= 1 && e.lastPunchSide !== null && e.lastPunchSide !== hitSide;
                  e.lastPunchSide = hitSide;
                  e.lastPunchZone = incomingZone;

                  if (e.lastHeroMove === move) {
                    e.repeatMoveCount += 1;
                  } else {
                    e.lastHeroMove = move;
                    e.repeatMoveCount = 1;
                  }

                  const pickDodgeDir = (): 'left' | 'right' | 'duck' =>
                    isHead
                      ? Math.random() < 0.38
                        ? 'duck'
                        : hitSide === 'left'
                          ? 'right'
                          : 'left'
                      : hitSide === 'left'
                        ? 'right'
                        : 'left';

                  // 1. Boss is actively dodging -> clean whiff!
                  if (e.bossPose === 'DODGE') {
                    e.heroStamina = Math.max(0, e.heroStamina - 1);
                    resetCombo(e);
                    if (e.heroStamina <= 0) e.heroFatigued = true;
                    soundEngine.dodge();
                    spawnCallout(e, 'MISS!', 0.5, 0.38, '#FFFFFF', '#475569', 0.9);
                  } else if (e.bossPose === 'BLOCK') {
                    // 2. Boss is actively blocking -> respect guarded zone, reward mix-ups & guard cracking!
                    const isGuarded =
                      e.bossGuardZone === 'full' ||
                      (e.bossGuardZone === 'high' && incomingZone === 'head') ||
                      (e.bossGuardZone === 'low' && incomingZone === 'body');

                    if (isGuarded) {
                      e.bossGuardPressure +=
                        (incomingZone === 'body' ? 1.6 : 1) * chargeProf.guardPressure;
                      drainBossStamina(
                        e,
                        Math.round((incomingZone === 'body' ? 10 : 4) * chargeProf.bossStaminaMul),
                        incomingZone === 'body',
                      );
                      if (chargeProf.breaksGuard || e.bossGuardPressure >= 3) {
                        // Heavy charged haymaker or sustained pressure SHATTERS the opponent's guard!
                        const crushDmg = chargeProf.breaksGuard ? Math.round(9 * powerMul) : 0;
                        if (crushDmg > 0) e.bossHp = Math.max(0, e.bossHp - crushDmg);
                        e.bossGuardPressure = 0;
                        e.bossPose = 'STUNNED';
                        e.bossPoseTimer = 0;
                        e.bossPoseDur = chargeProf.breaksGuard ? 1.65 : 1.25;
                        e.bossStunHitsLeft = Math.max(3, opponent.counterHitsAllowed + (chargeProf.breaksGuard ? 1 : 0));
                        e.bossInStunChain = true;
                        e.bossHitSide = hitSide;
                        e.bossHitZone = incomingZone;
                        e.hitStop = chargeProf.breaksGuard ? 0.14 : 0.085;
                        e.shakeMag = reducedMotion ? 0 : chargeProf.breaksGuard ? 22 : 14;
                        e.flashAlpha = reducedMotion ? 0.08 : chargeProf.breaksGuard ? 0.45 : 0.28;
                        e.flashColor = chargeProf.breaksGuard ? '#FDE047' : '#F59E0B';
                        soundEngine.starGain();
                        soundEngine.punchHit(true);
                        triggerHaptic([24, 18, 32]);
                        spawnBurst(e, 0.5, isHead ? 0.34 : 0.48, chargeProf.breaksGuard ? 18 : 12, '#FDE047', 'star');
                        spawnCallout(
                          e,
                          chargeProf.breaksGuard ? 'GUARD CRUSH!!' : 'GUARD CRACK!!',
                          0.5,
                          0.34,
                          '#10131A',
                          chargeProf.breaksGuard ? '#FDE047' : '#F59E0B',
                          chargeProf.breaksGuard ? 1.38 : 1.24,
                        );
                      } else {
                        e.heroStamina = Math.max(0, e.heroStamina - 1.1);
                        e.bossPoseTimer = Math.max(0, e.bossPoseTimer - 0.12);
                        e.bossNeutralHits = 0;
                        resetCombo(e);
                        if (e.heroStamina <= 0) e.heroFatigued = true;
                        soundEngine.blocked();
                        spawnBurst(e, 0.5, isHead ? 0.32 : 0.48, 6, '#CBD5E1', 'spark');
                        spawnCallout(
                          e,
                          incomingZone === 'body' ? 'RIB SHAKE!' : 'BLOCK!',
                          0.5,
                          0.4,
                          '#FFFFFF',
                          '#334155',
                          0.88,
                        );
                      }
                    } else {
                      // Mix-up breaks around the boss's guard for full reward (and recorded for KO replay!)
                      e.bossNeutralHits = 1;
                      e.bossGuardPressure = 0;
                      drainBossStamina(e, incomingZone === 'body' ? 22 : 7, incomingZone === 'body');
                      const completed = registerComboHit(e, move);
                      const comboMul = e.comboMultiplier;
                      const baseDmg = move === 'HL' ? 9.5 : move === 'HR' ? 11 : 12;
                      const dmg = Math.round(
                        baseDmg * powerMul * comboMul * 1.18 * (isAlternatingHit ? 1.1 : 1),
                      );
                      e.bossHp = Math.max(0, e.bossHp - dmg);
                      recordPunch(e, {
                        phase: 'standing',
                        move,
                        zone: incomingZone,
                        side: hitSide,
                        damage: dmg,
                        comboStep: e.comboCount,
                        isCounter: true,
                        isFinisher: false,
                        headSnapX: hitSide === 'left' ? 0.85 : -0.85,
                        headSnapY: 0.25,
                        hitsAtTime: 0,
                      });
                      e.bossPose = 'HIT';
                      e.bossPoseTimer = 0;
                      e.bossPoseDur = 0.26;
                      e.bossInStunChain = false;
                      e.bossStunHitsLeft = 0;
                      e.bossHitSide = hitSide;
                      e.bossHitZone = incomingZone;
                      soundEngine.punchHit(true);
                      spawnBurst(e, 0.5, isHead ? 0.34 : 0.5, 9, '#F59E0B', 'spark');
                      spawnCallout(
                        e,
                        completed
                          ? completed.callout
                          : incomingZone === 'body'
                            ? 'BODY RIP! -STA'
                            : 'OPENING!',
                        0.5,
                        0.36,
                        '#10131A',
                        incomingZone === 'body' ? '#38BDF8' : '#F59E0B',
                        1.08,
                      );
                    }
                  } else {
                    // 3. Boss in IDLE -> adaptive block/slip tempered by level-changes & boss stamina!
                    const spamBonus = e.repeatMoveCount >= 2 ? 0.2 : 0;
                    const mixupPenalty = isLevelChange ? -0.18 : 0;
                    const fatigueMul = e.bossFatigued ? 0.54 : e.bossStamina < 38 ? 0.76 : 1;
                    const streakDefense = e.bossNeutralHits >= 2 ? 0.22 : e.bossNeutralHits === 1 ? 0.08 : 0;
                    const dodgeChance = Math.max(
                      0.04,
                      Math.min(
                        0.76,
                        (0.11 + opponent.difficulty * 0.044 + spamBonus + mixupPenalty + streakDefense * 0.65) *
                          diff.dodgeMul *
                          style.dodgeMul *
                          fatigueMul,
                      ),
                    );
                    const chargeBlockMod = chargeProf.tier === 2 ? -0.42 : chargeProf.tier === 1 ? -0.16 : 0;
                    const blockChance = Math.max(
                      0.03,
                      Math.min(
                        0.92 - Math.min(0.45, dodgeChance * 0.5),
                        (opponent.guardChance + spamBonus * 0.75 + mixupPenalty + streakDefense + chargeBlockMod) *
                          diff.guardMul *
                          style.guardMul *
                          fatigueMul,
                      ),
                    );
                    const roll = Math.random();

                    // Allow bosses to actively block/slip even mid-exchange after a neutral HIT (no free stun-lock!)
                    const canDefendNow = e.bossPose === 'IDLE' || (e.bossPose === 'HIT' && !e.bossInStunChain);

                    if (canDefendNow && roll < dodgeChance) {
                      // Boss actively slips/ducks the incoming punch!
                      e.bossPose = 'DODGE';
                      e.bossPoseTimer = 0;
                      e.bossPoseDur = Math.max(0.32, 0.48 - opponent.difficulty * 0.025);
                      e.bossDodgeDir = pickDodgeDir();
                      e.bossNeutralHits = 0;
                      e.bossInStunChain = false;
                      drainBossStamina(e, 4.5, false);
                      // Slick counter-boxers & tricksters snap back quickly after slipping spam!
                      e.bossNextAttackTimer = Math.min(
                        e.bossNextAttackTimer,
                        style.id === 'counter_boxer' || style.id === 'showboat_trickster' ? 0.24 : 0.42,
                      );
                      e.heroStamina = Math.max(0, e.heroStamina - 1);
                      resetCombo(e);
                      if (e.heroStamina <= 0) e.heroFatigued = true;
                      soundEngine.dodge();
                      spawnBurst(
                        e,
                        0.5 + (e.bossDodgeDir === 'left' ? -0.1 : 0.1),
                        0.36,
                        6,
                        '#94A3B8',
                        'ink',
                      );
                      spawnCallout(
                        e,
                        e.bossDodgeDir === 'duck' ? 'DUCK!' : 'SLIP!',
                        0.5,
                        0.34,
                        '#10131A',
                        '#E2E8F0',
                        0.96,
                      );
                    } else if (canDefendNow && roll < dodgeChance + blockChance) {
                      // Boss throws up a directional guard matching the player's attack zone!
                      e.bossPose = 'BLOCK';
                      e.bossPoseTimer = 0;
                      e.bossPoseDur = 0.5 + opponent.difficulty * 0.05;
                      e.bossGuardZone =
                        opponent.difficulty >= 4 && Math.random() < 0.35 ? 'full' : incomingZone === 'head' ? 'high' : 'low';
                      e.bossGuardPressure = 1;
                      e.bossNeutralHits = 0;
                      e.bossInStunChain = false;
                      drainBossStamina(e, incomingZone === 'body' ? 7 : 3, incomingZone === 'body');
                      e.heroStamina = Math.max(0, e.heroStamina - 1);
                      resetCombo(e);
                      if (e.heroStamina <= 0) e.heroFatigued = true;
                      soundEngine.blocked();
                      spawnBurst(e, 0.5, isHead ? 0.32 : 0.48, 5, '#CBD5E1', 'spark');
                      spawnCallout(
                        e,
                        e.bossGuardZone === 'low' ? 'BLOCK LOW!' : 'BLOCK!',
                        0.5,
                        0.4,
                        '#FFFFFF',
                        '#334155',
                        0.86,
                      );
                    } else {
                      // Clean neutral hit! Body hooks & charged blows chew through opponent's stamina bar!
                      e.bossNeutralHits += 1;
                      e.bossGuardPressure = 0;
                      drainBossStamina(
                        e,
                        Math.round((incomingZone === 'body' ? 18 : 5) * chargeProf.bossStaminaMul),
                        incomingZone === 'body',
                      );
                      if (isLevelChange) {
                        e.heroStamina = Math.min(e.heroMaxStamina, e.heroStamina + 0.65);
                      }
                      const completed = registerComboHit(e, move);
                      const comboMul = e.comboMultiplier;
                      const chipBase = move === 'HL' ? 6.5 : move === 'HR' ? 7.5 : 8.5;
                      const bodyMul = !isHead ? style.bodyVulnMul : 1;
                      const rhythmMul = (isLevelChange ? 1.12 : 1) * (isAlternatingHit ? 1.1 : 1);
                      const chip = Math.round(chipBase * powerMul * comboMul * bodyMul * rhythmMul);
                      e.bossHp = Math.max(0, e.bossHp - chip);
                      recordPunch(e, {
                        phase: 'standing',
                        move,
                        zone: incomingZone,
                        side: hitSide,
                        damage: chip,
                        comboStep: e.comboCount,
                        isCounter: false,
                        isFinisher: chargeProf.tier >= 2,
                        headSnapX: hitSide === 'left' ? 0.7 : -0.7,
                        headSnapY: 0.22 + chargeProf.ratio * 0.3,
                        hitsAtTime: 0,
                      });
                      e.bossPose = chargeProf.tier >= 2 ? 'STUNNED' : 'HIT';
                      e.bossPoseTimer = 0;
                      e.bossPoseDur =
                        chargeProf.tier >= 2
                          ? 0.95
                          : chargeProf.tier === 1
                            ? 0.42
                            : completed
                              ? 0.34
                              : 0.23;
                      e.bossInStunChain = chargeProf.tier >= 2;
                      e.bossStunHitsLeft = chargeProf.tier >= 2 ? 2 : 0;
                      e.bossHitSide = hitSide;
                      e.bossHitZone = incomingZone;
                      if (chargeProf.tier >= 1) {
                        e.hitStop = 0.055 + chargeProf.hitStopBonus;
                        e.shakeMag = reducedMotion ? 0 : 9 + chargeProf.shakeBonus;
                        e.flashAlpha = reducedMotion ? 0.06 : chargeProf.tier === 2 ? 0.36 : 0.2;
                        e.flashColor = chargeProf.accentColor;
                        e.speedLineIntensity = chargeProf.tier === 2 ? 0.94 : 0.68;
                        e.speedLineColor = chargeProf.accentColor;
                        soundEngine.punchHit(true);
                        triggerHaptic(chargeProf.tier === 2 ? 32 : 16);
                        spawnBurst(
                          e,
                          0.5,
                          isHead ? 0.35 : 0.48,
                          chargeProf.tier === 2 ? 18 : 11,
                          chargeProf.accentColor,
                          chargeProf.tier === 2 ? 'star' : 'spark',
                        );
                        spawnCallout(
                          e,
                          chargeProf.callout ?? 'POWER BLOW!',
                          0.5,
                          0.34,
                          '#10131A',
                          chargeProf.accentColor,
                          chargeProf.tier === 2 ? 1.34 : 1.14,
                        );
                      } else if (completed) {
                        soundEngine.comboFinisher(completed.sequence.length);
                        e.hitStop = 0.085;
                        e.shakeMag = reducedMotion ? 0 : 11;
                        e.speedLineIntensity = 0.82;
                        e.speedLineColor = completed.accentColor;
                        spawnBurst(e, 0.5, isHead ? 0.36 : 0.5, 11, completed.accentColor, 'star');
                        spawnCallout(e, completed.callout, 0.5, 0.34, '#10131A', completed.accentColor, 1.15);
                      } else if (incomingZone === 'body') {
                        spawnBurst(e, 0.5, 0.48, 10, '#38BDF8', 'spark');
                        spawnCallout(e, 'GUT CHECK!', 0.5, 0.42, '#10131A', '#38BDF8', 1.02);
                      } else if (isLevelChange) {
                        soundEngine.punchHit(true);
                        spawnBurst(e, 0.5, 0.36, 8, '#F59E0B', 'spark');
                        spawnCallout(e, 'LEVEL CHANGE!', 0.5, 0.4, '#10131A', '#F59E0B', 0.96);
                      } else {
                        soundEngine.punchHit(false);
                        spawnBurst(e, 0.5, 0.36, 6, '#F59E0B', 'spark');
                        spawnCallout(
                          e,
                          e.comboCount >= 2 ? `${chip}!` : 'SNAP!',
                          0.5,
                          0.42,
                          '#10131A',
                          '#F4F1EA',
                          0.85,
                        );
                      }
                    }
                  }
                }

                // Check Boss Knockdown / Trigger "FINISH HIM!" Mode on final victory blow!
                if (!e.brutalKoActive && !e.ultraKoActive && e.bossHp <= 0) {
                  const wasComboUpperKO = isStar && e.comboCount >= 3;
                  const isFinalVictoryBlow = e.bossRoundKnockdowns >= 2 || wasComboUpperKO;

                  const isSideHit = !isStar && (hitSide === 'left' || hitSide === 'right');
                  const fallSide: -1 | 1 = hitSide === 'left' ? 1 : hitSide === 'right' ? -1 : Math.random() < 0.5 ? -1 : 1;
                  const fallType: 'canvas' | 'ropes' =
                    isStar ? 'canvas' : isSideHit && Math.random() < 0.68 ? 'ropes' : 'canvas';
                  e.koFallType = fallType;
                  e.koFallSide = fallSide;

                  if (isFinalVictoryBlow) {
                    // Tight, high-tension timed "FINISH HIM!" window scaled by difficulty!
                    const dazeDur =
                      difficultyTier === 'easy'
                        ? 2.45
                        : difficultyTier === 'normal'
                          ? 2.05
                          : difficultyTier === 'hard'
                            ? 1.75
                            : difficultyTier === 'very-hard'
                              ? 1.55
                              : 1.35;
                    const pulseFreq =
                      difficultyTier === 'easy'
                        ? 1.25
                        : difficultyTier === 'normal'
                          ? 1.45
                          : difficultyTier === 'hard'
                            ? 1.65
                            : difficultyTier === 'very-hard'
                              ? 1.82
                              : 2.0;
                    e.bossHp = 1;
                    e.finishHimActive = true;
                    e.finishHimDuration = dazeDur;
                    e.finishHimTimer = dazeDur;
                    e.finishHimPulseFreq = pulseFreq;
                    e.bossPose = 'DIZZY_FINISH';
                    e.bossPoseTimer = 0;
                    e.bossPoseDur = dazeDur + 0.5;
                    e.bossActivePattern = null;
                    e.bossInStunChain = true;
                    e.bufferedAction = null;
                    e.bufferTimer = 0;
                    e.heroGuardHeld = false;
                    e.heroStars = Math.max(1, e.heroStars);
                    e.heroStamina = e.heroMaxStamina;
                    e.heroFatigued = false;
                    e.roundBanner = null;
                    e.roundBannerTimer = 0;
                    e.hitStop = 0.2;
                    e.shakeMag = reducedMotion ? 0 : 22;
                    e.flashAlpha = reducedMotion ? 0.12 : 0.52;
                    e.flashColor = '#DC2626';
                    e.speedLineIntensity = 0.9;
                    e.speedLineColor = '#DC2626';
                    soundEngine.finishHimGong();
                    spawnBurst(e, 0.5, 0.32, 18, '#FDE047', 'star');
                    spawnCallout(e, 'DAZED!!', 0.5, 0.42, '#FDE047', '#DC2626', 1.32);
                  } else {
                    e.knockdownTarget = 'boss';
                    e.bossKnockdowns += 1;
                    e.bossRoundKnockdowns += 1;
                    e.bossPose = 'KNOCKDOWN';
                    e.bossPoseTimer = 0;
                    e.bossPoseDur = 0.78;
                    e.bossActivePattern = null;
                    e.bossInStunChain = false;
                    e.bufferedAction = null;
                    e.bufferTimer = 0;
                    e.heroGuardHeld = false;
                    e.knockdownCount = 0;
                    e.knockdownTimer = 0;
                    e.bossRiseAt = Math.min(
                      9,
                      Math.floor(opponent.knockdownRecoveryBase + e.bossKnockdowns * 1.4 + style.kdResistBonus),
                    );
                    e.flashAlpha = reducedMotion ? 0.1 : 0.45;
                    e.flashColor = '#FFFFFF';
                    e.shakeMag = reducedMotion ? 0 : 18;
                    e.speedLineIntensity = 1;
                    e.speedLineColor = '#DC2626';
                    soundEngine.knockdown();
                    spawnCallout(
                      e,
                      fallType === 'ropes' ? 'ON THE ROPES!' : 'DOWN!!',
                      0.5 + (fallType === 'ropes' ? fallSide * 0.12 : 0),
                      0.36,
                      '#FFFFFF',
                      '#DC2626',
                      1.32,
                    );
                  }
                }
              }

              if (e.heroPoseTimer >= e.heroPoseDur) {
                e.heroSlipLean = null;
                e.heroActiveChargeRatio = 0;
                if (e.heroGuardHeld) {
                  e.heroPose = 'GUARD';
                  e.heroPoseTimer = 0;
                  e.heroPoseDur = 99;
                } else {
                  e.heroPose = e.heroFatigued ? 'FATIGUED' : 'IDLE';
                  e.heroPoseTimer = 0;
                }
                if (e.bufferedAction) {
                  const next = e.bufferedAction;
                  const nextCharge = e.bufferedChargeRatio;
                  e.bufferedAction = null;
                  e.bufferedChargeRatio = 0;
                  e.bufferTimer = 0;
                  dispatchAction(next, nextCharge);
                }
              }
            }

            // BOSS AI STATE MACHINE
            if (
              e.knockdownTarget === null &&
              !e.finishHimActive &&
              !e.brutalKoActive &&
              !e.ultraKoActive &&
              !e.groundPoundActive &&
              !e.replayActive &&
              e.heroDefeatDelayTimer <= 0
            ) {
              if (e.bossPose === 'IDLE') {
                e.bossNextAttackTimer -= dt;
                if (e.bossNextAttackTimer <= 0) {
                  if (style.tauntChance > 0 && Math.random() < style.tauntChance) {
                    e.bossPose = 'TAUNT';
                    e.bossPoseTimer = 0;
                    e.bossPoseDur = 0.85;
                    e.bossNextAttackTimer = Math.max(0.35, 0.75 * diff.delayMul * style.delayMul);
                    spawnCallout(e, 'COME ON!', 0.5, 0.31, '#10131A', style.accentColor, 0.92);
                  } else {
                    const pat =
                      opponent.patterns[Math.floor(Math.random() * opponent.patterns.length)];
                    e.bossActivePattern = pat;
                    e.bossStrikeApplied = false;
                    e.bossGlintSoundPlayed = false;
                    if (Math.random() < Math.min(0.82, pat.feintChance * diff.feintMul * style.feintMul)) {
                      e.bossPose = 'FEINT';
                      e.bossPoseTimer = 0;
                      e.bossPoseDur = 0.28;
                    } else {
                      e.bossPose = 'WINDUP';
                      e.bossPoseTimer = 0;
                      const fatigueWindupMul = e.bossFatigued ? 1.26 : e.bossStamina < 38 ? 1.12 : 1;
                      e.bossPoseDur = Math.max(
                        0.26,
                        (pat.windupMs * diff.windupMul * fatigueWindupMul) / 1000,
                      );
                    }
                  }
                }
              } else if (e.bossPose === 'TAUNT') {
                e.bossPoseTimer += dt;
                if (e.bossPoseTimer >= e.bossPoseDur) {
                  e.bossPose = 'IDLE';
                  e.bossPoseTimer = 0;
                }
              } else if (e.bossPose === 'BLOCK') {
                e.bossPoseTimer += dt;
                if (e.bossPoseTimer >= e.bossPoseDur) {
                  e.bossPose = 'IDLE';
                  e.bossPoseTimer = 0;
                  e.bossNeutralHits = 0;
                }
              } else if (e.bossPose === 'DODGE') {
                e.bossPoseTimer += dt;
                if (e.bossPoseTimer >= e.bossPoseDur) {
                  e.bossPose = 'IDLE';
                  e.bossPoseTimer = 0;
                  e.bossNeutralHits = 0;
                  e.bossNextAttackTimer = Math.min(e.bossNextAttackTimer, 0.35);
                }
              } else if (e.bossPose === 'FEINT') {
                e.bossPoseTimer += dt;
                if (e.bossPoseTimer >= e.bossPoseDur && e.bossActivePattern) {
                  e.bossPose = 'WINDUP';
                  e.bossPoseTimer = 0;
                  const fatigueWindupMul = e.bossFatigued ? 1.26 : e.bossStamina < 38 ? 1.12 : 1;
                  e.bossPoseDur = Math.max(
                    0.26,
                    (e.bossActivePattern.windupMs * diff.windupMul * fatigueWindupMul) / 1000,
                  );
                }
              } else if (e.bossPose === 'WINDUP') {
                e.bossPoseTimer += dt;
                const pat = e.bossActivePattern;
                if (pat) {
                  const progress = e.bossPoseTimer / e.bossPoseDur;
                  if (progress >= pat.glintTiming && !e.bossGlintSoundPlayed) {
                    e.bossGlintSoundPlayed = true;
                    soundEngine.telegraph();
                    e.speedLineIntensity = Math.max(e.speedLineIntensity, 0.35);
                    e.speedLineColor = '#F59E0B';
                  }
                  if (e.bossPoseTimer >= e.bossPoseDur) {
                    e.bossPose = 'STRIKE';
                    e.bossPoseTimer = 0;
                    e.bossPoseDur = pat.strikeMs / 1000;
                    e.bossStrikeApplied = false;
                    drainBossStamina(e, 7, false);
                    soundEngine.swoosh();
                  }
                }
              } else if (e.bossPose === 'STRIKE') {
                e.bossPoseTimer += dt;
                const pat = e.bossActivePattern;
                if (pat && !e.bossStrikeApplied && e.bossPoseTimer >= e.bossPoseDur * 0.45) {
                  e.bossStrikeApplied = true;
                  const isHighHorizontal =
                    pat.kind === 'left_hook' || pat.kind === 'right_hook' || pat.kind === 'double_jab';
                  const isSideSlipMatch =
                    (pat.avoid === 'left' && e.heroPose === 'DODGE_L') ||
                    (pat.avoid === 'right' && e.heroPose === 'DODGE_R') ||
                    (pat.avoid === 'either_side' &&
                      (e.heroPose === 'DODGE_L' || e.heroPose === 'DODGE_R'));
                  // Realistic bob-and-weave: DUCK rolls cleanly under horizontal head hooks & jabs!
                  const isRollUnder = e.heroPose === 'DUCK' && (pat.avoid === 'duck' || isHighHorizontal);
                  const inEvasivePose = isSideSlipMatch || isRollUnder;
                  const dodgeProgress = e.heroPoseDur > 0 ? e.heroPoseTimer / e.heroPoseDur : 1;
                  const isLateExitGraze = inEvasivePose && dodgeProgress > 0.85;
                  const reflexBonus = Math.max(0, boxer.stats.reflex - 3) * 0.014;
                  const isPerfectEvade = inEvasivePose && dodgeProgress <= Math.min(0.78, 0.6 + reflexBonus);

                  // Punishing realistic mistakes: ducking INTO an uppercut or leaning INTO a hook!
                  const duckedIntoUppercut = e.heroPose === 'DUCK' && pat.kind === 'uppercut';
                  const leanedIntoHook =
                    (pat.kind === 'left_hook' && e.heroPose === 'DODGE_L') ||
                    (pat.kind === 'right_hook' && e.heroPose === 'DODGE_R');

                  // Timed Just-Guard / Parry when raising guard right before impact!
                  const parryWindow = Math.min(0.4, 0.22 + Math.max(0, boxer.stats.guard - 3) * 0.012);
                  const isParry =
                    e.heroPose === 'GUARD' &&
                    e.heroGuardHoldTime <= parryWindow &&
                    pat.kind !== 'overhead';

                  if (inEvasivePose && !isLateExitGraze) {
                    drainBossStamina(e, isPerfectEvade ? 10 : 6, false);
                    e.heroStamina = Math.min(
                      e.heroMaxStamina,
                      e.heroStamina + (isPerfectEvade ? 3 : 1.5),
                    );
                    e.heroFatigued = false;
                    e.slipWindowTimer = Math.max(e.slipWindowTimer, isPerfectEvade ? 1.15 : 0.9);
                    e.slipEvaded = true;
                    e.comboWindowTimer = Math.max(e.comboWindowTimer, 1.3);
                    if (isPerfectEvade) {
                      e.hitStop = 0.042;
                      e.bossPoseDur = Math.max(e.bossPoseDur, pat.strikeMs / 1000 + 0.06);
                    }
                    const label = isRollUnder
                      ? isPerfectEvade
                        ? 'CLEAN ROLL!'
                        : 'ROLL UNDER!'
                      : isPerfectEvade
                        ? 'PERFECT SLIP!'
                        : 'SLIP!';
                    spawnCallout(
                      e,
                      label,
                      0.5,
                      0.61,
                      '#10131A',
                      isPerfectEvade ? '#FDE047' : '#F59E0B',
                      isPerfectEvade ? 1.08 : 0.92,
                    );
                    soundEngine.dodge();
                    e.speedLineIntensity = isPerfectEvade ? 0.65 : 0.45;
                    e.speedLineColor = '#F59E0B';
                  } else if (isLateExitGraze) {
                    const grazeDmg = Math.max(
                      2,
                      Math.round(pat.damage * diff.heroDamageTakenMul * style.damageMul * 0.45),
                    );
                    e.heroHp = Math.max(0, e.heroHp - grazeDmg);
                    e.roundBossDmg += grazeDmg;
                    e.heroStamina = Math.max(0, e.heroStamina - (pat.kind === 'body_sweep' ? 2.4 : 1.1));
                    if (e.heroStamina <= 0) e.heroFatigued = true;
                    e.shakeMag = reducedMotion ? 0 : 7;
                    soundEngine.blocked();
                    spawnCallout(e, 'GRAZE!', 0.5, 0.62, '#FFFFFF', '#64748B', 0.92);
                  } else if (isParry) {
                    const parryChip = Math.max(
                      1,
                      Math.round(pat.damage * diff.heroDamageTakenMul * style.damageMul * 0.08),
                    );
                    e.heroHp = Math.max(0, e.heroHp - parryChip);
                    e.roundBossDmg += parryChip;
                    e.heroStamina = Math.min(e.heroMaxStamina, e.heroStamina + 1.2);
                    e.heroFatigued = false;
                    e.parryWindowTimer = 0.85;
                    e.comboWindowTimer = Math.max(e.comboWindowTimer, 1.1);
                    e.hitStop = 0.065;
                    e.shakeMag = reducedMotion ? 0 : 8;
                    e.flashAlpha = reducedMotion ? 0.06 : 0.22;
                    e.flashColor = '#38BDF8';
                    // Snap opponent straight into open RECOVERY after a crisp parry!
                    e.bossPose = 'RECOVERY';
                    e.bossPoseTimer = 0;
                    e.bossPoseDur = Math.max(0.68, (pat.recoveryMs * 1.12) / 1000);
                    soundEngine.starGain();
                    spawnBurst(e, 0.5, 0.64, 10, '#38BDF8', 'spark');
                    spawnCallout(e, 'PARRY!', 0.5, 0.6, '#10131A', '#38BDF8', 1.15);
                  } else if (e.heroPose === 'GUARD' && pat.kind !== 'overhead') {
                    // Body sweeps & uppercuts chew through a lazy held high guard and eat stamina!
                    const isBodyAttack = pat.kind === 'body_sweep';
                    const guardMitigation = Math.max(0.55, 1 - Math.max(0, boxer.stats.guard - 3) * 0.032);
                    const bleedRatio =
                      (pat.kind === 'uppercut' ? 0.55 : isBodyAttack ? 0.44 : 0.24) *
                      guardMitigation;
                    const chip = Math.max(
                      2,
                      Math.round(pat.damage * diff.heroDamageTakenMul * style.damageMul * bleedRatio),
                    );
                    e.heroHp = Math.max(0, e.heroHp - chip);
                    e.roundBossDmg += chip;
                    const drainReduce = Math.min(1.5, Math.max(0, boxer.stats.guard - 3) * 0.12);
                    const drain = Math.max(
                      1.2,
                      (isBodyAttack ? 3.6 : pat.kind === 'uppercut' ? 3 : 2) +
                        style.guardDrainBonus -
                        drainReduce,
                    );
                    e.heroStamina = Math.max(0, e.heroStamina - drain);
                    e.shakeMag = reducedMotion ? 0 : isBodyAttack || pat.kind === 'uppercut' ? 11 : 6;
                    if (isBodyAttack) soundEngine.bodyThud(false);
                    else soundEngine.blocked();
                    if (e.heroStamina <= 0) {
                      e.heroFatigued = true;
                      e.heroGuardHeld = false;
                      e.heroPose = 'HIT';
                      e.heroPoseTimer = 0;
                      e.heroPoseDur = 0.42;
                      resetCombo(e);
                      spawnBurst(e, 0.5, 0.66, 12, '#EF4444', 'spark');
                      spawnCallout(
                        e,
                        isBodyAttack ? 'WINDED! GASSED!' : 'GUARD BREAK!',
                        0.5,
                        0.6,
                        '#FFFFFF',
                        '#DC2626',
                        1.18,
                      );
                    } else {
                      spawnCallout(
                        e,
                        pat.kind === 'uppercut'
                          ? 'SPLIT!'
                          : isBodyAttack
                            ? 'BODY SHOT! -STA'
                            : 'GUARD!',
                        0.5,
                        0.66,
                        '#FFFFFF',
                        isBodyAttack ? '#0284C7' : pat.kind === 'uppercut' ? '#DC2626' : '#334155',
                        0.94,
                      );
                    }
                  } else {
                    const isBodyAttack = pat.kind === 'body_sweep';
                    const mistakeMul = duckedIntoUppercut ? 1.35 : leanedIntoHook ? 1.25 : 1;
                    const guardCrushed = e.heroPose === 'GUARD' && pat.kind === 'overhead';
                    const scaledDmg = Math.max(
                      4,
                      Math.round(
                        pat.damage *
                          diff.heroDamageTakenMul *
                          style.damageMul *
                          mistakeMul,
                      ),
                    );
                    e.heroHp = Math.max(0, e.heroHp - scaledDmg);
                    e.roundBossDmg += scaledDmg;
                    // Realistic body-shot stamina drain: clean body hits knock the wind right out of you!
                    const staminaHit = isBodyAttack ? 4.6 : pat.kind === 'overhead' ? 2.4 : 1.5;
                    e.heroStamina = Math.max(0, e.heroStamina - staminaHit);
                    if (e.heroStamina <= 0) {
                      e.heroFatigued = true;
                      e.heroGuardHeld = false;
                    }
                    cancelCharge(e);
                    e.heroActiveChargeRatio = 0;
                    e.heroPose = 'HIT';
                    e.heroPoseTimer = 0;
                    e.heroPoseDur = duckedIntoUppercut || isBodyAttack ? 0.42 : 0.34;
                    e.heroStars = 0;
                    e.heroCounterType = 'none';
                    resetCombo(e);
                    e.hitStop = duckedIntoUppercut ? 0.09 : 0.06;
                    e.shakeMag = reducedMotion ? 0 : duckedIntoUppercut ? 20 : 15;
                    e.flashAlpha = reducedMotion ? 0.1 : 0.4;
                    e.flashColor = isBodyAttack ? '#38BDF8' : '#DC2626';
                    e.speedLineIntensity = 0.88;
                    e.speedLineColor = isBodyAttack ? '#38BDF8' : '#DC2626';
                    if (isBodyAttack) soundEngine.bodyThud(true);
                    else soundEngine.heroHurt();
                    spawnCallout(
                      e,
                      duckedIntoUppercut
                        ? 'CHINNED!!'
                        : leanedIntoHook
                          ? 'CAUGHT!'
                          : guardCrushed
                            ? 'CRUSHED!'
                            : isBodyAttack
                              ? 'WINDED! -STA'
                              : pat.comicWord,
                      0.5,
                      0.58,
                      '#FFFFFF',
                      isBodyAttack ? '#0369A1' : '#DC2626',
                      duckedIntoUppercut ? 1.28 : 1.18,
                    );
                    spawnBurst(e, 0.5, 0.72, 12, isBodyAttack ? '#38BDF8' : '#DC2626', 'spark');
                  }

                  if (e.heroHp <= 0) {
                    e.knockdownTarget = 'hero';
                    e.heroKnockdowns += 1;
                    e.heroRoundKnockdowns += 1;
                    e.heroPose = 'DOWN';
                    e.heroPoseTimer = 0;
                    e.heroPoseDur = 0.78;
                    e.heroGuardHeld = false;
                    e.bufferedAction = null;
                    e.bufferTimer = 0;
                    e.bossActivePattern = null;
                    e.knockdownCount = 0;
                    e.knockdownTimer = 0;
                    e.getupTaps = 0;
                    e.getupNeeded = 6 + e.heroKnockdowns * 3;
                    soundEngine.knockdown();
                    if (e.heroRoundKnockdowns >= 3) {
                      e.roundBanner = '3 KNOCKDOWNS — T.K.O.!';
                      e.roundBannerTimer = 2.0;
                      e.heroDefeatDelayTimer = 1.15;
                    } else {
                      e.roundBanner = 'TAP FAST TO GET UP!';
                      e.roundBannerTimer = 2.5;
                    }
                  }
                }
                if (pat && e.bossPoseTimer >= e.bossPoseDur) {
                  e.bossPose = 'RECOVERY';
                  e.bossPoseTimer = 0;
                  e.bossPoseDur = pat.recoveryMs / 1000;
                }
              } else if (e.bossPose === 'RECOVERY') {
                e.bossPoseTimer += dt;
                if (e.bossPoseTimer >= e.bossPoseDur) {
                  e.bossPose = 'IDLE';
                  e.bossActivePattern = null;
                  e.bossNextAttackTimer = Math.max(
                    0.22,
                    ((opponent.attackDelayMin +
                      Math.random() * (opponent.attackDelayMax - opponent.attackDelayMin)) *
                      diff.delayMul *
                      style.delayMul) /
                      1000,
                  );
                }
              } else if (e.bossPose === 'HIT') {
                e.bossPoseTimer += dt;
                if (e.bossPoseTimer >= e.bossPoseDur) {
                  if (e.bossInStunChain && e.bossStunHitsLeft > 0) {
                    e.bossPose = 'STUNNED';
                    e.bossPoseTimer = 0;
                    e.bossPoseDur = 0.85;
                  } else {
                    e.bossPose = 'IDLE';
                    e.bossInStunChain = false;
                    e.bossNextAttackTimer = Math.max(
                      0.22,
                      ((opponent.attackDelayMin +
                        Math.random() * (opponent.attackDelayMax - opponent.attackDelayMin)) *
                        diff.delayMul *
                        style.delayMul) /
                        1000,
                    );
                  }
                }
              } else if (e.bossPose === 'STUNNED') {
                e.bossPoseTimer += dt;
                if (e.bossPoseTimer >= e.bossPoseDur) {
                  e.bossPose = 'IDLE';
                  e.bossInStunChain = false;
                  e.bossStunHitsLeft = 0;
                  e.bossNextAttackTimer = 0.65;
                }
              } else if (e.bossPose === 'GETUP') {
                e.bossPoseTimer += dt;
                if (e.bossPoseTimer >= e.bossPoseDur) {
                  e.bossPose = 'IDLE';
                  e.bossPoseTimer = 0;
                }
              }
            }
          }
        }
      }

      if (ctx && canvas) {
        const {w, h} = sizeRef.current;
        const dpr = canvas.width / Math.max(1, w);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const pat = e.bossActivePattern;
        const glint =
          e.bossPose === 'WINDUP' &&
          pat !== null &&
          e.bossPoseTimer / Math.max(0.01, e.bossPoseDur) >= pat.glintTiming;

        const targetRefShift =
          e.heroSlipLean === 'left' ? 18 : e.heroSlipLean === 'right' ? -18 : e.bossHitSide === 'left' ? 14 : e.bossHitSide === 'right' ? -14 : 0;
        e.refShiftX += (targetRefShift - e.refShiftX) * Math.min(1, rawDt * 4.5);
        const refPose: RenderState['refPose'] =
          e.finishHimActive || e.brutalKoActive || e.ultraKoActive || e.heroDefeatDelayTimer > 0
            ? 'WAVE_OFF'
            : e.knockdownTarget !== null
              ? 'COUNT'
              : e.roundBannerTimer > 0.3 && e.bossPose === 'TAUNT'
                ? 'STEP_IN'
                : e.bossPose === 'STUNNED' || e.comboCount >= 3 || e.hitStop > 0
                  ? 'REACT'
                  : 'IDLE';

        const ultraKoReadyNow =
          e.heroStars > 0 &&
          !e.ultraKoActive &&
          !e.groundPoundActive &&
          !e.replayActive &&
          !e.brutalKoActive &&
          e.knockdownTarget === null &&
          isUltraKoHpRange(e.bossHp);

        const renderState: RenderState = {
          time: e.time,
          stageId: circuit.id,
          bossHpRatio: Math.max(0, Math.min(1, e.bossHp / Math.max(1, e.bossMaxHp))),
          heroHpRatio: Math.max(0, Math.min(1, e.heroHp / Math.max(1, e.heroMaxHp))),
          ultraKoDanger: ultraKoReadyNow,
          heroPose: e.heroPose,
          heroPoseT: e.heroPoseDur > 0 ? e.heroPoseTimer / e.heroPoseDur : 0,
          heroFatigued: e.heroFatigued,
          heroSlipLean: e.heroSlipLean,
          heroGuardHoldTime: e.heroGuardHoldTime,
          heroChargeAction: e.heroChargeAction,
          heroChargeRatio: e.heroChargeAction ? computeChargeRatio(e.heroChargeTime) : 0,
          heroActiveChargeRatio: e.heroActiveChargeRatio,
          bossPose: e.bossPose,
          bossPoseT: e.bossPoseDur > 0 ? e.bossPoseTimer / e.bossPoseDur : 0,
          bossFatigued: e.bossFatigued,
          bossHitSide: e.bossHitSide,
          bossHitZone: e.bossHitZone,
          bossGuardZone: e.bossGuardZone,
          bossDodgeDir: e.bossDodgeDir,
          bossAttackKind: pat?.kind ?? null,
          bossAvoidDir: pat?.avoid ?? null,
          bossGlint: glint,
          bossStunRatio: e.bossPose === 'STUNNED' ? 1 - e.bossPoseTimer / Math.max(0.1, e.bossPoseDur) : 0,
          bossDownProgress:
            e.bossPose === 'KNOCKDOWN' || e.bossPose === 'GETUP'
              ? Math.min(1, e.bossPoseTimer / Math.max(0.1, e.bossPoseDur))
              : 0,
          speedLineIntensity: e.speedLineIntensity,
          speedLineColor: e.speedLineColor,
          flashAlpha: e.flashAlpha,
          flashColor: e.flashColor,
          shakeX: reducedMotion ? 0 : (Math.random() - 0.5) * e.shakeMag * 2,
          shakeY: reducedMotion ? 0 : (Math.random() - 0.5) * e.shakeMag * 1.5,
          starCutIn: e.starCutIn,
          superFlash: e.superFlash,
          ultraKoActive: e.ultraKoActive,
          ultraKoProgress: e.ultraKoActive ? Math.min(1, e.ultraKoTimer / 3.65) : 0,
          finishHimIntensity: e.finishHimIntensity,
          finishHimBanner: e.finishHimActive,
          finishHimRatio: e.finishHimActive
            ? Math.max(0, Math.min(1, e.finishHimTimer / Math.max(0.1, e.finishHimDuration)))
            : 0,
          finishHimRingPhase: e.finishHimActive
            ? ((e.finishHimDuration - e.finishHimTimer) * e.finishHimPulseFreq) % 1
            : 0,
          finishHimInSweetSpot: e.finishHimActive
            ? (() => {
                const ph = ((e.finishHimDuration - e.finishHimTimer) * e.finishHimPulseFreq) % 1;
                return ph >= 0.58 && ph <= 0.92;
              })()
            : false,
          finishHimSecondsLeft: e.finishHimActive ? Math.max(0, e.finishHimTimer) : 0,
          brutalKoProgress: e.brutalKoActive ? Math.min(1, e.brutalKoTimer / 1.85) : 0,
          impactInvert: e.impactInvert,
          koZoom: e.koZoom,
          brutalKoBanner: e.brutalKoBanner,
          koFallType: e.koFallType,
          koFallSide: e.koFallSide,
          refPose,
          refCount: e.knockdownTarget ? e.knockdownCount : null,
          refShiftX: e.refShiftX,
          particles: e.particles,
          callouts: e.callouts,
          smears: e.smears,
        };

        if (e.replayActive) {
          const totalShots = Math.max(1, e.replayPunches.length);
          const totalDuration = totalShots * REPLAY_SHOT_DURATION_SEC;
          const rpState: KoReplayState = {
            time: e.time,
            punches: e.replayPunches,
            activeIndex: e.replayShot,
            shotProgress: Math.max(
              0,
              Math.min(
                1,
                (e.replayTimer - e.replayShot * REPLAY_SHOT_DURATION_SEC) /
                  REPLAY_SHOT_DURATION_SEC,
              ),
            ),
            overallProgress: Math.max(0, Math.min(1, e.replayTimer / totalDuration)),
            splats: e.gpSplats,
          };
          drawKoReplayFrame(ctx, w, h, circuit, opponent, boxer, rpState);
        } else if (e.groundPoundActive) {
          const gpState: GroundPoundState = {
            time: e.time,
            hits: e.gpHits,
            maxHits: e.gpMaxHits,
            lastHand: e.gpLastHand,
            lastMove: e.gpLastMove,
            escapeProgress: e.gpEscapeProgress,
            strikeT: e.gpStrikeT,
            headSnapX: e.gpHeadSnapX,
            headSnapY: e.gpHeadSnapY,
            headTilt: e.gpHeadTilt,
            finisherDone: e.gpFinisherDone,
            finisherTimer: e.gpFinisherTimer,
            impactInvert: e.impactInvert,
            flashAlpha: e.flashAlpha,
            flashColor: e.flashColor,
            shakeX: reducedMotion ? 0 : (Math.random() - 0.5) * e.shakeMag * 2,
            shakeY: reducedMotion ? 0 : (Math.random() - 0.5) * e.shakeMag * 1.6,
            splats: e.gpSplats,
            particles: e.particles,
            callouts: e.callouts,
          };
          drawGroundAndPoundFrame(ctx, w, h, circuit, opponent, boxer, gpState);
        } else {
          drawCombatFrame(ctx, w, h, circuit, opponent, boxer, renderState);
        }
      }

      if (now - lastHudPushRef.current > 60) {
        lastHudPushRef.current = now;
        const pat = e.bossActivePattern;
        const glint =
          e.bossPose === 'WINDUP' &&
          pat !== null &&
          e.bossPoseTimer / Math.max(0.01, e.bossPoseDur) >= pat.glintTiming;
        const hint = getNextFlowHint(e.flowHistory, e.comboHistory, e.heroStars > 0);
        setHud({
          heroHp: Math.ceil(e.heroHp),
          heroMaxHp: e.heroMaxHp,
          heroStamina: Math.floor(e.heroStamina),
          heroMaxStamina: e.heroMaxStamina,
          heroFatigued: e.heroFatigued,
          heroStars: e.heroStars,
          heroKnockdowns: e.heroKnockdowns,
          bossHp: Math.ceil(e.bossHp),
          bossMaxHp: e.bossMaxHp,
          bossStamina: Math.round(e.bossStamina),
          bossMaxStamina: e.bossMaxStamina,
          bossFatigued: e.bossFatigued,
          bossKnockdowns: e.bossKnockdowns,
          bossStateLabel: getBossStateLabel(e),
          bossTellDir:
            glint && pat
              ? pat.avoid === 'either_side'
                ? 'left'
                : pat.avoid
              : e.bossPose === 'STUNNED'
                ? 'star'
                : null,
          round: e.round,
          roundTimeLeft: Math.ceil(e.roundTimeLeft),
          paused: e.paused,
          comboCount: e.comboCount,
          comboMultiplier: e.comboMultiplier,
          comboWindowRatio: Math.max(0, Math.min(1, e.comboWindowTimer / COMBO_WINDOW_SEC)),
          comboSequence: e.comboHistory.slice(-4).map((m) => MOVE_SHORT_LABEL[m]),
          comboNameBanner: e.comboNameBanner,
          comboNextHint: hint
            ? {
                moveKey: hint.nextMove,
                label: MOVE_SHORT_LABEL[hint.nextMove],
                targetName: hint.targetName,
              }
            : null,
          knockdownCountdown: e.knockdownTarget ? e.knockdownCount : null,
          knockdownTarget: e.knockdownTarget,
          roundBanner: e.roundBanner,
          getupTaps: e.getupTaps,
          getupNeeded: e.getupNeeded,
          koUpperReady: e.heroStars > 0 && e.comboCount >= 2,
          ultraKoReady:
            e.heroStars > 0 &&
            !e.ultraKoActive &&
            !e.groundPoundActive &&
            !e.replayActive &&
            !e.brutalKoActive &&
            e.knockdownTarget === null &&
            isUltraKoHpRange(e.bossHp),
          ultraKoActive: e.ultraKoActive,
          finishHimActive: e.finishHimActive,
          groundPoundActive: e.groundPoundActive,
          replayActive: e.replayActive,
          heroChargeAction: e.heroChargeAction,
          heroChargeRatio: e.heroChargeAction ? computeChargeRatio(e.heroChargeTime) : 0,
          ...(() => {
            const liveCard = scoreRoundCard(
              e.round,
              e.roundHeroDmg,
              e.roundBossDmg,
              e.roundHeroCounters,
              e.bossRoundKnockdowns,
              e.heroRoundKnockdowns,
            );
            return {
              judgeHeroScore: e.judgeCards.reduce((s, c) => s + c.hero, liveCard.hero),
              judgeBossScore: e.judgeCards.reduce((s, c) => s + c.boss, liveCard.boss),
            };
          })(),
        });
      }

      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [boxer, cancelCharge, circuit, diff, difficultyTier, dispatchAction, drainBossStamina, enterGroundAndPound, enterUltraKo, escapeFromGroundAndPound, finishBout, opponent, recordPunch, reducedMotion, releasePunchHold, resetCombo, registerComboHit, setPausedState, spawnBurst, spawnCallout, startPunchHold, style, triggerGroundPoundHit]);

  const handlePointerDown = (ev: React.PointerEvent<HTMLDivElement>) => {
    const rect = ev.currentTarget.getBoundingClientRect();
    const relX = (ev.clientX - rect.left) / Math.max(1, rect.width);
    const relY = (ev.clientY - rect.top) / Math.max(1, rect.height);
    const quadAction: PunchAction =
      relY < 0.48 ? (relX < 0.5 ? 'PUNCH_HL' : 'PUNCH_HR') : relX < 0.5 ? 'PUNCH_BL' : 'PUNCH_BR';
    touchStartRef.current = {
      x: ev.clientX,
      y: ev.clientY,
      t: performance.now(),
      quadAction,
      swiped: false,
    };
    startPunchHold(quadAction);
  };

  const handlePointerMove = (ev: React.PointerEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    if (!start || start.swiped) return;
    const dist = Math.hypot(ev.clientX - start.x, ev.clientY - start.y);
    if (dist > 30) {
      start.swiped = true;
      cancelCharge(engineRef.current);
    }
  };

  const handlePointerUp = (ev: React.PointerEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const dx = ev.clientX - start.x;
    const dy = ev.clientY - start.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 34 || start.swiped) {
      cancelCharge(engineRef.current);
      if (Math.abs(dx) > Math.abs(dy)) {
        dispatchAction(dx < 0 ? 'DODGE_L' : 'DODGE_R');
      } else if (dy > 0) {
        dispatchAction('DUCK');
      } else {
        dispatchAction(engineRef.current.heroStars > 0 ? 'STAR_UPPER' : 'PUNCH_HR');
      }
      return;
    }

    releasePunchHold(start.quadAction);
  };

  const handlePointerCancel = () => {
    touchStartRef.current = null;
    cancelCharge(engineRef.current);
  };

  const togglePause = () => {
    if (showComboSheet) {
      setShowComboSheet(false);
      setPausedState(false);
      return;
    }
    setPausedState(!paused);
  };

  const toggleComboSheet = () => {
    const next = !showComboSheet;
    setShowComboSheet(next);
    setPausedState(next);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const heroPct = Math.max(0, Math.min(100, (hud.heroHp / Math.max(1, hud.heroMaxHp)) * 100));
  const staPct = Math.max(0, Math.min(100, (hud.heroStamina / Math.max(1, hud.heroMaxStamina)) * 100));
  const bossPct = Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100));
  const bossStaPct = Math.max(0, Math.min(100, (hud.bossStamina / Math.max(1, hud.bossMaxStamina)) * 100));
  const nextKey = hud.comboNextHint?.moveKey ?? null;

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#10131A] text-white select-none">
      {/* Compact Arcade Top HUD */}
      <header className="pt-safe shrink-0 border-b-2 border-white/15 bg-[#0C0E14] px-3 py-2 sm:px-5">
        <div className="mx-auto flex max-w-6xl items-center gap-2 sm:gap-4">
          {/* Hero HP & Stamina Meter */}
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2 text-[11px] font-bold">
              <span className="truncate text-white">{boxer.name}</span>
              <span className="font-mono-num text-[#F59E0B]">
                {hud.heroHp}/{hud.heroMaxHp}
              </span>
            </div>
            <div className="mt-1 h-2.5 w-full overflow-hidden border border-white/30 bg-[#1F2430]">
              <div
                className={`h-full transition-all duration-100 ${
                  hud.heroFatigued ? 'bg-[#64748B]' : heroPct < 30 ? 'bg-[#DC2626]' : 'bg-[#22C55E]'
                }`}
                style={{width: `${heroPct}%`}}
              />
            </div>
            {/* Dedicated Stamina Meter */}
            <div className="mt-1 flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden border border-white/25 bg-[#1A202C]">
                <div
                  className={`h-full transition-all duration-100 ${
                    hud.heroFatigued
                      ? 'animate-pulse bg-[#EF4444]'
                      : staPct < 40
                        ? 'bg-[#F59E0B]'
                        : 'bg-[#38BDF8]'
                  }`}
                  style={{width: `${staPct}%`}}
                />
              </div>
              <span
                className={`shrink-0 font-mono-num text-[9px] font-bold ${
                  hud.heroFatigued ? 'text-[#FCA5A5]' : 'text-[#38BDF8]'
                }`}
              >
                {hud.heroFatigued ? 'GASSED' : `${hud.heroStamina}/${hud.heroMaxStamina}`}
              </span>
              <span className="flex shrink-0 items-center gap-0.5 font-mono-num text-[#F59E0B]" aria-label={`${hud.heroStars} star charges`}>
                {[0, 1, 2].map((i) => (
                  <Sparkles
                    key={i}
                    className={`h-2.5 w-2.5 ${i < hud.heroStars ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-white/25'}`}
                  />
                ))}
              </span>
            </div>
          </div>

          {/* Round Clock & Live Judge Score */}
          <div className="flex shrink-0 flex-col items-center border-x border-white/15 px-3 text-center">
            <span className="text-[10px] font-bold text-[#F59E0B]">R{hud.round}</span>
            <span className="font-mono-num text-xl font-bold leading-none text-white sm:text-2xl">
              {formatTimer(hud.roundTimeLeft)}
            </span>
            <span className="mt-0.5 font-mono-num text-[9px] font-bold text-white/75">
              J {hud.judgeHeroScore ?? 10}–{hud.judgeBossScore ?? 10}
            </span>
          </div>

          {/* Boss HP, Stamina & State */}
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2 text-[11px] font-bold">
              <span
                className={`font-mono-num ${
                  hud.bossHp >= 1 && hud.bossHp <= 3
                    ? 'animate-pulse text-[#FDE047]'
                    : 'text-[#DC2626]'
                }`}
              >
                {hud.bossHp}/{hud.bossMaxHp}
                {hud.bossHp >= 1 && hud.bossHp <= 3 ? ' ULTRA' : ''}
              </span>
              <span className="truncate text-white">{opponent.name}</span>
            </div>
            <div
              className={`mt-1 h-2.5 w-full overflow-hidden border bg-[#1F2430] ${
                hud.bossHp >= 1 && hud.bossHp <= 3
                  ? 'border-[#FDE047] ring-1 ring-[#A855F7]/70'
                  : 'border-white/30'
              }`}
            >
              <div
                className={`ml-auto h-full transition-all duration-100 ${
                  hud.bossHp >= 1 && hud.bossHp <= 3
                    ? 'animate-pulse bg-gradient-to-r from-[#7C3AED] via-[#C026D3] to-[#FDE047]'
                    : bossPct <= 25
                      ? 'animate-pulse bg-[#F59E0B]'
                      : 'bg-[#DC2626]'
                }`}
                style={{width: `${bossPct}%`}}
              />
            </div>
            {/* Opponent Visible Stamina Meter (drained by body shots!) */}
            <div className="mt-1 flex items-center gap-2">
              <span className="shrink-0 font-mono-num text-[9px] text-white/70">KD {hud.bossKnockdowns}/3</span>
              <span
                className={`shrink-0 font-mono-num text-[9px] font-bold ${
                  hud.bossFatigued
                    ? 'text-[#FCA5A5]'
                    : hud.bossStateLabel === 'STUNNED' || hud.bossStateLabel === 'OPEN!'
                      ? 'text-[#F59E0B]'
                      : hud.bossStateLabel === 'INCOMING'
                        ? 'text-[#EF4444]'
                        : 'text-[#C4B5FD]'
                }`}
              >
                {hud.bossFatigued ? 'GASSED' : hud.bossStateLabel}
              </span>
              <div className="h-2 flex-1 overflow-hidden border border-white/25 bg-[#1A202C]">
                <div
                  className={`ml-auto h-full transition-all duration-100 ${
                    hud.bossFatigued
                      ? 'animate-pulse bg-[#EF4444]'
                      : bossStaPct < 40
                        ? 'bg-[#F59E0B]'
                        : 'bg-[#A855F7]'
                  }`}
                  style={{width: `${bossStaPct}%`}}
                />
              </div>
            </div>
          </div>

          {/* Combos, Mute & Pause */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={toggleComboSheet}
              aria-label="Show combo list"
              className={`touch-btn flex h-9 w-9 items-center justify-center border text-white transition-colors ${
                showComboSheet
                  ? 'border-[#F59E0B] bg-[#F59E0B] text-[#10131A]'
                  : 'border-white/25 bg-[#1C212D] hover:bg-[#2A3142]'
              }`}
            >
              <ListChecks className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="touch-btn flex h-9 w-9 items-center justify-center border border-white/25 bg-[#1C212D] text-white hover:bg-[#2A3142]"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={togglePause}
              aria-label={paused ? 'Resume fight' : 'Pause fight'}
              className="touch-btn flex h-9 w-9 items-center justify-center border border-white/25 bg-[#1C212D] text-white hover:bg-[#2A3142]"
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Live Corner Coach Strip */}
      <CoachCard
        compact
        {...getLiveFightCoachTip({
          heroHpPct: heroPct,
          heroStaminaPct: staPct,
          heroFatigued: hud.heroFatigued,
          heroStars: hud.heroStars,
          bossHpPct: bossPct,
          bossFatigued: hud.bossFatigued,
          bossStateLabel: hud.bossStateLabel,
          bossKnockdowns: hud.bossKnockdowns,
          comboCount: hud.comboCount,
          round: hud.round,
          judgeHeroScore: hud.judgeHeroScore ?? 10,
          judgeBossScore: hud.judgeBossScore ?? 10,
          ultraKoReady: hud.ultraKoReady,
          ultraKoActive: hud.ultraKoActive,
          finishHimActive: hud.finishHimActive,
          groundPoundActive: hud.groundPoundActive,
          replayActive: hud.replayActive,
          knockdownTarget: hud.knockdownTarget,
        })}
      />

      {/* Main Ring Canvas + Direct Hold-to-Charge & Swipe Gesture Surface */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        className="relative min-h-0 flex-1 touch-none overflow-hidden bg-[#10131A]"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />

        {/* Skip Replay button during 3-angle slow-mo KO replay */}
        {hud.replayActive && (
          <button
            type="button"
            onPointerDown={(ev) => {
              ev.stopPropagation();
              const e = engineRef.current;
              if (e.replayActive && !e.ended) {
                e.replayActive = false;
                finishBout(e, true, e.pendingWinMethod);
              }
            }}
            className="touch-btn absolute right-3 top-3 z-20 flex min-h-[40px] items-center gap-1.5 border-2 border-[#FDE047] bg-[#0C080C]/90 px-3.5 text-xs font-black tracking-wide text-[#FDE047] hover:bg-[#DC2626] hover:text-white"
          >
            Skip Replay
          </button>
        )}

        {/* Ultra-compact inline combo strip (keeps ring clear!) */}
        {hud.comboCount > 0 && !hud.replayActive && (
          <div className="pointer-events-none absolute left-2.5 top-2 sm:left-4 sm:top-2.5">
            <div className="flex items-center gap-2 bg-[#0C0E14]/75 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-[2px]">
              <span className="font-mono-num text-[#F59E0B]">{hud.comboCount} HIT</span>
              <span className="text-white/35">·</span>
              <span className="font-mono-num text-[#EF4444]">{hud.comboMultiplier.toFixed(2)}×</span>
              {hud.koUpperReady ? (
                <>
                  <span className="text-white/35">·</span>
                  <span className="text-[#FDE047]">KO!</span>
                </>
              ) : (
                hud.comboNextHint && (
                  <>
                    <span className="text-white/35">·</span>
                    <span className="text-white/80">→ {hud.comboNextHint.label}</span>
                  </>
                )
              )}
            </div>
            <div className="h-[2px] w-full bg-white/15">
              <div
                className="h-full bg-[#F59E0B] transition-all duration-75"
                style={{width: `${hud.comboWindowRatio * 100}%`}}
              />
            </div>
          </div>
        )}

        {/* Transient Round Banner */}
        {hud.roundBanner && !paused && (
          <div className="pointer-events-none absolute inset-x-0 top-6 flex justify-center px-4">
            <div className="border-2 border-[#10131A] bg-[#F59E0B] px-5 py-1.5 font-display text-3xl font-black tracking-tight text-[#10131A] manga-shadow-sm">
              {hud.roundBanner}
            </div>
          </div>
        )}

        {/* Get Up Tap Progress Bar */}
        {hud.knockdownTarget === 'hero' && (
          <div className="pointer-events-none absolute inset-x-0 bottom-8 flex justify-center px-6">
            <div className="w-full max-w-xs border-2 border-white bg-[#10131A]/90 p-3 text-center">
              <p className="font-display text-2xl font-black text-[#F59E0B]">
                TAP ANY BUTTON TO RISE ({hud.getupTaps}/{hud.getupNeeded})
              </p>
              <div className="mt-2 h-3 w-full bg-white/20">
                <div
                  className="h-full bg-[#F59E0B] transition-all"
                  style={{width: `${Math.min(100, (hud.getupTaps / Math.max(1, hud.getupNeeded)) * 100)}%`}}
                />
              </div>
            </div>
          </div>
        )}

        {/* Subtle desktop key hint */}
        <p className="pointer-events-none absolute bottom-2 right-3 hidden text-[11px] font-medium text-white/60 lg:block">
          Hold any punch to Charge · A/D/S Slip/Duck · W/Shift Guard · U/I or Q/E Head · J/K or Z/X Body · Space Star · Tab Controls
        </p>

        {/* Combos & Modern Controls Reference Sheet Overlay */}
        {showComboSheet && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
            <div className="max-h-[90%] w-full max-w-lg overflow-y-auto border-2 border-[#F59E0B] bg-[#14171F] p-5 text-white manga-shadow">
              <div className="flex items-start justify-between gap-4 border-b border-white/15 pb-3">
                <div>
                  <h2 className="font-display text-4xl font-black leading-none text-[#F59E0B]">
                    {sheetTab === 'combos' ? 'Combo List' : 'Fight Controls'}
                  </h2>
                  <p className="mt-1 text-xs text-white/75">
                    {sheetTab === 'combos'
                      ? '3-hit combos charge +1 Star. Hold any strike to charge a Guard-Crushing Haymaker!'
                      : 'Tap for rapid snaps · Hold to charge power (drains stamina) · Slip or Guard to cancel anytime.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleComboSheet}
                  aria-label="Close reference sheet"
                  className="touch-btn flex h-9 w-9 shrink-0 items-center justify-center border border-white/30 bg-[#1C212D] text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Clean Segmented Tab Switcher */}
              <div className="mt-3 grid grid-cols-2 gap-1 bg-[#0C0E14] p-1 border border-white/15">
                <button
                  type="button"
                  onClick={() => setSheetTab('combos')}
                  className={`min-h-[36px] text-xs font-bold transition-colors ${
                    sheetTab === 'combos'
                      ? 'bg-[#F59E0B] text-[#10131A]'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  Signature Combos
                </button>
                <button
                  type="button"
                  onClick={() => setSheetTab('controls')}
                  className={`min-h-[36px] text-xs font-bold transition-colors ${
                    sheetTab === 'controls'
                      ? 'bg-[#F59E0B] text-[#10131A]'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  Controls &amp; Charge Blows
                </button>
              </div>

              {sheetTab === 'combos' ? (
                <>
                  <p className="mt-4 text-xs font-bold text-[#F59E0B]">
                    Slip &amp; Strike Combos
                  </p>
                  <div className="mt-1 divide-y divide-white/10">
                    {SLIP_COMBOS.map((combo) => (
                      <div key={combo.id} className="flex items-center justify-between gap-3 py-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white">
                            {combo.name}
                            <span className="ml-2 text-xs font-normal text-white/60">
                              {combo.difficulty}
                            </span>
                          </p>
                          <p className="mt-0.5 text-xs font-semibold text-[#38BDF8]">
                            {formatComboSequence(combo.sequence)}
                          </p>
                        </div>
                        <div className="shrink-0 text-right font-mono-num">
                          <p className="text-sm font-bold text-[#DC2626]">
                            {combo.multiplier.toFixed(2)}×
                          </p>
                          {combo.isKoFinisher ? (
                            <p className="text-[10px] font-bold text-[#FDE047]">KO Power</p>
                          ) : (
                            combo.bonusStars > 0 && (
                              <p className="text-[10px] font-bold text-[#F59E0B]">+{combo.bonusStars} Star</p>
                            )
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-4 text-xs font-bold text-[#F59E0B]">
                    KO Finishers &amp; Striking Combos
                  </p>
                  <div className="mt-1 divide-y divide-white/10">
                    {SIGNATURE_COMBOS.map((combo) => (
                      <div key={combo.id} className="flex items-center justify-between gap-3 py-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white">
                            {combo.name}
                            <span className="ml-2 text-xs font-normal text-white/60">
                              {combo.difficulty}
                            </span>
                          </p>
                          <p className="mt-0.5 text-xs font-semibold text-[#F59E0B]">
                            {formatComboSequence(combo.sequence)}
                          </p>
                        </div>
                        <div className="shrink-0 text-right font-mono-num">
                          <p className="text-sm font-bold text-[#DC2626]">
                            {combo.multiplier.toFixed(2)}×
                          </p>
                          {combo.isKoFinisher ? (
                            <p className="text-[10px] font-bold text-[#FDE047]">KO Power</p>
                          ) : (
                            combo.bonusStars > 0 && (
                              <p className="text-[10px] font-bold text-[#F59E0B]">+{combo.bonusStars} Star</p>
                            )
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="mt-4 space-y-4">
                  <div className="border border-[#F59E0B]/40 bg-[#0C0E14] p-3 text-xs leading-relaxed text-white/85">
                    <p className="font-bold text-[#FDE047]">Hold-to-Charge Power Blows</p>
                    <p className="mt-1">
                      Hold any strike button or key to coil back for <strong className="text-white">Power Blow (1.2×–1.7×)</strong> or <strong className="text-[#FDE047]">MAX Haymaker (up to 2.25× + instant Guard Crush)</strong>. Charging continuously drains stamina—press Slip, Duck, or Guard at any moment to cancel safely!
                    </p>
                  </div>
                  {CONTROL_GUIDE_GROUPS.map((group) => (
                    <div key={group.title}>
                      <p className="text-xs font-bold text-[#F59E0B]">{group.title}</p>
                      <div className="mt-1 divide-y divide-white/10">
                        {group.items.map((item) => (
                          <div key={item.action} className="flex items-center justify-between gap-3 py-1.5 text-xs">
                            <span className="text-white/80">{item.action}</span>
                            <span className="shrink-0 font-mono-num font-bold text-white">{item.keys}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={toggleComboSheet}
                className="touch-btn mt-4 min-h-[44px] w-full border-2 border-[#10131A] bg-[#DC2626] text-sm font-bold text-white"
              >
                Resume Fight
              </button>
            </div>
          </div>
        )}

        {/* Pause Overlay */}
        {paused && !showComboSheet && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
            <div className="w-full max-w-xs border-2 border-[#F59E0B] bg-[#14171F] p-6 text-center text-white manga-shadow">
              <h2 className="font-display text-5xl font-black tracking-tight">PAUSED</h2>
              <p className="mt-2 text-xs text-white/75">
                Hold any punch to <strong className="text-[#FDE047]">Charge</strong> for up to 2.25× damage &amp; Guard Crush, or chain <strong className="text-[#F59E0B]">Jab → Jab → Cross → L Hook</strong>!
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={togglePause}
                  className="touch-btn inline-flex min-h-[46px] items-center justify-center gap-2 border-2 border-[#10131A] bg-[#DC2626] px-4 text-sm font-bold text-white"
                >
                  <Play className="h-4 w-4" />
                  Resume Fight
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSheetTab('combos');
                      setShowComboSheet(true);
                    }}
                    className="touch-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 border-2 border-[#F59E0B] bg-[#1F2430] px-2 text-xs font-bold text-[#F59E0B]"
                  >
                    <ListChecks className="h-4 w-4 shrink-0" />
                    Combos
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSheetTab('controls');
                      setShowComboSheet(true);
                    }}
                    className="touch-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 border-2 border-[#38BDF8] bg-[#1F2430] px-2 text-xs font-bold text-[#38BDF8]"
                  >
                    <Shield className="h-4 w-4 shrink-0" />
                    Controls
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onExit}
                  className="touch-btn inline-flex min-h-[44px] items-center justify-center gap-2 border-2 border-white/25 bg-[#232836] px-4 text-sm font-bold text-white"
                >
                  <X className="h-4 w-4" />
                  Leave Ring
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Ergonomic Android Thumb-Zone Control Deck */}
      <div className="pb-safe shrink-0 border-t-2 border-white/15 bg-[#0C0E14] px-3 pt-2.5 sm:px-5">
        <div className="mx-auto grid max-w-5xl grid-cols-2 items-end gap-3 sm:gap-6">
          {/* Left Thumb: Dodge / Duck / Guard */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onPointerDown={() => dispatchAction('DODGE_L')}
              aria-label="Dodge Left"
              className="touch-btn flex min-h-[54px] flex-col items-center justify-center gap-0.5 border-2 border-white/25 bg-[#1B2130] text-xs font-bold text-white active:scale-95 active:bg-[#F59E0B] active:text-[#10131A]"
            >
              <ArrowLeft className="h-5 w-5" />
              <span className="text-[10px]">
                Left <span className="hidden font-mono-num text-white/50 lg:inline">(A)</span>
              </span>
            </button>
            <button
              type="button"
              onPointerDown={() => dispatchAction('DUCK')}
              aria-label="Duck"
              className="touch-btn flex min-h-[54px] flex-col items-center justify-center gap-0.5 border-2 border-white/25 bg-[#1B2130] text-xs font-bold text-white active:scale-95 active:bg-[#F59E0B] active:text-[#10131A]"
            >
              <ArrowDown className="h-5 w-5" />
              <span className="text-[10px]">
                Duck <span className="hidden font-mono-num text-white/50 lg:inline">(S)</span>
              </span>
            </button>
            <button
              type="button"
              onPointerDown={() => dispatchAction('DODGE_R')}
              aria-label="Dodge Right"
              className="touch-btn flex min-h-[54px] flex-col items-center justify-center gap-0.5 border-2 border-white/25 bg-[#1B2130] text-xs font-bold text-white active:scale-95 active:bg-[#F59E0B] active:text-[#10131A]"
            >
              <ArrowRight className="h-5 w-5" />
              <span className="text-[10px]">
                Right <span className="hidden font-mono-num text-white/50 lg:inline">(D)</span>
              </span>
            </button>
            <button
              type="button"
              onPointerDown={(ev) => {
                ev.currentTarget.setPointerCapture(ev.pointerId);
                dispatchAction('GUARD_START');
              }}
              onPointerUp={() => dispatchAction('GUARD_END')}
              onPointerCancel={() => dispatchAction('GUARD_END')}
              className="touch-btn col-span-3 flex min-h-[46px] items-center justify-center gap-2 border-2 border-white/25 bg-[#161B26] text-xs font-bold text-white/90 active:bg-[#334155]"
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
              <span>Hold Guard · Tap Parry</span>
              <span className="hidden font-mono-num text-[10px] text-white/50 lg:inline">(W / Shift)</span>
            </button>
          </div>

          {/* Right Thumb: Tap = Fast Snap · Hold = Charge Power Blow! */}
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                {action: 'PUNCH_HL' as PunchAction, moveKey: 'HL', name: 'Jab', sub: 'Head L', keys: 'Q·U', isHead: true},
                {action: 'PUNCH_HR' as PunchAction, moveKey: 'HR', name: 'Cross', sub: 'Head R', keys: 'E·I', isHead: true},
                {action: 'PUNCH_BL' as PunchAction, moveKey: 'BL', name: 'L Hook', sub: 'Body L', keys: 'Z·J', isHead: false},
                {action: 'PUNCH_BR' as PunchAction, moveKey: 'BR', name: 'R Hook', sub: 'Body R', keys: 'X·K', isHead: false},
              ] as const
            ).map((btn) => {
              const isCharging = hud.heroChargeAction === btn.action;
              const cRatio = isCharging ? hud.heroChargeRatio ?? 0 : 0;
              const isMaxTier = cRatio >= CHARGE_TIER2_THRESHOLD;
              return (
                <button
                  key={btn.action}
                  type="button"
                  onPointerDown={(ev) => {
                    ev.currentTarget.setPointerCapture(ev.pointerId);
                    startPunchHold(btn.action);
                  }}
                  onPointerUp={() => releasePunchHold(btn.action)}
                  onPointerCancel={() => cancelCharge(engineRef.current)}
                  className={`touch-btn relative flex ${
                    btn.isHead ? 'min-h-[50px]' : 'min-h-[48px]'
                  } flex-col items-center justify-center overflow-hidden border-2 px-2 text-white transition-transform ${
                    isCharging
                      ? isMaxTier
                        ? 'scale-[0.97] border-[#FDE047] bg-[#7F1D1D] ring-2 ring-[#FDE047]'
                        : 'scale-[0.97] border-[#F59E0B] bg-[#991B1B] ring-2 ring-[#F59E0B]'
                      : nextKey === btn.moveKey
                        ? btn.isHead
                          ? 'border-[#F59E0B] bg-[#DC2626] ring-2 ring-[#F59E0B]/70'
                          : 'border-[#F59E0B] bg-[#3B1D28] ring-2 ring-[#F59E0B]/70'
                        : btn.isHead
                          ? 'border-[#10131A] bg-[#DC2626]'
                          : 'border-white/25 bg-[#2A1D24]'
                  }`}
                >
                  {/* Live Hold-to-Charge fill gauge inside button */}
                  {isCharging && cRatio > 0.01 && (
                    <div
                      className={`pointer-events-none absolute inset-x-0 bottom-0 transition-none ${
                        isMaxTier
                          ? 'bg-gradient-to-t from-[#EF4444]/85 via-[#F59E0B]/80 to-[#FDE047]/80'
                          : 'bg-[#F59E0B]/55'
                      }`}
                      style={{height: `${Math.round(cRatio * 100)}%`}}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5 text-xs font-black leading-none">
                    <span>
                      {isCharging && cRatio >= 0.08
                        ? isMaxTier
                          ? cRatio >= 0.92
                            ? 'MAX!!'
                            : 'CRUSH!'
                          : 'CHARGING'
                        : btn.name}
                    </span>
                    <span className="hidden font-mono-num text-[9px] font-semibold text-white/65 lg:inline">
                      {btn.keys}
                    </span>
                  </span>
                  <span className="relative z-10 mt-0.5 text-[9px] font-medium text-white/80">
                    {isCharging && cRatio >= 0.08 ? 'Release · -STA' : `${btn.sub} · Hold`}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onPointerDown={() => dispatchAction('STAR_UPPER')}
              disabled={hud.heroStars <= 0 && !hud.groundPoundActive}
              className={`touch-btn col-span-2 flex min-h-[44px] items-center justify-center gap-2 border-2 px-3 text-xs font-black transition-all ${
                hud.ultraKoReady
                  ? 'animate-star-pulse border-[#FDE047] bg-gradient-to-r from-[#4C1D95] via-[#7C3AED] to-[#DC2626] text-[#FDE047] ring-2 ring-[#FDE047]'
                  : hud.groundPoundActive || hud.finishHimActive
                    ? 'animate-star-pulse border-[#FDE047] bg-[#DC2626] text-[#FDE047] ring-2 ring-[#DC2626]'
                    : hud.heroStars > 0
                      ? hud.koUpperReady || nextKey === 'STAR'
                        ? 'animate-star-pulse border-white bg-[#F59E0B] text-[#10131A] ring-2 ring-[#F59E0B]'
                        : 'animate-star-pulse border-[#10131A] bg-[#F59E0B] text-[#10131A]'
                      : 'border-[#10131A] bg-[#181C26] text-white/35'
              }`}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>
                {hud.groundPoundActive
                  ? 'POWER SLAM!'
                  : hud.ultraKoReady
                    ? `ULTRA K.O.!! SUPER PUNCH (${hud.heroStars})`
                    : hud.finishHimActive
                      ? 'FINISH HIM! (BRUTAL K.O.)'
                      : hud.heroStars > 0
                        ? hud.koUpperReady
                          ? `KO Uppercut (${hud.heroStars})`
                          : `Star Uppercut (${hud.heroStars})`
                        : 'Star Uppercut (0/3)'}
              </span>
              <span className="hidden font-mono-num text-[10px] opacity-65 lg:inline">(Space)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
