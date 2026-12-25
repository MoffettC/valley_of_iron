// What the computer does differently because of how this player has fought before.
// It only uses past games: never the player's hand or face-down cards.
import { CARDS } from '../data/cards.js';
import { isOpen } from './state.js';
import { lean, USUAL } from './style.js';

const AREA = ['mortar', 'quad50', 'napalm', 'b26', 'strafe', 'mine', 'katyusha'];
const BREACH = ['bangalore', 'barrage', 'pioneer', 'howitzer', 'mine'];
const SEARCH = ['flare', 'searchlight', 'patrol'];

export function adapt(state, side, id, point, score) {
  if (score <= 0) return score;
  let out = score * lean(state.approach, id);
  const read = state.read;
  if (!read) return out;
  const unit = CARDS[id].type === 'unit';
  const foe = side === 'F' ? 'V' : 'F', usual = USUAL[foe];
  const heavy = h => read.shares[h] > usual[h] + 0.08;
  const share = read.targets[point.id] || 0;
  if (unit && side === 'F') out += 5 * (share - 0.125); // meet them where they usually come
  if (unit && side === 'V' && isOpen(state, point.id)) out -= 4 * (share - 0.125); // go where they usually are not
  if (unit && side === 'V' && heavy('guns')) out -= 0.6 * point[side].length; // spread out against a gunner
  if (read.stack > usual.stack + 0.4 && AREA.includes(id)) out += 2;
  if (heavy('works') && (side === 'V' ? BREACH : ['patrol', 'para']).includes(id)) out += 2;
  if (heavy('tricks') && side === 'F' && SEARCH.includes(id)) out += 2;
  return out;
}
