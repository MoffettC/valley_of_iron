// During turn playback the cards doing the acting are brought to the middle of the screen,
// with the effect running across to what they strike and a line down to the strongpoint.
import { CARDS } from '../data/cards.js';
import { SECONDS } from '../data/seconds.js';
import { POINTS } from '../data/strongpoints.js';
import { pic } from './art.js';
import { GAMBLES } from './gamblebox.js';

// Names used in the log for a source of damage, and the card that stands for each.
const SOURCES = [[/105mm/, 'bty105'], [/French mortars/, 'mortar'], [/Quad/, 'quad50'], [/Mountain gun/, 'gun75'], [/Sniper/, 'sniper'],
  [/Counter-Battery/, 'counterbty'], [/Napalm/, 'napalm'], [/Strafe/, 'strafe'], [/B-26|Invader/, 'b26'], [/Katyusha/, 'katyusha'], [/Mortar Salvo/, 'vmortar'],
  [/Artillery|falling short/, 'barrage'], [/Paratroopers/, 'para'], [/Trip-Flares/, 'trap'], [/Mine/, 'mine'], [/collapse/, 'nightdig']];
// What travels from one card to the other.
const SHOT = {
  barrage: 'shell', katyusha: 'rocket', vmortar: 'shell', howitzer: 'shell', gun75: 'shell', bty105: 'shell', mortar: 'shell', counterbty: 'shell', mine: 'blast',
  napalm: 'flame', strafe: 'plane', b26: 'plane', airdrop: 'chute', packet: 'chute', flare: 'flare', searchlight: 'flare',
  nightdig: 'dig', assembly: 'dig', smoke: 'smoke', sapper: 'dig', zigzag: 'dig', patrol: 'dig', porters: 'dig',
  triage: 'mend', galard: 'mend', commissar: 'mend', wire: 'wall', salvage: 'wall',
};
const el = (cls, html = '') => Object.assign(document.createElement('div'), { className: cls, innerHTML: html });

// A card as shown in the middle of the screen. No id means it is face down.
function face(id, side, caption = '', extra = '') {
  const c = id && CARDS[id];
  return `<figure class="spot-card ${side} ${extra}">${c ? pic(id, side) : '<div class="back">✠</div>'}`
    + `<figcaption><b>${c ? c.name : 'Face-down card'}</b>${caption ? `<small>${caption}</small>` : ''}</figcaption></figure>`;
}
const row = (cards, cls) => `<div class="spot-row ${cls}">${cards}</div>`;
// When cards face each other the French stand on the right, whoever is acting.
function faceOff(actor, kind, target, actorSide) {
  if (actorSide !== 'F') return actor + flight(kind, 'across') + target;
  return target + flight(kind, 'across back') + actor;
}
const flight = (kind, dir) => `<div class="shot ${kind} ${dir}">${Array.from({ length: 5 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>`;

// What to show for one log entry, or nothing if it moved no card.
function scene(entry, me) {
  const d = entry.data || {}, side = /Viet/.test(entry.phase) ? 'V' : 'F';
  const where = POINTS.find(p => p.id === d.point)?.name || '';
  if (d.gamble) {
    const g = GAMBLES[d.gamble];
    return { side: d.side, title: `🎲 ${d.side === 'F' ? 'French' : 'Viet Minh'} gamble${where ? ` at ${where}` : ''}`,
      body: row(face(g.art, d.side, entry.text, 'lead deploy'), 'by') };
  }
  if (d.card) {
    const c = CARDS[d.card], secret = (c.hidden || c.trap) && c.side !== me;
    return { side: c.side, title: `${c.side === 'F' ? 'French' : 'Viet Minh'} play`,
      body: row(face(secret ? null : d.card, c.side, secret ? 'Decoy or real force' : c.text || c.type, `lead ${secret ? '' : SHOT[d.card] || 'deploy'}`), 'by')
        + flight(secret ? 'march' : SHOT[d.card] || 'march', 'down') + `<div class="spot-target">▼ ${where}</div>` };
  }
  if (d.second) {
    const s = SECONDS[d.second], kind = s.effects[0].kind;
    const travels = { shot: 'tracer', volley: 'shell', raid: 'dig', dig: 'dig', works: 'wall', shore: 'wall', breach: 'shell', wreck: 'shell', heal: 'mend' }[kind] || 'march';
    return { side: d.side, title: `${d.side === 'F' ? 'French' : 'Viet Minh'} second ability`,
      body: row(face(d.second, d.side, `${s.name}: ${s.text}`, 'lead deploy'), 'by') + flight(travels, 'down') + `<div class="spot-target">▼ ${where}</div>` };
  }
  if (d.ability) {
    return { side: d.side, title: `First contact at ${where}`,
      body: row(face(d.ability, d.side, CARDS[d.ability].text, `lead ${SHOT[d.ability] || 'deploy'}`), 'by') };
  }
  if (d.by) {
    const foe = d.side === 'F' ? 'V' : 'F';
    const verb = d.fx === 'fire' ? `French fire · ${d.n}` : d.n !== undefined ? `Assault · ${d.n}` : `Assault on the ${d.aim === 'trenches' ? 'trenches' : 'defenders'}`;
    return { side: d.side, title: `${verb} at ${where}`,
      body: faceOff(row(d.by.slice(0, 4).map(id => face(id, d.side, '', d.fx === 'fire' ? 'firing' : 'charging')).join(''), 'by'),
        d.fx === 'fire' ? 'tracer' : 'march',
        row(d.aim === 'trenches' ? '<div class="spot-works">Trenches</div>' : d.on.slice(0, 3).map(id => face(id || null, foe, '', 'under')).join(''), 'on'), d.side) };
  }
  if (d.target && d.n) {
    const from = SOURCES.find(([re]) => re.test(d.source))?.[1];
    const victim = CARDS[d.target].side;
    return { side: victim === 'F' ? 'V' : 'F', title: `${d.source} at ${where}`,
      body: faceOff(from ? row(face(from, CARDS[from].side, '', 'firing'), 'by') : '',
        SHOT[from] || (d.fx === 'fire' ? 'tracer' : 'shell'),
        row(face(d.target, victim, '', 'struck') + `<b class="spot-num">−${d.n}</b>`, 'on'), victim === 'F' ? 'V' : 'F') };
  }
  return null;
}

let layer, line;
export function clearSpotlight() { layer?.remove(); line?.remove(); layer = line = null; }

export function spotlight(entry, me, map) {
  clearSpotlight();
  const view = entry && scene(entry, me);
  if (!view) return;
  layer = el(`spotlight ${view.side}`, `<div class="spot-title">${view.title}</div><div class="spot-stage">${view.body}</div>`);
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);
  const lane = entry.data.point && map.querySelector(`[data-point="${entry.data.point}"]`);
  if (!lane) return;
  // The line is drawn once the map has finished moving to the strongpoint.
  requestAnimationFrame(() => {
    if (!layer) return;
    const a = layer.getBoundingClientRect(), b = lane.getBoundingClientRect();
    const x1 = a.right - 12, y1 = a.top + a.height / 2, x2 = Math.max(x1 + 20, b.left + 6), y2 = b.top + b.height / 2;
    line = el('spot-link', `<svg width="100%" height="100%"><path d="M${x1} ${y1}Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 80} ${x2} ${y2}"/><circle cx="${x2}" cy="${y2}" r="14"/></svg>`);
    document.body.append(line);
  });
}
