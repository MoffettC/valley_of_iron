// The end-of-game summary: what fell and who was lost on each date, and why the battle went the way it did.
import { CARDS } from '../data/cards.js';
import { RULES } from '../data/strongpoints.js';
import { tally as usage, MOVES } from './usage.js';
import { fate, name, list } from './history.js';

const WHO = { F: 'French', V: 'Viet Minh' };
const count = (ids, label = id => CARDS[id].name) => {
  const n = {};
  ids.forEach(id => { n[id] = (n[id] || 0) + 1; });
  return Object.entries(n).map(([id, k]) => (k > 1 ? `${label(id)} ×${k}` : label(id))).join(', ');
};
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// One row for each turn on which a strongpoint changed hands or a unit was lost.
export function timeline(state) {
  const caps = state.captures || [], losses = state.losses || [];
  return [...new Set([...caps, ...losses].map(x => x.turn))].sort((a, b) => a - b).map(turn => ({
    turn,
    points: caps.filter(c => c.turn === turn).map(c => `${name(c.point)} ${c.side === 'V' ? 'taken' : 'retaken'}`).join(', '),
    F: count(losses.filter(l => l.turn === turn && l.side === 'F').map(l => l.id)),
    V: count(losses.filter(l => l.turn === turn && l.side === 'V').map(l => l.id)),
  }));
}

// What went wrong for one side, the most telling first. Each finding may carry advice.
function weaknesses(state, entries, side, you) {
  const found = [], add = (text, tip) => found.push({ text, tip });
  const other = side === 'F' ? 'V' : 'F';
  const who = you ? 'You' : `The ${WHO[side]}`, whose = you ? 'your' : 'their', them = you ? 'you' : `the ${WHO[side]}`;
  // The turn record is taken as the player ends a turn, so it shows leftover stores only for the player's own side.
  const ledger = state.ledger || [], turns = ledger.length;
  const caps = (state.captures || []).filter(c => c.side === 'V');
  const losses = state.losses || [];
  const played = s => entries.filter(e => e.data.card && e.data.point && e.phase === `${WHO[s]} cards`).length;
  const used = usage(entries)[side];

  if (side === 'F') {
    const dry = ledger.filter(l => l.ammo <= 1), held = state.hands.F.length;
    if (state.me === 'F' && dry.length >= 3 && held >= 5) add(`${who} ran out of Ammo: ${plural(dry.length, 'turn')} of ${turns} ended with 1 or none, and ${plural(held, 'card')} were still in hand at the finish.`,
      'Plan around the air drop: 2 Ammo a turn, 1 more while Gabrielle holds. Reading the main effort right pays your order back with 1 Ammo more; the night drop is a gamble.');
    const empty = caps.filter(c => fate(state, entries, c).how === 'unheld').map(c => name(c.point));
    if (empty.length) add(`${list(empty)} fell with no garrison.`, 'Put at least a cheap unit in every strongpoint the Viet Minh can reach.');
    const early = caps.filter(c => c.turn <= 4).map(c => name(c.point));
    if (early.length >= 2) add(`The line broke early: ${list(early)} were gone by turn 4.`, 'Choose which outer positions to fight for and reinforce those first.');
  } else {
    const taken = state.points.filter(p => p.owner === 'V').length, claudine = state.points.find(p => p.id === 'claudine').owner === 'V';
    if (state.over === 'French') add(`${who} lost on points${state.final ? `, ${state.final.V} to ${state.final.F}` : ''}, holding ${taken} of ${state.points.length} positions${claudine ? '' : ' and not Claudine'}. Taking every Claudine position wins at once; otherwise points decide.`,
      'Positions held at the end and French units destroyed score for you; every turn the French keep a drop zone scores for them. Take the drop zones early.');
    const idle = ledger.filter(l => l.supply >= 5).length;
    if (state.me === 'V' && idle >= 3) add(`Supply sat unused at the end of ${plural(idle, 'turn')}.`, 'Spend it each turn: push a sap or bring up another battalion.');
  }

  // The single worst blow: the most units lost at one strongpoint in one turn.
  const blows = {};
  losses.filter(l => l.side === side).forEach(l => { (blows[`${l.turn}|${l.point}`] ||= []).push(l); });
  const worst = Object.values(blows).sort((a, b) => b.length - a.length)[0];
  if (worst?.length >= 2) {
    const causes = [...new Set(worst.map(l => l.by))];
    add(`The worst blow was on turn ${worst[0].turn} at ${name(worst[0].point)}: ${plural(worst.length, 'unit')} destroyed (${count(worst.map(l => l.id))})${causes.length === 1 && causes[0] ? `, by ${causes[0].replace(/^The /, 'the ')}` : ''}.`,
      side === 'F' ? 'Spread the garrison or pull it out before a position is overrun.' : 'Do not send a crowd in against a full garrison without saps or smoke.');
  }

  const mine = played(side), theirs = played(other);
  if (theirs >= mine * 1.5 && theirs - mine >= 5) add(`${who} were out-played on numbers: ${plural(mine, 'card')} to the enemy’s ${theirs}.`);

  const dead = losses.filter(l => l.side === side).length, killed = losses.filter(l => l.side === other).length;
  if (dead > killed * 1.5 && dead - killed >= 3) add(`The exchange went against ${them}: ${plural(dead, 'unit')} lost for ${killed}.`);

  const orders = state.orders || [];
  const won = orders.filter(o => o.win === side).length, lost = orders.filter(o => o.win === other).length;
  if (lost > won) add(`${who} lost the battle of orders: the enemy read ${whose} orders at the main effort ${lost} times to ${won}.`, 'Vary your order; a repeated one is easy to read.');

  const idleMoves = [...(side === 'V' ? ['burn'] : []), 'second', ...(side === 'F' ? ['counter', 'dig'] : ['sap']), 'march'].filter(k => !used[k]).map(k => MOVES[side][k].toLowerCase());
  if (idleMoves.length) add(`${who} never used: ${idleMoves.join(', ')}.`);
  return found;
}

export function review(state, entries) {
  const me = state.me, won = state.over === WHO[me], loser = state.over === 'French' ? 'V' : 'F';
  const taken = state.points.filter(p => p.owner === 'V').map(p => name(p.id));
  const hq = state.points.some(p => p.id === 'claudine' && p.owner === 'V');
  const reads = (state.orders || []).filter(o => o.win === me).length, met = (state.orders || []).length;
  const found = weaknesses(state, entries, loser, !won);
  return {
    title: `Why you ${won ? 'won' : 'lost'}`,
    lead: state.over === 'Viet Minh'
      ? `The Viet Minh took ${plural(taken.length, 'strongpoint')}${hq ? ', the Claudine command post among them' : ''}.`
      : `The French still held ${hq ? 'out' : 'the Claudine command post'} when the time ran out, with ${plural(state.points.length - taken.length, 'strongpoint')} in hand.`,
    causes: found.map(f => f.text),
    // A loser is told what to change; a winner, where the game could still have slipped.
    moreTitle: won ? 'Where you were exposed' : 'Try next time',
    more: (won ? weaknesses(state, entries, me, true).map(f => f.text) : found.map(f => f.tip).filter(Boolean)).slice(0, 4),
    note: met && (won || reads * 2 >= met) ? `You read the enemy’s orders right ${reads} times out of ${met}.` : '',
  };
}
