import { CARDS } from '../data/cards.js';
import { matchupText, conditions } from '../game/matchup.js';
import { BEATS, doctrine } from '../data/doctrines.js';
import { FLAVOUR } from '../data/flavour.js';
import { TRENCH_BUFFS } from '../data/strongpoints.js';
import { pointInfo } from '../game/state.js';

// Makes the parts of a rule that matter stand out: its trigger and its numbers.
export const emphasize = text => text
  .replace(/(^|\. )([A-Z][^.:]{2,40}:)/g, '$1<em>$2</em>')
  .replace(/(\+?\d+ (?:damage|Ammo|Defences?|HP|supply|attack))/g, '<b>$1</b>')
  .replace(/^(Face-down)\./, '<em>$1.</em>');

export function cardText(id, state, tag = {}) {
  const c = CARDS[id];
  const mods = state ? conditions(state, id) : [];
  const quote = tag.quote || FLAVOUR[id];
  return `<h4>${c.name}</h4><div class="meta">${c.type === 'unit' ? 'Unit' : 'Action'} · ${c.side === 'F' ? 'French' : 'Viet Minh'} · cost ${c.cost}${tag.title ? ` · ${tag.title}` : ''}</div>`
    + (c.type === 'unit' ? `<div class="stats"><span>⚔ <b>${c.atk}</b> attack</span><span>♥ <b>${c.hp}</b> HP</span></div>` : '')
    + (c.text ? `<div class="rule">${emphasize(c.text)}</div>` : '')
    + (mods.length ? `<div class="mods">${mods.map(m => `<div>⚠ ${m}</div>`).join('')}</div>` : '')
    + `<div class="meta">${doctrine(id)} beats ${BEATS[doctrine(id)]}</div>`
    + (quote ? `<div class="flavour">${quote}</div>` : '');
}

export function unitText(id, unit, point, state) {
  const lines = matchupText(point, unit).split('\n').filter(Boolean)
    .map(l => `<li>${l.replace(/^([^:]{3,40}:)/, '<b>$1</b>')}</li>`).join('');
  return `${cardText(id, state, unit)}<h5>Right now</h5><div class="stats"><span>⚔ <b>${unit.atk}</b></span><span>♥ <b>${unit.hp}/${unit.maxHp}</b></span></div><ul>${lines}</ul>`;
}

// What the trench level at one strongpoint is doing, and what losing more would cost.
export function trenchText(p) {
  const rows = TRENCH_BUFFS.map(b => {
    if (p.maxHp < b.need) return `<li class="off">— <b>${b.name}</b>: never here (only ${p.maxHp} trenches)</li>`;
    if (p.hp < b.need) return `<li class="off">✖ <b>${b.name}</b> lost: needs ${b.need} trenches</li>`;
    return `<li>✓ <b>${b.name}</b>: ${b.text}. <small>Lost after ${p.hp - b.need + 1} more broken.</small></li>`;
  });
  return `<h4>${pointInfo(p.id).name}: trenches ${p.hp}/${p.maxHp}</h4>`
    + (p.owner === 'V' ? '<div class="stop">Viet Minh hold it: no French trench buffs.</div>' : `<ul>${rows.join('')}</ul>`)
    + `<h5>Also tied to trenches</h5><ul>`
    + `<li class="${p.hp > 0 ? '' : 'off'}">Foreign Legion takes 1 less damage (1 or more trenches)</li>`
    + `<li class="${p.hp === 0 ? '' : 'off'}">Viet Minh assault +1 (no trenches left)</li>`
    + `<li class="${p.hp <= 1 ? '' : 'off'}">Scorched Earth allowed (1 or fewer, from turn 7)</li></ul>`;
}

export function showTip(text, event) {
  const tip = document.getElementById('tip');
  tip.innerHTML = text;
  tip.hidden = false;
  tip.style.left = `${Math.max(8, Math.min(event.clientX + 14, innerWidth - tip.offsetWidth - 8))}px`;
  tip.style.top = `${Math.max(8, Math.min(event.clientY + 14, innerHeight - tip.offsetHeight - 8))}px`;
}

export const hideTip = () => { document.getElementById('tip').hidden = true; };
