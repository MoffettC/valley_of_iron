// The war record: results, how each side likes to fight, and what the computer has noticed.
import { history, forget, tendencies, approachRecord } from '../game/profile.js';
import { APPROACHES, STYLE_NOTES, USUAL, habit, styleName } from '../game/style.js';
import { CARDS } from '../data/cards.js';
import { pointInfo } from '../game/state.js';
import { allOptions, optionName } from '../game/usage.js';

const NAME = { F: 'French', V: 'Viet Minh' };
const pct = (w, n) => (n ? `${Math.round(100 * w / n)}%` : '–');
const table = (head, rows) => (rows.length
  ? `<table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`
  : '<p class="none">Nothing yet.</p>');

// What a style is, and which cards build it.
function about(who, key) {
  const note = STYLE_NOTES[who][key];
  if (key === 'balanced') return note;
  const cards = [...new Set(Object.keys(CARDS).filter(id => CARDS[id].side === who && habit(id) === key).map(id => CARDS[id].name))];
  const usual = Math.round(USUAL[who][key] * 100);
  return `${note}<small>Cards: ${cards.join(', ')}. Usually ${usual}% of plays; the style counts from ${usual + 7}%.</small>`;
}
const untried = (who, keys, title) => (keys.length
  ? `<h5>${title}</h5><ul class="styles">${keys.map(k => `<li><b>${styleName(who, k)}</b> ${about(who, k)}</li>`).join('')}</ul>`
  : '');

// Which choices get made, and how the games went with and without each one.
function options(me, mine) {
  const counted = mine.filter(g => g.used);
  if (!counted.length) return '';
  const keys = [...new Set([...allOptions(me), ...counted.flatMap(g => Object.keys(g.used[me]))])];
  const rate = list => pct(list.filter(g => g.won === me).length, list.length);
  const rows = keys.map(k => {
    const with_ = counted.filter(g => g.used[me][k]);
    return { k, n: with_.reduce((a, g) => a + g.used[me][k], 0), with_ };
  });
  const taken = rows.filter(r => r.n).sort((a, b) => b.n - a.n);
  const never = rows.filter(r => !r.n).map(r => optionName(me, r.k));
  return `<details><summary>What you use as ${NAME[me]} (${counted.length} game${counted.length > 1 ? 's' : ''})</summary>
    ${table(['Option', 'Times', 'Games', 'Won with', 'Won without'], taken.map(r => [optionName(me, r.k), r.n, `${r.with_.length}/${counted.length}`,
    rate(r.with_), rate(counted.filter(g => !g.used[me][r.k]))]))}
    ${never.length ? `<p><b>Never used:</b> ${never.join(', ')}.</p>` : ''}
    <p class="cost">With only a few games these percentages mean little.</p></details>`;
}

function side(me, games) {
  const mine = games.filter(g => g.me === me), foe = me === 'F' ? 'V' : 'F';
  const wins = list => list.filter(g => g.won === me).length;
  const played = APPROACHES.filter(s => mine.some(g => g.sides[me].style === s));
  const styles = played.map(s => {
    const list = mine.filter(g => g.sides[me].style === s);
    return [`<b>${styleName(me, s)}</b> ${about(me, s)}`, list.length, pct(wins(list), list.length)];
  });
  const record = approachRecord(foe, games);
  const faced = APPROACHES.filter(a => record[a].games);
  const enemy = faced.map(a => [`<b>${styleName(foe, a)}</b> ${about(foe, a)}`, record[a].games, pct(record[a].wins, record[a].games)]);
  let lately = '';
  if (mine.length) {
    const read = tendencies(me, games);
    const top = Object.entries(read.targets).sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([p, v]) => `${pointInfo(p).name} ${Math.round(v * 100)}%`).join(', ');
    lately = `<p>Lately you fight as <b>${styleName(me, read.style)}</b>. Most of your cards go to ${top}.</p>`;
  }
  return `<h4>You as ${NAME[me]}: ${mine.length ? `${wins(mine)} won of ${mine.length}` : 'no finished games'}</h4>
    ${lately}
    ${options(me, mine)}
    ${styles.length ? table(['Your style', 'Games', 'You won'], styles) : ''}
    ${untried(me, APPROACHES.filter(s => !played.includes(s)), 'Styles you have not played')}
    ${enemy.length ? table(['Enemy approach', 'Games', 'It won'], enemy) : ''}
    ${untried(foe, APPROACHES.filter(a => !faced.includes(a)), 'Enemy approaches you have not faced')}`;
}

let box;
export function showRecord() {
  if (!box) {
    box = Object.assign(document.createElement('dialog'), { className: 'gamblebox record' });
    document.body.append(box);
  }
  const games = history();
  box.innerHTML = `<h3>📒 War record</h3><p>Your style is named after the game, from the cards you played. The computer picks its approach before each game.</p>${side('F', games)}${side('V', games)}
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
