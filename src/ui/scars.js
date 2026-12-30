const ROOM = 1.8; // a card's height in card widths, about, for placing the marks round it (not its height now, so they stay put)
// The ground wears as the battle goes on: craters, burnt patches, broken wire, saps,
// built from the action log, so a replay shows the map as it was then.
const NS = 'http://www.w3.org/2000/svg';
const rand = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const SYMBOLS = {
  crater: '<ellipse rx="13" ry="9" fill="#14130d" opacity=".55"/><ellipse rx="13" ry="9" fill="none" stroke="#a8966a" stroke-width="2" stroke-dasharray="9 4" opacity=".6"/><ellipse cx="2" cy="1" rx="5" ry="3" fill="#000" opacity=".5"/>',
  fire: '<ellipse cy="7" rx="17" ry="8" fill="#120c07" opacity=".65"/><path d="M-8 7q-4-9 3-13q-1 6 3 6q-1-10 6-15q-2 8 3 11q4 5 0 11z" fill="#d5622a" opacity=".85"/><path d="M-3 7q-1-6 3-9q0 5 3 5q2 2 0 4z" fill="#f4bd4a"/>',
  smoke: '<g fill="#cfc8b4" opacity=".2"><circle cy="-6" r="7"/><circle cx="6" cy="-18" r="9"/><circle cx="1" cy="-33" r="12"/></g>',
  wire: '<path d="M-18 3q4-9 8 0t8 0M4 6q4-9 8 0M-9-3v8M9-3v8" fill="none" stroke="#c9c2aa" stroke-width="1.3" opacity=".55"/>',
  // Drawn exactly like the siege trenches (styles.css .siege: 0.45 px, 0.26 opacity, the same red, 0.4; a zigzag of ±12 px every 34 px), so a
  // sap and a trench look the same on the map (owner, 2026-12-29 22:48).
  sap: '<path d="M-68 0L-34 12L0-12L34 12L68 0" fill="none" stroke="#d9765c" stroke-width=".45" stroke-linejoin="round" opacity=".26"/>',
  // French works: dugouts and gun pits round every strongpoint.
  dugout: '<path d="M-10 6v-7q10-9 20 0v7z" fill="#17150e" stroke="#b59a68" stroke-width="1.6"/><path d="M-3 6v-5h6v5" fill="#b59a68"/>',
  pit: '<circle r="9" fill="#17150e" stroke="#b59a68" stroke-width="2.4" stroke-dasharray="5 2.5"/><path d="M-2 2L11-9" stroke="#cfc4a0" stroke-width="2.2"/>',
  chute: '<path d="M-10 0q10-15 20 0q-5-3-10 0q-5-3-10 0zM-10 0L0 12 10 0M0 0v12" fill="#d8d3c2" fill-opacity=".3" stroke="#d8d3c2" stroke-width="1" opacity=".65"/>',
  flag: '<path d="M-2 12V-12h16l-5 6 5 6H0V12z" fill="#b8402b" opacity=".85"/>',
  french: '<path d="M-2 12V-12h16v12H0V12z" fill="#4f7fb8" opacity=".85"/>',
};

// Where the French had their guns, mortars and headquarters (approximate, after the French order of battle).
// [symbol, how many, bearing from the strongpoint on screen (0 is east, 90 south), label]
const BATTERIES = {
  claudine: [['pit', 4, 160, '155 mm'], ['pit', 3, 25, '105 mm'], ['pit', 3, 100, '120 mm mortars'], ['dugout', 2, -55, 'Command post'], ['dugout', 1, -110, 'Hospital']],
  dominique: [['pit', 4, 140, '105 mm'], ['pit', 2, 210, '120 mm mortars']],
  isabelle: [['pit', 4, 180, '105 mm'], ['pit', 4, 0, '105 mm']],
  gabrielle: [['pit', 3, 150, '120 mm mortars']],
  annemarie: [['pit', 2, 30, '120 mm mortars']],
};
// Each outer and middle position has its dugouts on the side away from the middle of the valley, facing the enemy.
const FACING = { gabrielle: -35, annemarie: 215, beatrice: -35, huguette: 180, dominique: 0, eliane: 15, isabelle: 90 };

// `k` is the zoom against the default view, so marks keep their size and place on the ground.
function frenchWorks(boxes, use, k) {
  const out = [];
  const group = (point, kind, count, bearing, label) => {
    const lane = boxes.get(point);
    if (!lane) return;
    const hw = lane.offsetWidth / 2, hh = lane.offsetHeight / 2, a = bearing * Math.PI / 180;
    const cos = Math.cos(a), sin = Math.sin(a), edge = Math.min(hw / Math.abs(cos || 1e-6), hh / Math.abs(sin || 1e-6));
    const x = lane.offsetLeft + hw + cos * (edge + 48 * k), y = lane.offsetTop + hh + sin * (edge + 48 * k);
    // Side by side across the line of the bearing.
    for (let n = 0; n < count; n++) {
      const step = (n - (count - 1) / 2) * 21 * k, off = (n % 2) * 9 * k;
      out.push(use(kind, [x - sin * step + cos * off, y + cos * step + sin * off], 0.75 * k));
    }
    if (label) out.push(`<text x="${x.toFixed(0)}" y="${(y + (Math.abs(sin) > 0.7 ? 25 : count * 11 + 12) * k).toFixed(0)}">${label}</text>`);
  };
  Object.entries(BATTERIES).forEach(([point, list]) => list.forEach(g => group(point, ...g)));
  Object.entries(FACING).forEach(([point, bearing]) => group(point, 'dugout', 3, bearing));
  return out.join('');
}

// Which marks one log entry leaves.
function marksFor(e) {
  const d = e.data || {};
  if (!d.point) return d.fx === 'drop' ? [['chute', null]] : [];
  if (d.card === 'napalm') return [['fire', d.point], ['fire', d.point], ['smoke', d.point]];
  if (d.fx === 'shell') return /wreck/.test(e.text) ? [['crater', d.point], ['crater', d.point], ['crater', d.point]] : [['crater', d.point], ['crater', d.point]];
  if (d.fx === 'assault') return d.n !== undefined ? [['wire', d.point]] : [];
  if (d.fx === 'capture') return [[d.side === 'V' ? 'flag' : 'french', d.point], ['fire', d.point], ['smoke', d.point], ['crater', d.point]];
  if (d.fx === 'dig') return /collapse|push|to|of/.test(e.text) ? [['sap', d.point]] : [];
  // A unit lost leaves another crater where it stood.
  if ((d.fx === 'hit' || d.fx === 'fire') && /\(0\//.test(e.text)) return [['crater', d.point]];
  return [];
}
const LIMIT = { crater: 34, fire: 4, smoke: 3, wire: 5, sap: 5, flag: 1, french: 1, chute: 3 };

// All marks up to and including entry `upto`, capped per strongpoint so the map stays readable.
function collect(entries, upto) {
  const count = {}, out = [];
  for (let i = 0; i <= upto && i < entries.length; i++) {
    marksFor(entries[i]).forEach(([kind, point], k) => {
      const key = `${kind}:${point}`;
      count[key] = (count[key] || 0) + 1;
      if (count[key] <= LIMIT[kind]) out.push({ kind, point, seed: i * 7 + k });
    });
  }
  return out;
}

function draw(map) {
  const { marks, wear } = map.scars;
  let sheet = map.querySelector(':scope > svg.scars');
  if (!sheet) {
    sheet = document.createElementNS(NS, 'svg');
    sheet.setAttribute('class', 'scars');
    sheet.setAttribute('aria-hidden', 'true');
    map.insertBefore(sheet, map.querySelector(':scope > [data-point]'));
  }
  const boxes = new Map([...map.querySelectorAll(':scope > [data-point]')].map(n => [n.dataset.point, n]));
  const k = (Number(getComputedStyle(map).getPropertyValue('--card')) || 0.65) / 0.65;
  const where = ({ point, seed, kind }) => {
    const lane = boxes.get(point);
    // Parachutes come down anywhere in the valley.
    if (!lane) return [map.offsetWidth * (0.2 + rand(seed) * 0.6), map.offsetHeight * (0.15 + rand(seed + 1) * 0.7)];
    // The room the card can grow into, not its size now: the marks stay put when a card grows or shrinks.
    const hw = lane.offsetWidth / 2, hh = lane.offsetWidth * ROOM / 2, x = lane.offsetLeft + hw, y = lane.offsetTop + lane.offsetHeight / 2;
    if (kind === 'flag' || kind === 'french') return [x + hw + 18 * k, y - hh + 20 * k];
    // A ring round the card, where it can be seen.
    const a = rand(seed) * Math.PI * 2, far = (14 + rand(seed + 1) * 120) * k;
    const cos = Math.cos(a), sin = Math.sin(a), edge = Math.min(hw / Math.abs(cos || 1e-6), hh / Math.abs(sin || 1e-6));
    return [x + cos * (edge + far), y + sin * (edge + far)];
  };
  // The whole valley churns into mud as the weeks pass.
  const mud = Array.from({ length: Math.round(wear * 46) }, (_, i) => `<ellipse cx="${(rand(i + 900) * 100).toFixed(1)}%" cy="${(rand(i + 1900) * 100).toFixed(1)}%" rx="${(30 + rand(i + 2900) * 90) * k}" ry="${(14 + rand(i + 3900) * 34) * k}"/>`).join('');
  const use = (kind, [x, y], scale) => `<use href="#scar-${kind}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${scale.toFixed(2)})"/>`;
  const works = frenchWorks(boxes, use, k);
  sheet.innerHTML = `<defs>${Object.entries(SYMBOLS).map(([id, body]) => `<g id="scar-${id}">${body}</g>`).join('')}</defs><g class="mud">${mud}</g>`
    + `<g class="works">${works}</g><g class="marks">${marks.map(m => use(m.kind, where(m), ((m.kind === 'flag' || m.kind === 'french' ? 0.75 : 0.55) + rand(m.seed + 2) * 0.3) * k)).join('')}</g>`;
}

export function scars(map, entries, upto, wear) {
  const marks = collect(entries, upto);
  const layout = [...map.querySelectorAll(':scope > [data-point]')].map(n => `${n.offsetLeft >> 5},${(n.offsetTop + n.offsetHeight / 2) >> 5},${n.offsetWidth >> 5}`).join(';');
  const key = `${marks.length}:${marks.at(-1)?.seed}:${wear.toFixed(1)}:${layout}`;
  if (map.scars?.key === key && map.querySelector(':scope > svg.scars')) return;
  if (!map.scars) { let queued = 0; map.addEventListener('moved', () => { queued ||= requestAnimationFrame(() => { queued = 0; draw(map); }); }); }
  map.scars = { key, marks, wear };
  draw(map);
}
