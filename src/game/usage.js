// Viable options: which cards and moves each side actually uses, counted from a game's log.
// The war record (profile.js) and tools/balance.mjs both count this way, so real and test games can be compared.
import { CARDS, deckFor } from '../data/cards.js';

export const MOVES = {
  F: { march: 'March', dig: 'Dig in', counter: 'Counter-attack', burn: 'Burn a card', works: 'Burn for trenches', second: 'Second ability', 'gamble:drop': 'Night drop', 'gamble:barrage': 'Massed barrage',
    'gamble:hold': 'Hold to the wire', 'gamble:march': 'Forced march', 'order:stand': 'Order: Stand to', 'order:cover': 'Order: Close up', 'order:sortie': 'Order: Sortie' },
  V: { march: 'March', sap: 'Push a sap', burn: 'Burn a card', works: 'Burn for trenches', second: 'Second ability', 'gamble:barrage': 'Massed barrage', 'gamble:night': 'Night assault', 'gamble:rush': 'Sap rush',
    'gamble:march': 'Forced march', 'order:rush': 'Order: Rush', 'order:bombard': 'Order: Bombard', 'order:infiltrate': 'Order: Infiltrate' },
};
export const optionName = (side, key) => (key.startsWith('card:') ? CARDS[key.slice(5)]?.name || key.slice(5) : MOVES[side][key] || key);
// Everything a side with the usual deck can choose to do.
export const allOptions = side => [...Object.keys(deckFor(side)).map(id => `card:${id}`), ...Object.keys(MOVES[side])];

// Times each option was taken, for each side.
export function tally(entries) {
  const used = { F: {}, V: {} };
  const add = (side, key) => { used[side][key] = (used[side][key] || 0) + 1; };
  for (const e of entries) {
    const d = e.data || {};
    if (d.card && d.point && / cards$/.test(e.phase)) add(CARDS[d.card].side, `card:${d.card}`);
    if (d.move) add(d.move, 'march');
    if (d.second) add(d.side, 'second');
    if (d.gamble) add(d.side, `gamble:${d.gamble}`);
    if (d.act) add(d.side || (d.act === 'sap' ? 'V' : 'F'), d.act);
    if (d.orders) { add('V', `order:${d.orders.v}`); add('F', `order:${d.orders.f}`); }
  }
  return used;
}
