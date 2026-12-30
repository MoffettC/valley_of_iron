// Short animations that show what a step did, drawn over the strongpoint it happened at.
// Prototypes: each is plain markup plus a CSS animation, so they are easy to change.
import { reveal } from './view.js';
import { burst } from './pixi-map.js';
import { playEntry, ok as animated } from './anim.js';
const add = (node, cls, html = '') => {
  const fx = Object.assign(document.createElement('div'), { className: `fx ${cls}`, innerHTML: html });
  fx.setAttribute('aria-hidden', 'true');
  node.append(fx);
  return fx;
};
const many = (n, html) => Array.from({ length: n }, (_, i) => html(i)).join('');

const DRAW = {
  // Tracers from the French side of the position up to the Viet Minh.
  fire: () => many(9, i => `<i style="left:${8 + i * 10}%;animation-delay:${(i % 4) * 0.11}s"></i>`),
  assault: () => many(3, i => `<b style="left:${16 + i * 26}%;animation-delay:${i * 0.12}s">▼</b>`),
  shell: () => many(4, i => `<i style="left:${[18, 62, 38, 76][i]}%;top:${[36, 48, 66, 28][i]}%;animation-delay:${i * 0.18}s"></i>`),
  hit: () => '<i></i>',
  block: () => '<b>🛡</b>',
  dig: () => '<i></i>',
  warn: () => '<b>⚠</b>',
  card: () => '<i></i>',
  march: () => many(3, i => `<b style="animation-delay:${i * 0.15}s">➤</b>`),
  heal: () => many(3, i => `<b style="left:${24 + i * 24}%;animation-delay:${i * 0.1}s">✚</b>`),
};

export function effects(map, entry) {
  const { fx, point, n, unit, side } = entry.data || {};
  // 2026-12-29 22:05: GSAP and PixiJS animations (anim.js) in place of these markup ones, which stay as the fallback.
  if (animated) {
    const lane = point && map.querySelector(`[data-point="${point}"]`);
    if (lane) reveal(lane, document.getElementById('hud').offsetHeight, innerHeight - document.getElementById('banner').offsetHeight - 16, document.querySelector('.spotlight') || entry.data.card || entry.data.second || entry.data.gamble || entry.data.by || entry.data.target ? 0.76 : 0.5);
    // Drawn a frame later, once the map has scrolled to the strongpoint.
    requestAnimationFrame(() => playEntry(entry, lane));
    return;
  }
  if (fx === 'drop') {
    return add(map.closest('.mapwrap') || map, 'fx-drop', many(6, i => `<span style="left:${14 + i * 14}%;animation-delay:${i * 0.12}s">🪂</span>`));
  }
  const lane = point && map.querySelector(`[data-point="${point}"]`);
  if (!lane) return;
  if (fx === 'capture') add(lane, `fx-capture ${side}`, `<b>⚑</b><span>${side === 'V' ? 'Captured' : 'Retaken'}</span>`);
  else if (DRAW[fx]) add(lane, `fx-${fx}`, DRAW[fx]());
  // 2026-12-29 17:00: sparks, smoke and a flash drawn by PixiJS over the map, on top of the markup ones.
  burst(lane, fx, side);
  if (n !== undefined && unit) add(lane, 'fx-num', `<b>−${n}</b> ${unit}`);
  // Centre it in the space between the header and the playback pop-up.
  // With a card shown in the middle, the strongpoint is brought in to the right of it.
  reveal(lane, document.getElementById('hud').offsetHeight, innerHeight - document.getElementById('banner').offsetHeight - 16, document.querySelector('.spotlight') || entry.data.card || entry.data.second || entry.data.gamble || entry.data.by || entry.data.target ? 0.76 : 0.5);
}
