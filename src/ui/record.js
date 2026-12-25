// The war record: results, how each side likes to fight, and what the computer has noticed.
import { history, forget, tendencies, approachRecord } from '../game/profile.js';
import { APPROACHES, styleName } from '../game/style.js';
import { pointInfo } from '../game/state.js';

const NAME = { F: 'French', V: 'Viet Minh' };
const pct = (w, n) => (n ? `${Math.round(100 * w / n)}%` : '–');
const table = (head, rows) => (rows.length
  ? `<table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`
  : '<p class="none">Nothing yet.</p>');

function side(me, games) {
  const mine = games.filter(g => g.me === me), foe = me === 'F' ? 'V' : 'F';
  if (!mine.length) return `<h4>You as ${NAME[me]}</h4><p class="none">No finished games.</p>`;
  const wins = list => list.filter(g => g.won === me).length;
  const styles = [...new Set(mine.map(g => g.sides[me].style))].map(s => {
    const list = mine.filter(g => g.sides[me].style === s);
    return [styleName(me, s), list.length, pct(wins(list), list.length)];
  });
  const record = approachRecord(foe, games);
  const enemy = APPROACHES.filter(a => record[a].games).map(a => [styleName(foe, a), record[a].games, pct(record[a].wins, record[a].games)]);
  const read = tendencies(me, games);
  const top = Object.entries(read.targets).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([p, v]) => `${pointInfo(p).name} ${Math.round(v * 100)}%`).join(', ');
  return `<h4>You as ${NAME[me]}: ${wins(mine)} won of ${mine.length}</h4>
    <p>Lately you fight as <b>${styleName(me, read.style)}</b>. Most of your cards go to ${top}.</p>
    ${table(['Your style', 'Games', 'You won'], styles)}
    ${table(['Enemy approach', 'Games', 'It won'], enemy)}`;
}

let box;
export function showRecord() {
  if (!box) {
    box = Object.assign(document.createElement('dialog'), { className: 'gamblebox record' });
    document.body.append(box);
  }
  const games = history();
  box.innerHTML = `<h3>📒 War record</h3>${side('F', games)}${side('V', games)}
    <p class="cost">Finished games only. The computer reads your last 8 with each side, and never your hand or face-down cards.</p>
    <div class="row"><button data-no>Close</button><button data-wipe class="plain">Forget everything</button></div>`;
  box.querySelector('[data-no]').onclick = () => box.close();
  box.querySelector('[data-wipe]').onclick = e => {
    if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Click again to erase'; return; }
    forget();
    showRecord();
  };
  if (!box.open) box.showModal();
}
