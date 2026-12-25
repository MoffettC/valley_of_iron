// The ground wears as the battle goes on: craters, burnt patches, broken wire, saps and wreckage,
// built from the action log, so a replay shows the map as it was then.
const NS = 'http://www.w3.org/2000/svg';
const rand = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const SYMBOLS = {
  crater: '<ellipse rx="13" ry="9" fill="#14130d" opacity=".55"/><ellipse rx="13" ry="9" fill="none" stroke="#a8966a" stroke-width="2" stroke-dasharray="9 4" opacity=".6"/><ellipse cx="2" cy="1" rx="5" ry="3" fill="#000" opacity=".5"/>',
  fire: '<ellipse cy="7" rx="17" ry="8" fill="#120c07" opacity=".65"/><path d="M-8 7q-4-9 3-13q-1 6 3 6q-1-10 6-15q-2 8 3 11q4 5 0 11z" fill="#d5622a" opacity=".85"/><path d="M-3 7q-1-6 3-9q0 5 3 5q2 2 0 4z" fill="#f4bd4a"/>',
  smoke: '<g fill="#cfc8b4" opacity=".2"><circle cy="-6" r="7"/><circle cx="6" cy="-18" r="9"/><circle cx="1" cy="-33" r="12"/></g>',
  trench: '<path d="M-22 4l8-6 7 6 8-6" fill="none" stroke="#191710" stroke-width="5" opacity=".7"/><path d="M11 2l5 5M15-6l6 2M4 10l8 2" stroke="#b59a68" stroke-width="2" opacity=".75"/>',
  wire: '<path d="M-18 3q4-9 8 0t8 0M4 6q4-9 8 0M-6-5l6 11M10-4l-5 9" fill="none" stroke="#c9c2aa" stroke-width="1.3" opacity=".55"/>',
  sap: '<path d="M-24 8l10-7 6 6 10-9 6 6 12-8" fill="none" stroke="#a3452f" stroke-width="3" opacity=".8"/>',
  dead: '<path d="M0-10V8M-6-5H6" stroke="#d8d0b8" stroke-width="2.4" opacity=".7"/><ellipse cy="9" rx="8" ry="2.5" fill="#14130d" opacity=".5"/>',
  chute: '<path d="M-10 0q10-15 20 0q-5-3-10 0q-5-3-10 0zM-10 0L0 12 10 0M0 0v12" fill="#d8d3c2" fill-opacity=".3" stroke="#d8d3c2" stroke-width="1" opacity=".65"/>',
  flag: '<path d="M-2 12V-12h16l-5 6 5 6H0V12z" fill="#b8402b" opacity=".85"/>',
  french: '<path d="M-2 12V-12h16v12H0V12z" fill="#4f7fb8" opacity=".85"/>',
};

// Which marks one log entry leaves.
function marksFor(e) {
  const d = e.data || {};
  if (!d.point) return d.fx === 'drop' ? [['chute', null]] : [];
  if (d.card === 'napalm') return [['fire', d.point], ['fire', d.point], ['smoke', d.point]];
  if (d.fx === 'shell') return /wreck/.test(e.text) ? [['trench', d.point], ['crater', d.point]] : [['crater', d.point]];
  if (d.fx === 'assault') return d.n !== undefined ? [['wire', d.point]] : [];
  if (d.fx === 'capture') return [[d.side === 'V' ? 'flag' : 'french', d.point], ['fire', d.point], ['smoke', d.point], ['crater', d.point]];
  if (d.fx === 'dig') return /collapse|push|to|of/.test(e.text) ? [['sap', d.point]] : [];
  if ((d.fx === 'hit' || d.fx === 'fire') && /\(0\//.test(e.text)) return [['dead', d.point]];
  return [];
}
const LIMIT = { crater: 14, fire: 4, smoke: 3, trench: 5, wire: 5, sap: 5, dead: 8, flag: 1, french: 1, chute: 3 };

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
  const where = ({ point, seed, kind }) => {
    const lane = boxes.get(point);
    // Parachutes come down anywhere in the valley.
    if (!lane) return [map.offsetWidth * (0.2 + rand(seed) * 0.6), map.offsetHeight * (0.15 + rand(seed + 1) * 0.7)];
    const hw = lane.offsetWidth / 2, hh = lane.offsetHeight / 2, x = lane.offsetLeft + hw, y = lane.offsetTop + hh;
    if (kind === 'flag' || kind === 'french') return [x + hw + 18, y - hh + 20];
    // A ring round the card, where it can be seen.
    const a = rand(seed) * Math.PI * 2, far = 16 + rand(seed + 1) * 90;
    const cos = Math.cos(a), sin = Math.sin(a), edge = Math.min(hw / Math.abs(cos || 1e-6), hh / Math.abs(sin || 1e-6));
    return [x + cos * (edge + far), y + sin * (edge + far)];
  };
  // The whole valley churns into mud as the weeks pass.
  const mud = Array.from({ length: Math.round(wear * 46) }, (_, i) => `<ellipse cx="${(rand(i + 900) * 100).toFixed(1)}%" cy="${(rand(i + 1900) * 100).toFixed(1)}%" rx="${30 + rand(i + 2900) * 90}" ry="${14 + rand(i + 3900) * 34}"/>`).join('');
  sheet.innerHTML = `<defs>${Object.entries(SYMBOLS).map(([id, body]) => `<g id="scar-${id}">${body}</g>`).join('')}</defs><g class="mud">${mud}</g>`
    + marks.map(m => { const [x, y] = where(m); return `<use href="#scar-${m.kind}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${(1.05 + rand(m.seed + 2) * 0.5).toFixed(2)})"/>`; }).join('');
}

export function scars(map, entries, upto, wear) {
  const marks = collect(entries, upto);
  const layout = [...map.querySelectorAll(':scope > [data-point]')].map(n => `${n.offsetLeft >> 5},${n.offsetTop >> 5},${n.offsetHeight >> 6}`).join(';');
  const key = `${marks.length}:${marks.at(-1)?.seed}:${wear.toFixed(1)}:${layout}`;
  if (map.scars?.key === key && map.querySelector(':scope > svg.scars')) return;
  if (!map.scars) map.addEventListener('moved', () => draw(map));
  map.scars = { key, marks, wear };
  draw(map);
}
