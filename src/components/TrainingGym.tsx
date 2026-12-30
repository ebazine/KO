import {ArrowLeft, ArrowRight, Check, RotateCcw, Sparkles, Trophy, Volume2, VolumeX} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {soundEngine} from '../game/audio';
import {TRAINING_DRILLS, type DrillId, type TrainingDrill} from '../game/coach';
import {
  CHARGE_MIN_HOLD_SEC,
  CHARGE_OVERHOLD_MAX_SEC,
  CHARGE_STAMINA_DRAIN_PER_SEC,
  CHARGE_TIER2_THRESHOLD,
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
import {
  drawCombatFrame,
  preloadStageBackdrops,
  type BossPose,
  type ComicCallout,
  type HeroPose,
  type Particle,
  type RenderState,
  type SmearArc,
} from '../game/renderer';
import {getCircuitMeta} from '../game/roster';
import {computeSkillEffects} from '../game/skills';
import type {AttackKind, BoxerProfile, CombatAction, Opponent} from '../game/types';
import {CoachCard} from './CoachCard';

interface TrainingGymProps {
  boxer: BoxerProfile;
  alreadyCompleted: boolean;
  muted: boolean;
  reducedMotion: boolean;
  onToggleMute: () => void;
  onCompleteTraining: () => void;
  onExit: () => void;
  onStartJourney: () => void;
}

const SPARRING_PARTNER: Opponent = {
  id: 'sparring-partner',
  circuit: 'block',
  stage: 'block',
  rank: 0,
  name: 'Sparring Partner',
  title: 'Coach Mac’s Heavy-Bag Pro',
  country: 'Gym',
  countryCode: 'GYM',
  flag: '🥊',
  city: 'Training Ring',
  difficulty: 1,
  height: '6\'0"',
  weight: '185 lbs',
  record: 'Sparring',
  tagline: 'Controlled pace sparring partner for learning every mechanic safely.',
  tellHint: 'Watch for the bright yellow glint before every swing.',
  signatureMove: 'Controlled Hook',
  maxHp: 999,
  scale: 1.0,
  skinColor: '#E5B492',
  hairColor: '#18181B',
  suitColor: '#1E293B',
  trimColor: '#38BDF8',
  gloveColor: '#0284C7',
  accentColor: '#38BDF8',
  accessory: 'headgear',
  build: 'broad',
  idleSpeed: 0.9,
  attackDelayMin: 1800,
  attackDelayMax: 2400,
  guardChance: 0,
  counterHitsAllowed: 6,
  knockdownRecoveryBase: 3,
  patterns: [],
};

interface SparEngine {
  time: number;
  heroPose: HeroPose;
  heroPoseTimer: number;
  heroPoseDur: number;
  heroImpactApplied: boolean;
  heroGuardHeld: boolean;
  heroGuardHoldTime: number;
  heroChargeAction: PunchAction | null;
  heroChargeTime: number;
  heroChargeTierPlayed: 0 | 1 | 2;
  heroActiveChargeRatio: number;
  heroStamina: number;
  heroMaxStamina: number;
  heroStars: number;
  bossPose: BossPose;
  bossPoseTimer: number;
  bossPoseDur: number;
  bossAttackKind: AttackKind | null;
  bossAvoidDir: 'left' | 'right' | 'duck' | 'either_side' | null;
  bossStrikeApplied: boolean;
  bossGlintPlayed: boolean;
  bossNextAttackTimer: number;
  bossHitSide: 'left' | 'right' | 'center';
  bossHitZone: 'head' | 'body';
  slipCounterWindow: number;
  comboCount: number;
  comboTimer: number;
  lastZone: 'head' | 'body' | null;
  lastSide: 'left' | 'right' | null;
  zonesHit: Set<string>;
  chargedHitsCount: number;
  finishFlurryCount: number;
  speedLineIntensity: number;
  speedLineColor: string;
  flashAlpha: number;
  flashColor: string;
  shakeMag: number;
  starCutIn: number;
  particles: Particle[];
  callouts: ComicCallout[];
  smears: SmearArc[];
}

function makeSparEngine(boxer: BoxerProfile): SparEngine {
  const maxSta = 12 + Math.round(boxer.stats.stamina * 2.2);
  return {
    time: 0,
    heroPose: 'IDLE',
    heroPoseTimer: 0,
    heroPoseDur: 0.25,
    heroImpactApplied: false,
    heroGuardHeld: false,
    heroGuardHoldTime: 99,
    heroChargeAction: null,
    heroChargeTime: 0,
    heroChargeTierPlayed: 0,
    heroActiveChargeRatio: 0,
    heroStamina: maxSta,
    heroMaxStamina: maxSta,
    heroStars: 0,
    bossPose: 'IDLE',
    bossPoseTimer: 0,
    bossPoseDur: 0.3,
    bossAttackKind: null,
    bossAvoidDir: null,
    bossStrikeApplied: false,
    bossGlintPlayed: false,
    bossNextAttackTimer: 1.15,
    bossHitSide: 'center',
    bossHitZone: 'head',
    slipCounterWindow: 0,
    comboCount: 0,
    comboTimer: 0,
    lastZone: null,
    lastSide: null,
    zonesHit: new Set(),
    chargedHitsCount: 0,
    finishFlurryCount: 0,
    speedLineIntensity: 0,
    speedLineColor: '#F59E0B',
    flashAlpha: 0,
    flashColor: '#FFFFFF',
    shakeMag: 0,
    starCutIn: 0,
    particles: [],
    callouts: [],
    smears: [],
  };
}

export function TrainingGym({
  boxer,
  alreadyCompleted,
  muted,
  reducedMotion,
  onToggleMute,
  onCompleteTraining,
  onExit,
  onStartJourney,
}: TrainingGymProps) {
  const stageMeta = useMemo(() => getCircuitMeta('block'), []);
  const skills = useMemo(() => computeSkillEffects(boxer.skills), [boxer.skills]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef({w: 500, h: 420});
  const engineRef = useRef<SparEngine>(makeSparEngine(boxer));
  const prevGamepadRef = useRef<GamepadSnapshot>(EMPTY_GAMEPAD_SNAPSHOT);

  const [drillIdx, setDrillIdx] = useState(0);
  const [completedDrills, setCompletedDrills] = useState<Record<string, boolean>>({});
  const [drillProgress, setDrillProgress] = useState<Record<string, number>>({});
  const [coachBanner, setCoachBanner] = useState<string>(TRAINING_DRILLS[0].coachIntro);
  const [coachMood, setCoachMood] = useState<'encourage' | 'tactic' | 'warn' | 'hype'>('encourage');
  const [hudSta, setHudSta] = useState(() => engineRef.current.heroMaxStamina);
  const [hudMaxSta] = useState(() => engineRef.current.heroMaxStamina);
  const [hudStars, setHudStars] = useState(0);
  const [hudCombo, setHudCombo] = useState(0);
  const [hudCharge, setHudCharge] = useState<{action: PunchAction | null; ratio: number}>({
    action: null,
    ratio: 0,
  });
  const [rewardClaimed, setRewardClaimed] = useState(alreadyCompleted);
  const [showGraduation, setShowGraduation] = useState(false);

  const activeDrill = TRAINING_DRILLS[drillIdx];
  const activeDrillRef = useRef<TrainingDrill>(activeDrill);
  const completedRef = useRef<Record<string, boolean>>(completedDrills);

  useEffect(() => {
    activeDrillRef.current = activeDrill;
  }, [activeDrill]);

  useEffect(() => {
    completedRef.current = completedDrills;
  }, [completedDrills]);

  const spawnCallout = useCallback(
    (e: SparEngine, text: string, x: number, y: number, color: string, bg: string, scale = 1) => {
      e.callouts.push({
        text,
        x,
        y,
        color,
        bg,
        scale,
        rot: (Math.random() - 0.5) * 0.2,
        life: 0,
        maxLife: 0.72,
      });
    },
    [],
  );

  const spawnBurst = useCallback(
    (e: SparEngine, x: number, y: number, count: number, color: string, kind: Particle['kind']) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.25 + Math.random() * 0.55;
        e.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.1,
          size: 4 + Math.random() * 5,
          color,
          life: 0,
          maxLife: 0.36 + Math.random() * 0.2,
          kind,
        });
      }
    },
    [],
  );

  const recordDrillProgress = useCallback(
    (id: DrillId, nextCount: number) => {
      const drill = TRAINING_DRILLS.find((d) => d.id === id);
      if (!drill) return;
      const clamped = Math.min(drill.goalCount, nextCount);
      setDrillProgress((prev) => ({...prev, [id]: Math.max(prev[id] ?? 0, clamped)}));
      if (clamped >= drill.goalCount && !completedRef.current[id]) {
        const nextMap = {...completedRef.current, [id]: true};
        completedRef.current = nextMap;
        setCompletedDrills(nextMap);
        setCoachBanner(drill.coachDone);
        setCoachMood('hype');
        soundEngine.starGain();
        const doneCount = TRAINING_DRILLS.filter((d) => nextMap[d.id]).length;
        if (doneCount === TRAINING_DRILLS.length) {
          setShowGraduation(true);
          if (!rewardClaimed) {
            setRewardClaimed(true);
            onCompleteTraining();
          }
        }
      }
    },
    [onCompleteTraining, rewardClaimed],
  );

  const selectDrill = useCallback((idx: number) => {
    const safeIdx = Math.max(0, Math.min(TRAINING_DRILLS.length - 1, idx));
    const drill = TRAINING_DRILLS[safeIdx];
    const e = engineRef.current;
    e.bossPose = 'IDLE';
    e.bossPoseTimer = 0;
    e.bossAttackKind = null;
    e.bossAvoidDir = null;
    e.bossNextAttackTimer = 1.0;
    e.slipCounterWindow = 0;
    e.comboCount = 0;
    e.comboTimer = 0;
    e.zonesHit.clear();
    e.chargedHitsCount = 0;
    e.finishFlurryCount = 0;
    e.heroChargeAction = null;
    e.heroChargeTime = 0;
    e.heroChargeTierPlayed = 0;
    e.heroActiveChargeRatio = 0;
    if (drill.id === 'star' && e.heroStars < 1) {
      e.heroStars = 1;
      setHudStars(1);
    }
    setDrillIdx(safeIdx);
    setCoachBanner(drill.coachIntro);
    setCoachMood('tactic');
  }, []);

  const cancelCharge = useCallback((e: SparEngine) => {
    e.heroChargeAction = null;
    e.heroChargeTime = 0;
    e.heroChargeTierPlayed = 0;
  }, []);

  const dispatchAction = useCallback(
    (action: CombatAction, chargeRatio = 0) => {
      const e = engineRef.current;
      const drill = activeDrillRef.current;

      if (action === 'GUARD_START') {
        cancelCharge(e);
        if (e.heroPose === 'IDLE' || e.heroPose === 'GUARD') {
          e.heroGuardHeld = true;
          e.heroPose = 'GUARD';
          e.heroPoseTimer = 0;
          e.heroGuardHoldTime = 0;
        }
        return;
      }
      if (action === 'GUARD_END') {
        e.heroGuardHeld = false;
        e.heroGuardHoldTime = 99;
        if (e.heroPose === 'GUARD') {
          e.heroPose = 'IDLE';
          e.heroPoseTimer = 0;
        }
        return;
      }

      if (action === 'DODGE_L' || action === 'DODGE_R' || action === 'DUCK') {
        cancelCharge(e);
        e.heroActiveChargeRatio = 0;
        e.heroPose = action;
        e.heroPoseTimer = 0;
        e.heroPoseDur = 0.42;
        e.heroImpactApplied = false;
        soundEngine.dodge();
        return;
      }

      if (action === 'STAR_UPPER') {
        cancelCharge(e);
        if (e.heroStars <= 0) {
          spawnCallout(e, 'NEED STAR', 0.5, 0.52, '#FFFFFF', '#475569', 0.9);
          setCoachBanner('Slip or parry a swing (or tap +1 Test Star) first, then press Space / Enter!');
          setCoachMood('warn');
          return;
        }
        e.heroStars = Math.max(0, e.heroStars - 1);
        setHudStars(e.heroStars);
        e.heroActiveChargeRatio = 0;
        e.heroPose = 'STAR_UPPER';
        e.heroPoseTimer = 0;
        e.heroPoseDur = 0.36;
        e.heroImpactApplied = false;
        e.starCutIn = 0.45;
        e.speedLineIntensity = 1;
        e.speedLineColor = '#FDE047';
        soundEngine.starUppercut();
        return;
      }

      const cp = getChargeProfile(chargeRatio, skills.chargeTier2Threshold);
      // Punch action
      if (e.heroStamina < 0.8 && cp.tier === 0) {
        spawnCallout(e, 'BREATHE!', 0.5, 0.62, '#FFFFFF', '#DC2626', 0.9);
        setCoachBanner('Low stamina! Wait a beat or slip a punch to catch your breath.');
        setCoachMood('warn');
        return;
      }
      const isJabAction = action === 'PUNCH_HL';
      e.heroStamina = Math.max(
        0,
        e.heroStamina - (1 + cp.launchStaminaExtra) * (isJabAction ? skills.jabStaminaMul : 1),
      );
      e.heroActiveChargeRatio = cp.ratio;
      e.heroPose = action;
      e.heroPoseTimer = 0;
      e.heroPoseDur = (0.22 / (isJabAction ? skills.jabSpeedMul : 1)) * cp.punchDurMul;
      e.heroImpactApplied = false;
      if (cp.tier >= 1) soundEngine.heavyRelease(cp.ratio);
      else soundEngine.swoosh();
      e.smears.push({
        x1: action === 'PUNCH_HL' || action === 'PUNCH_BL' ? 0.26 : 0.74,
        y1: 0.78,
        cx: 0.5,
        cy: action === 'PUNCH_HL' || action === 'PUNCH_HR' ? 0.36 : 0.52,
        x2: 0.5,
        y2: action === 'PUNCH_HL' || action === 'PUNCH_HR' ? 0.28 : 0.46,
        color: cp.tier >= 1 ? cp.accentColor : boxer.auraColor,
        width: 14 + cp.tier * 6,
        life: 0,
        maxLife: 0.22,
      });

      if (drill.id === 'strikes') {
        e.zonesHit.add(action);
      }
    },
    [boxer.auraColor, cancelCharge, skills.chargeTier2Threshold, skills.jabSpeedMul, skills.jabStaminaMul, spawnCallout],
  );

  const startPunchHold = useCallback(
    (action: PunchAction) => {
      const e = engineRef.current;
      if (e.heroChargeAction && e.heroChargeAction !== action) {
        const prevAction = e.heroChargeAction;
        const prevSpd =
          skills.chargeSpeedMul * (prevAction === 'PUNCH_HR' ? skills.crossChargeSpeedMul : 1);
        const prevRatio = computeChargeRatio(e.heroChargeTime, prevSpd);
        cancelCharge(e);
        dispatchAction(prevAction, prevRatio);
      }
      e.heroChargeAction = action;
      e.heroChargeTime = 0;
      e.heroChargeTierPlayed = 0;
    },
    [cancelCharge, dispatchAction, skills.chargeSpeedMul, skills.crossChargeSpeedMul],
  );

  const releasePunchHold = useCallback(
    (action?: PunchAction) => {
      const e = engineRef.current;
      if (!e.heroChargeAction) return;
      if (action && e.heroChargeAction !== action) return;
      const fired = e.heroChargeAction;
      const spd = skills.chargeSpeedMul * (fired === 'PUNCH_HR' ? skills.crossChargeSpeedMul : 1);
      const ratio = computeChargeRatio(e.heroChargeTime, spd);
      cancelCharge(e);
      dispatchAction(fired, ratio);
    },
    [cancelCharge, dispatchAction, skills.chargeSpeedMul, skills.crossChargeSpeedMul],
  );

  useEffect(() => {
    preloadStageBackdrops();
  }, []);

  // Unified Keyboard support (identical to FightArena!)
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.repeat) return;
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
    const onBlur = () => {
      const e = engineRef.current;
      cancelCharge(e);
      if (e.heroGuardHeld) dispatchAction('GUARD_END');
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [cancelCharge, dispatchAction, releasePunchHold, startPunchHold]);

  // Canvas resize observer
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      sizeRef.current = {w: rect.width, h: rect.height};
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Live sparring canvas loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let uiTick = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const e = engineRef.current;
      const drill = activeDrillRef.current;
      e.time += dt;

      // Decay FX
      e.speedLineIntensity = Math.max(0, e.speedLineIntensity - dt * 2.2);
      e.flashAlpha = Math.max(0, e.flashAlpha - dt * 3.5);
      e.shakeMag = Math.max(0, e.shakeMag - dt * 42);
      e.starCutIn = Math.max(0, e.starCutIn - dt);
      if (e.slipCounterWindow > 0) e.slipCounterWindow = Math.max(0, e.slipCounterWindow - dt);
      if (e.comboTimer > 0) {
        e.comboTimer = Math.max(0, e.comboTimer - dt);
        if (e.comboTimer === 0) e.comboCount = 0;
      }

      // Plug-and-Play Gamepad polling in Training Gym
      const gp = readGamepadSnapshot();
      if (gp) {
        const prev = prevGamepadRef.current;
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
        prevGamepadRef.current = gp;
      }

      // Hold-to-Charge tick or Stamina regen
      const isCharging =
        e.heroChargeAction !== null && (e.heroPose === 'IDLE' || e.heroPose === 'GUARD');
      if (isCharging && e.heroChargeAction) {
        if (e.heroPose === 'GUARD') {
          e.heroGuardHeld = false;
          e.heroPose = 'IDLE';
          e.heroPoseTimer = 0;
        }
        e.heroChargeTime += dt;
        if (e.heroChargeTime >= CHARGE_MIN_HOLD_SEC) {
          e.heroStamina = Math.max(
            0,
            e.heroStamina - dt * CHARGE_STAMINA_DRAIN_PER_SEC * skills.chargeDrainMul,
          );
          const spd =
            skills.chargeSpeedMul *
            (e.heroChargeAction === 'PUNCH_HR' ? skills.crossChargeSpeedMul : 1);
          const cRatio = computeChargeRatio(e.heroChargeTime, spd);
          if (cRatio >= 0.04 && e.heroChargeTierPlayed < 1) {
            e.heroChargeTierPlayed = 1;
            soundEngine.chargeTick(1);
            triggerHaptic(12);
          }
          if (cRatio >= CHARGE_TIER2_THRESHOLD && e.heroChargeTierPlayed < 2) {
            e.heroChargeTierPlayed = 2;
            soundEngine.chargeTick(2);
            triggerHaptic([16, 18, 22]);
          }
          if (
            e.heroStamina <= 0.15 ||
            e.heroChargeTime >= CHARGE_OVERHOLD_MAX_SEC + skills.chargeOverholdBonusSec
          ) {
            const fired = e.heroChargeAction;
            cancelCharge(e);
            dispatchAction(fired, cRatio);
          }
        }
      } else {
        const regenRate = e.heroPose === 'GUARD' ? 0.8 : 2.6;
        e.heroStamina = Math.min(e.heroMaxStamina, e.heroStamina + dt * regenRate);
      }
      if (e.heroPose === 'GUARD') {
        e.heroGuardHoldTime += dt;
      }

      // Hero pose progression
      const isPunchPose =
        e.heroPose === 'PUNCH_HL' ||
        e.heroPose === 'PUNCH_HR' ||
        e.heroPose === 'PUNCH_BL' ||
        e.heroPose === 'PUNCH_BR' ||
        e.heroPose === 'STAR_UPPER';

      if (e.heroPose !== 'IDLE' && e.heroPose !== 'GUARD') {
        e.heroPoseTimer += dt;
        if (isPunchPose && !e.heroImpactApplied && e.heroPoseTimer >= e.heroPoseDur * 0.42) {
          e.heroImpactApplied = true;
          const isStar = e.heroPose === 'STAR_UPPER';
          const cp = getChargeProfile(isStar ? 0 : e.heroActiveChargeRatio);
          const zone: 'head' | 'body' =
            e.heroPose === 'PUNCH_HL' || e.heroPose === 'PUNCH_HR' || isStar ? 'head' : 'body';
          const side: 'left' | 'right' =
            e.heroPose === 'PUNCH_HL' || e.heroPose === 'PUNCH_BL' ? 'left' : 'right';

          const isLevelChange = e.lastZone !== null && e.lastZone !== zone;
          e.comboCount += 1;
          e.comboTimer = 1.65;
          e.lastZone = zone;
          e.lastSide = side;

          e.bossPose = cp.tier >= 2 ? 'STUNNED' : 'HIT';
          e.bossPoseTimer = 0;
          e.bossPoseDur = isStar ? 0.55 : cp.tier >= 2 ? 0.72 : cp.tier === 1 ? 0.38 : 0.28;
          e.bossHitZone = zone;
          e.bossHitSide = side;
          e.shakeMag = reducedMotion ? 0 : isStar ? 16 : 7 + cp.shakeBonus;
          e.flashAlpha = reducedMotion ? 0 : isStar ? 0.35 : cp.tier >= 2 ? 0.32 : 0.14;
          e.flashColor = isStar ? '#FDE047' : cp.tier >= 1 ? cp.accentColor : '#FFFFFF';
          e.speedLineIntensity = isStar ? 0.9 : cp.tier >= 2 ? 0.88 : cp.tier === 1 ? 0.62 : 0.35;
          e.speedLineColor = isStar ? '#FDE047' : cp.tier >= 1 ? cp.accentColor : '#FFFFFF';

          if (isStar) {
            soundEngine.punchHit(true);
            spawnBurst(e, 0.5, 0.28, 16, '#FDE047', 'star');
            spawnCallout(e, 'STAR KO!!', 0.5, 0.24, '#10131A', '#FDE047', 1.25);
            if (drill.id === 'star') {
              recordDrillProgress('star', 1);
            }
          } else if (cp.tier >= 1) {
            soundEngine.punchHit(true);
            triggerHaptic(cp.tier === 2 ? 28 : 14);
            spawnBurst(
              e,
              0.5,
              zone === 'head' ? 0.28 : 0.45,
              cp.tier === 2 ? 16 : 10,
              cp.accentColor,
              cp.tier === 2 ? 'star' : 'spark',
            );
            spawnCallout(
              e,
              cp.callout ?? 'POWER BLOW!',
              0.5,
              zone === 'head' ? 0.24 : 0.4,
              '#10131A',
              cp.accentColor,
              cp.tier === 2 ? 1.28 : 1.12,
            );
            if (drill.id === 'charge') {
              e.chargedHitsCount += 1;
              recordDrillProgress('charge', e.chargedHitsCount);
            }
          } else {
            soundEngine.punchHit(false);
            spawnBurst(e, 0.5, zone === 'head' ? 0.28 : 0.45, 7, '#F59E0B', 'spark');
            spawnCallout(
              e,
              e.slipCounterWindow > 0
                ? 'COUNTER!'
                : isLevelChange
                  ? 'LEVEL CHANGE!'
                  : zone === 'head'
                    ? 'SNAP!'
                    : 'RIP!',
              0.5,
              zone === 'head' ? 0.24 : 0.42,
              '#10131A',
              e.slipCounterWindow > 0 ? '#38BDF8' : isLevelChange ? '#FDE047' : '#FFFFFF',
              e.slipCounterWindow > 0 ? 1.05 : 0.92,
            );
          }

          if (drill.id === 'strikes') {
            recordDrillProgress('strikes', e.zonesHit.size);
          }
          if (drill.id === 'combos' && e.comboCount >= 3 && isLevelChange) {
            setDrillProgress((prev) => {
              const next = (prev.combos ?? 0) + 1;
              recordDrillProgress('combos', next);
              return prev;
            });
            e.comboCount = 0;
          }
          if (drill.id === 'stamina' && e.slipCounterWindow > 0) {
            e.heroStamina = Math.min(e.heroMaxStamina, e.heroStamina + 3);
            e.slipCounterWindow = 0;
            recordDrillProgress('stamina', 1);
          }
          if (drill.id === 'finish') {
            e.finishFlurryCount += 1;
            recordDrillProgress('finish', e.finishFlurryCount);
          }
        }
        if (e.heroPoseTimer >= e.heroPoseDur) {
          e.heroActiveChargeRatio = 0;
          e.heroPose = e.heroGuardHeld ? 'GUARD' : 'IDLE';
          e.heroPoseTimer = 0;
        }
      }

      // Sparring Partner AI driven by current drill
      if (e.bossPose === 'HIT') {
        e.bossPoseTimer += dt;
        if (e.bossPoseTimer >= e.bossPoseDur) {
          e.bossPose = 'IDLE';
          e.bossPoseTimer = 0;
          e.bossNextAttackTimer = 0.85;
        }
      } else if (drill.sparringMode !== 'idle' && e.bossPose === 'IDLE') {
        e.bossNextAttackTimer -= dt;
        if (e.bossNextAttackTimer <= 0) {
          let kind: AttackKind = 'left_hook';
          let avoid: 'left' | 'right' | 'duck' = 'right';
          if (drill.sparringMode === 'overheads') {
            kind = 'overhead';
            avoid = 'duck';
          } else if (drill.sparringMode === 'hooks') {
            const pickRight = Math.random() < 0.5;
            kind = pickRight ? 'right_hook' : 'left_hook';
            avoid = pickRight ? 'left' : 'right';
          } else {
            const roll = Math.random();
            if (roll < 0.35) {
              kind = 'overhead';
              avoid = 'duck';
            } else if (roll < 0.68) {
              kind = 'left_hook';
              avoid = 'right';
            } else {
              kind = 'right_hook';
              avoid = 'left';
            }
          }
          e.bossAttackKind = kind;
          e.bossAvoidDir = avoid;
          e.bossPose = 'WINDUP';
          e.bossPoseTimer = 0;
          e.bossPoseDur = 0.85;
          e.bossStrikeApplied = false;
          e.bossGlintPlayed = false;
        }
      } else if (e.bossPose === 'WINDUP') {
        e.bossPoseTimer += dt;
        if (e.bossPoseTimer >= e.bossPoseDur * 0.55 && !e.bossGlintPlayed) {
          e.bossGlintPlayed = true;
          soundEngine.telegraph();
        }
        if (e.bossPoseTimer >= e.bossPoseDur) {
          e.bossPose = 'STRIKE';
          e.bossPoseTimer = 0;
          e.bossPoseDur = 0.28;
          e.bossStrikeApplied = false;
          soundEngine.swoosh();
        }
      } else if (e.bossPose === 'STRIKE') {
        e.bossPoseTimer += dt;
        if (!e.bossStrikeApplied && e.bossPoseTimer >= e.bossPoseDur * 0.45) {
          e.bossStrikeApplied = true;
          const slippedSide =
            (e.bossAvoidDir === 'left' && e.heroPose === 'DODGE_L') ||
            (e.bossAvoidDir === 'right' && e.heroPose === 'DODGE_R');
          const rolledUnder =
            e.heroPose === 'DUCK' &&
            (e.bossAvoidDir === 'duck' ||
              e.bossAttackKind === 'left_hook' ||
              e.bossAttackKind === 'right_hook');
          const guarded = e.heroPose === 'GUARD';
          const isParry = guarded && e.heroGuardHoldTime <= 0.34;

          if (slippedSide || rolledUnder) {
            e.slipCounterWindow = 1.6;
            e.heroStamina = Math.min(e.heroMaxStamina, e.heroStamina + 2.5);
            if (e.heroStars < 3) e.heroStars += 1;
            soundEngine.dodge();
            spawnCallout(
              e,
              rolledUnder ? 'CLEAN ROLL!' : 'CLEAN SLIP!',
              0.5,
              0.58,
              '#10131A',
              '#FDE047',
              1.05,
            );
            if (drill.id === 'slip' && slippedSide) {
              setDrillProgress((prev) => {
                const next = (prev.slip ?? 0) + 1;
                recordDrillProgress('slip', next);
                return prev;
              });
            }
            if (drill.id === 'duck' && rolledUnder) {
              setDrillProgress((prev) => {
                const next = (prev.duck ?? 0) + 1;
                recordDrillProgress('duck', next);
                return prev;
              });
            }
          } else if (isParry || guarded) {
            e.slipCounterWindow = isParry ? 1.5 : 0.7;
            if (isParry && e.heroStars < 3) e.heroStars += 1;
            soundEngine.blocked();
            spawnBurst(e, 0.5, 0.62, isParry ? 10 : 4, '#38BDF8', 'spark');
            spawnCallout(
              e,
              isParry ? 'PARRY!' : 'GUARD!',
              0.5,
              0.6,
              '#10131A',
              isParry ? '#38BDF8' : '#E2E8F0',
              isParry ? 1.12 : 0.94,
            );
            if (drill.id === 'parry') {
              setDrillProgress((prev) => {
                const next = (prev.parry ?? 0) + 1;
                recordDrillProgress('parry', next);
                return prev;
              });
            }
          } else {
            // Safe training hit — no HP lost!
            e.shakeMag = reducedMotion ? 0 : 8;
            spawnCallout(e, 'TRY AGAIN', 0.5, 0.6, '#FFFFFF', '#475569', 0.9);
            setCoachBanner(drill.coachHint);
            setCoachMood('warn');
          }
        }
        if (e.bossPoseTimer >= e.bossPoseDur) {
          e.bossPose = 'RECOVERY';
          e.bossPoseTimer = 0;
          e.bossPoseDur = 0.65;
        }
      } else if (e.bossPose === 'RECOVERY') {
        e.bossPoseTimer += dt;
        if (e.bossPoseTimer >= e.bossPoseDur) {
          e.bossPose = 'IDLE';
          e.bossPoseTimer = 0;
          e.bossNextAttackTimer = 1.65;
        }
      }

      // Particles / Callouts / Smears
      e.particles = e.particles.filter((p) => {
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 0.9 * dt;
        return p.life < p.maxLife;
      });
      e.callouts = e.callouts.filter((c) => {
        c.life += dt;
        c.y -= 0.08 * dt;
        return c.life < c.maxLife;
      });
      e.smears = e.smears.filter((s) => {
        s.life += dt;
        return s.life < s.maxLife;
      });

      // Render
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const {w, h} = sizeRef.current;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const renderState: RenderState = {
          time: e.time,
          stageId: 'block',
          heroPose: e.heroPose,
          heroPoseT: e.heroPoseDur > 0 ? Math.min(1, e.heroPoseTimer / e.heroPoseDur) : 0,
          heroFatigued: false,
          heroGuardHoldTime: e.heroGuardHoldTime,
          heroChargeAction: e.heroChargeAction,
          heroChargeRatio: e.heroChargeAction ? computeChargeRatio(e.heroChargeTime) : 0,
          heroActiveChargeRatio: e.heroActiveChargeRatio,
          bossPose: e.bossPose,
          bossPoseT: e.bossPoseDur > 0 ? Math.min(1, e.bossPoseTimer / e.bossPoseDur) : 0,
          bossHitSide: e.bossHitSide,
          bossHitZone: e.bossHitZone,
          bossAttackKind: e.bossAttackKind,
          bossAvoidDir: e.bossAvoidDir,
          bossGlint: e.bossPose === 'WINDUP' && e.bossPoseTimer >= e.bossPoseDur * 0.52,
          bossStunRatio: 0,
          bossDownProgress: 0,
          speedLineIntensity: e.speedLineIntensity,
          speedLineColor: e.speedLineColor,
          flashAlpha: e.flashAlpha,
          flashColor: e.flashColor,
          shakeX: (Math.random() - 0.5) * e.shakeMag,
          shakeY: (Math.random() - 0.5) * e.shakeMag,
          starCutIn: e.starCutIn,
          refPose: 'IDLE',
          particles: e.particles,
          callouts: e.callouts,
          smears: e.smears,
        };
        drawCombatFrame(ctx, w, h, stageMeta, SPARRING_PARTNER, boxer, renderState);
        ctx.restore();
      }

      uiTick += dt;
      if (uiTick >= 0.06) {
        uiTick = 0;
        setHudSta(Math.round(e.heroStamina));
        setHudStars(e.heroStars);
        setHudCombo(e.comboCount);
        setHudCharge({
          action: e.heroChargeAction,
          ratio: e.heroChargeAction ? computeChargeRatio(e.heroChargeTime) : 0,
        });
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [boxer, cancelCharge, dispatchAction, recordDrillProgress, reducedMotion, releasePunchHold, skills, spawnBurst, spawnCallout, stageMeta, startPunchHold]);

  const doneCount = TRAINING_DRILLS.filter((d) => completedDrills[d.id]).length;
  const activeDone = Boolean(completedDrills[activeDrill.id]);
  const activeProg = drillProgress[activeDrill.id] ?? 0;
  const staPct = Math.max(0, Math.min(100, (hudSta / Math.max(1, hudMaxSta)) * 100));

  return (
    <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-4 px-3 pb-10 pt-4 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-[#10131A] pb-3">
        <div>
          <h1 className="font-display text-4xl font-black tracking-tight text-[#10131A] sm:text-5xl">
            Training Gym
          </h1>
          <p className="mt-0.5 text-xs font-medium text-[#525866]">
            {doneCount}/{TRAINING_DRILLS.length} drills completed · Learn every offensive, defensive, and combo mechanic safely.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="touch-btn flex h-10 w-10 items-center justify-center border-2 border-[#10131A] bg-white text-[#10131A]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onExit}
            className="touch-btn inline-flex min-h-[40px] items-center gap-1.5 border-2 border-[#10131A] bg-white px-3.5 text-xs font-bold text-[#10131A] hover:bg-[#E7E2D7]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back
          </button>
        </div>
      </div>

      {/* Drill Selector Bar */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {TRAINING_DRILLS.map((drill, idx) => {
          const isCurrent = idx === drillIdx;
          const isDone = Boolean(completedDrills[drill.id]);
          return (
            <button
              key={drill.id}
              type="button"
              onClick={() => selectDrill(idx)}
              className={`touch-btn flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap border-2 border-[#10131A] px-3 text-xs font-bold transition-colors ${
                isCurrent
                  ? 'bg-[#10131A] text-white'
                  : isDone
                    ? 'bg-[#DCFCE7] text-[#166534]'
                    : 'bg-white text-[#10131A] hover:bg-[#F4F1EA]'
              }`}
            >
              <span className="font-mono-num">{drill.number}.</span>
              <span>{drill.shortTitle}</span>
              {isDone && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      {/* Graduation Banner */}
      {showGraduation && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-[#10131A] bg-[#F59E0B] px-5 py-3 text-[#10131A] manga-shadow-sm">
          <div className="flex items-center gap-2.5 text-sm font-bold">
            <Trophy className="h-5 w-5" aria-hidden="true" />
            <span>
              Camp Complete! {!alreadyCompleted ? '+120 Bonus XP earned!' : `All ${TRAINING_DRILLS.length} drills mastered!`}
            </span>
          </div>
          <button
            type="button"
            onClick={onStartJourney}
            className="touch-btn inline-flex min-h-[38px] items-center gap-1.5 border-2 border-[#10131A] bg-[#10131A] px-4 text-xs font-bold text-white"
          >
            Start Journey
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Coach Mac Live Instruction */}
      <CoachCard
        text={coachBanner}
        mood={coachMood}
        label={`Drill ${activeDrill.number}: ${activeDrill.title}`}
      />

      {/* Live Sparring Canvas + Side Info */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="flex flex-col overflow-hidden border-2 border-[#10131A] bg-[#10131A] manga-shadow lg:col-span-8">
          {/* Compact Sparring Bar */}
          <div className="flex items-center justify-between gap-3 border-b border-white/15 bg-[#0C0E14] px-3 py-2 text-xs text-white">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="font-bold text-[#38BDF8]">STA</span>
              <div className="h-2 max-w-[140px] flex-1 overflow-hidden border border-white/25 bg-[#1A202C]">
                <div className="h-full bg-[#38BDF8] transition-all duration-100" style={{width: `${staPct}%`}} />
              </div>
              <span className="font-mono-num text-[11px] text-white/80">
                {hudSta}/{hudMaxSta}
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {hudCombo >= 2 && (
                <span className="font-mono-num font-bold text-[#F59E0B]">{hudCombo} HIT</span>
              )}
              <span className="flex items-center gap-0.5 text-[#F59E0B]">
                {[0, 1, 2].map((i) => (
                  <Sparkles
                    key={i}
                    className={`h-3.5 w-3.5 ${i < hudStars ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-white/25'}`}
                  />
                ))}
              </span>
            </div>
          </div>

          <div ref={containerRef} className="relative h-[300px] w-full sm:h-[360px]">
            <canvas ref={canvasRef} className="h-full w-full block" />
          </div>

          {/* Interactive Controls Deck — Unified with FightArena (Hold Punch to Charge!) */}
          <div className="grid grid-cols-3 gap-1.5 border-t border-white/15 bg-[#0C0E14] p-2.5 sm:grid-cols-6">
            <button
              type="button"
              onPointerDown={() => dispatchAction('DODGE_L')}
              className="touch-btn min-h-[44px] border border-white/25 bg-[#1E2433] text-xs font-bold text-white active:bg-[#38BDF8] active:text-[#10131A]"
            >
              Slip L (A)
            </button>
            <button
              type="button"
              onPointerDown={() => dispatchAction('DUCK')}
              className="touch-btn min-h-[44px] border border-white/25 bg-[#1E2433] text-xs font-bold text-white active:bg-[#38BDF8] active:text-[#10131A]"
            >
              Duck (S)
            </button>
            <button
              type="button"
              onPointerDown={() => dispatchAction('DODGE_R')}
              className="touch-btn min-h-[44px] border border-white/25 bg-[#1E2433] text-xs font-bold text-white active:bg-[#38BDF8] active:text-[#10131A]"
            >
              Slip R (D)
            </button>
            <button
              type="button"
              onPointerDown={(ev) => {
                try {
                  ev.currentTarget.setPointerCapture(ev.pointerId);
                } catch {
                  // Ignore browsers that reject synthetic pointer capture
                }
                dispatchAction('GUARD_START');
              }}
              onPointerUp={() => dispatchAction('GUARD_END')}
              onPointerCancel={() => dispatchAction('GUARD_END')}
              className="touch-btn min-h-[44px] border border-[#38BDF8]/50 bg-[#17253B] text-xs font-bold text-[#38BDF8] active:bg-[#38BDF8] active:text-[#10131A]"
            >
              Guard (W/Shift)
            </button>
            <button
              type="button"
              onPointerDown={() => dispatchAction('STAR_UPPER')}
              className="touch-btn col-span-2 min-h-[44px] border border-[#F59E0B] bg-[#422006] text-xs font-bold text-[#FDE047] active:bg-[#F59E0B] active:text-[#10131A]"
            >
              Star Uppercut (Space)
            </button>

            {(
              [
                {action: 'PUNCH_HL' as PunchAction, label: 'Head L (Q·U)', bg: 'bg-[#7F1D1D]'},
                {action: 'PUNCH_HR' as PunchAction, label: 'Head R (E·I)', bg: 'bg-[#7F1D1D]'},
                {action: 'PUNCH_BL' as PunchAction, label: 'Body L (Z·J)', bg: 'bg-[#9A3412]'},
                {action: 'PUNCH_BR' as PunchAction, label: 'Body R (X·K)', bg: 'bg-[#9A3412]'},
              ] as const
            ).map((btn) => {
              const isCharging = hudCharge.action === btn.action;
              const cRatio = isCharging ? hudCharge.ratio : 0;
              const isMax = cRatio >= CHARGE_TIER2_THRESHOLD;
              return (
                <button
                  key={btn.action}
                  type="button"
                  onPointerDown={(ev) => {
                    try {
                      ev.currentTarget.setPointerCapture(ev.pointerId);
                    } catch {
                      // Ignore browsers that reject synthetic pointer capture
                    }
                    startPunchHold(btn.action);
                  }}
                  onPointerUp={() => releasePunchHold(btn.action)}
                  onPointerCancel={() => cancelCharge(engineRef.current)}
                  className={`touch-btn relative min-h-[44px] overflow-hidden border text-xs font-bold text-white transition-transform ${
                    isCharging
                      ? isMax
                        ? 'scale-[0.97] border-[#FDE047] bg-[#7F1D1D] ring-1 ring-[#FDE047]'
                        : 'scale-[0.97] border-[#F59E0B] bg-[#991B1B]'
                      : `border-white/25 ${btn.bg}`
                  }`}
                >
                  {isCharging && cRatio > 0.01 && (
                    <div
                      className={`pointer-events-none absolute inset-x-0 bottom-0 ${
                        isMax ? 'bg-[#FDE047]/70' : 'bg-[#F59E0B]/55'
                      }`}
                      style={{height: `${Math.round(cRatio * 100)}%`}}
                    />
                  )}
                  <span className="relative z-10">
                    {isCharging && cRatio >= 0.08
                      ? isMax
                        ? 'MAX!!'
                        : 'CHARGING'
                      : btn.label}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                engineRef.current.heroStars = Math.min(3, engineRef.current.heroStars + 1);
                setHudStars(engineRef.current.heroStars);
                soundEngine.starGain();
              }}
              className="touch-btn col-span-2 min-h-[44px] border border-white/20 bg-[#1F2430] text-xs font-bold text-white/85 hover:text-white"
            >
              +1 Test Star Charge
            </button>
          </div>
        </div>

        {/* Drill Objective & Checklist Panel */}
        <div className="flex flex-col justify-between gap-4 border-2 border-[#10131A] bg-white p-5 manga-shadow lg:col-span-4">
          <div>
            <p className="text-xs font-bold text-[#DC2626]">
              {activeDrill.mechanicTag} · Drill {activeDrill.number}/{TRAINING_DRILLS.length}
            </p>
            <h2 className="mt-1 font-display text-3xl font-black leading-none text-[#10131A]">
              {activeDrill.title}
            </h2>
            <p className="mt-3 text-sm font-semibold text-[#232836]">{activeDrill.goalLabel}</p>

            {/* Progress bar */}
            <div className="mt-3">
              <div className="flex justify-between font-mono-num text-xs text-[#525866]">
                <span>Progress</span>
                <strong className={activeDone ? 'text-[#059669]' : 'text-[#10131A]'}>
                  {activeDone ? 'DONE' : `${activeProg}/${activeDrill.goalCount}`}
                </strong>
              </div>
              <div className="mt-1.5 h-3 w-full overflow-hidden border-2 border-[#10131A] bg-[#F4F1EA]">
                <div
                  className={`h-full transition-[width] duration-200 ${activeDone ? 'bg-[#16A34A]' : 'bg-[#DC2626]'}`}
                  style={{
                    width: `${activeDone ? 100 : Math.min(100, Math.round((activeProg / Math.max(1, activeDrill.goalCount)) * 100))}%`,
                  }}
                />
              </div>
            </div>

            <div className="mt-4 border-t border-[#10131A]/15 pt-3 text-xs text-[#525866]">
              <p className="font-bold text-[#10131A]">Controls</p>
              <p className="mt-1">{activeDrill.controlsHint}</p>
            </div>

            <div className="mt-4 border-t border-[#10131A]/15 pt-3 text-xs text-[#525866]">
              <p className="font-bold text-[#10131A]">Coach Tip</p>
              <p className="mt-1 whitespace-normal break-words leading-snug">{activeDrill.coachHint}</p>
            </div>
          </div>

          <div className="space-y-2 border-t border-[#10131A]/15 pt-4">
            <div className="flex gap-2">
              <button
                type="button"
                disabled={drillIdx === 0}
                onClick={() => selectDrill(drillIdx - 1)}
                className="touch-btn min-h-[42px] flex-1 border-2 border-[#10131A] bg-[#F4F1EA] text-xs font-bold text-[#10131A] disabled:opacity-35"
              >
                Previous
              </button>
              {drillIdx < TRAINING_DRILLS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => selectDrill(drillIdx + 1)}
                  className="touch-btn min-h-[42px] flex-1 border-2 border-[#10131A] bg-[#DC2626] text-xs font-bold text-white hover:bg-[#B91C1C]"
                >
                  Next Drill
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStartJourney}
                  className="touch-btn min-h-[42px] flex-1 border-2 border-[#10131A] bg-[#F59E0B] text-xs font-bold text-[#10131A]"
                >
                  Enter Journey
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setDrillProgress((prev) => ({...prev, [activeDrill.id]: 0}));
                setCompletedDrills((prev) => ({...prev, [activeDrill.id]: false}));
                selectDrill(drillIdx);
              }}
              className="touch-btn inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 text-xs font-bold text-[#525866] hover:text-[#10131A]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Repeat Current Drill
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
