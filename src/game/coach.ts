import coachMacPortraitUrl from '../assets/images/coach_mac_portrait_1797955148023.jpg';
import type {FightStyleProfile} from './styles';
import type {BoxerProfile, FightResult, Opponent, PlayerProgress} from './types';

export const COACH_PORTRAIT_URL = coachMacPortraitUrl;
export const COACH_NAME = 'Coach Mac';
export const COACH_ROLE = 'Head Trainer';

export type CoachMood = 'encourage' | 'tactic' | 'warn' | 'hype';

export interface CoachMessage {
  text: string;
  mood: CoachMood;
}

export function getHomeCoachLine(
  progress: PlayerProgress,
  unspentPoints: number,
  level: number,
  worldChampWon: boolean,
): CoachMessage {
  if (worldChampWon || progress.journeyCompleted) {
    return {
      mood: 'hype',
      text: 'You did it, champ—every belt from the block to the world dome is yours! Keep sharpening your form.',
    };
  }
  if (!progress.trainingCompleted && progress.totalWins === 0) {
    return {
      mood: 'encourage',
      text: 'First day in the gym? Run through my Training drills before you step into the ring—footwork wins fights!',
    };
  }
  if (unspentPoints > 0) {
    return {
      mood: 'tactic',
      text: `You’ve got ${unspentPoints} unspent attribute ${unspentPoints === 1 ? 'point' : 'points'} waiting! Head to Boxer Studio to boost your speed, power, or guard.`,
    };
  }
  if (progress.totalLosses > progress.totalWins) {
    return {
      mood: 'encourage',
      text: 'Losses build iron chins, kid. Breathe, wait for the flash, slip clean, and answer with body hooks.',
    };
  }
  if (level >= 8) {
    return {
      mood: 'hype',
      text: 'The international crowd knows your name now. Stay sharp, change levels, and go claim that undisputed title!',
    };
  }
  return {
    mood: 'encourage',
    text: 'Hands high, chin tucked, alternate left and right. Every bout takes you one rung closer to the world stage!',
  };
}

export function getPreFightCoachBrief(
  opponent: Opponent,
  style: FightStyleProfile,
  boxer: BoxerProfile,
): CoachMessage {
  const highStat =
    boxer.stats.power >= boxer.stats.speed && boxer.stats.power >= boxer.stats.reflex
      ? 'Use your heavy power behind clean level changes—one solid counter cracks his jaw.'
      : boxer.stats.speed >= boxer.stats.reflex
        ? 'Your hand speed is your edge. Snap double jabs to the head and rip the body!'
        : 'Trust your reflexes—wait for the yellow glint, slip clean, and steal the round.';

  const styleAdvice: Record<FightStyleProfile['id'], string> = {
    brawler: `Watch ${opponent.name}’s heavy 2-hit bombs—work his ribs to drain his gas tank!`,
    counter_boxer: `${opponent.name} slips spam and snaps back fast! Alternate Head and Body strikes.`,
    pressure_swarmer: `Don’t freeze in guard—${opponent.name} chains 3-punch flurries! Slip sideways to counter.`,
    turtle_tank: `${opponent.name} locks down his shell tight. Mix zones or hold a blow to CRUSH it.`,
    showboat_trickster: `Ignore ${opponent.name}’s fake twitches! Hold your dodge until the real tell pops.`,
    sniper: `Respect ${opponent.name}’s lethal timing. Slip clean and you’ll earn a huge counter window.`,
    peek_a_boo: `${opponent.name} weaves low and explodes up with tight hooks! Wait for the deep head dip.`,
    southpaw_slick: `${opponent.name} boxes from an inverted southpaw rhythm—don’t lean blindly the same side!`,
    dirty_spoiler: `Watch below the belt! ${opponent.name} throws sneaky low blows—a Metal Cup turns it right back on him.`,
    body_snatcher: `${opponent.name} hunts your ribs to gas you out! Keep your stamina up and roll under hooks.`,
    outboxer_jabber: `${opponent.name} racks up fast double-jabs and slips clean—corner him with charged power!`,
    berserker_rush: `Careful below 45% HP! ${opponent.name} flips into RAGE MODE with faster flurries!`,
  };

  return {
    mood: 'tactic',
    text: `${styleAdvice[style.id]} Tell: ${style.tellLabel} — ${style.tellCue}. ${highStat}`,
  };
}

export interface LiveCoachContext {
  heroHpPct: number;
  heroStaminaPct: number;
  heroFatigued: boolean;
  heroStars: number;
  bossHpPct: number;
  bossFatigued?: boolean;
  bossEnraged?: boolean;
  bossInCombo?: boolean;
  bossDirtyLowBlow?: boolean;
  bossTellLabel?: string | null;
  bossStateLabel: string;
  bossKnockdowns: number;
  comboCount: number;
  round: number;
  judgeHeroScore: number;
  judgeBossScore: number;
  ultraKoReady?: boolean;
  ultraKoActive?: boolean;
  finishHimActive?: boolean;
  groundPoundActive?: boolean;
  replayActive?: boolean;
  knockdownTarget: 'hero' | 'boss' | null;
  heroDrySlipStreak?: number;
}

export function getLiveFightCoachTip(ctx: LiveCoachContext): CoachMessage {
  if (ctx.ultraKoActive) {
    return {mood: 'hype', text: 'SWEET MOTHER OF BOXING!! HIS SOUL LEFT THE RING — ULTRA K.O.!!'};
  }
  if (ctx.replayActive) {
    return {mood: 'hype', text: 'Textbook finishing combination! Watch that timing.'};
  }
  if (ctx.groundPoundActive) {
    return {mood: 'hype', text: 'Keep swinging until the ref waves it off!'};
  }
  if (ctx.ultraKoReady) {
    return {
      mood: 'hype',
      text: 'ONLY 1–3 HP LEFT! Unleash your Star Uppercut NOW for an ULTRA K.O.!!',
    };
  }
  if (ctx.finishHimActive) {
    return {mood: 'hype', text: 'NOW! Strike on the gold ring — or fire Star Uppercut for ULTRA K.O.!'};
  }
  if (ctx.knockdownTarget === 'hero') {
    return {mood: 'warn', text: 'Get up! Tap fast before ten!'};
  }
  if (ctx.knockdownTarget === 'boss') {
    return {mood: 'encourage', text: 'Breathe! Watch his eyes when he rises.'};
  }
  if (ctx.heroFatigued) {
    return {mood: 'warn', text: 'Gassed! Protect your ribs and slip to recover breath.'};
  }
  if (ctx.heroHpPct < 30) {
    return {mood: 'warn', text: 'Stay tight! Time guard on impact to parry.'};
  }
  if (ctx.bossFatigued) {
    return {mood: 'hype', text: 'He’s totally GASSED from your body work—pour it on!'};
  }
  if (ctx.comboCount >= 4) {
    return {mood: 'hype', text: `${ctx.comboCount} straight! Rip body hooks to drain his gas tank!`};
  }
  if (ctx.bossStateLabel === 'LOW BLOW!') {
    return {
      mood: 'hype',
      text: 'BOTH HANDS ARE DOWN!! Unload on his wide-open FACE right now—just watch the Ref!',
    };
  }
  if (ctx.bossStateLabel === 'STUNNED') {
    return {
      mood: 'hype',
      text: ctx.heroStars > 0 ? 'Stunned! Fire the Star Uppercut NOW!' : 'Wide open! Unload your fastest combo!',
    };
  }
  if (ctx.bossStateLabel === 'OPEN!') {
    return {mood: 'tactic', text: 'Counter window! Alternate left and right!'};
  }
  if (ctx.bossStateLabel === 'FEINT') {
    return {mood: 'tactic', text: 'Hold! That’s a feint—wait for the flash.'};
  }
  if (ctx.bossDirtyLowBlow && (ctx.bossStateLabel === 'DIRTY!' || ctx.bossStateLabel === 'INCOMING')) {
    return {mood: 'warn', text: 'SNEAKY LOW BLOW INCOMING! Slip sideways right now!'};
  }
  if (ctx.bossInCombo && (ctx.bossStateLabel === 'COMBO!' || ctx.bossStateLabel === 'INCOMING')) {
    return {mood: 'warn', text: 'Watch out — he’s chaining a follow-up! Keep dodging!'};
  }
  if (ctx.bossStateLabel === 'INCOMING' || ctx.bossStateLabel === 'COMBO!') {
    return {
      mood: 'warn',
      text: ctx.bossTellLabel
        ? `Incoming (${ctx.bossTellLabel})! Slip sideways or roll under!`
        : 'Incoming! Slip sideways or roll under!',
    };
  }
  if (ctx.bossEnraged && ctx.bossHpPct < 46) {
    return {
      mood: 'warn',
      text: 'He’s ENRAGED and throwing faster flurries—slip clean or drop a Star Uppercut!',
    };
  }
  if (ctx.heroStars >= 2) {
    return {mood: 'hype', text: 'Stars loaded! Drop him to 1–3 HP, then unleash Star Uppercut for an ULTRA K.O.!'};
  }
  if ((ctx.heroDrySlipStreak ?? 0) >= 2) {
    return {
      mood: 'warn',
      text: 'Stop panic-slipping! Wait for his real tell or he’ll trap you with a feint!',
    };
  }
  if (ctx.bossStateLabel === 'TIGHT SHELL' || ctx.bossStateLabel === 'SHELL!') {
    return {
      mood: 'tactic',
      text: 'Full tight shell! Taps bounce off—HOLD a punch to CRUSH it, or bait his swing and counter!',
    };
  }
  if (ctx.bossStateLabel === 'HIGH GUARD' || ctx.bossStateLabel === 'GUARD H') {
    return {
      mood: 'tactic',
      text: 'Gloves are glued HIGH—dig Body Hooks to his open ribs, then snap upstairs!',
    };
  }
  if (ctx.bossStateLabel === 'LOW GUARD' || ctx.bossStateLabel === 'GUARD L') {
    return {
      mood: 'tactic',
      text: 'Elbows tucked LOW—his chin is open! Snap crisp Jabs & Crosses upstairs!',
    };
  }
  if (ctx.heroStaminaPct < 35) {
    return {mood: 'warn', text: 'Low stamina! Reset your footing—don’t mash punches or dry slips!'};
  }
  if (ctx.bossKnockdowns >= 2) {
    return {mood: 'hype', text: 'One more knockdown ends it by TKO!'};
  }
  if (ctx.judgeBossScore > ctx.judgeHeroScore) {
    return {mood: 'tactic', text: 'Behind on cards—land counters to steal it!'};
  }
  if (ctx.round >= 3 && ctx.bossHpPct < 35) {
    return {mood: 'encourage', text: 'Final round—he’s fading! Finish strong!'};
  }
  if (ctx.round >= 2) {
    return {mood: 'encourage', text: 'Work his body! Every gut shot drains his stamina bar.'};
  }
  return {mood: 'encourage', text: 'Slip swings, rip body hooks to drain stamina, and breathe!'};
}

export interface CornerBreakContext {
  completedRound: number;
  nextRound: number;
  maxRounds: number;
  cardHero: number;
  cardBoss: number;
  totalHero: number;
  totalBoss: number;
  heroHpPct: number;
  bossHpPct: number;
  heroFouls: number;
  bossFatigued: boolean;
  bossEnraged: boolean;
  opponentName: string;
  style: FightStyleProfile;
}

export function getCornerBreakAdvice(ctx: CornerBreakContext): string {
  const firstName = ctx.opponentName.split(' ')[0];
  const isFinalRound = ctx.nextRound >= ctx.maxRounds;

  if (ctx.heroFouls >= 2) {
    return `Keep it clean, kid! One more foul and the Ref throws you out by DQ! Sip up, box smart, and aim above the belt!`;
  }
  if (isFinalRound && ctx.totalHero < ctx.totalBoss) {
    return `FINAL ROUND! You're behind ${ctx.totalHero}–${ctx.totalBoss} on the cards—sip fast and go hunting for the K.O.!`;
  }
  if (isFinalRound && ctx.totalHero > ctx.totalBoss) {
    return `FINAL ROUND! You lead ${ctx.totalHero}–${ctx.totalBoss}! Stay sharp, slip ${firstName}'s ${ctx.style.tellLabel.toLowerCase()}, and bring this home!`;
  }
  if (ctx.bossEnraged) {
    return `${firstName} just hit RAGE MODE—faster hands, heavier bombs! Wait for his ${ctx.style.tellLabel.toLowerCase()} and counter clean!`;
  }
  if (ctx.bossFatigued) {
    return `Drink up! ${firstName} is completely gassed from your body shots. Step in early next round and close the show!`;
  }
  if (ctx.cardHero > ctx.cardBoss) {
    return `Beautiful round (${ctx.cardHero}–${ctx.cardBoss})! Stay loose, keep mixing head & body, and watch his ${ctx.style.tellLabel.toLowerCase()}.`;
  }
  if (ctx.cardHero < ctx.cardBoss) {
    return `We dropped that round (${ctx.cardHero}–${ctx.cardBoss}). Catch your breath—wait for the ${ctx.style.tellLabel.toLowerCase()}, slip clean, and steal R${ctx.nextRound}!`;
  }
  if (ctx.heroHpPct < 45) {
    return `Even round—get that water in you! Keep your guard tight in R${ctx.nextRound} and rip ${firstName}'s ribs to slow him down.`;
  }
  return `Dead even (${ctx.cardHero}–${ctx.cardBoss})! ${firstName} fights ${ctx.style.shortTag}—read his ${ctx.style.tellLabel.toLowerCase()} and unleash charged hooks!`;
}

export function getPostFightCoachDebrief(
  result: FightResult,
  opponent: Opponent,
): CoachMessage {
  if (result.journeyCompletedNow) {
    return {
      mood: 'hype',
      text: 'I knew you had it in you from day one in that basement gym. Congratulations, Undisputed World Champion!',
    };
  }
  if (result.method === 'DQ') {
    return {
      mood: 'warn',
      text: `Whoa, kid—the Ref had no choice! Three fouls and you’re tossed out by DQ. Keep it clean, or lighten up on the shady gear next bout!`,
    };
  }
  if (!result.victory) {
    if (result.countersLanded < 3) {
      return {
        mood: 'encourage',
        text: `Tough break against ${opponent.name}. Spend your purse at the Shop for better gloves or ultralight gear, let him swing, and counter!`,
      };
    }
    return {
      mood: 'encourage',
      text: `You fought hard, kid! Spend any new attribute points on Chin or Guard, check out the Shop, and we take the rematch.`,
    };
  }
  if (result.method === 'ULTRA KO') {
    return {
      mood: 'hype',
      text: `UNBELIEVABLE ULTRA K.O.!! You blasted ${opponent.name} clean out of his boots—the ring doctor had to wave his soul back down from the rafters!`,
    };
  }
  if (result.leveledUp) {
    return {
      mood: 'hype',
      text: `That’s how you do it! You hit Level ${result.newLevel}—go invest those new attribute points right away!`,
    };
  }
  if (result.stageUnlocked) {
    return {
      mood: 'hype',
      text: `Big win! You earned your shot at the next stage. Bigger arenas, tougher rivals—I’m right in your corner.`,
    };
  }
  if (result.grade === 'S' || result.grade === 'A') {
    return {
      mood: 'hype',
      text: `Clinical boxing! Your head movement and combos had ${opponent.name} lost out there.`,
    };
  }
  return {
    mood: 'encourage',
    text: `Solid win on the books! Work on chaining alternating Head-Body combos to push your grade even higher.`,
  };
}

export type DrillId =
  | 'strikes'
  | 'charge'
  | 'combos'
  | 'slip'
  | 'duck'
  | 'parry'
  | 'stamina'
  | 'star'
  | 'finish';

export interface TrainingDrill {
  id: DrillId;
  number: number;
  title: string;
  shortTitle: string;
  mechanicTag: string;
  goalCount: number;
  goalLabel: string;
  coachIntro: string;
  coachHint: string;
  coachDone: string;
  controlsHint: string;
  sparringMode: 'idle' | 'hooks' | 'overheads' | 'mixed';
}

export const TRAINING_DRILLS: TrainingDrill[] = [
  {
    id: 'strikes',
    number: 1,
    title: 'Head & Body Strikes',
    shortTitle: 'Strikes',
    mechanicTag: 'Offense',
    goalCount: 4,
    goalLabel: 'Land 4 different zones (HL, HR, BL, BR)',
    coachIntro:
      'Let’s start with fundamentals. Tap for fast snaps and mix Head punches with Body hooks so opponents can’t read you!',
    coachHint: 'Tap U/I (or Q/E) for Head, J/K (or Z/X) for Body, or tap the buttons below.',
    coachDone: 'Crisp snaps! You know all four target zones.',
    controlsHint: 'Two-Hand: U/I Head · J/K Body · Classic: Q/E Head · Z/X Body',
    sparringMode: 'idle',
  },
  {
    id: 'charge',
    number: 2,
    title: 'Hold-to-Charge Power Blows',
    shortTitle: 'Charge',
    mechanicTag: 'Power',
    goalCount: 2,
    goalLabel: 'Unleash 2 Charged Power Blows (hold punch to coil)',
    coachIntro:
      'Hold any punch button or key to coil back for massive power—it drains stamina while charging, and a MAX Haymaker shatters guards!',
    coachHint: 'Hold U/I/J/K (or hold a punch button below) until your fist glows gold, then release! Tap Slip/Guard anytime to cancel.',
    coachDone: 'BOOM! Heavy power at the cost of stamina—time those haymakers wisely!',
    controlsHint: 'Hold any Punch to Charge · Release to Strike · Slip/Guard to Cancel',
    sparringMode: 'idle',
  },
  {
    id: 'combos',
    number: 3,
    title: 'Alternating Combos & Level Changes',
    shortTitle: 'Combos',
    mechanicTag: 'Flow',
    goalCount: 2,
    goalLabel: 'Chain 2 level-change combos (3+ hits)',
    coachIntro:
      'Never spam the same hand twice! Quick-tap alternating Left-Right and switch Head to Body for bonus speed and damage.',
    coachHint: 'Try Jab (Q/U) → Body R (X/K) → Cross (E/I), fast back-to-back!',
    coachDone: 'Beauty! That rhythm cuts right through tough guards.',
    controlsHint: 'Combo Bonus: Switch Left ↔ Right & Head ↔ Body',
    sparringMode: 'idle',
  },
  {
    id: 'slip',
    number: 4,
    title: 'Slip Sideways',
    shortTitle: 'Slips',
    mechanicTag: 'Defense',
    goalCount: 3,
    goalLabel: 'Slip 3 incoming hooks',
    coachIntro:
      'Don’t eat punches on the chin! When the sparring partner flashes yellow, slip away from the swing.',
    coachHint: 'Wait for the glint, then press A / ← (Slip Left) or D / → (Slip Right).',
    coachDone: 'Slick head movement! Clean slips even refill your stamina.',
    controlsHint: 'Keys: A / ← (Slip Left) · D / → (Slip Right)',
    sparringMode: 'hooks',
  },
  {
    id: 'duck',
    number: 5,
    title: 'Bob & Weave (Duck)',
    shortTitle: 'Duck',
    mechanicTag: 'Defense',
    goalCount: 2,
    goalLabel: 'Duck under 2 high swings',
    coachIntro:
      'Overhead bombs crush a held guard—but ducking drops you straight underneath for a nasty body counter!',
    coachHint: 'Watch for the overhead windup and tap S / ↓ right before impact.',
    coachDone: 'Clean roll! Remember: never duck straight into an uppercut.',
    controlsHint: 'Keys: S / ↓ (Duck / Roll Under)',
    sparringMode: 'overheads',
  },
  {
    id: 'parry',
    number: 6,
    title: 'High Guard & Timed Parry',
    shortTitle: 'Parry',
    mechanicTag: 'Timing',
    goalCount: 2,
    goalLabel: 'Block or Parry 2 incoming strikes',
    coachIntro:
      'Hold Guard to absorb pressure, or tap Guard RIGHT before impact to trigger a Parry that staggers the rival!',
    coachHint: 'Hold W / ↑ / Shift to guard, or tap right as his glove comes forward.',
    coachDone: 'Iron wrists! Higher Guard attribute widens that parry window.',
    controlsHint: 'Keys: W / ↑ / Shift (Hold Guard · Tap late for Parry)',
    sparringMode: 'hooks',
  },
  {
    id: 'stamina',
    number: 7,
    title: 'Stamina & Fatigue Control',
    shortTitle: 'Stamina',
    mechanicTag: 'Pacing',
    goalCount: 1,
    goalLabel: 'Land 1 counter after a clean slip or parry',
    coachIntro:
      'Over-charging or throwing wildly drains your Stamina bar until you gas out. Slip a swing, then counter for a stamina refund!',
    coachHint: 'Evade or Parry one shot, then immediately throw a fast punch back.',
    coachDone: 'Smart pacing! Clean counters keep your lungs full all 3 rounds.',
    controlsHint: 'Tip: Charging & holding guard drain or slow stamina recovery',
    sparringMode: 'mixed',
  },
  {
    id: 'star',
    number: 8,
    title: 'Star Uppercut & Ultra K.O.',
    shortTitle: 'Star KO',
    mechanicTag: 'Power',
    goalCount: 1,
    goalLabel: 'Earn a Star & land a Star Uppercut',
    coachIntro:
      'Clean counters and signature combos charge gold Stars. Cash them in with Space / Enter—and at 1–3 HP left, it unleashes ULTRA K.O.!!',
    coachHint: 'Press Space, Enter, or O (or tap Star Uppercut below) when you have a Star charge.',
    coachDone: 'BOOM! Save a Star for 1–3 HP remaining to blast rivals right out of their boots!',
    controlsHint: 'Keys: Space / Enter / O (Star Uppercut)',
    sparringMode: 'mixed',
  },
  {
    id: 'finish',
    number: 9,
    title: 'Finishers, Judges & Replay',
    shortTitle: 'Finishers',
    mechanicTag: 'Mastery',
    goalCount: 3,
    goalLabel: 'Land a 3-hit closing flurry',
    coachIntro:
      'When you drop a fighter low, time the shrinking gold ring to trigger FINISH HIM!, seal the bout, and watch your 5-punch slow-mo KO replay!',
    coachHint: 'Unload 3 rapid punches right now to complete your camp graduation.',
    coachDone: 'Graduation complete! You’re ready to climb from Block to World Finals.',
    controlsHint: 'Also remember: 3 judges score every round 10-point must!',
    sparringMode: 'idle',
  },
];
