// The invented historian: why the battle went as it did, and what the player might do differently.
import { CARDS } from '../data/cards.js';
import { RULES } from '../data/strongpoints.js';
import { HISTORIAN } from '../data/chronicle.js';
import { day, fate, dateOf, name, list, words } from './history.js';

const OUTER = ['gabrielle', 'annemarie', 'beatrice', 'isabelle'];
const times = n => (n === 1 ? 'once' : n === 2 ? 'twice' : `${words(n)} times`);

// Counts the habits of both sides over the whole game.
function habits(state, entries) {
  const ledger = state.ledger || [];
  const days = ledger.map(l => day(state, entries, l.turn));
  const fell = (state.captures || []).filter(c => c.side === 'V');
  const ended = how => fell.filter(c => fate(state, entries, c).how === how).map(c => c.point);
  const plays = side => days.flatMap(d => d[side]);
  const counters = { F: 0, V: 0 };
  let actor = 'F';
  for (const e of entries) {
    if (e.phase === 'French cards') actor = 'F';
    else if (e.phase === 'Viet Minh cards') actor = 'V';
    else if (e.phase === 'Counter') counters[actor] += 1;
  }
  const claudine = fell.find(c => c.point === 'claudine');
  return {
    fell, claudine, counters,
    walked: ended('unheld'),
    overrun: ended('fought'),
    withdrawn: ended('withdrew'),
    digs: entries.filter(e => /digs in at/.test(e.text)).length,
    retreats: state.retreats || 0,
    ruses: days.reduce((n, d) => n + d.ruses.length, 0),
    hoarded: ledger.filter(l => l.ammo >= 4).length,
    idleSupply: ledger.filter(l => l.supply >= 5).length,
    short: days.filter(d => d.hungry).length,
    // Turns on which the French stood on fewer than half of the positions they still held.
    thin: ledger.filter(l => { const held = l.points.filter(p => p.owner === 'F'); return held.filter(p => p.F).length * 2 < held.length; }).length,
    guardedClaudine: ledger.filter(l => (l.points.find(p => p.id === 'claudine')?.F || 0) >= 2).length,
    earlyOuter: fell.filter(c => OUTER.includes(c.point) && c.turn <= 4).map(c => c.point),
    fronts: days.map(d => Object.keys(d.assaults).length),
    V: plays('V'), F: plays('F'),
    lossF: (state.losses || []).filter(l => l.side === 'F').length,
    lossV: (state.losses || []).filter(l => l.side === 'V').length,
  };
}

const used = (plays, ids) => plays.filter(p => ids.includes(p.id)).length;

function frenchReview(h, won) {
  const good = [], bad = [], next = [];
  const names = ids => list(ids.map(name));
  if (h.guardedClaudine >= 4) good.push(`Claudine was held by two or more units on ${words(h.guardedClaudine)} days. Kervella calls this “the one habit a besieged commander cannot afford to lose”.`);
  if (h.digs) good.push(`The garrison dug in ${times(h.digs)}. Sandbags are dull reading, she writes, and they are why several reports end with the words “still in our hands”.`);
  if (h.counters.F >= 3) good.push(`French orders answered the enemy’s method ${times(h.counters.F)}, each time picking the reply that beat what stood in front.`);
  if (h.retreats) good.push(`Men were brought back ${times(h.retreats)} instead of being left to be counted as missing.`);
  if (h.lossV > h.lossF * 2) good.push(`The exchange was lopsided: ${words(h.lossV)} enemy formations destroyed for ${words(h.lossF)} French.`);
  const was = ids => (ids.length === 1 ? 'was' : 'were');
  if (h.overrun.length) {
    good.push(`The ${h.overrun.length === 1 ? 'garrison' : 'garrisons'} of ${names(h.overrun)} fought until nobody was left. Kervella does not call that a failure of courage, and it bought days.`);
    bad.push(`${names(h.overrun)} ${was(h.overrun)} lost with every defender killed: no relief arrived and nobody was brought out.`);
    next.push('Reinforce a threatened strongpoint before its last defender dies, or march the survivors out while you can. A march costs 1 Ammo, or 2 from under fire.');
  }
  if (h.withdrawn.length) good.push(`${names(h.withdrawn)} ${was(h.withdrawn)} given up with the garrison brought out alive to fight again.`);
  if (h.walked.length) {
    bad.push(`${names(h.walked)} ${h.walked.length === 1 ? 'was' : 'were'} taken with nobody in the trenches. In her phrase, ground was given away that had not been asked for.`);
    next.push('Keep at least one unit in every strongpoint the enemy can reach, even a cheap one. Volunteer Jumpers cost no Ammo and will hold a position for a turn.');
  }
  if (h.earlyOuter.length >= 2) {
    bad.push(`The outer line collapsed early, with ${names(h.earlyOuter)} gone before the fourth turn was out.`);
    next.push('Pick two outer positions to fight for and fill them with Wire and Mines early; let the others delay rather than die.');
  }
  if (h.claudine) {
    bad.push(`Claudine fell on ${dateOf(h.claudine.turn)}. It has no second chance, and it was asked to do with too little.`);
    next.push('From about turn 6, hold back a strong unit and some Ammo for Claudine. It is lost the instant its last defender dies.');
  }
  if (h.hoarded >= 3) {
    bad.push(`On ${words(h.hoarded)} turns four or more Ammo was left in the dumps. Stores that are not fired protect no one.`);
    next.push('Spend the last points of each turn: Dig in, Night Patrol or a Salvage Party are nearly always worth it.');
  }
  if (h.thin >= 3) bad.push('For long stretches more than half of the French positions stood empty while the units crowded a few.');
  if (h.short >= 3) next.push('Ammo ran low repeatedly. More than five units on the board costs rations, so do not deploy a sixth without a use for it.');
  if (!h.counters.F) next.push('No card was ever played to beat the enemy’s front unit. The wheel is Assault over Deception, over Artillery, over Fortify, over Assault.');
  if (!used(h.F, ['para', 'bigeard', 'chaffee', 'sally', 'patrol'])) next.push('Saps were left to creep. Paratroopers, Chaffee, Bigeard, a Sortie or a Night Patrol all push them back.');
  if (!used(h.F, ['counterbty', 'napalm', 'strafe'])) next.push('The guns and aircraft stayed silent. A strike on a crowded sap head often saves a position without risking a man.');
  if (won) next.push('For a harder game, try winning while never using Dig in, or hold Gabrielle to the last day.');
  else next.push('An alternative plan: abandon one flank deliberately on turn 1 and build a two-deep line on Huguette, Dominique and Éliane.');
  return { good, bad, next };
}

function vietReview(h, won) {
  const good = [], bad = [], next = [];
  const wide = h.fronts.filter(n => n >= 3).length, narrow = h.fronts.filter(n => n <= 1).length;
  if (h.overrun.length) good.push(`You destroyed the ${h.overrun.length === 1 ? 'garrison' : 'garrisons'} of ${list(h.overrun.map(name))} where ${h.overrun.length === 1 ? 'it' : 'they'} stood.`);
  if (h.walked.length) good.push(`You found the unguarded ground at ${list(h.walked.map(name))} and took it before anyone noticed.`);
  if (wide >= 3) good.push(`Attacks went in on three or more positions on ${words(wide)} days, more than one reserve could answer.`);
  if (used(h.V, ['nightdig', 'sapper', 'mine'])) good.push('The spade was used as a weapon. Kervella gives the sappers a chapter to themselves.');
  if (h.counters.V >= 3) good.push(`Your commanders read the French and chose the answering method ${times(h.counters.V)}.`);
  if (h.fell.length >= 4) good.push(`${words(h.fell.length)[0].toUpperCase() + words(h.fell.length).slice(1)} strongpoints were stripped from the garrison.`);
  if (narrow >= 4) {
    bad.push('Too many days saw a single point attacked, which let the French send everything to one place.');
    next.push('Threaten at least two positions a turn so the defender has to choose.');
  }
  if (!h.claudine) {
    bad.push('The command post never fell. Victories on the rim did not add up to victory in the middle.');
    next.push('Claudine opens a turn after any inner point falls. Aim for one inner point by turn 6 and keep infantry ready to go in.');
  }
  if (h.idleSupply >= 3) {
    bad.push(`Supply sat idle on ${words(h.idleSupply)} turns while the porters’ loads went unused.`);
    next.push('Empty your supply every turn; a Regional battalion in an open trench is better than rice in a store.');
  }
  if (h.lossV > h.lossF * 3) bad.push(`The cost was heavy: ${words(h.lossV)} formations of your own for ${words(h.lossF)} of theirs.`);
  if (!used(h.V, ['barrage', 'katyusha', 'howitzer'])) next.push('Bring the guns forward. Defences soak up infantry but melt under a barrage.');
  if (!used(h.V, ['straw', 'paper', 'quak', 'tunnel', 'feint'])) next.push('No deception was tried. A decoy in front invites the French to spend a strike on bamboo.');
  if (won) next.push('For a sterner test, try to take Claudine without ever playing the Underground Mine.');
  else next.push('An alternative plan: sap two inner approaches from the start and hold the veterans back until both tracks are full.');
  return { good, bad, next };
}

export function verdict(state, entries) {
  const h = habits(state, entries);
  const viet = state.over === 'Viet Minh';
  const why = viet ? [
    h.walked.length > 1 ? 'The decisive weakness, in my reading, was dispersal. Vessier tried to be present on eight hills with a garrison sized for five, and Lam simply walked onto the ones he could not fill.'
      : h.overrun.length >= 3 ? 'Lam won by destroying garrisons where they stood. Vessier could replace neither the men nor the ground, and each position lost this way made the next one weaker.'
      : 'Lam won by refusing to hurry where the wire was good and hurrying very much where it was not. Each position he took opened the next.',
    `A fictional signal of ${dateOf(Math.max(1, (h.claudine?.turn || RULES.turns) - 2))} shows Vessier asking Hanoi for one more parachute battalion. Hanoi, I am afraid, was holding it for an inspection.`,
    'The besiegers also accepted delay. After every gain they stopped to bring up ammunition and dig, and so were never caught in the open by a counter-stroke.',
  ] : [
    h.fell.length >= 3 ? 'The French lost much of the rim and still won, because the ground they surrendered bought the days they needed. A siege is a race against a calendar as much as an enemy.'
      : 'The garrison won by holding forward. Lam could not reach the inner line in time, having spent his best nights on the outer one.',
    'Diaries from the other side, which I have invented but find persuasive, complain of orders to halt and consolidate just when the road seemed open.',
    'Vessier is often praised for caution. I think the praise belongs to the sergeants, who kept sections in being that a tidier mind would have written off.',
  ];
  const mine = state.me === 'F' ? frenchReview(h, !viet) : vietReview(h, viet);
  const fallback = { good: ['She finds no single brilliant stroke in your conduct of the battle, only steadiness, which she does not despise.'],
    bad: ['Kervella struggles to name a serious error, and says so with evident irritation.'] };
  return [
    { title: `The historian’s view: why the ${state.over} won`, dates: `${HISTORIAN}, in a book that does not exist`, text: why },
    { title: 'What you did well', dates: '', text: [], list: mine.good.length ? mine.good : fallback.good },
    { title: 'What cost you', dates: '', text: [], list: mine.bad.length ? mine.bad : fallback.bad },
    { title: 'Next time, try', dates: '', text: [], list: mine.next.slice(0, 5) },
  ];
}
