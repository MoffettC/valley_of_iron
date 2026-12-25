import { CARDS } from '../data/cards.js';
import { matchupText, conditions } from '../game/matchup.js';
import { BEATS, doctrine } from '../data/doctrines.js';
import { FLAVOUR } from '../data/flavour.js';

export function cardText(id, state, tag = {}) {
  const c = CARDS[id];
  const lines = [`${c.name} (${c.type.toUpperCase()}, ${c.side === 'F' ? 'French' : 'Viet Minh'})`, `Cost: ${c.cost}`, ...(tag.title ? [tag.title] : []), `${doctrine(id)}: beats ${BEATS[doctrine(id)]}`];
  if (c.type === 'unit') {
    const enemy = c.side === 'F' ? 'Viet Minh' : 'French';
    lines.push(`Attack ${c.atk}: damage it deals to ${enemy} units, front unit first.`,
      `HP ${c.hp}: damage it can take before it is destroyed.`);
  }
  if (c.text) lines.push(c.text);
  if (state) lines.push(...conditions(state, id));
  const quote = tag.quote || FLAVOUR[id];
  if (quote) lines.push(`\n${quote}`);
  return lines.join('\n');
}

export const unitText = (id, unit, point, state) => `${cardText(id, state, unit)}\nNow: attack ${unit.atk}, HP ${unit.hp}/${unit.maxHp}.${matchupText(point, unit)}`;

export function showTip(text, event) {
  const tip = document.getElementById('tip');
  tip.textContent = text;
  tip.hidden = false;
  tip.style.left = `${Math.max(8, Math.min(event.clientX + 14, innerWidth - tip.offsetWidth - 8))}px`;
  tip.style.top = `${Math.max(8, Math.min(event.clientY + 14, innerHeight - tip.offsetHeight - 8))}px`;
}

export const hideTip = () => { document.getElementById('tip').hidden = true; };
