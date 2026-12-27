import { SECONDS } from '../data/seconds.js';
import { CARDS, GUNS, STRATEGIES, strategyOf } from '../data/cards.js';
import { strike } from '../game/combat.js';
import { matchupText, conditions } from '../game/matchup.js';
import { FLAVOUR } from '../data/flavour.js';
import { TRENCH_BUFFS, SAP_BUFFS, RULES } from '../data/strongpoints.js';
import { pointInfo } from '../game/state.js';
import { pic } from './art.js';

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
    + (SECONDS[id] ? `<div class="rule"><b>Or ${SECONDS[id].name.replace(/!$/, '')}</b> (1 a turn): ${SECONDS[id].text}</div>` : '')
    + (strategyOf(id) ? `<div class="rule strat-rule"><b>${STRATEGIES[strategyOf(id)].icon} ${STRATEGIES[strategyOf(id)].name}</b>: play a second card of this strategy in one turn and it gives ${STRATEGIES[strategyOf(id)].bonus}.</div>` : '')
    + (mods.length ? `<div class="mods">${mods.map(m => `<div>⚠ ${m}</div>`).join('')}</div>` : '')
    + (quote ? `<div class="flavour">${quote}</div>` : '');
}

// A large look at a card: its painting beside its details.
export const cardView = (id, body) => `<div class="bigart">${pic(id, CARDS[id].side)}</div><div class="info">${body}</div>`;

export function unitText(id, unit, point, state) {
  const lines = matchupText(point, unit, state).split('\n').filter(Boolean)
    .map(l => `<li>${l.replace(/^([^:]{3,40}:)/, '<b>$1</b>')}</li>`).join('');
  return cardView(id, `${cardText(id, state, unit)}<h5>Right now</h5><div class="stats"><span>⚔ <b>${CARDS[id].side === 'V' && !GUNS.includes(id) ? strike(unit) : unit.atk}</b></span><span>♥ <b>${unit.hp}/${unit.maxHp}</b></span></div><ul>${lines}</ul>`);
}

// Defences are the wire, mines and sandbags in front of the trenches: a shield that wears away.
function defenceText(p) {
  return `<h5>🛡 Defences ${p.def}/${RULES.maxDef}</h5><ul>`
    + (p.def ? `<li>✓ The next <b>${p.def} damage</b> from an assault or shelling here is stopped.</li>`
      : '<li class="off">✖ None: every point of damage reaches your men or your trenches.</li>')
    + '<li>Each point stops <b>1 damage</b>, then is <b>used up</b>. They do not return by themselves.</li>'
    + `<li>Unlike trenches, they protect only against damage: no extra fire, no healing.</li>`
    + `<li><b>Build:</b> Dig in (+1, ${RULES.digCost} Ammo), Wire and Mines (+3), Salvage Party (+2), Combat Engineers (+1 each turn).</li>`
    + '<li><b>Lost to:</b> Recoilless Rifle (1 extra), Mortar Salvo (1), Katyusha (2), Shock Pioneers (all).</li></ul>';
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
    + defenceText(p)
    + `<h5>Also tied to trenches</h5><ul>`
    + `<li class="${p.hp > 0 ? '' : 'off'}">Foreign Legion takes 1 less damage (1 or more trenches)</li>`
    + `<li class="${p.hp === 0 ? '' : 'off'}">Viet Minh assault +1 (no trenches left)</li>`
}

// What the sap track at one strongpoint is doing, and how to change it.
export function sapText(p) {
  const rows = SAP_BUFFS.map(b => (p.sap >= b.need(p)
    ? `<li>✓ <b>${b.name}</b>: ${b.text}.</li>`
    : `<li class="off">○ <b>${b.name}</b>: ${b.need(p) - p.sap} more to go (${b.text}).</li>`));
  return `<h4>${pointInfo(p.id).name}: saps ${p.sap}/${p.maxSap}</h4>`
    + (p.owner === 'V' ? '<div class="stop">Already taken: saps have no effect here.</div>' : `<ul>${rows.join('')}</ul>`)
    + '<h5>Advance</h5><ul><li><b>+1</b> at the end of a turn with a Viet Minh unit here (not in monsoon)</li>'
    + `<li><b>+1</b> Extend saps order: ${RULES.sapOrderCost} supply, once a turn</li>`
    + '<li><b>+2</b> with Sapper Tunnelers</li><li><b>Night Sapper Dig</b>: +2 at once (+3 in fog)</li></ul>'
    + '<h5>Pushed back by</h5><ul><li>Paratroopers, Chaffee, Napalm: <b>−1</b></li><li>Bigeard, Sally Sortie: <b>−2</b></li>'
    + '<li>Star Shells stop the digging for a turn</li><li>Division 308 Veterans prevent any push back</li></ul>';
}

// Over a strongpoint on the map, a large copy of its card comes up in the middle of the screen, with the details of
// whatever the pointer is on beside it. A short wait first, so that crossing the map does not flash cards about.
const WAIT = 300;
let pending = 0, showing = null, shown = '';

function place(tip, lane) {
  const big = tip.firstElementChild;
  big.style.zoom = 1;
  big.style.zoom = Math.min(1.4, (innerHeight * 0.9) / big.offsetHeight);
  const w = tip.offsetWidth, h = tip.offsetHeight, at = lane.getBoundingClientRect();
  let left = (innerWidth - w) / 2;
  // In the middle, unless that would hide the strongpoint being pointed at: then just far enough to one side.
  if (at.left < left + w && at.right > left) {
    const right = at.right + 12, before = at.left - w - 12;
    if (at.left + at.width / 2 < innerWidth / 2 && right + w <= innerWidth - 8) left = right;
    else if (before >= 8) left = before;
    else if (right + w <= innerWidth - 8) left = right;
  }
  tip.style.left = `${Math.max(8, left)}px`;
  tip.style.top = `${Math.max(8, (innerHeight - h) / 2)}px`;
}

function showPoint(tip, lane, text) {
  const open = () => {
    if (!lane.isConnected) return;
    const html = lane.innerHTML + text;
    if (showing === lane && html === shown && !tip.hidden) return;
    const big = document.createElement('div');
    big.className = `${lane.className.replace(/\b(ok|hit|warn)\b/g, '')} bigpoint`;
    big.innerHTML = lane.innerHTML;
    big.style.setProperty('--contours', lane.style.getPropertyValue('--contours'));
    big.querySelectorAll('.fx').forEach(n => n.remove());
    const info = document.createElement('div');
    info.className = 'info';
    info.innerHTML = text;
    tip.replaceChildren(big, info);
    tip.className = 'centre';
    tip.hidden = false;
    showing = lane; shown = html;
    place(tip, lane);
  };
  clearTimeout(pending);
  if (showing === lane && !tip.hidden) open();
  else { tip.hidden = true; pending = setTimeout(open, WAIT); }
}

export function showTip(text, event) {
  const tip = document.getElementById('tip');
  const lane = event.target?.closest?.('.viewport .lane');
  if (lane && !matchMedia('(max-width:760px)').matches) {
    // Buttons are left uncovered, to be read and clicked.
    return event.target.closest('button') ? hideTip() : showPoint(tip, lane, text);
  }
  clearTimeout(pending);
  showing = null;
  tip.className = '';
  tip.innerHTML = text;
  tip.classList.toggle('withart', text.startsWith('<div class="bigart">'));
  tip.hidden = false;
  tip.style.left = `${Math.max(8, Math.min(event.clientX + 14, innerWidth - tip.offsetWidth - 8))}px`;
  tip.style.top = `${Math.max(8, Math.min(event.clientY + 14, innerHeight - tip.offsetHeight - 8))}px`;
}

export function hideTip() {
  clearTimeout(pending);
  showing = null;
  document.getElementById('tip').hidden = true;
}
