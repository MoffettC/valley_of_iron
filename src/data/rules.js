// The rules of the rebuild (rules draft "Valley of Iron combat rebuild", 2026-12-27). Every number lives here.
import { POINTS } from './strongpoints.js';

export const TURNS = 16;

// Units: Attack (str) is what a unit adds to its side's sum in a fight, HP how much damage it takes to destroy.
export const UNITS = {
  legion: { side: 'F', name: 'Foreign Legion', str: 3, hp: 3, art: 'legion' },
  para: { side: 'F', name: 'Paratroops', str: 3, hp: 3, art: 'para' },
  colonial: { side: 'F', name: 'Colonial infantry', str: 2, hp: 2, art: 'tirail' },
  chaffee: { side: 'F', name: 'Chaffee tanks', str: 4, hp: 4, art: 'chaffee' },
  thai: { side: 'F', name: 'Thai partisans', str: 1, hp: 2, art: 'volunteers' },
  main: { side: 'V', name: 'Infantry Battalion', str: 2, hp: 2, art: 'bodoi' }, // one infantry type (owner, 2027-01-01)
  sapper: { side: 'V', name: 'Sapper company', str: 2, hp: 2, art: 'sapper', note: 'Digs 3 sap steps at its front at the start of every turn (Works −3).' },
  heavy: { side: 'V', name: 'Heavy weapons company', str: 3, hp: 3, art: 'hmg' },
};

// The 8 strongpoints are the fronts. Their positions fall one at a time, in this order.
export const FRONTS = {
  gabrielle: { name: 'Gabrielle', line: 'outer', pos: ['gabrielle'] },
  annemarie: { name: 'Anne-Marie', line: 'outer', pos: ['annemarie'] },
  beatrice: { name: 'Béatrice', line: 'outer', pos: ['beatrice'] },
  huguette: { name: 'Huguette', line: 'inner', pos: ['huguette', 'huguette1'] },
  dominique: { name: 'Dominique', line: 'inner', pos: ['dominique', 'dominique1', 'dominique3'] },
  eliane: { name: 'Éliane', line: 'inner', pos: ['eliane1', 'eliane', 'eliane4'] },
  claudine: { name: 'Claudine', line: 'hq', pos: ['claudine5', 'claudine'] },
  isabelle: { name: 'Isabelle', line: 'cut', pos: ['isabelle5', 'isabelle'] },
};
export const FRONT_IDS = Object.keys(FRONTS);
export const OUTPOSTS = ['gabrielle', 'annemarie', 'beatrice'];
export const INNER = ['huguette', 'dominique', 'eliane'];
export const frontOf = id => FRONT_IDS.find(f => FRONTS[f].pos.includes(id));
// Fronts joined by a line on the map. An inner front opens once the Viet Minh hold a position on a neighbouring one,
// and Viet Minh units march only between neighbouring fronts.
export const FRONT_LINKS = (() => {
  const out = Object.fromEntries(FRONT_IDS.map(f => [f, new Set()]));
  for (const p of POINTS) for (const a of p.after) {
    const x = frontOf(p.id), y = frontOf(a);
    if (x !== y) { out[x].add(y); out[y].add(x); }
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v]]));
})();

export const RULES = {
  // French Ammo
  ammoStart: 6, ammoCap: 12, drop: 2, airstrip: 1,
  // Viet Minh supply: base + turn number, at most cap. Unspent supply is lost.
  supplyBase: 6, supplyCap: 17,
  // Commitment
  cardMax: 3, assaultMax: 5, feintMax: 1, decoyHp: 0, decoyWaste: 'none', mineDmg: 3, mineDelay: 0, gabrielleWorks: 1, contestedHold: true,
  // French damage cards hit 1 harder (owner, 2026-12-29 16:29): Napalm 3 each, B-26 4, 105mm 3, Bearcat 2, Feigned withdrawal 3.
  cardDmg: { napalm: 1, b26: 1, guns105: 1, bearcat: 1, feign: 1 }, reserveMax: 2, reserveMaxInner: 2, reinfNoScore: true, staging: 1,
  // The Viet Minh win only by taking Claudine; if it still holds after the last turn the French win, whatever the track
  // says (owner, 2027-01-01 14:11).
  claudineOnly: 1,
  // The French computer (tuned 2027-01-01 14:11): new units stay at Claudine or Huguette rather than marching on at
  // once, and a weak garrison under threat pulls back early.
  // The two French computer defences (ai.js stanceF). giveUp / giveHp left out = by temperament (5 ± 2.5, about 2 health).
  aiStancesV: { flex: 2, squeeze: 2, strangle: 2, feint: 2, rush: 1, sap: 1, stretch: 1, massed: 1 }, // the Viet Minh computer's strategy, drawn once a battle (ai.js stanceV)
  aiSwitchV: { every: 5, everySharp: 3, sharpAt: 0.75 }, // strategy changes mid-battle; Veteran (skill 0.85) changes more often and reads the board (ai.js switchStance)
  aiStancesF: { hold: 1, delay: 4 }, // holding is meant to lose more, so it comes up one battle in five
  STANCES_F: { hold: { noForward: false, fillFirst: true, drop: 3, dropEvery: 1, dropHeld: 6, lost: 1 }, delay: { noForward: true, fillFirst: false, giveUp: 0, giveHp: 99 } },
  reserveHold: 1, noReserveHit: 1, crushAt: 3, crushHit: 1,
  // French unit cards arrive only here (paratroops also at Isabelle), and march on from there (owner, 2027-01-01 14:11).
  frenchHubs: ['claudine5', 'claudine', 'huguette', 'huguette1'], mobileCost: 1, mobileFire: false, aiAssault: 'smart', aiBluff: true, aiBluffLate: true, aiBluffReach: 3, aiDrain: true, aiDrainAmmo: 0, aiPatterns: true, aiAllIn: true, aiLearn: true, aiLook: 'both', aiLookN: 3, aiLookAt: 0.5,
  // Works per position
  worksMax: 4, worksStart: 3, worksClaudine: 3, digCost: 1, digCostQuiet: 1, sapCost: 1,
  // Sapped out (owner, 2026-12-31 18:15): a position at Works 0 gets no French defensive fire; a dig there restores digRestore.
  sapNoFire: true, digRestore: 3,
  // Dig or not, sap or not (owner, 2027-01-01): a dig adds digGain Works but that position has no defensive fire that
  // turn (digBusy; owner 2027-01-01 14:55: only digFireLoss of its units stop firing); a sap takes Works at the fight (sapLate), and each further sap in a turn costs sapStep more.
  digGain: 1, sapperDig: 3, digBusy: true, digFireLoss: 1, sapLate: true, sapStep: 3,
  // Extra damage to attackers from Barbed wire and Feigned withdrawal, at a front that fights.
  wireHurt: 3,
  // Feigned withdrawal, "give ground" (owner, 2027-01-01): the garrison falls back unhurt before the fight, every
  // attacker takes giveDmg, the position falls, and retaking it the next turn is free.
  giveDmg: 2,
  // Bigeard's sortie (owner, 2027-01-01 10:12): damage to the attackers; the position also gets its Works back in full.
  sortieDmg: 2,
  // Falling back: if the Attack beats the Defence by this much, the survivors retreat to a neighbouring inner position
  // and theirs falls (not at Claudine). 0: off.
  rout: 3,
  // Taught to the Viet Minh computer (owner, 2027-01-01): artillery goes in before units, and three fronts are built up.
  aiArtyFirst: true, aiFocus3: true,
  // Taught to the French computer against that: counter-attack whenever it can, save fire support for big stacks, play a
  // Reserve card only where it can change the fight, and leave lost outposts alone.
  aiBoldF: true, aiStrikeRate: 2, aiReserveTip: [1, 3], aiRetakeOuter: false,
  // The computers' habits that go with it (ai.js): the French fill emptied Works first; the Viet Minh sap only when the
  // French cannot dig it back (aiSapWise) and do not shell Works down to 0 while they can (aiArtyWise); the French cash
  // these cards for their "Or" line instead of playing them (aiCashF, owner 2026-12-31: teach both sides, balance test).
  aiSapWise: true, aiArtyWise: true, aiCashF: [],
  // Artillery (owner, 2026-12-31 17:14): the barrage's damage and Works cut, and French Ammo each artillery card destroys
  barrageDmg: 3, barrageWorks: 2, artyAmmo: 1,
  // When Claudine opens: 'gate' (a position joined to it falls) or 'two' (two inner strongpoints broken)
  claudineOpens: 'gate',
  // Room
  roomF: 5, roomV: 5,
  // Moves
  marchF: 0, marchV: 1, // French marches are free (owner, 2026-12-28)
  // Settings tested 2026-12-28 04:20, left at today's rules: Ammo to retake a lost position, share of its track value a retake wins
  // back, and whether defensive fire hits a 0 Assault card.
  // Owner 2026-12-28 08:21: retakes cost 1 Ammo from another strongpoint, free from inside the same one; no defensive fire on a 0 feint.
  retakeCost: 1, retakeInside: 0, retakeWorth: 1, fireOnFeint: false, feintFight: false, takeNow: true, napalmMax: 0, aiStylesF: { digger: 2, reserves: 1 }, aiSharp: true, aiDigMax: 1, // French computer: fire and keep damage cards, then at most aiDigMax digs a turn (ai.js strikes)
  aiCombos: true, unitsOnceF: true, cbMode: 'guns', cbDamage: 3, aiCB: true, feintFire: 0, feintCost: 1, feintSap: 1, feintCatch: 2, fallBackHeal: 1, // retakeInside: Ammo for a retake from inside the same strongpoint
  // Share of a position's track value when the French abandoned it this turn (1: the same as any loss).
  abandonWorth: 1,
  // ----- Taking ground back (owner, 2026-12-28 20:29) -----
  // Extra lines: 'ring' joins Dominique 2 to Dominique 3 and Éliane 1 to Éliane 4 (strongpoints.js RING); 'all' would
  // join every Dominique position to every Éliane one (tested, not used); false: none.
  crossLinks: 'ring',
  // aimable: the Viet Minh may swing a front's attack to any position joined to one they hold (engine.js reach).
  aimable: true,
  // Lines under test for playtesting: 'h6d2' (Huguette 6 to Dominique 2), 'h1d3' (Huguette 1 to Dominique 3), 'both', or ''.
  moreLinks: '',
  // linksOpen: extra lines between strongpoints also join their fronts, so a front opens from the other one and Viet Minh
  // units can march along them (test setting).
  linksOpen: false,
  // The French may retake a lost position behind an attack still going on; the attackers are cut off, turn back to fight
  // for it and take `cutoff` damage each. A Viet Minh rear guard on that position stops it, and can itself be
  // counter-attacked (counterRear). Rear guards rejoin their front once it is wholly taken.
  retakeBehind: true, cutoff: 1, counterRear: true,
  // Stranded (owner, 2027-01-01 16:14): cut-off attackers stay where they are and lose `strand` health every End step
  // until the position behind them is taken again. 0: the older rule (they turn back and take `cutoff` damage).
  strand: 1,
  // Split attacks (owner, 2027-01-01 16:14): a second attack inside one strongpoint, on another position in reach. It
  // goes in with the front's real Assault card but gets none of its value, no order and no Reserve card against it.
  split: true,
  // A position the French win back keeps the Works it had when it fell ('keep'; a number sets them instead).
  retakeWorks: 'keep',
  // Bigeard's counter-attack card is in the French deck; the paratroops stay in the position they win (no raid).
  bigeard: true, bigeardRaid: false,
  // French cards played or cashed never come back (owner, 2026-12-31 10:19).
  reshuffleF: false,
  // New Viet Minh units may arrive at any open inner front (not Claudine) for arriveDeep more supply (or card cost).
  arriveOpen: 'inner', arriveDeep: 2,
  // Counter-attacks on a guard of a wholly taken front (not rear guards): tested, left off. counterBonus adds to the Attack.
  counter: false, counterBonus: 0,
  // No new arrivals at a front the turn after a retake: tested, left off.
  retakeLock: false,
  // ----- Computer play -----
  // Viet Minh: smart guards on wholly taken fronts (only where the French are next door); 'adaptive' rush or grind,
  // weighed every turn (aiRushChance only for 'mixed'); aiMoods gives each commander a temperament and skill-based slips.
  aiLeaveOne: 'smart', aiRear: 'adaptive', aiRushChance: 0.5, aiMoods: true,
  // aiMoodF: how strongly the French temperament bends its choices (1 full; tested 2026-12-28 21:21).
  aiMoodF: 1,
  // aiMoodWide: the French temperament also sets how much Ammo it keeps back and how soon a hopeless garrison falls back.
  aiMoodWide: true, // owner 2026-12-28 21:48
  // Livelier opening (test settings): quietFrom (first turn a quiet turn scores for the French), outpostWorks (starting
  // Works at Gabrielle, Anne-Marie and Béatrice; undefined = worksStart), earlySupply (extra Viet Minh supply on turns 1–3).
  quietFrom: 1, outpostWorks: 3, earlySupply: 0,
  // earlyLoan: true (a rule) or 'card' (a card in the Viet Minh opening hand): the Viet Minh may force the pace on turn 1 (+3 supply on turns 1–3, −2 on turns 4–8); the computer does when its
  // temperament is bolder than earlyLoanAt.
  earlyLoan: false, earlyLoanAt: 0.3, loanBack: 5, // loanBack: how many turns from turn 4 pay back 2 supply each
  // French: 'hard' retakes (ranked by value, bringing units forward), only for ground worth it (aiSeal), counting the road
  // to Claudine (aiRoad, both sides); give a recently retaken position up again before an attack (aiRetreat).
  aiRetake: 'hard', aiSeal: true, aiRoad: true, aiRetreat: true,
  // Clearing a lone guard with a support card so the French can retake: tested, left off.
  aiCounter: false,
  // How the French earn TRACK.contest: 'near' (units next door) or 'unit' (a unit next door spends its turn, contestCost Ammo).
  // Contest points scrapped by the owner 2026-12-28 18:32 (TRACK.contest 0); the 'unit' version is kept in the code for tests.
  contestBy: 'near', contestCost: 0, contestBusy: true, // contestBy 'quiet': automatic, from a French position not attacked this turn; contestBusy false: a position under assault cannot contest
  // Viet Minh reinforcements bought without a card
  recruit: { main: 2 }, // the Viet Minh computer's supply buys (ai.js planV)
  // Isabelle's guns: while the French hold Isabelle 1 with a unit there, once a turn, free, damage to the attackers at one front
  isabelleGuns: 0, // built but off until the owner says (2 = 2 damage; needs supplyBase 15 to stay balanced)
  aiIsabelle: -1, // how keen the computer Viet Minh are on Isabelle while its guns fire (balance setting)
  // Healing
  heal: 1, hospital: 1,
  // Drawing
  offer: 3, keep: 2, drawV: 4, handF: 7, handV: 8, startF: 4, startV: 4,
  // Every card can be played for its "Or" line instead
  orAmmo: 1, orSupply: 0, // 0: a Viet Minh card can only be discarded (owner, 2027-01-01)
  // Defensive fire: damage to the attackers for each French unit defending
  fire: 1,
  // Order-boost cards
  boost: 3,
};

// The Siege level (0 to 5) rises on these turns.
export const SIEGE_TURNS = [3, 5, 7, 9, 11];
export const SIEGE = { artillery: 2, air: 3, drop: 5 };

// Main-assault orders. RESULT[viet][french]: a = Attack bonus, d = Defence bonus, works = Works lost, even = both front units take 1.
export const ORDERS = {
  V: {
    wave: { name: 'Human wave', short: 'the gamble', text: 'Biggest stakes: ±5. Beats Under cover, loses to Stand to, even against Counter-attack (both front units take 1).' },
    bombard: { name: 'Bombard', short: 'the safe pick', text: 'Smallest stakes: ±3. Beats Stand to (and Works −1), loses to Counter-attack, even against Under cover.' },
    infil: { name: 'Infiltrate', short: 'the middle', text: 'Middle stakes: ±4. Beats Counter-attack, loses to Under cover, even against Stand to.' },
  },
  F: {
    stand: { name: 'Stand to', text: 'Beats Human wave (+5), loses to Bombard (−3 and Works −1), even against Infiltrate.' },
    cover: { name: 'Under cover', text: 'Beats Infiltrate (+4), loses to Human wave (−5), even against Bombard.' },
    counter: { name: 'Counter-attack', text: 'Beats Bombard (+3), loses to Infiltrate (−4), even against Human wave (both front units take 1).' },
  },
};
export const RESULT = {
  wave: { stand: { d: 5 }, cover: { a: 5 }, counter: { even: true } },
  bombard: { stand: { a: 3, works: 1 }, cover: {}, counter: { d: 3 } },
  infil: { stand: {}, cover: { d: 4 }, counter: { a: 4 } },
};
// Who comes out ahead in a pairing: 'V', 'F' or null.
export const winner = (v, f) => (RESULT[v][f].a ? 'V' : RESULT[v][f].d ? 'F' : null);
// How much the pairing moves the fight towards the Viet Minh (Attack minus Defence).
export const swing = (v, f) => (RESULT[v][f].a || 0) - (RESULT[v][f].d || 0);

// The tug-of-war track: negative is the French side. The Viet Minh win at once at +12; at the end the side it is on wins.
// Which rules a log was played under (written into every game log).
export const VERSION = 'rules 2027-01-01 19:57: South staging feeds Isabelle only. Before that 18:40: French positions hold 5 units (was 3), Viet Minh fronts 5 (was 6). Before that 18:10: the Viet Minh computer pushes on an open road to Claudine and changes strategy during the battle. Before that 17:18: East staging stays shut until Beatrice is taken. Before that 16:43: East staging feeds Eliane 1 or 2 and Ridge staging Dominique 1 or 2, and an attack fed from staging cannot be cut off; the Viet Minh computer has eight strategies; a briefing screen before turn 1. Before that 16:22: cut-off attackers are stranded (1 damage a turn); split attacks; mountain guns are a unit in a staging area; East staging feeds only Eliane, Ridge forward staging only Dominique; camps are called staging, Viet Minh infantry is Infantry Battalion; before that 14:55: a digging position loses one unit of fire, sappers dig 3, emptied Works restore 3; before that staging camps, Reserve rewards, Claudine-only victory at 16 turns; before that Dummy garrison and the French order boosts are out; mines do 3; Tunnel mine (Works −3 at a sapped position); Viet Minh supply 4 + turn; French start with 6 Ammo. Before that (11:37): a dig adds 1 Works; sappers dig 2 steps; reinforcements from cards score nothing when destroyed; 2 Reserve cards; 1 feint a turn; French start with 7 Ammo; the track starts 1 space to the French side. Before that (11:00): a feint costs 1 supply and takes 1 Works, a French Reserve card catches it (2 damage); defenders no longer fire on feints; Viet Minh supply 3 + turn; the track starts 2 spaces to the French side. Before that: Barbed wire, Feigned withdrawal and Dummy garrison are free, wire and feint do 3 damage to attackers; a dig adds 2 Works and that position has no defensive fire; a sap takes Works at the fight and costs 1, then 4, 7; one Viet Minh infantry (2/2, 2 supply); Viet Minh cards cannot be cashed; Legion HP 3, Colonial HP 2; beaten by 3 a garrison falls back; inner positions 5; the track starts 3 spaces to the French side; the Viet Minh computer fires artillery first and builds up three fronts, and the French computer counter-attacks, saves fire support and picks its Reserve cards to counter it. Before that (2026-12-31 18:15): a position at Works 0 has no French defensive fire and a dig there restores 2; a sap costs 3; inner positions score 6, Claudine 5 10; both computers play around it. Before that (17:38): Isabelle positions score 2; mountain guns stay and fire each turn until French air or Counter-battery destroys them. Before that (17:14): dead Regionals score nothing and the card cannot be cashed; barrage 3 damage or Works -2; artillery destroys 1 French Ammo; digging 1; Viet Minh supply 4 + turn, at most 15. Before that (10:10): Dummy garrison wastes the assault; attacks swing between joined positions; French computer fires and keeps damage cards, digs once a turn; Viet Minh computer buys Regionals only to take a position; French damage cards +1 (Napalm 3, B-26 4, 105mm 3, Bearcat 2, Feigned withdrawal 3); track −11 drawn as the middle';
// Scoring (owner, 2026-12-29 15:50): the Viet Minh score by pushing deep (inner positions 4, Claudine 5 6), the French by
// killing attackers (every Viet Minh unit destroyed 1); a quiet turn scores nothing.
export const TRACK = { start: -1, win: 12, outer: 1, inner: 5, cut: 2, claudine5: 10, frenchUnit: 1, vietUnits: 1, quiet: 0,
  // Holding ground (test settings, all 0 today). whole: extra track for holding every position of an inner strongpoint
  // (Huguette, Dominique, Éliane), won when the last one falls and handed back when the French retake one. holdTurn: track
  // each End step for every whole inner strongpoint held. set: extra track for holding a whole set of strongpoints (SETS).
  // frenchHold (test, 2026-12-29): track towards the French each End step for every inner strongpoint they still hold whole.
  // contest: track towards the French each End step for every front the Viet Minh took but left unguarded,
  // with French units next door (so the Viet Minh have a reason to keep a guard).
  // contest: owner 2026-12-28 08:21 (1), raised to 2 at 09:29 when it became an action (RULES.contestBy).
  whole: 0, holdTurn: 0, set: 0, contest: 0,
  // Holding positions over time (test settings). fallOnce: share of a position's value the track moves when it falls (and back
  // when retaken). perTurn: each End step the track moves towards the Viet Minh by this times the value of every position
  // they hold (fractions carry over).
  fallOnce: 1, perTurn: 0 };
// Sets of strongpoints worth extra when the Viet Minh hold all of them (TRACK.set).
export const SETS = [
  { id: 'outer', name: 'the northern outposts', groups: ['gabrielle', 'annemarie', 'beatrice'] },
  { id: 'east', name: 'the eastern hills', groups: ['dominique', 'eliane'] },
];
export const WHOLE = ['huguette', 'dominique', 'eliane'];
// How far the marker moves when a position falls (and back when it is retaken).
export const worth = id => (id === 'claudine5' ? TRACK.claudine5 : FRONTS[frontOf(id)].line === 'outer' ? TRACK.outer : FRONTS[frontOf(id)].line === 'cut' ? TRACK.cut : TRACK.inner); // Isabelle counts TRACK.cut (owner, 2026-12-31 17:38)

// Computer opponents: how often each choice is the sensible one.
export const LEVELS = {
  regular: { name: 'Regular', F: 0.57, V: 0.56 },
  veteran: { name: 'Veteran', F: 0.85, V: 0.85 },
};

// Staging camps (owner, 2027-01-01 14:11, RULES.staging): new Viet Minh units wait one turn in a camp before they
// reach their front. The French see who is in a camp, not where it is going, and can bomb it. A camp with `opens`
// appears once one of those fronts has lost a position; a later camp in this list takes over from an earlier one.
export const CAMPS = {
  north: { name: 'North staging', fronts: ['gabrielle', 'annemarie', 'beatrice'] },
  east: { name: 'East staging', fronts: ['eliane'], attacks: ['eliane1', 'eliane'], opens: ['beatrice'] }, // Éliane only; either position (owner, 2027-01-01 16:43); shut until Béatrice is taken (17:18)
  south: { name: 'South staging', fronts: ['isabelle'] }, // Isabelle only (owner, 2027-01-01 19:56); no camp leads to Claudine
  west: { name: 'Western forward staging', fronts: ['huguette'], opens: ['gabrielle', 'annemarie'] },
  ridge: { name: 'Ridge forward staging', fronts: ['dominique'], attacks: ['dominique', 'dominique1'], opens: ['beatrice'] }, // attacks: positions open to assault straight from here
};
