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
import {
  COMBO_WINDOW_SEC,
  MAX_HISTORY_LEN,
  MOVE_SHORT_LABEL,
  SIGNATURE_COMBOS,
  SLIP_BUFF_SEC,
  SLIP_COMBOS,
  formatComboSequence,
  getChainMultiplier,
  getNextComboHint,
  matchCompletedCombo,
  matchSlipCombo,
  type FlowMove,
  type PunchMove,
  type SlipMove,
} from '../game/combos';
import {getDifficultyConfig} from '../game/difficulty';
import {
  drawCombatFrame,
  drawGroundAndPoundFrame,
  drawKoReplayFrame,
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

  bossHp: number;
  bossMaxHp: number;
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
  lastHeroMove: PunchMove | null;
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
  bufferTimer: number;

  speedLineIntensity: number;
  speedLineColor: string;
  flashAlpha: number;
  flashColor: string;
  shakeMag: number;
  starCutIn: number;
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
  const heroMaxHp = 85 + boxer.stats.chin * 12;
  const heroMaxStamina = 12 + boxer.stats.stamina * 2;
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

    bossHp: scaledBossMaxHp,
    bossMaxHp: scaledBossMaxHp,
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
    lastHeroMove: null,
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
    bufferTimer: 0,

    speedLineIntensity: 0,
    speedLineColor: '#F59E0B',
    flashAlpha: 0,
    flashColor: '#FFFFFF',
    shakeMag: 0,
    starCutIn: 0,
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
  const touchStartRef = useRef<{x: number; y: number; t: number} | null>(null);
  const sizeRef = useRef({w: 500, h: 520});

  const [paused, setPaused] = useState(false);
  const [showComboSheet, setShowComboSheet] = useState(false);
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

  const escapeFromGroundAndPound = useCallback(
    (e: EngineState) => {
      e.groundPoundActive = false;
      e.gpEscapeProgress = 0;
      e.gpStrikeT = 0;
      e.gpHits = 0;
      e.gpFinisherDone = false;
      e.gpFinisherTimer = 0;
      e.bossPose = 'GETUP';
      e.bossPoseTimer = 0;
      e.bossPoseDur = 0.72;
      e.bossHp = Math.round(e.bossMaxHp * Math.min(0.5, 0.32 + diff.hpMul * 0.055));
      e.bossInStunChain = false;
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
      const score =
        (victory ? 5000 : 800) +
        timeBonus +
        e.countersLanded * 350 +
        e.bossKnockdowns * 600 +
        e.starsUsed * 250 +
        e.combosCompleted * 420 +
        e.maxCombo * 120 -
        e.heroKnockdowns * 400;

      let grade: FightResult['grade'] = 'C';
      if (victory) {
        if (e.heroKnockdowns === 0 && e.totalElapsedMs < 65000) grade = 'S';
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

  const dispatchAction = useCallback(
    (action: CombatAction) => {
      const e = engineRef.current;
      if (e.paused || e.ended) return;

      // Tap recovery mini-game while hero is knocked down
      if (e.knockdownTarget === 'hero') {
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
            e.roundBanner = 'BACK UP — FIGHT!';
            e.roundBannerTimer = 1.0;
            e.bossNextAttackTimer = 0.9;
            spawnCallout(e, 'RISE!', 0.5, 0.6, '#10131A', '#F59E0B', 1.15);
            soundEngine.starGain();
          }
        }
        return;
      }

      // Allow tapping a button after brief lock to skip the slow-mo replay
      if (e.replayActive) {
        if (action !== 'GUARD_END' && e.replayTimer >= 0.55) {
          e.replayActive = false;
          finishBout(e, true, 'KO');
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

      // Seamless slip-to-strike cancel & punch-to-uppercut KO cancel!
      const canSlipCancel = inSlipPose && isPunchAction && e.heroPoseTimer >= e.heroPoseDur * 0.28;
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
        canUppercutCancel;

      if (!canActNow) {
        if (e.heroPoseTimer >= e.heroPoseDur * 0.32) {
          e.bufferedAction = action;
          e.bufferTimer = 0.22;
        }
        return;
      }

      const dodgeDur = Math.max(0.27, 0.42 - boxer.stats.speed * 0.012);
      const isJab = action === 'PUNCH_HL';
      const isCross = action === 'PUNCH_HR';
      const basePunch = Math.max(0.14, 0.26 - boxer.stats.speed * 0.01);
      const punchDur =
        (isJab ? basePunch * 0.86 : isCross ? basePunch * 0.94 : basePunch * 1.04) *
        (canSlipCancel || e.slipWindowTimer > 0 ? 0.9 : 1);

      if (action === 'DODGE_L' || action === 'DODGE_R' || action === 'DUCK') {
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
        e.heroStamina = Math.max(0, e.heroStamina - 0.5);
        e.heroPose = 'STAR_UPPER';
        e.heroPoseTimer = 0;
        e.heroPoseDur = 0.42;
        e.heroImpactApplied = false;
        e.starCutIn = 0.52;
        e.speedLineIntensity = 1;
        e.speedLineColor = boxer.auraColor;
        soundEngine.swoosh();
        spawnSmear(e, 'right', true, boxer.auraColor, 10);
        return;
      }

      // Realistic punch stamina expenditure (light jabs cheap, heavy hooks/crosses cost more)
      const swingCost = isJab ? 0.55 : isCross ? 0.85 : 1.05;
      e.heroStamina = Math.max(0, e.heroStamina - swingCost);
      if (e.heroStamina <= 0) e.heroFatigued = true;

      e.heroPose = action;
      e.heroPoseTimer = 0;
      e.heroPoseDur = punchDur;
      e.heroImpactApplied = false;
      soundEngine.swoosh();
      const isLeft = action === 'PUNCH_HL' || action === 'PUNCH_BL';
      const isHead = action === 'PUNCH_HL' || action === 'PUNCH_HR';
      spawnSmear(
        e,
        isLeft ? 'left' : 'right',
        isHead,
        e.heroSlipLean ? '#F59E0B' : boxer.auraColor,
        Math.min(10, e.comboCount * 2 + (e.heroSlipLean ? 4 : 0)),
      );
    },
    [boxer.auraColor, boxer.stats.speed, reducedMotion, spawnCallout, spawnSmear, triggerGroundPoundHit],
  );

  useEffect(() => {
    engineRef.current.ended = false;
    soundEngine.bell(1);
    return () => {
      engineRef.current.ended = true;
    };
  }, []);

  const setPausedState = useCallback((nextPaused: boolean) => {
    engineRef.current.paused = nextPaused;
    setPaused(nextPaused);
  }, []);

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.repeat) return;
      const k = ev.key.toLowerCase();
      if (k === 'p' || k === 'escape') {
        ev.preventDefault();
        if (showComboSheet) {
          setShowComboSheet(false);
          setPausedState(false);
        } else {
          setPausedState(!engineRef.current.paused);
        }
        return;
      }
      if (k === 'c') {
        ev.preventDefault();
        setShowComboSheet((prev) => {
          const next = !prev;
          setPausedState(next);
          return next;
        });
        return;
      }
      if (k === 'arrowleft' || k === 'a') dispatchAction('DODGE_L');
      else if (k === 'arrowright' || k === 'd') dispatchAction('DODGE_R');
      else if (k === 'arrowdown' || k === 's') dispatchAction('DUCK');
      else if (k === 'arrowup' || k === 'w') dispatchAction('GUARD_START');
      else if (k === 'q' || k === 'u') dispatchAction('PUNCH_HL');
      else if (k === 'e' || k === 'i') dispatchAction('PUNCH_HR');
      else if (k === 'z' || k === 'j') dispatchAction('PUNCH_BL');
      else if (k === 'x' || k === 'k') dispatchAction('PUNCH_BR');
      else if (k === ' ' || k === 'enter') {
        ev.preventDefault();
        dispatchAction('STAR_UPPER');
      }
    };
    const onKeyUp = (ev: KeyboardEvent) => {
      const k = ev.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') dispatchAction('GUARD_END');
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [dispatchAction, setPausedState, showComboSheet]);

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

      if (!e.paused && !e.ended) {
        e.time += rawDt;

        e.speedLineIntensity = Math.max(0, e.speedLineIntensity - rawDt * 2.2);
        e.flashAlpha = Math.max(0, e.flashAlpha - rawDt * 4.5);
        e.shakeMag = Math.max(0, e.shakeMag - rawDt * 38);
        e.starCutIn = Math.max(0, e.starCutIn - rawDt * 1.45);
        e.impactInvert = Math.max(0, e.impactInvert - rawDt * 3.8);

        // Smoothly drive the crimson "FINISH HIM!" arena eclipse & KO zoom
        const targetEclipse = e.finishHimActive || e.brutalKoActive ? 1 : 0;
        e.finishHimIntensity += (targetEclipse - e.finishHimIntensity) * Math.min(1, rawDt * 5.2);
        if (!e.brutalKoActive) {
          e.koZoom = Math.max(0, e.koZoom - rawDt * 2.5);
        }

        const particleDt = e.brutalKoActive ? rawDt * 0.48 : rawDt;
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

          // "FINISH HIM!" timeout: if you DON'T punch, the villain recovers and fights back!
          if (e.finishHimActive) {
            e.finishHimTimer -= dt;
            if (e.finishHimTimer <= 0) {
              e.finishHimActive = false;
              e.bossPose = 'GETUP';
              e.bossPoseTimer = 0;
              e.bossPoseDur = 0.72;
              e.bossHp = Math.round(e.bossMaxHp * Math.min(0.5, 0.32 + diff.hpMul * 0.055));
              e.bossInStunChain = false;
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
              finishBout(e, true, 'KO');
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
              finishBout(e, true, 'KO');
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
            !e.groundPoundActive &&
            !e.replayActive
          ) {
            e.totalElapsedMs += dt * 1000;
            e.roundTimeLeft = Math.max(0, e.roundTimeLeft - dt);
            // Holding tight shell guard dramatically slows stamina recovery (realistic breathing!)
            const regenRate = e.heroPose === 'GUARD' ? 0.08 : e.heroPose === 'IDLE' ? 0.72 : 0.35;
            e.heroStamina = Math.min(e.heroMaxStamina, e.heroStamina + dt * regenRate);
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

          if (e.knockdownTarget) {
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
                if (e.knockdownCount >= 10) {
                  finishBout(e, true, 'KO');
                } else if (e.knockdownCount >= e.bossRiseAt && e.bossRoundKnockdowns < 3) {
                  e.knockdownTarget = null;
                  e.bossPose = 'GETUP';
                  e.bossPoseTimer = 0;
                  e.bossPoseDur = 0.7;
                  e.bossHp = Math.round(e.bossMaxHp * Math.max(0.28, 0.62 - e.bossKnockdowns * 0.14));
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
          } else {
            // HERO POSE UPDATE
            if (e.heroPose !== 'IDLE' && e.heroPose !== 'FATIGUED' && e.heroPose !== 'GUARD') {
              e.heroPoseTimer += dt;

              const move = actionToMove(e.heroPose);
              if (move && !e.heroImpactApplied && e.heroPoseTimer >= e.heroPoseDur * 0.44) {
                e.heroImpactApplied = true;
                const isStar = move === 'STAR';
                const isHead = move === 'HL' || move === 'HR' || isStar;
                const hitSide: 'left' | 'right' = move === 'HL' || move === 'BL' ? 'left' : 'right';

                const powerMul = 0.85 + boxer.stats.power * 0.095;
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
                  // Timed sweet-spot execution: must strike when the shrinking ring hits gold!
                  const elapsed = Math.max(0, e.finishHimDuration - e.finishHimTimer);
                  const phase = (elapsed * e.finishHimPulseFreq) % 1;
                  const sweetStart = isStar ? 0.48 : 0.6;
                  const sweetEnd = isStar ? 0.96 : 0.9;
                  const hitSweetSpot = phase >= sweetStart && phase <= sweetEnd;

                  if (hitSweetSpot) {
                    if (isStar) e.starsUsed += 1;
                    recordPunch(e, {
                      phase: 'standing',
                      move,
                      zone: isHead ? 'head' : 'body',
                      side: isStar ? 'center' : hitSide,
                      damage: isStar ? 42 : 24,
                      comboStep: Math.max(1, e.comboCount + 1),
                      isCounter: false,
                      isFinisher: false,
                      headSnapX: hitSide === 'left' ? 1 : -1,
                      headSnapY: 0.45,
                      hitsAtTime: 0,
                    });
                    enterGroundAndPound(e);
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
                  const starsSpent = e.heroStars;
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
                  e.speedLineColor = isComboKo ? '#F59E0B' : boxer.auraColor;
                  soundEngine.starUppercut();
                  spawnBurst(e, 0.5, 0.34, isComboKo ? 28 : 20, boxer.auraColor, 'star');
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
                } else if (bossCounterWindow) {
                  const completed = registerComboHit(e, move);
                  const comboMul = e.comboMultiplier;
                  const bodyMul = !isHead ? style.bodyVulnMul : 1;
                  const dmg = Math.round(19 * powerMul * comboMul * bodyMul);
                  e.bossHp = Math.max(0, e.bossHp - dmg);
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
                    isFinisher: false,
                    headSnapX: hitSide === 'left' ? 1 : -1,
                    headSnapY: 0.35,
                    hitsAtTime: 0,
                  });
                  e.bossPose = 'STUNNED';
                  e.bossPoseTimer = 0;
                  e.bossPoseDur = 2.25 + style.stunExtendBonus + (completed?.stunExtendSec ?? 0);
                  e.bossStunHitsLeft = Math.max(5, opponent.counterHitsAllowed + 2);
                  e.bossInStunChain = true;
                  e.bossActivePattern = null;
                  e.bossHitSide = hitSide;
                  e.bossHitZone = isHead ? 'head' : 'body';
                  e.heroStars = Math.min(3, e.heroStars + 1);
                  e.countersLanded += 1;
                  e.hitStop = completed ? 0.11 : 0.09;
                  e.shakeMag = reducedMotion ? 0 : 14;
                  e.flashAlpha = reducedMotion ? 0.08 : 0.32;
                  e.flashColor = '#FEF08A';
                  e.speedLineIntensity = 0.94;
                  e.speedLineColor = completed?.accentColor ?? '#F59E0B';
                  soundEngine.starGain();
                  soundEngine.punchHit(true);
                  spawnBurst(e, 0.5, 0.38, 14, '#F59E0B', 'star');
                  spawnCallout(
                    e,
                    completed ? completed.callout : 'INTERCEPT!',
                    0.5,
                    0.28,
                    '#10131A',
                    '#F59E0B',
                    completed ? 1.28 : 1.18,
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

                  e.hitStop = completed ? (completed.sequence.length >= 4 ? 0.1 : 0.075) : 0.045;
                  e.shakeMag = reducedMotion ? 0 : completed ? 13 : 6 + Math.min(5, e.comboCount);
                  e.speedLineIntensity = completed ? 0.92 : Math.min(0.85, 0.45 + e.comboCount * 0.09);
                  e.speedLineColor = completed ? completed.accentColor : boxer.auraColor;
                  soundEngine.punchHit(Boolean(completed) || isHead);
                  spawnBurst(e, 0.5, isHead ? 0.34 : 0.5, completed ? 12 : 8, completed ? completed.accentColor : '#F4F1EA', 'drop');
                } else {
                  // Track repeated patterns so the boss actively adapts defense like a real boxer!
                  if (e.lastHeroMove === move) {
                    e.repeatMoveCount += 1;
                  } else {
                    e.lastHeroMove = move;
                    e.repeatMoveCount = 1;
                  }

                  const incomingZone: 'head' | 'body' = isHead ? 'head' : 'body';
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
                    // 2. Boss is actively blocking -> respect guarded zone, reward high/low mix-ups!
                    const isGuarded =
                      e.bossGuardZone === 'full' ||
                      (e.bossGuardZone === 'high' && incomingZone === 'head') ||
                      (e.bossGuardZone === 'low' && incomingZone === 'body');

                    if (isGuarded) {
                      e.heroStamina = Math.max(0, e.heroStamina - 1.2);
                      e.bossPoseTimer = Math.max(0, e.bossPoseTimer - 0.12);
                      e.bossNeutralHits = 0;
                      resetCombo(e);
                      if (e.heroStamina <= 0) e.heroFatigued = true;
                      soundEngine.blocked();
                      spawnBurst(e, 0.5, isHead ? 0.32 : 0.48, 6, '#CBD5E1', 'spark');
                      spawnCallout(e, 'BLOCK!', 0.5, 0.4, '#FFFFFF', '#334155', 0.88);
                    } else {
                      // Mix-up breaks around the boss's guard for full reward!
                      e.bossNeutralHits = 1;
                      const completed = registerComboHit(e, move);
                      const comboMul = e.comboMultiplier;
                      const baseDmg = move === 'HL' ? 9.5 : move === 'HR' ? 11 : 12;
                      const dmg = Math.round(baseDmg * powerMul * comboMul * 1.15);
                      e.bossHp = Math.max(0, e.bossHp - dmg);
                      e.bossPose = 'HIT';
                      e.bossPoseTimer = 0;
                      e.bossPoseDur = 0.24;
                      e.bossInStunChain = false;
                      e.bossStunHitsLeft = 0;
                      e.bossHitSide = hitSide;
                      e.bossHitZone = incomingZone;
                      soundEngine.punchHit(true);
                      spawnBurst(e, 0.5, isHead ? 0.34 : 0.5, 9, '#F59E0B', 'spark');
                      spawnCallout(
                        e,
                        completed ? completed.callout : 'OPENING!',
                        0.5,
                        0.36,
                        '#10131A',
                        '#F59E0B',
                        1.04,
                      );
                    }
                  } else {
                    // 3. Boss in IDLE -> smart adaptive block OR slip-dodge!
                    const spamBonus = e.repeatMoveCount >= 2 ? 0.2 : 0;
                    const streakDefense = e.bossNeutralHits >= 2 ? 0.22 : e.bossNeutralHits === 1 ? 0.08 : 0;
                    const dodgeChance = Math.min(
                      0.78,
                      (0.11 + opponent.difficulty * 0.044 + spamBonus + streakDefense * 0.65) *
                        diff.dodgeMul *
                        style.dodgeMul,
                    );
                    const blockChance = Math.min(
                      0.94 - Math.min(0.45, dodgeChance * 0.5),
                      (opponent.guardChance + spamBonus * 0.75 + streakDefense) *
                        diff.guardMul *
                        style.guardMul,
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
                      e.bossNextAttackTimer = Math.min(e.bossNextAttackTimer, 0.42);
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
                      e.bossPoseDur = 0.52 + opponent.difficulty * 0.05;
                      e.bossGuardZone =
                        opponent.difficulty >= 4 && Math.random() < 0.35 ? 'full' : incomingZone === 'head' ? 'high' : 'low';
                      e.bossNeutralHits = 0;
                      e.bossInStunChain = false;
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
                      // Clean neutral hit! Does NOT grant free stun-lock — boss can block or slip the next swing.
                      e.bossNeutralHits += 1;
                      const completed = registerComboHit(e, move);
                      const comboMul = e.comboMultiplier;
                      const chipBase = move === 'HL' ? 6.5 : move === 'HR' ? 7.5 : 8.5;
                      const bodyMul = !isHead ? style.bodyVulnMul : 1;
                      const chip = Math.round(chipBase * powerMul * comboMul * bodyMul);
                      e.bossHp = Math.max(0, e.bossHp - chip);
                      recordPunch(e, {
                        phase: 'standing',
                        move,
                        zone: incomingZone,
                        side: hitSide,
                        damage: chip,
                        comboStep: e.comboCount,
                        isCounter: false,
                        isFinisher: false,
                        headSnapX: hitSide === 'left' ? 0.7 : -0.7,
                        headSnapY: 0.22,
                        hitsAtTime: 0,
                      });
                      e.bossPose = 'HIT';
                      e.bossPoseTimer = 0;
                      e.bossPoseDur = completed ? 0.32 : 0.22;
                      e.bossInStunChain = false;
                      e.bossStunHitsLeft = 0;
                      e.bossHitSide = hitSide;
                      e.bossHitZone = incomingZone;
                      if (completed) {
                        soundEngine.comboFinisher(completed.sequence.length);
                        e.hitStop = 0.085;
                        e.shakeMag = reducedMotion ? 0 : 11;
                        e.speedLineIntensity = 0.82;
                        e.speedLineColor = completed.accentColor;
                        spawnBurst(e, 0.5, isHead ? 0.36 : 0.5, 11, completed.accentColor, 'star');
                        spawnCallout(e, completed.callout, 0.5, 0.34, '#10131A', completed.accentColor, 1.15);
                      } else {
                        soundEngine.punchHit(false);
                        spawnBurst(e, 0.5, isHead ? 0.36 : 0.5, 5, '#F59E0B', 'spark');
                        spawnCallout(e, e.comboCount >= 2 ? `${chip}!` : 'SNAP!', 0.5, 0.42, '#10131A', '#F4F1EA', 0.85);
                      }
                    }
                  }
                }

                // Check Boss Knockdown / Trigger "FINISH HIM!" Mode on final victory blow!
                if (!e.brutalKoActive && e.bossHp <= 0) {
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
                    e.bossPoseDur = 5.0;
                    e.bossActivePattern = null;
                    e.bossInStunChain = true;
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
                  e.bufferedAction = null;
                  e.bufferTimer = 0;
                  dispatchAction(next);
                }
              }
            }

            // BOSS AI STATE MACHINE
            if (
              e.knockdownTarget === null &&
              !e.finishHimActive &&
              !e.brutalKoActive &&
              !e.groundPoundActive &&
              !e.replayActive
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
                      e.bossPoseDur = Math.max(0.26, (pat.windupMs * diff.windupMul) / 1000);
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
                  e.bossPoseDur = Math.max(
                    0.26,
                    (e.bossActivePattern.windupMs * diff.windupMul) / 1000,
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
                  const isPerfectEvade = inEvasivePose && dodgeProgress <= 0.62;

                  // Punishing realistic mistakes: ducking INTO an uppercut or leaning INTO a hook!
                  const duckedIntoUppercut = e.heroPose === 'DUCK' && pat.kind === 'uppercut';
                  const leanedIntoHook =
                    (pat.kind === 'left_hook' && e.heroPose === 'DODGE_L') ||
                    (pat.kind === 'right_hook' && e.heroPose === 'DODGE_R');

                  // Timed Just-Guard / Parry when raising guard right before impact!
                  const isParry =
                    e.heroPose === 'GUARD' &&
                    e.heroGuardHoldTime <= 0.24 &&
                    pat.kind !== 'overhead';

                  if (inEvasivePose && !isLateExitGraze) {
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
                    e.heroStamina = Math.max(0, e.heroStamina - 1);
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
                    // Uppercuts & low body sweeps split/bleed through a lazy held high guard!
                    const bleedRatio =
                      pat.kind === 'uppercut' ? 0.55 : pat.kind === 'body_sweep' ? 0.42 : 0.24;
                    const chip = Math.max(
                      3,
                      Math.round(pat.damage * diff.heroDamageTakenMul * style.damageMul * bleedRatio),
                    );
                    e.heroHp = Math.max(0, e.heroHp - chip);
                    e.roundBossDmg += chip;
                    const drain =
                      (pat.kind === 'uppercut' ? 3 : 2) + style.guardDrainBonus;
                    e.heroStamina = Math.max(0, e.heroStamina - drain);
                    e.shakeMag = reducedMotion ? 0 : pat.kind === 'uppercut' ? 11 : 6;
                    soundEngine.blocked();
                    if (e.heroStamina <= 0) {
                      e.heroFatigued = true;
                      e.heroGuardHeld = false;
                      e.heroPose = 'HIT';
                      e.heroPoseTimer = 0;
                      e.heroPoseDur = 0.42;
                      resetCombo(e);
                      spawnBurst(e, 0.5, 0.66, 12, '#EF4444', 'spark');
                      spawnCallout(e, 'GUARD BREAK!', 0.5, 0.6, '#FFFFFF', '#DC2626', 1.18);
                    } else {
                      spawnCallout(
                        e,
                        pat.kind === 'uppercut'
                          ? 'SPLIT!'
                          : pat.kind === 'body_sweep'
                            ? 'BODY SHOT!'
                            : 'GUARD!',
                        0.5,
                        0.66,
                        '#FFFFFF',
                        pat.kind === 'uppercut' ? '#DC2626' : '#334155',
                        0.92,
                      );
                    }
                  } else {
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
                    e.heroPose = 'HIT';
                    e.heroPoseTimer = 0;
                    e.heroPoseDur = duckedIntoUppercut ? 0.42 : 0.34;
                    e.heroStars = 0;
                    e.heroCounterType = 'none';
                    resetCombo(e);
                    e.hitStop = duckedIntoUppercut ? 0.09 : 0.06;
                    e.shakeMag = reducedMotion ? 0 : duckedIntoUppercut ? 20 : 15;
                    e.flashAlpha = reducedMotion ? 0.1 : 0.4;
                    e.flashColor = '#DC2626';
                    e.speedLineIntensity = 0.88;
                    e.speedLineColor = '#DC2626';
                    soundEngine.heroHurt();
                    spawnCallout(
                      e,
                      duckedIntoUppercut
                        ? 'CHINNED!!'
                        : leanedIntoHook
                          ? 'CAUGHT!'
                          : guardCrushed
                            ? 'CRUSHED!'
                            : pat.comicWord,
                      0.5,
                      0.58,
                      '#FFFFFF',
                      '#DC2626',
                      duckedIntoUppercut ? 1.28 : 1.18,
                    );
                    spawnBurst(e, 0.5, 0.72, 10, '#DC2626', 'spark');
                  }

                  if (e.heroHp <= 0) {
                    e.knockdownTarget = 'hero';
                    e.heroKnockdowns += 1;
                    e.heroRoundKnockdowns += 1;
                    e.heroPose = 'DOWN';
                    e.heroPoseTimer = 0;
                    e.heroPoseDur = 0.78;
                    e.knockdownCount = 0;
                    e.knockdownTimer = 0;
                    e.getupTaps = 0;
                    e.getupNeeded = 6 + e.heroKnockdowns * 3;
                    e.roundBanner = 'TAP FAST TO GET UP!';
                    e.roundBannerTimer = 2.5;
                    soundEngine.knockdown();
                    if (e.heroRoundKnockdowns >= 3) {
                      window.setTimeout(() => finishBout(engineRef.current, false, 'DEFEAT'), 900);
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
          e.finishHimActive || e.brutalKoActive
            ? 'WAVE_OFF'
            : e.knockdownTarget !== null
              ? 'COUNT'
              : e.roundBannerTimer > 0.3 && e.bossPose === 'TAUNT'
                ? 'STEP_IN'
                : e.bossPose === 'STUNNED' || e.comboCount >= 3 || e.hitStop > 0
                  ? 'REACT'
                  : 'IDLE';

        const renderState: RenderState = {
          time: e.time,
          heroPose: e.heroPose,
          heroPoseT: e.heroPoseDur > 0 ? e.heroPoseTimer / e.heroPoseDur : 0,
          heroFatigued: e.heroFatigued,
          heroSlipLean: e.heroSlipLean,
          heroGuardHoldTime: e.heroGuardHoldTime,
          bossPose: e.bossPose,
          bossPoseT: e.bossPoseDur > 0 ? e.bossPoseTimer / e.bossPoseDur : 0,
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
                return ph >= 0.6 && ph <= 0.9;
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
        const hint = getNextComboHint(e.comboHistory, e.heroStars > 0);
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
          finishHimActive: e.finishHimActive,
          groundPoundActive: e.groundPoundActive,
          replayActive: e.replayActive,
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
  }, [boxer, circuit, diff, difficultyTier, dispatchAction, enterGroundAndPound, escapeFromGroundAndPound, finishBout, opponent, recordPunch, reducedMotion, resetCombo, registerComboHit, spawnBurst, spawnCallout, style, triggerGroundPoundHit]);

  const handlePointerDown = (ev: React.PointerEvent<HTMLDivElement>) => {
    touchStartRef.current = {x: ev.clientX, y: ev.clientY, t: performance.now()};
  };

  const handlePointerUp = (ev: React.PointerEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const dx = ev.clientX - start.x;
    const dy = ev.clientY - start.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 34) {
      if (Math.abs(dx) > Math.abs(dy)) {
        dispatchAction(dx < 0 ? 'DODGE_L' : 'DODGE_R');
      } else if (dy > 0) {
        dispatchAction('DUCK');
      } else {
        dispatchAction(engineRef.current.heroStars > 0 ? 'STAR_UPPER' : 'PUNCH_HR');
      }
      return;
    }

    const rect = ev.currentTarget.getBoundingClientRect();
    const relX = (ev.clientX - rect.left) / rect.width;
    const relY = (ev.clientY - rect.top) / rect.height;
    if (relY < 0.48) {
      dispatchAction(relX < 0.5 ? 'PUNCH_HL' : 'PUNCH_HR');
    } else {
      dispatchAction(relX < 0.5 ? 'PUNCH_BL' : 'PUNCH_BR');
    }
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

          {/* Boss HP & State */}
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2 text-[11px] font-bold">
              <span className="font-mono-num text-[#DC2626]">
                {hud.bossHp}/{hud.bossMaxHp}
              </span>
              <span className="truncate text-white">{opponent.name}</span>
            </div>
            <div className="mt-1 h-3 w-full overflow-hidden border border-white/30 bg-[#1F2430]">
              <div
                className="ml-auto h-full bg-[#DC2626] transition-all duration-100"
                style={{width: `${bossPct}%`}}
              />
            </div>
            <div className="mt-1 flex items-center justify-between text-[10px] text-white/75">
              <span className="font-mono-num">KD {hud.bossKnockdowns}/3</span>
              <span
                className={`font-bold ${
                  hud.bossStateLabel === 'STUNNED' || hud.bossStateLabel === 'OPEN!'
                    ? 'text-[#F59E0B]'
                    : hud.bossStateLabel === 'INCOMING'
                      ? 'text-[#EF4444]'
                      : 'text-white/70'
                }`}
              >
                {hud.bossStateLabel}
              </span>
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

      {/* Main Ring Canvas + Gesture Surface */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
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
                finishBout(e, true, 'KO');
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
        <p className="pointer-events-none absolute bottom-2 right-3 hidden text-[11px] font-medium text-white/55 lg:block">
          Q Jab · E Cross · Z L Hook · X R Hook · Space Star · C Combos
        </p>

        {/* Combo Reference Sheet Overlay */}
        {showComboSheet && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
            <div className="max-h-[90%] w-full max-w-lg overflow-y-auto border-2 border-[#F59E0B] bg-[#14171F] p-5 text-white manga-shadow">
              <div className="flex items-start justify-between gap-4 border-b border-white/15 pb-3">
                <div>
                  <h2 className="font-display text-4xl font-black leading-none text-[#F59E0B]">
                    Combo List
                  </h2>
                  <p className="mt-1 text-xs text-white/75">
                    3-hit combos charge +1 Star. Finish any combo with Star Uppercut for massive KO power!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleComboSheet}
                  aria-label="Close combo list"
                  className="touch-btn flex h-9 w-9 shrink-0 items-center justify-center border border-white/30 bg-[#1C212D] text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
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
                Try <strong className="text-[#F59E0B]">Jab → Jab → Cross → L Hook</strong> for 2.25× damage &amp; +1 Star!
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
                <button
                  type="button"
                  onClick={() => setShowComboSheet(true)}
                  className="touch-btn inline-flex min-h-[44px] items-center justify-center gap-2 border-2 border-[#F59E0B] bg-[#1F2430] px-4 text-sm font-bold text-[#F59E0B]"
                >
                  <ListChecks className="h-4 w-4" />
                  View Combos
                </button>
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
              <span className="text-[10px]">Left</span>
            </button>
            <button
              type="button"
              onPointerDown={() => dispatchAction('DUCK')}
              aria-label="Duck"
              className="touch-btn flex min-h-[54px] flex-col items-center justify-center gap-0.5 border-2 border-white/25 bg-[#1B2130] text-xs font-bold text-white active:scale-95 active:bg-[#F59E0B] active:text-[#10131A]"
            >
              <ArrowDown className="h-5 w-5" />
              <span className="text-[10px]">Duck</span>
            </button>
            <button
              type="button"
              onPointerDown={() => dispatchAction('DODGE_R')}
              aria-label="Dodge Right"
              className="touch-btn flex min-h-[54px] flex-col items-center justify-center gap-0.5 border-2 border-white/25 bg-[#1B2130] text-xs font-bold text-white active:scale-95 active:bg-[#F59E0B] active:text-[#10131A]"
            >
              <ArrowRight className="h-5 w-5" />
              <span className="text-[10px]">Right</span>
            </button>
            <button
              type="button"
              onPointerDown={() => dispatchAction('GUARD_START')}
              onPointerUp={() => dispatchAction('GUARD_END')}
              onPointerLeave={() => dispatchAction('GUARD_END')}
              onPointerCancel={() => dispatchAction('GUARD_END')}
              className="touch-btn col-span-3 flex min-h-[46px] items-center justify-center gap-2 border-2 border-white/25 bg-[#161B26] text-xs font-bold text-white/90 active:bg-[#334155]"
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
              Hold Guard
            </button>
          </div>

          {/* Right Thumb: Jab / Cross / L Hook / R Hook + Star Uppercut */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onPointerDown={() => dispatchAction('PUNCH_HL')}
              className={`touch-btn flex min-h-[50px] flex-col items-center justify-center border-2 px-2 transition-transform active:scale-95 active:bg-[#B91C1C] ${
                nextKey === 'HL'
                  ? 'border-[#F59E0B] bg-[#DC2626] ring-2 ring-[#F59E0B]/70'
                  : 'border-[#10131A] bg-[#DC2626]'
              } text-white`}
            >
              <span className="text-xs font-black leading-none">Jab</span>
              <span className="mt-0.5 text-[9px] font-medium text-white/80">Head L</span>
            </button>
            <button
              type="button"
              onPointerDown={() => dispatchAction('PUNCH_HR')}
              className={`touch-btn flex min-h-[50px] flex-col items-center justify-center border-2 px-2 transition-transform active:scale-95 active:bg-[#B91C1C] ${
                nextKey === 'HR'
                  ? 'border-[#F59E0B] bg-[#DC2626] ring-2 ring-[#F59E0B]/70'
                  : 'border-[#10131A] bg-[#DC2626]'
              } text-white`}
            >
              <span className="text-xs font-black leading-none">Cross</span>
              <span className="mt-0.5 text-[9px] font-medium text-white/80">Head R</span>
            </button>
            <button
              type="button"
              onPointerDown={() => dispatchAction('PUNCH_BL')}
              className={`touch-btn flex min-h-[48px] flex-col items-center justify-center border-2 px-2 transition-transform active:scale-95 active:bg-[#DC2626] ${
                nextKey === 'BL'
                  ? 'border-[#F59E0B] bg-[#3B1D28] ring-2 ring-[#F59E0B]/70'
                  : 'border-white/25 bg-[#2A1D24]'
              } text-white`}
            >
              <span className="text-xs font-black leading-none">L Hook</span>
              <span className="mt-0.5 text-[9px] font-medium text-white/70">Body L</span>
            </button>
            <button
              type="button"
              onPointerDown={() => dispatchAction('PUNCH_BR')}
              className={`touch-btn flex min-h-[48px] flex-col items-center justify-center border-2 px-2 transition-transform active:scale-95 active:bg-[#DC2626] ${
                nextKey === 'BR'
                  ? 'border-[#F59E0B] bg-[#3B1D28] ring-2 ring-[#F59E0B]/70'
                  : 'border-white/25 bg-[#2A1D24]'
              } text-white`}
            >
              <span className="text-xs font-black leading-none">R Hook</span>
              <span className="mt-0.5 text-[9px] font-medium text-white/70">Body R</span>
            </button>
            <button
              type="button"
              onPointerDown={() => dispatchAction('STAR_UPPER')}
              disabled={hud.heroStars <= 0 && !hud.groundPoundActive}
              className={`touch-btn col-span-2 flex min-h-[44px] items-center justify-center gap-2 border-2 px-3 text-xs font-black transition-all ${
                hud.groundPoundActive || hud.finishHimActive
                  ? 'animate-star-pulse border-[#FDE047] bg-[#DC2626] text-[#FDE047] ring-2 ring-[#DC2626]'
                  : hud.heroStars > 0
                    ? hud.koUpperReady || nextKey === 'STAR'
                      ? 'animate-star-pulse border-white bg-[#F59E0B] text-[#10131A] ring-2 ring-[#F59E0B]'
                      : 'animate-star-pulse border-[#10131A] bg-[#F59E0B] text-[#10131A]'
                    : 'border-[#10131A] bg-[#181C26] text-white/35'
              }`}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {hud.groundPoundActive
                ? 'POWER SLAM!'
                : hud.finishHimActive
                  ? 'FINISH HIM! (BRUTAL K.O.)'
                  : hud.heroStars > 0
                    ? hud.koUpperReady
                      ? `KO Uppercut (${hud.heroStars})`
                      : `Star Uppercut (${hud.heroStars})`
                    : 'Star Uppercut (0/3)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
