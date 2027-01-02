// Tooltips: cards, units and positions. Pointing at a position on the map shows a large copy of it beside its details.
import { CARDS, KINDS } from '../data/cards.js';
import { UNITS, RULES, SIEGE } from '../data/rules.js';
import { FLAVOUR } from '../data/flavour.js';
import { CARD_LINES } from '../data/history.js';
import { pic } from './art.js';

// Makes the numbers and triggers in a rule stand out.
export const emphasize = text => text
  .replace(/(^|\. )([A-Z][^.:]{2,40}:)/g, '$1<em>$2</em>')
  .replace(/([+−-]?\d+ (?:damage|Ammo|HP|supply|cards?)|Works [+−-]\d|(?:Attack|Defence) [+−-]?\d+|Siege level \d|[+−]\d+)/g, '<b>$1</b>');

const money = side => (side === 'F' ? 'Ammo' : 'supply');
export function cardText(id) {
  const c = CARDS[id];
  const quote = CARD_LINES[id] || FLAVOUR[id] || FLAVOUR[c.art];
  const u = c.unit && UNITS[c.unit];
  return `<h4>${c.name}</h4><div class="meta">${KINDS[c.kind]} · ${c.side === 'F' ? 'French' : 'Viet Minh'} · cost ${c.cost} ${money(c.side)}</div>`
    + (u ? `<div class="stats"><span>⚔ <b>${u.str}</b> Attack</span><span>♥ <b>${u.hp}</b> HP</span>${c.units ? `<span>× ${c.units}</span>` : ''}</div>` : '')
    + `<div class="rule">${emphasize(c.text)}</div>`
    + (c.air ? `<div class="rule">Air: 1 less at Siege level ${SIEGE.air} or more, and 1 less after 37mm flak.</div>` : '')
    + (c.artillery ? `<div class="rule">Artillery: played on the position a front is attacking; damage +1 at Siege level ${SIEGE.artillery} or more.</div>` : '')
    + (c.noCash ? '<div class="rule">No Or line: it cannot be cashed.</div>' : c.side === 'V' && !RULES.orSupply ? '<div class="rule">Cannot be cashed: it can only be discarded.</div>' : `<div class="rule"><b>Or:</b> play it for +${c.side === 'F' ? RULES.orAmmo : RULES.orSupply} ${money(c.side)} instead.</div>`)
    + (quote ? `<div class="flavour">${quote}</div>` : '');
}
export const cardView = id => `<div class="bigart">${pic(CARDS[id].art, CARDS[id].side, CARDS[id].name)}</div><div class="info">${cardText(id)}</div>`;

export function unitText(u) {
  const t = UNITS[u.type];
  return `<div class="bigart">${pic(t.art, t.side, t.name)}</div><div class="info"><h4>${t.name}</h4>`
    + `<div class="meta">${u.name ? `${u.name} · ` : ''}${t.side === 'F' ? 'French' : 'Viet Minh'} unit</div>`
    + `<div class="stats"><span>⚔ <b>${t.str}</b> Attack</span><span>♥ <b>${u.hp}/${t.hp}</b> HP</span></div>`
    + `<div class="rule">Attack adds to its side's sum in every fight, attacking or defending. Damage goes to the front unit first; whatever it cannot take carries on to the next unit, in fights and from cards alike.${t.side === 'F' ? ` In a fight, every French unit defending also does ${RULES.fire} damage to the attackers (defensive fire), except on a position at Works 0.` : ''}</div>`
    + (t.note ? `<div class="rule">${t.note}</div>` : '')
    + (FLAVOUR[t.art] ? `<div class="flavour">${FLAVOUR[t.art]}</div>` : '') + '</div>';
}

const WAIT = 120; // was 300 (owner, 2026-12-29: hover cards open too slowly)
let pending = 0, showing = null, shown = '';

function place(tip, lane) {
  const big = tip.firstElementChild;
  big.style.zoom = 1;
  // A little smaller than before (owner, 2026-12-29 17:21: was up to 1.4× and 90% of the window height).
  big.style.zoom = Math.min(1.15, (innerHeight * 0.75) / big.offsetHeight);
  const w = tip.offsetWidth, h = tip.offsetHeight, at = lane.getBoundingClientRect();
  let left = (innerWidth - w) / 2;
  // In the middle, unless that would hide the position being pointed at: then just far enough to one side.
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
    big.querySelectorAll('.fx, button').forEach(n => n.remove());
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
  // No hover cards while a turn is playing out: they would cover the playback.
  if (document.body.classList.contains('replaying')) return hideTip();
  const tip = document.getElementById('tip');
  const lane = event.target?.closest?.('.viewport .lane, .viewport .camp');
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
  // A card in the hand shows its hover card in the middle of the screen (owner, 2026-12-29 17:21), below the header.
  const inHand = event.target?.closest?.('#hand .c');
  if (inHand && !matchMedia('(max-width:760px)').matches) {
    const w = tip.offsetWidth, h = tip.offsetHeight;
    const head = document.getElementById('hud')?.getBoundingClientRect().bottom || 0;
    tip.style.left = `${Math.max(8, (innerWidth - w) / 2)}px`;
    tip.style.top = `${Math.max(head + 8, (innerHeight - h) / 2)}px`;
    return;
  }
  tip.style.left = `${Math.max(8, Math.min(event.clientX + 14, innerWidth - tip.offsetWidth - 8))}px`;
  tip.style.top = `${Math.max(8, Math.min(event.clientY + 14, innerHeight - tip.offsetHeight - 8))}px`;
}

export function hideTip() {
  clearTimeout(pending);
  showing = null;
  document.getElementById('tip').hidden = true;
}
