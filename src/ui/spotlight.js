// During playback the cards and units doing the acting are brought to the middle of the screen:
// cards as they are played (the other side's included), the reveal, and each fight with its two sums.
import { CARDS } from '../data/cards.js';
import { UNITS, FRONTS } from '../data/rules.js';
import { POINTS } from '../data/strongpoints.js';
import { spot } from './camps.js';
import { pic } from './art.js';

// What travels from a card to the position it strikes.
const SHOT = {
  barrage: 'shell', katyusha: 'rocket', mountain: 'shell', guns105: 'shell', counterbty: 'shell',
  napalm: 'flame', bearcat: 'plane', b26: 'plane', airlift: 'chute', nightdrop: 'chute', paradrop: 'chute', oncall: 'flare',
  zigzag: 'dig', sapper: 'dig', porters: 'dig', dumps: 'dig', medevac: 'mend', commissar: 'mend', wire: 'wall', dugouts: 'wall',
};
const el = (cls, html = '') => Object.assign(document.createElement('div'), { className: cls, innerHTML: html });
const flight = (kind, dir) => `<div class="shot ${kind} ${dir}">${Array.from({ length: 5 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>`;
const row = (cards, cls) => `<div class="spot-row ${cls}">${cards}</div>`;
// A card or unit as shown in the middle of the screen. No art means it is face down.
const face = (art, side, name, caption = '', extra = '') => `<figure class="spot-card ${side} ${extra}">${art ? pic(art, side, name) : '<div class="back">✠</div>'}`
  + `<figcaption><b>${name}</b>${caption ? `<small>${caption}</small>` : ''}</figcaption></figure>`;
const unit = (type, side, extra) => face(UNITS[type].art, side, UNITS[type].name, `⚔${UNITS[type].str}`, extra);
const sideName = side => (side === 'F' ? 'French' : 'Viet Minh');

// Short names for the parts of a sum.
const SHORT = { 'Assault card': 'Card', 'Reserve card': 'Reserve', 'Political commissars': 'Commissar', 'Hold at all costs': 'Hold fast', 'Order boost': 'Boost' };
const short = label => SHORT[label] || (label.includes(' beats ') ? 'Order' : label);
// What the two sums are made of, one chip each (the playback reveals them one by one, the totals counting up).
const parts = x => {
  const chips = list => (list || []).filter(([label, v]) => v || label === 'Assault card').map(([label, v]) => `<span data-v="${v}">${short(label)} <b>${v >= 0 ? '+' : ''}${v}</b></span>`).join('');
  return x.a || x.d ? `<div class="spot-parts"><div class="pa">${chips(x.a)}</div><div class="pd">${chips(x.d)}</div></div>` : '';
};

function scene(entry) {
  const d = entry.data || {}, where = POINTS.find(p => p.id === d.point)?.name || '';
  if (d.card && CARDS[d.card]) {
    const c = CARDS[d.card], or = /Or line/.test(entry.text);
    return { side: c.side, title: `${sideName(c.side)} play${where && !or ? ` at ${where}` : ''}`,
      body: row(face(c.art, c.side, c.name, or ? entry.text.split(': ').slice(1).join(': ') : c.text, `lead ${or ? '' : SHOT[d.card] || 'deploy'}`), 'by')
        + (where && !or ? flight(SHOT[d.card] || 'march', 'down') + `<div class="spot-target">▼ ${where}</div>` : '') };
  }
  if (d.reveal) {
    const x = d.reveal, name = FRONTS[x.front].name;
    const atk = x.assault === undefined ? (x.dummy ? face(null, 'V', 'Dummy card', 'no real assault', 'under') : '<small>No Assault card</small>')
      : x.assault === 0 ? face(null, 'V', '🎭 Feint', 'card 0: no fight. Saps 1 Works unless a Reserve card catches it', 'under feint')
      : face(null, 'V', `⚔ Real · +${x.assault}`, 'added to the Attack', 'under real');
    const res = x.reserve === undefined ? '<small>No Reserve card</small>'
      : face(null, 'F', x.reserve === 'mobile' ? 'Mobile reserve' : `Reserve ${x.reserve}`, x.reserve === 'mobile' ? 'a unit from Claudine joins' : 'added to the Defence', 'under');
    return { side: 'V', title: `${x.main ? '⚑ Main assault · ' : ''}${name} front: ${x.assault === 0 ? '🎭 a FEINT' : x.assault === undefined ? 'no assault' : `⚔ a REAL assault (+${x.assault})`}`,
      body: row(atk, 'by') + flight('march', 'across') + row(res, 'on') };
  }
  if (d.fight) {
    // Short words (owner, 2026-12-29 22:38): the title names the fight, the sums count up in the middle (anim.js),
    // and one line says what it cost each side.
    const x = d.fight;
    const won = x.atk > x.def ? `attack +${x.atk - x.def}` : x.def > x.atk ? `defence +${x.def - x.atk}` : 'even';
    const kind = x.card === 0 ? ' · 🎭 feint' : x.card !== undefined ? ` · ⚔ real +${x.card}` : '';
    const lost = (n, dead) => `${n ? `−${n}` : '0'}${dead ? ` ✖${dead}` : ''}`;
    return { side: x.atk > x.def ? 'V' : 'F', title: `${x.main ? '⚑ Main assault' : 'Assault'} on ${where}${kind}`,
      body: row(x.V.slice(0, 4).map(t => unit(t, 'V', 'charging')).join('') + (x.V.length > 4 ? `<b class="spot-num">+${x.V.length - 4}</b>` : ''), 'by')
        + flight('march', 'across')
        + row(x.F.map(t => unit(t, 'F', 'under')).join(''), 'on')
        // The sums and the result go under the fight, never over it (owner, 2026-12-29 22:48).
        + `<div class="spot-versus" data-atk="${x.atk}" data-def="${x.def}"><span class="atk">${x.atk}</span><i>vs</i><span class="def">${x.def}</span>${parts(x)}<small>${won}</small></div>`
        + `<div class="spot-target cost">French ${lost(x.toF, x.deadF)} · Viet Minh ${lost((x.toV || 0) + (x.fire || 0), x.deadV)}</div>` };
  }
  if (d.fx === 'capture') return { side: d.side, title: entry.text, body: '' };
  return null;
}

let layer, line;
export function clearSpotlight() { layer?.remove(); line?.remove(); layer = line = null; }

export function spotlight(entry, map) {
  clearSpotlight();
  const view = entry && scene(entry);
  if (!view) return;
  layer = el(`spotlight ${view.side}`, `<div class="spot-title">${view.title}</div>${view.body ? `<div class="spot-stage">${view.body}</div>` : ''}`);
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);
  const lane = entry.data.point && spot(map, entry.data.point);
  if (!lane) return;
  // The line is drawn once the map has finished moving to the position.
  requestAnimationFrame(() => {
    if (!layer) return;
    const a = layer.getBoundingClientRect(), b = lane.getBoundingClientRect();
    const x1 = a.right - 12, y1 = a.top + a.height / 2, x2 = Math.max(x1 + 20, b.left + 6), y2 = b.top + b.height / 2;
    line = el('spot-link', `<svg width="100%" height="100%"><path d="M${x1} ${y1}Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 80} ${x2} ${y2}"/><circle cx="${x2}" cy="${y2}" r="14"/></svg>`);
    document.body.append(line);
  });
}
