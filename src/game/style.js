// Play styles: what each side leaned on in a game, and the approaches the computer can take.
import { CARDS, GUNS } from '../data/cards.js';
import { doctrine } from '../data/doctrines.js';

export const HABITS = ['assault', 'guns', 'works', 'tricks'];
// What kind of play a card is.
export function habit(id) {
  const c = CARDS[id];
  if (c.hidden || c.trap) return 'tricks';
  return { Assault: 'assault', Artillery: 'guns', Fortify: 'works', Deception: 'tricks' }[doctrine(id)];
}
// Ordinary shares of each, measured over 600 computer games. A style is what stands well above them.
export const USUAL = {
  F: { assault: 0.32, guns: 0.18, works: 0.30, tricks: 0.20, stack: 1.3 },
  V: { assault: 0.40, guns: 0.20, works: 0.22, tricks: 0.18, stack: 3.2 },
};
export const STYLE_NAMES = {
  F: { assault: 'Counter-puncher', guns: 'Firepower', works: 'Fortress', tricks: 'Trickster', balanced: 'Balanced' },
  V: { assault: 'Human wave', guns: 'Gunnery', works: 'Siege engineer', tricks: 'Deception', balanced: 'Balanced' },
};
export const STYLE_NOTES = {
  F: { assault: 'Meets attacks with men and armour, and fights for every post.', guns: 'Lets artillery and aircraft do the killing.',
    works: 'Digs in: trenches, Defences and support, and makes the enemy pay to approach.', tricks: 'Bluffs with traps, decoys and hidden moves.',
    balanced: 'No one kind of card stands out: answers each threat as it comes.' },
  V: { assault: 'Masses infantry and throws it at the wire, accepting losses.', guns: 'Shells a position hard before going in.',
    works: 'Saps forward and builds up, so the final attack starts at point-blank range.', tricks: 'Infiltration, feints and hidden units to strike where the French are not looking.',
    balanced: 'No one kind of card stands out: mixes attack, guns, digging and deception.' },
};
export const APPROACHES = ['balanced', ...HABITS];
export const styleName = (side, key) => STYLE_NAMES[side][key] || 'Balanced';

export function classify(side, shares) {
  const [key, over] = HABITS.map(h => [h, shares[h] - USUAL[side][h]]).sort((a, b) => b[1] - a[1])[0];
  return over >= 0.07 ? key : 'balanced';
}

// An approach makes the computer keener on one kind of card. Guns do not count as trickery or digging.
export const lean = (approach, id) => {
  if (!approach || approach === 'balanced') return 1;
  return habit(id) === approach || (approach === 'guns' && GUNS.includes(id)) ? 1.3 : 0.9;
};
