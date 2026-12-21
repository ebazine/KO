import type {AttackPattern, BossAccessory, CircuitId, Opponent} from './types';

interface VillainSeed {
  id: string;
  circuit: CircuitId;
  rank: number;
  name: string;
  title: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  height: string;
  weight: string;
  record: string;
  tagline: string;
  tellHint: string;
  signatureMove: string;
  accessory: BossAccessory;
  build: 'lean' | 'broad' | 'titan';
  suitColor: string;
  trimColor: string;
  gloveColor: string;
  accentColor: string;
  skinColor?: string;
  hairColor?: string;
  hasMustache?: boolean;
  hasBeard?: boolean;
  hasCape?: boolean;
  hasMedals?: boolean;
  hasSparks?: boolean;
  hasScarf?: boolean;
}

const SKIN_POOL = ['#F4CBB0', '#E8BC9F', '#DBA886', '#C68B64', '#9A6341', '#6E4228'];
const HAIR_POOL = ['#111827', '#27272A', '#451A03', '#374151', '#7F1D1D', '#E5E7EB', '#92400E'];

function slugWord(name: string): string {
  const part = name.split(' ').pop() ?? 'BAM';
  return `${part.slice(0, 6).toUpperCase()}!`;
}

function buildPatterns(seed: VillainSeed): AttackPattern[] {
  const d = seed.difficulty;
  const windup = Math.max(360, 790 - d * 82);
  const strike = Math.max(125, 225 - d * 18);
  const recovery = Math.max(350, 690 - d * 68);
  const dmg = 14 + d * 4;
  const feint = d <= 1 ? 0 : Math.min(0.36, (d - 1) * 0.08);
  const glint = Math.min(0.72, 0.54 + d * 0.036);

  const list: AttackPattern[] = [
    {
      id: `${seed.id}_l`,
      label: `${seed.name.split(' ')[0]} Hook L`,
      kind: 'left_hook',
      windupMs: windup,
      strikeMs: strike,
      recoveryMs: recovery,
      damage: dmg,
      avoid: 'right',
      feintChance: feint,
      glintTiming: glint,
      allowCounterStar: true,
      comicWord: slugWord(seed.name),
    },
    {
      id: `${seed.id}_r`,
      label: `${seed.name.split(' ')[0]} Hook R`,
      kind: 'right_hook',
      windupMs: Math.max(350, windup - 12),
      strikeMs: strike,
      recoveryMs: recovery,
      damage: dmg + 1,
      avoid: 'left',
      feintChance: feint,
      glintTiming: glint,
      allowCounterStar: true,
      comicWord: 'CRACK!',
    },
    {
      id: `${seed.id}_sig`,
      label: seed.signatureMove,
      kind:
        seed.build === 'titan'
          ? 'overhead'
          : d >= 4
            ? 'double_jab'
            : d % 2 === 0
              ? 'uppercut'
              : 'body_sweep',
      windupMs: Math.max(340, windup + (seed.build === 'titan' ? 60 : -18)),
      strikeMs: strike,
      recoveryMs: Math.max(340, recovery + 25),
      damage: dmg + 4,
      avoid: seed.build === 'titan' ? 'duck' : d >= 4 ? 'left' : 'either_side',
      feintChance: Math.min(0.4, feint + 0.05),
      glintTiming: glint,
      allowCounterStar: true,
      comicWord: 'KA-POW!',
    },
  ];

  if (d >= 3) {
    list.push({
      id: `${seed.id}_f`,
      label: d >= 5 ? 'Brutal Rush' : 'Fierce Flurry',
      kind: d >= 4 ? 'double_jab' : 'uppercut',
      windupMs: Math.max(320, windup - 45),
      strikeMs: Math.max(120, strike - 15),
      recoveryMs: Math.max(330, recovery - 40),
      damage: dmg + 3,
      avoid: d % 2 === 0 ? 'right' : 'either_side',
      feintChance: Math.min(0.42, feint + 0.06),
      glintTiming: glint,
      allowCounterStar: true,
      comicWord: 'SMASH!',
    });
  }

  return list;
}

function hydrateVillain(seed: VillainSeed, idx: number): Opponent {
  const d = seed.difficulty;
  return {
    id: seed.id,
    circuit: seed.circuit,
    rank: seed.rank,
    name: seed.name,
    title: seed.title,
    difficulty: d,
    height: seed.height,
    weight: seed.weight,
    record: seed.record,
    tagline: seed.tagline,
    tellHint: seed.tellHint,
    signatureMove: seed.signatureMove,
    maxHp: Math.round((115 + d * 42 + (seed.build === 'titan' ? 28 : seed.build === 'broad' ? 12 : 0)) * (1 + (seed.rank % 5) * 0.04)),
    scale: seed.build === 'titan' ? 1.15 : seed.build === 'broad' ? 1.07 : 1.0,
    skinColor: seed.skinColor ?? SKIN_POOL[idx % SKIN_POOL.length],
    hairColor: seed.hairColor ?? HAIR_POOL[(idx * 3) % HAIR_POOL.length],
    suitColor: seed.suitColor,
    trimColor: seed.trimColor,
    gloveColor: seed.gloveColor,
    accentColor: seed.accentColor,
    accessory: seed.accessory,
    hasMustache: seed.hasMustache,
    hasBeard: seed.hasBeard,
    hasCape: seed.hasCape,
    hasMedals: seed.hasMedals,
    hasSparks: seed.hasSparks,
    hasScarf: seed.hasScarf,
    build: seed.build,
    idleSpeed: 0.95 + d * 0.2,
    attackDelayMin: Math.max(480, 1520 - d * 210),
    attackDelayMax: Math.max(820, 2240 - d * 270),
    guardChance: Math.min(0.76, 0.34 + d * 0.085),
    counterHitsAllowed: d >= 4 ? 3 : d === 1 ? 4 : 3,
    knockdownRecoveryBase: 3.1 + d * 0.95,
    patterns: buildPatterns(seed),
  };
}

// 17 New TV Villain Mode Fighters (ranks 4..20)
const TV_SEEDS: VillainSeed[] = [
  {id:'captain-commercial',circuit:'tv',rank:4,name:'Captain Commercial',title:'Ad-Break Menace',difficulty:1,height:'6\'0"',weight:'204 lbs',record:'16-6',tagline:'Refuses to let any round go 30 seconds without shouting a slogan.',tellHint:'His grin stretches right before a wide left hook—slip right!',signatureMove:'Jingle Haymaker',accessory:'shades_pomp',build:'lean',suitColor:'#1D4ED8',trimColor:'#FDE047',gloveColor:'#DC2626',accentColor:'#FDE047',hasCape:true},
  {id:'sir-rerun',circuit:'tv',rank:5,name:'Sir Rerun',title:'Syndication Snooze',difficulty:1,height:'5\'11"',weight:'192 lbs',record:'13-7',tagline:'Throws the exact same punch every Tuesday at 4 PM.',tellHint:'Two slow left hooks in a row—read the rhythm and counter.',signatureMove:'Encore Cross',accessory:'monocle_cape',build:'lean',suitColor:'#4C1D95',trimColor:'#E5E7EB',gloveColor:'#9333EA',accentColor:'#C084FC',hasMustache:true},
  {id:'wanda-weather',circuit:'tv',rank:6,name:'Wally Forecast',title:'Storm-Front Anchor',difficulty:2,height:'6\'1"',weight:'210 lbs',record:'19-5',tagline:'Calls for a 100% chance of cartoonish thunder hooks.',tellHint:'Points his shoulder high before his gust sweep—duck low!',signatureMove:'Hurricane Hook',accessory:'shades_pomp',build:'broad',suitColor:'#0F766E',trimColor:'#F59E0B',gloveColor:'#0284C7',accentColor:'#38BDF8',hasSparks:true},
  {id:'mr-infomercial',circuit:'tv',rank:7,name:'Billy Flex-Tape',title:'Midnight Pitchman',difficulty:2,height:'6\'2"',weight:'222 lbs',record:'22-4',tagline:'Yells "But wait, there is more!" right before every combo.',tellHint:'Watch for the double-swing glint after his smirk.',signatureMove:'As-Seen Slam',accessory:'parade_cap',build:'broad',suitColor:'#7C2D12',trimColor:'#FACC15',gloveColor:'#DC2626',accentColor:'#FACC15',hasBeard:true},
  {id:'professor-plot-hole',circuit:'tv',rank:8,name:'Prof. Plot-Hole',title:'Continuity Menace',difficulty:2,height:'6\'0"',weight:'196 lbs',record:'20-6',tagline:'Fights with zero logic and three absurd plot twists.',tellHint:'Feints once on his right hook—wait for the true flash.',signatureMove:'Retcon Upper',accessory:'brass_goggles',build:'lean',suitColor:'#1E293B',trimColor:'#38BDF8',gloveColor:'#E11D48',accentColor:'#38BDF8',hasMustache:true},
  {id:'duke-daytime',circuit:'tv',rank:9,name:'Duke Daytime',title:'Melodrama Heavyweight',difficulty:2,height:'6\'3"',weight:'228 lbs',record:'24-4',tagline:'Swoons dramatically every time his cape gets touched.',tellHint:'Sweeps low before lunging overhead—keep moving.',signatureMove:'Gasp Drop',accessory:'monocle_cape',build:'broad',suitColor:'#7F1D1D',trimColor:'#F59E0B',gloveColor:'#111827',accentColor:'#F59E0B',hasCape:true},
  {id:'rex-reality',circuit:'tv',rank:10,name:'Rex Reality',title:'Elimination Host',difficulty:3,height:'6\'2"',weight:'220 lbs',record:'27-3',tagline:'Votes fighters off the canvas with blinding studio glare.',tellHint:'His visor sparks early before rapid double jabs.',signatureMove:'Voted-Off Volley',accessory:'tv_visor',build:'broad',suitColor:'#312E81',trimColor:'#F43F5E',gloveColor:'#F43F5E',accentColor:'#38BDF8',hasSparks:true},
  {id:'baron-clickbait',circuit:'tv',rank:11,name:'Baron Clickbait',title:'Viral Shock Mogul',difficulty:3,height:'6\'1"',weight:'208 lbs',record:'28-3',tagline:'Promises an unbelievable left hook—and delivers two.',tellHint:'Fast head feint precedes his lightning right cross.',signatureMove:'Thumbnail Smash',accessory:'shades_pomp',build:'lean',suitColor:'#0F172A',trimColor:'#FDE047',gloveColor:'#EF4444',accentColor:'#FDE047',hasScarf:true},
  {id:'lord-livestream',circuit:'tv',rank:12,name:'Lord Livestream',title:'Chat-Fueled Tyrant',difficulty:3,height:'6\'0"',weight:'200 lbs',record:'29-2',tagline:'Charges up whenever the pretend chat spams lightning bolts.',tellHint:'Stay patient during his feint twitch—punish recovery.',signatureMove:'Super-Chat Slam',accessory:'tv_visor',build:'lean',suitColor:'#1E1B4B',trimColor:'#22D3EE',gloveColor:'#F59E0B',accentColor:'#22D3EE',hasSparks:true},
  {id:'mad-anchor',circuit:'tv',rank:13,name:'Breaking Ned',title:'Doom-Scroll Broadcaster',difficulty:3,height:'6\'3"',weight:'236 lbs',record:'30-2',tagline:'Turns every weather map into a boxing blueprint.',tellHint:'Overhead desk-slam leaves his ribs wide open.',signatureMove:'Red-Ticker Crash',accessory:'monocle_cape',build:'broad',suitColor:'#374151',trimColor:'#DC2626',gloveColor:'#B91C1C',accentColor:'#DC2626',hasMustache:true},
  {id:'king-karaoke',circuit:'tv',rank:14,name:'King Karaoke',title:'Auto-Tune Destroyer',difficulty:4,height:'6\'4"',weight:'244 lbs',record:'35-1',tagline:'Hits high notes and jawbones at the exact same volume.',tellHint:'Fast feints followed by uppercuts—slip cleanly!',signatureMove:'Encore Earthquake',accessory:'shades_pomp',build:'broad',suitColor:'#581C87',trimColor:'#FDE047',gloveColor:'#DB2777',accentColor:'#FDE047',hasCape:true},
  {id:'sarge-spoiler',circuit:'tv',rank:15,name:'Sarge Spoiler',title:'Ending Ruiner',difficulty:4,height:'6\'3"',weight:'250 lbs',record:'36-2',tagline:'Tells you how the round ends while winding up his haymaker.',tellHint:'Mix head and body shots to crack his tight high guard.',signatureMove:'Finale Breaker',accessory:'parade_cap',build:'titan',suitColor:'#1F2937',trimColor:'#F59E0B',gloveColor:'#DC2626',accentColor:'#F59E0B',hasBeard:true},
  {id:'dr-static',circuit:'tv',rank:16,name:'Doctor Static',title:'Cathode Demon',difficulty:4,height:'6\'4"',weight:'238 lbs',record:'37-1',tagline:'Flickers like a haunted channel before whipping combos.',tellHint:'Watch for his crisp spark glint on double jabs.',signatureMove:'White-Noise Blitz',accessory:'tv_visor',build:'broad',suitColor:'#09090B',trimColor:'#38BDF8',gloveColor:'#0284C7',accentColor:'#38BDF8',hasSparks:true,hasCape:true},
  {id:'phantom-prime',circuit:'tv',rank:17,name:'Phantom Prime-Time',title:'Sweep-Week Shadow',difficulty:4,height:'6\'2"',weight:'218 lbs',record:'39-1',tagline:'Vanishes behind studio smoke and swings razor hooks.',tellHint:'Dodge opposite the bright flare—don’t panic block.',signatureMove:'Midnight Ratings KO',accessory:'monocle_cape',build:'lean',suitColor:'#18181B',trimColor:'#E11D48',gloveColor:'#9F1239',accentColor:'#E11D48',hasCape:true,hasScarf:true},
  {id:'titan-telly',circuit:'tv',rank:18,name:'Titan Telly',title:'Jumbotron Giant',difficulty:5,height:'6\'8"',weight:'305 lbs',record:'44-0',tagline:'Built like a stadium scoreboard strapped to iron shoulders.',tellHint:'Duck his gigantic overhead smash and fire back fast.',signatureMove:'Screen-Breaker Drop',accessory:'tv_visor',build:'titan',suitColor:'#1E293B',trimColor:'#FACC15',gloveColor:'#DC2626',accentColor:'#FACC15',hasSparks:true},
  {id:'emperor-encore',circuit:'tv',rank:19,name:'Emperor Encore',title:'Final Season Sovereign',difficulty:5,height:'6\'6"',weight:'282 lbs',record:'47-0',tagline:'Refuses to let the credits roll until you hit the canvas.',tellHint:'Relentless feints—save stars to shatter his windup.',signatureMove:'Cancellation Notice',accessory:'grand_crown',build:'titan',suitColor:'#450A0A',trimColor:'#F59E0B',gloveColor:'#111827',accentColor:'#F59E0B',hasCape:true,hasMustache:true},
  {id:'omega-broadcast',circuit:'tv',rank:20,name:'Omega Broadcast',title:'Prime-Time God-King',difficulty:5,height:'6\'7"',weight:'292 lbs',record:'52-0',tagline:'Hijacks every ring light in the galaxy for lethal combos.',tellHint:'Only perfect slips open his impossible iron guard.',signatureMove:'Signal Apocalypse',accessory:'tv_visor',build:'titan',suitColor:'#0C0A18',trimColor:'#FDE047',gloveColor:'#DC2626',accentColor:'#38BDF8',hasCape:true,hasSparks:true},
];

// 17 New Syndicate / Chaos Mode Fighters (ranks 4..20)
const SYNDICATE_SEEDS: VillainSeed[] = [
  {id:'sparky-sputter',circuit:'syndicate',rank:4,name:'Sparky Sputter',title:'Short-Circuit Goof',difficulty:1,height:'5\'9"',weight:'202 lbs',record:'15-6',tagline:'Trips over his own extension cord between thunder jabs.',tellHint:'Huge goofy windup—dodge right and unload body hooks.',signatureMove:'Toaster Pop',accessory:'fuse_helmet',build:'broad',suitColor:'#52525B',trimColor:'#F59E0B',gloveColor:'#EA580C',accentColor:'#F59E0B',hasSparks:true},
  {id:'clank-wrench',circuit:'syndicate',rank:5,name:'Clank Wrench',title:'Boiler-Room Brawler',difficulty:2,height:'6\'1"',weight:'234 lbs',record:'20-5',tagline:'Tights his own lug nuts with whistling steam hooks.',tellHint:'Listen for his loud glint before the overhead pipe slam.',signatureMove:'Pipe-Wrench Drop',accessory:'brass_goggles',build:'broad',suitColor:'#44403C',trimColor:'#FBBF24',gloveColor:'#B45309',accentColor:'#FBBF24',hasBeard:true},
  {id:'nitro-nick',circuit:'syndicate',rank:6,name:'Nitro Nick',title:'Pinball Saboteur',difficulty:2,height:'5\'11"',weight:'198 lbs',record:'23-4',tagline:'Bounces off the ropes like a runaway bumper car.',tellHint:'Quick feint before his right whip—watch the glint.',signatureMove:'Bumper Hook',accessory:'fuse_helmet',build:'lean',suitColor:'#7F1D1D',trimColor:'#FDE047',gloveColor:'#DC2626',accentColor:'#FDE047',hasScarf:true},
  {id:'gizmo-grunt',circuit:'syndicate',rank:7,name:'Gizmo Grunt',title:'Spring-Glove Menace',difficulty:2,height:'6\'0"',weight:'215 lbs',record:'21-4',tagline:'Coils his comic-book gauntlets back two extra feet.',tellHint:'Body shots open his middle whenever he guards high.',signatureMove:'Piston Punch',accessory:'brass_goggles',build:'broad',suitColor:'#1F2937',trimColor:'#22C55E',gloveColor:'#15803D',accentColor:'#22C55E',hasSparks:true},
  {id:'tnt-tony',circuit:'syndicate',rank:8,name:'Dynamo Tony',title:'Firework Buffoon',difficulty:2,height:'6\'2"',weight:'242 lbs',record:'24-3',tagline:'Sparks fly off his boots every time he stomps.',tellHint:'Duck his sweeping haymaker and answer with a combo.',signatureMove:'Roman-Candle Slam',accessory:'fuse_helmet',build:'titan',suitColor:'#3F3F46',trimColor:'#F97316',gloveColor:'#DC2626',accentColor:'#F97316',hasMustache:true,hasSparks:true},
  {id:'iron-piston',circuit:'syndicate',rank:9,name:'Iron Piston',title:'Foundry Heavy',difficulty:3,height:'6\'4"',weight:'268 lbs',record:'29-2',tagline:'Swings like a cartoon factory press gone berserk.',tellHint:'Big guard—mix low hooks and head jabs cleanly.',signatureMove:'Hydraulic Press',accessory:'armored_helm',build:'titan',suitColor:'#27272A',trimColor:'#EAB308',gloveColor:'#7F1D1D',accentColor:'#EAB308',hasSparks:true},
  {id:'cobalt-coil',circuit:'syndicate',rank:10,name:'Cobalt Coil',title:'Arc-Lightning Rogue',difficulty:3,height:'6\'1"',weight:'212 lbs',record:'30-3',tagline:'Crackles with blue comic lightning before rapid jabs.',tellHint:'Expect double jabs followed by a snap uppercut.',signatureMove:'Arc-Flash Flurry',accessory:'brass_goggles',build:'lean',suitColor:'#1E3A8A',trimColor:'#38BDF8',gloveColor:'#0EA5E9',accentColor:'#38BDF8',hasScarf:true,hasSparks:true},
  {id:'magnet-mike',circuit:'syndicate',rank:11,name:'Magnet Mike',title:'Scrapyard Tyrant',difficulty:3,height:'6\'3"',weight:'258 lbs',record:'31-2',tagline:'Swears his gloves are pulled straight to your chin.',tellHint:'Bait his wide overhead drop, duck, and punish.',signatureMove:'Junkyard Crusher',accessory:'armored_helm',build:'broad',suitColor:'#334155',trimColor:'#F43F5E',gloveColor:'#991B1B',accentColor:'#F43F5E',hasBeard:true},
  {id:'hazard-hank',circuit:'syndicate',rank:12,name:'Hazard Hank',title:'Caution-Tape Brute',difficulty:3,height:'6\'4"',weight:'264 lbs',record:'32-2',tagline:'Wears warning stripes on his knuckles for a reason.',tellHint:'Watch for his shoulder roll feint before the hook.',signatureMove:'Zone-Zero Smash',accessory:'fuse_helmet',build:'titan',suitColor:'#CA8A04',trimColor:'#111827',gloveColor:'#18181B',accentColor:'#FACC15',hasSparks:true},
  {id:'razor-rivet',circuit:'syndicate',rank:13,name:'Rivet Rebel',title:'Tunnel Tactician',difficulty:4,height:'6\'2"',weight:'226 lbs',record:'35-1',tagline:'Reads repeated combos fast and counters with wicked speed.',tellHint:'Vary head and body attacks to keep him guessing.',signatureMove:'Crossfire Upper',accessory:'brass_goggles',build:'lean',suitColor:'#18181B',trimColor:'#F97316',gloveColor:'#EA580C',accentColor:'#F97316',hasScarf:true},
  {id:'voltaire-x',circuit:'syndicate',rank:14,name:'Baron Voltaire',title:'Storm-Tower Boss',difficulty:4,height:'6\'3"',weight:'238 lbs',record:'37-1',tagline:'Calls down cartoon lightning arcs inside the ropes.',tellHint:'High guard blocks jabs—rip the body then go high.',signatureMove:'Mega-Volt Hook',accessory:'armored_helm',build:'broad',suitColor:'#172554',trimColor:'#FDE047',gloveColor:'#1D4ED8',accentColor:'#FDE047',hasCape:true,hasSparks:true},
  {id:'crusher-cinder',circuit:'syndicate',rank:15,name:'Cinder Crusher',title:'Furnace Juggernaut',difficulty:4,height:'6\'6"',weight:'296 lbs',record:'39-1',tagline:'Leaves glowing scorch marks across every turnbuckle.',tellHint:'His windup feint is razor-fast—slip on the glint.',signatureMove:'Magma Drop',accessory:'armored_helm',build:'titan',suitColor:'#450A0A',trimColor:'#F97316',gloveColor:'#B91C1C',accentColor:'#F97316',hasSparks:true},
  {id:'shogun-shrapnel',circuit:'syndicate',rank:16,name:'Shogun Scrap',title:'Iron-Mask Outlaw',difficulty:4,height:'6\'4"',weight:'255 lbs',record:'41-0',tagline:'Fights in a clanking samurai-meets-boiler comic mask.',tellHint:'Slips straight punches—use hooks and timed counters.',signatureMove:'Steel-Storm Cut',accessory:'armored_helm',build:'broad',suitColor:'#1C1917',trimColor:'#DC2626',gloveColor:'#7F1D1D',accentColor:'#F59E0B',hasCape:true,hasScarf:true},
  {id:'dr-doomscroll',circuit:'syndicate',rank:17,name:'Doctor Reactor',title:'Coil-Suite Overlord',difficulty:5,height:'6\'5"',weight:'272 lbs',record:'44-0',tagline:'Runs on pure cartoon voltage and zero mercy.',tellHint:'Ultra-fast double jabs—stay disciplined on defense.',signatureMove:'Core Overload',accessory:'brass_goggles',build:'titan',suitColor:'#064E3B',trimColor:'#FDE047',gloveColor:'#10B981',accentColor:'#FDE047',hasSparks:true,hasCape:true},
  {id:'dread-engine',circuit:'syndicate',rank:18,name:'Dread Engine',title:'Runaway Freight Boss',difficulty:5,height:'6\'7"',weight:'310 lbs',record:'46-0',tagline:'Built like a screaming comic locomotive on boxing boots.',tellHint:'Never spam the same punch twice or he slips & blasts back.',signatureMove:'Locomotive Smash',accessory:'armored_helm',build:'titan',suitColor:'#18181B',trimColor:'#EF4444',gloveColor:'#DC2626',accentColor:'#F59E0B',hasSparks:true},
  {id:'syndicate-zero',circuit:'syndicate',rank:19,name:'Agent Zero-Volt',title:'Shadow Syndicate Ace',difficulty:5,height:'6\'2"',weight:'224 lbs',record:'49-0',tagline:'Moves like static electricity and hits like a sledge.',tellHint:'His triple-speed feints demand flawless slip timing.',signatureMove:'Blackout Barrage',accessory:'tv_visor',build:'lean',suitColor:'#09090B',trimColor:'#FACC15',gloveColor:'#B91C1C',accentColor:'#FACC15',hasScarf:true,hasSparks:true},
  {id:'cataclysm-prime',circuit:'syndicate',rank:20,name:'Cataclysm Prime',title:'Omega Chaos Titan',difficulty:5,height:'6\'9"',weight:'328 lbs',record:'54-0',tagline:'Upgraded armor, triple sparks, and zero weak rounds.',tellHint:'Save every Star and nail slip-counters to crack him.',signatureMove:'End-Times Quake',accessory:'armored_helm',build:'titan',suitColor:'#0F0A0A',trimColor:'#F97316',gloveColor:'#111827',accentColor:'#DC2626',hasCape:true,hasSparks:true},
];

// 16 New Dictators Mode Fighters (ranks 4..19)
const DICTATOR_SEEDS: VillainSeed[] = [
  {id:'colonel-ego',circuit:'dictators',rank:4,name:'Colonel Confetti',title:'Self-Promoted Hero',difficulty:2,height:'6\'0"',weight:'228 lbs',record:'20-4',tagline:'Pinned forty tin ribbons to his satin boxing robe.',tellHint:'His chin rises high before his proud right cross.',signatureMove:'Salute Upper',accessory:'parade_cap',build:'broad',suitColor:'#3F6212',trimColor:'#FDE047',gloveColor:'#DC2626',accentColor:'#FDE047',hasMustache:true,hasMedals:true},
  {id:'major-mirror',circuit:'dictators',rank:5,name:'Major Mirror',title:'Narcissist Brass',difficulty:2,height:'6\'1"',weight:'224 lbs',record:'23-3',tagline:'Checks his mustache reflection inside the opponent’s gloves.',tellHint:'Feints once left—don’t dodge until the bright flash.',signatureMove:'Vanity Sweep',accessory:'beret_medals',build:'broad',suitColor:'#450A0A',trimColor:'#F59E0B',gloveColor:'#991B1B',accentColor:'#F59E0B',hasMustache:true,hasMedals:true},
  {id:'count-curfew',circuit:'dictators',rank:6,name:'Count Curfew',title:'Bedtime Enforcer',difficulty:3,height:'6\'3"',weight:'246 lbs',record:'26-3',tagline:'Blows a brass whistle whenever a round passes 60 seconds.',tellHint:'Strong high guard—drop hooks into his midsection.',signatureMove:'Lights-Out Decree',accessory:'parade_cap',build:'broad',suitColor:'#1E293B',trimColor:'#EAB308',gloveColor:'#B91C1C',accentColor:'#EAB308',hasMedals:true,hasCape:true},
  {id:'duke-statue',circuit:'dictators',rank:7,name:'Duke Monument',title:'Marble-Jaw Tyrant',difficulty:3,height:'6\'4"',weight:'268 lbs',record:'29-2',tagline:'Demanded his own bust carved into every corner post.',tellHint:'Slow colossal overhead—duck low and explode up.',signatureMove:'Plinth Smash',accessory:'grand_crown',build:'titan',suitColor:'#374151',trimColor:'#F59E0B',gloveColor:'#1C1917',accentColor:'#F59E0B',hasBeard:true,hasMedals:true},
  {id:'baron-bureaucrat',circuit:'dictators',rank:8,name:'Baron Rubberstamp',title:'Paperwork Despot',difficulty:3,height:'6\'2"',weight:'236 lbs',record:'28-2',tagline:'Stamps "DENIED" on your chin with heavy crimson gloves.',tellHint:'Adapts fast to jab spam—alternate body & head.',signatureMove:'Red-Tape Drop',accessory:'monocle_cape',build:'broad',suitColor:'#1E3A5F',trimColor:'#F59E0B',gloveColor:'#DC2626',accentColor:'#F59E0B',hasMustache:true,hasCape:true,hasMedals:true},
  {id:'captain-censored',circuit:'dictators',rank:9,name:'Captain Redacted',title:'Black-Bar Tyrant',difficulty:3,height:'6\'3"',weight:'244 lbs',record:'31-2',tagline:'Brings a giant marker to blot out the scoreboard.',tellHint:'Sharp double jabs—slip twice before countering.',signatureMove:'Strike-Through Hook',accessory:'beret_medals',build:'broad',suitColor:'#18181B',trimColor:'#DC2626',gloveColor:'#DC2626',accentColor:'#DC2626',hasMedals:true,hasScarf:true},
  {id:'marshal-megaphone',circuit:'dictators',rank:10,name:'Marshal Megaphone',title:'Volume Supreme',difficulty:4,height:'6\'4"',weight:'260 lbs',record:'34-1',tagline:'Shouts his own entrance music through a brass horn.',tellHint:'Watch for his sweeping body hook after a head feint.',signatureMove:'Sonic Edict',accessory:'parade_cap',build:'titan',suitColor:'#14532D',trimColor:'#FACC15',gloveColor:'#B91C1C',accentColor:'#FACC15',hasMustache:true,hasMedals:true},
  {id:'prince-parade',circuit:'dictators',rank:11,name:'Prince Parade',title:'Gilded Tank Heir',difficulty:4,height:'6\'3"',weight:'252 lbs',record:'36-1',tagline:'Rides into the ring on a golden tricycle of pure ego.',tellHint:'Fast directional blocks—use slip-counters to open him.',signatureMove:'Royal March',accessory:'grand_crown',build:'broad',suitColor:'#4C1D95',trimColor:'#FDE047',gloveColor:'#D97706',accentColor:'#FDE047',hasCape:true,hasMedals:true},
  {id:'general-granite',circuit:'dictators',rank:12,name:'General Granite',title:'Iron-Chin Warlord',difficulty:4,height:'6\'6"',weight:'294 lbs',record:'39-1',tagline:'Carved his abs out of comic-book coliseum marble.',tellHint:'Brutal overhead hits—never try to guard through them.',signatureMove:'Boulder Salute',accessory:'armored_helm',build:'titan',suitColor:'#292524',trimColor:'#EAB308',gloveColor:'#7F1D1D',accentColor:'#EAB308',hasBeard:true,hasMedals:true},
  {id:'tsar-tantrum',circuit:'dictators',rank:13,name:'Tsar Tantrum',title:'Imperial Crybaby',difficulty:4,height:'6\'5"',weight:'278 lbs',record:'41-1',tagline:'Throws his golden crown across the room after every miss.',tellHint:'Punishes sloppy timing immediately with fast hooks.',signatureMove:'Royal Meltdown',accessory:'grand_crown',build:'titan',suitColor:'#7F1D1D',trimColor:'#FDE047',gloveColor:'#18181B',accentColor:'#FDE047',hasBeard:true,hasCape:true,hasMedals:true},
  {id:'kaiser-kronos',circuit:'dictators',rank:14,name:'Kaiser Kronos',title:'Iron Clock Despot',difficulty:4,height:'6\'5"',weight:'282 lbs',record:'42-0',tagline:'Makes every round tick twice as fast with booming strikes.',tellHint:'Wait out his feint rhythm—counter the second glint.',signatureMove:'Curfew Quake',accessory:'parade_cap',build:'titan',suitColor:'#1F2937',trimColor:'#F59E0B',gloveColor:'#991B1B',accentColor:'#F59E0B',hasMustache:true,hasMedals:true,hasCape:true},
  {id:'archduke-absurd',circuit:'dictators',rank:15,name:'Archduke Absurd',title:'Velvet Tyrant',difficulty:5,height:'6\'4"',weight:'268 lbs',record:'45-0',tagline:'Rules an imaginary island shaped like his own boot.',tellHint:'Tight slipping and fast retaliation—mix every punch.',signatureMove:'Imperial Decree',accessory:'monocle_cape',build:'titan',suitColor:'#581C87',trimColor:'#F59E0B',gloveColor:'#DC2626',accentColor:'#F59E0B',hasMustache:true,hasCape:true,hasMedals:true},
  {id:'dictator-doom',circuit:'dictators',rank:16,name:'Overlord Obsidian',title:'Coliseum Iron Fist',difficulty:5,height:'6\'7"',weight:'306 lbs',record:'48-0',tagline:'Wears solid black parade armor forged inside a volcano.',tellHint:'Save KO Uppercuts for true counter-stagger windows.',signatureMove:'Iron Dynasty',accessory:'armored_helm',build:'titan',suitColor:'#09090B',trimColor:'#DC2626',gloveColor:'#B91C1C',accentColor:'#DC2626',hasCape:true,hasMedals:true,hasSparks:true},
  {id:'supreme-saber',circuit:'dictators',rank:17,name:'Supreme Saber',title:'Five-Star Destroyer',difficulty:5,height:'6\'6"',weight:'288 lbs',record:'51-0',tagline:'Pinned five stars to each knuckle just to intimidate refs.',tellHint:'Lightning double jabs into devastating uppercuts.',signatureMove:'Martial Law KO',accessory:'beret_medals',build:'titan',suitColor:'#3F0D12',trimColor:'#FDE047',gloveColor:'#111827',accentColor:'#FDE047',hasMustache:true,hasMedals:true,hasCape:true},
  {id:'tyrant-monolith',circuit:'dictators',rank:18,name:'Titan Monolith',title:'Statue Come-to-Life',difficulty:5,height:'6\'10"',weight:'340 lbs',record:'53-0',tagline:'Towers over the lights like a walking granite palace.',tellHint:'One clean duck can win the exchange—never mistime!',signatureMove:'Coliseum Collapse',accessory:'grand_crown',build:'titan',suitColor:'#1C1917',trimColor:'#F59E0B',gloveColor:'#991B1B',accentColor:'#F59E0B',hasBeard:true,hasCape:true,hasMedals:true},
  {id:'god-emperor-ego',circuit:'dictators',rank:19,name:'God-Emperor Ego',title:'Impossible Final Boss',difficulty:5,height:'6\'11"',weight:'350 lbs',record:'60-0',tagline:'Declared himself undefeated champion of all history yesterday.',tellHint:'Absolute mastery required: slip, mix high/low, and unleash KO combos.',signatureMove:'Sovereign Annihilation',accessory:'grand_crown',build:'titan',suitColor:'#0A070D',trimColor:'#FDE047',gloveColor:'#DC2626',accentColor:'#DC2626',hasBeard:true,hasCape:true,hasMedals:true,hasSparks:true},
];

export const EXTRA_VILLAINS: Opponent[] = [...TV_SEEDS, ...SYNDICATE_SEEDS, ...DICTATOR_SEEDS].map(
  hydrateVillain,
);
