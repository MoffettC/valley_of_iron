// Gets the game ready while the title screen shows (owner, 2026-12-29 21:54): the paintings are fetched and decoded,
// the fonts loaded, and the contour lines of the valley worked out, so the first map comes up without waiting.
// onStep(done, total, what) reports progress; resolves when all is done (a failed picture is skipped, not fatal).
import { CARDS } from '../data/cards.js';
import { UNITS } from '../data/rules.js';
import { GROUPS } from '../data/strongpoints.js';
import { warmHills } from './hills.js';

const pictures = () => [...new Set([
  ...Object.values(CARDS).map(c => c.art), ...Object.values(UNITS).map(u => u.art), ...GROUPS.map(g => `point_${g}`),
].filter(Boolean))].map(name => `src/art/${name}.jpg`);

const picture = src => new Promise(done => {
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(done);
  img.onerror = done;
  img.src = src;
});
const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

let ready = null;
export function preload(onStep = () => {}) {
  if (ready) return ready;
  ready = (async () => {
    const t0 = performance.now();
    const srcs = pictures();
    const fonts = ['400 20px "Saira Stencil One"', '400 14px "Barlow Condensed"', '600 14px "Barlow Condensed"'];
    const total = srcs.length + fonts.length + 1;
    let done = 0;
    const step = what => onStep(++done, total, what);
    // Pictures six at a time, so the progress moves steadily.
    for (let i = 0; i < srcs.length; i += 6) await Promise.all(srcs.slice(i, i + 6).map(src => picture(src).then(() => step('Paintings'))));
    await Promise.all(fonts.map(f => (document.fonts?.load(f) || Promise.resolve()).catch(() => {}).then(() => step('Lettering'))));
    // The one long piece of work: the height field of the whole valley.
    await frame();
    warmHills();
    step('Contours of the valley');
    console.debug(`[preload] ${srcs.length} paintings, fonts and contours in ${Math.round(performance.now() - t0)} ms`);
  })();
  return ready;
}
