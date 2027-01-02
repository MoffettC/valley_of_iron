// Staging camps on the map (owner, 2027-01-01 14:11): where new Viet Minh units wait a turn before they reach the
// front. Both sides see who is there; only the Viet Minh see where each unit is going.
import { CAMPS, UNITS, FRONTS } from '../data/rules.js';
import { CARDS } from '../data/cards.js';
import * as E from '../game/engine.js';
import { entries } from '../game/logger.js';
import { badged } from './art.js';
import { showTip, hideTip } from './tooltip.js';
import { campPlace, groundOf } from './arrange.js';

// The map position each camp stands behind, seen from Claudine.
const ANCHOR = { north: 'gabrielle', east: 'dominique', south: 'huguette', west: 'annemarie', ridge: 'beatrice' };
const TURN = [0, 25, -25, 50, -50, 80, -80, 120, -120, 180];

// The element on the map for a position or a camp.
export const spot = (map, id) => map.querySelector(E.isCamp(id) ? `[data-camp="${id.slice(5)}"]` : `[data-point="${id}"]`);

export function camps(app, map) {
  const live = app.replay === null, s = app.state;
  const points = app.view();
  const held = live ? s.camps : entries[app.replay]?.camps;
  // In a replay, a camp counts as open if the ground it needs was lost at that moment.
  const isOpen = id => !CAMPS[id].opens || (live ? E.campOpen(s, id) : CAMPS[id].opens.some(f => FRONTS[f].pos.some(x => points.find(p => p.id === x)?.owner === 'V')));
  const card = live && app.selected !== null ? s.hands[s.me][app.selected] : null;
  const feeds = id => CAMPS[id].fronts.filter(f => !Object.entries(CAMPS).slice(Object.keys(CAMPS).indexOf(id) + 1)
    .some(([k, c]) => c.fronts.includes(f) && isOpen(k)));
  for (const [id, c] of Object.entries(CAMPS)) {
    let node = map.querySelector(`:scope > [data-camp="${id}"]`);
    // Every camp is on the map from the start; a forward staging area is greyed out until it opens, and then stays open.
    const open = isOpen(id);
    if (!held) { node?.remove(); continue; }
    if (!node) {
      node = Object.assign(document.createElement('div'), { className: 'camp' });
      node.dataset.camp = id;
      map.append(node);
    }
    const units = held[id] || [];
    // Mountain guns stand in one staging area and do not move.
    const guns = live && E.gunsAt(s, id)
      ? `<div class="u V"><img class="gunart" src="src/art/${CARDS.mountain.art}.webp" alt=""><b>Mountain guns</b><br><small>do not move · ${E.gunsIn(s).fired === s.turn ? 'fired' : 'ready'}</small></div>` : '';
    const target = card && CARDS[card].target && !E.canPlay(s, s.me, card, 'camp:' + id);
    const names = (open ? feeds(id) : c.fronts).map(f => FRONTS[f].name).join(', ');
    const when = open ? '' : c.opens.map(f => FRONTS[f].name).join(' or ');
    const html = `<div class="top"><div class="slots">${units.map(u => {
      const t = UNITS[u.type];
      return `<div class="u V">${badged(t.art, 'V', { atk: t.str, hp: `${u.hp}/${t.hp}` }, undefined, ['♟', 'Unit'], t.name)}<b>${t.name}</b>${s.me === 'V' ? `<br><small>→ ${FRONTS[u.to].name}</small>` : ''}</div>`;
    }).join('') + guns || `<small class="empty">${open ? 'Nobody here' : '🔒 Closed'}</small>`}</div></div>`
      + `<div class="mid"><h2>⛺ ${c.name}</h2><div class="role">${open ? `Moves up next turn to ${names}` : `Closed until ${when} loses a position`}</div></div>`;
    if (node.drawn !== html) node.innerHTML = node.drawn = html;
    const cls = `camp${target ? ' ok' : ''}${units.length || guns ? ' manned' : ''}${open ? '' : ' shut'}`;
    if (node.className !== cls) node.className = cls;
    node.onclick = e => { e.stopPropagation(); if (target) app.clickPoint('camp:' + id); };
    node.onmouseover = e => showTip(details(s, c, { units, guns, open, names, when }), e);
    node.onmouseleave = () => { hideTip(); lines(map, id, false); };
    node.addEventListener('mouseenter', node.light ||= () => lines(map, id, true));
  }
  map.redrawCamps = () => camps(app, map);
  // One line from an open camp to each front it feeds now, ending where that front is being fought for.
  const ours = x => points.find(p => p.id === x)?.owner === 'F';
  map.campLines = held ? Object.keys(CAMPS).filter(isOpen).flatMap(id => feeds(id).flatMap(f => {
    const both = (CAMPS[id].attacks || []).filter(ours);
    return (both.length ? both : [FRONTS[f].pos.find(ours) || FRONTS[f].pos[0]]).map(x => [id, x]);
  })) : [];
  if (!map.campsWatched) {
    map.addEventListener('editcamps', () => map.redrawCamps());
    map.campsWatched = true;
    map.addEventListener('moved', () => requestAnimationFrame(() => stand(map)));
  }
  requestAnimationFrame(() => stand(map));
}

// The words beside the large copy of a staging area on its hover card (owner, 2027-01-01 17:48).
function details(s, c, { units, guns, open, names, when }) {
  const waiting = units.map(u => {
    const t = UNITS[u.type];
    return `<li><b>${t.name}</b>: Attack ${t.str}, HP ${u.hp}/${t.hp}${s.me === 'V' ? ` → ${FRONTS[u.to].name}` : ''}</li>`;
  }).join('') + (guns ? '<li><b>Mountain guns</b>: do not move</li>' : '');
  const direct = (c.attacks || []).map(E.name).join(' or ');
  return `<h4>${c.name}</h4><div class="meta">${open ? 'Open' : `Closed until ${when} loses a position; then it stays open`}</div>`
    + `<h5>Waiting here (${units.length})</h5>${waiting ? `<ul>${waiting}</ul>` : '<div class="none">Nobody.</div>'}`
    + `<h5>Leads to</h5><div class="rule">${names || 'Nothing: another staging area has taken over its front.'}</div>`
    + (direct ? `<div class="rule">Can assault ${direct} straight from here. An attack fed this way cannot be cut off.</div>` : '')
    + '<div class="how">New Viet Minh units wait one turn here, then move up. Napalm, a B-26 raid or 105mm fire can hit them while they wait.'
    + ' The French see who is here, not where each unit is going.</div>';
}

// Pointing at a camp picks out its supply tracks.
function lines(map, id, on) {
  const svg = map.querySelector(':scope > .links');
  svg?.classList.toggle('focus', on);
  svg?.querySelectorAll(`.l-camp-${id}`).forEach(n => n.classList.toggle('lit', on));
}

// Puts each camp beyond its anchor position, seen from Claudine, on the nearest open ground.
function stand(map) {
  const box = n => ({ x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight });
  const places = []; // written after every size has been read
  const mid = n => { const b = box(n); return [b.x + b.w / 2, b.y + b.h / 2]; };
  const centre = map.querySelector(':scope > [data-point="claudine"]');
  if (!centre || !centre.offsetWidth) return;
  const taken = [...map.querySelectorAll(':scope > [data-point]')].map(box);
  const GAP = 44; // room for the trench outline and its name
  const width = map.scrollWidth, height = map.scrollHeight;
  const free = r => r.x > 0 && r.y > 0 && r.x + r.w < width && r.y + r.h < height
    && taken.every(t => r.x + r.w + GAP < t.x || t.x + t.w + GAP < r.x || r.y + r.h + GAP < t.y || t.y + t.h + GAP < r.y);
  const nodes = [...map.querySelectorAll(':scope > [data-camp]')], ground = groundOf(map);
  const put = (node, r) => { taken.push(r); places.push([node, r]); };
  // Camps placed by hand first, so the others keep clear of them.
  for (const node of nodes.filter(n => campPlace(n.dataset.camp))) {
    const [x, y] = campPlace(node.dataset.camp), [cx, cy] = mid(centre), w = node.offsetWidth, h = node.offsetHeight;
    put(node, { x: cx + x * ground - w / 2, y: cy + y * ground - h / 2, w, h });
  }
  for (const node of nodes.filter(n => !campPlace(n.dataset.camp))) {
    const anchor = map.querySelector(`:scope > [data-point="${ANCHOR[node.dataset.camp]}"]`);
    if (!anchor) continue;
    const [cx, cy] = mid(centre), [ax, ay] = mid(anchor), w = node.offsetWidth, h = node.offsetHeight;
    const base = Math.atan2(ay - cy, ax - cx);
    let best = null;
    for (const turn of TURN) {
      const angle = base + turn * Math.PI / 180;
      for (let d = 60; d < 1400; d += 30) {
        const r = { x: ax + Math.cos(angle) * d - w / 2, y: ay + Math.sin(angle) * d - h / 2, w, h };
        if (!free(r)) continue;
        const cost = d + Math.abs(turn) * 3;
        if (!best || cost < best.cost) best = { ...r, cost };
        break;
      }
    }
    best ||= { x: ax - w / 2, y: ay - h / 2, w, h };
    put(node, best);
  }
  for (const [node, r] of places) { node.style.left = `${Math.round(r.x)}px`; node.style.top = `${Math.round(r.y)}px`; }
  map.drawLinks?.(); // the camps have moved: draw their lines again
}
