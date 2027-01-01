import { tutorialWanted } from './tutorial.js';
// The title screen: shown when the page opens, and from Game ▸ New game. Pick a side and the computer's level.
import { LEVELS } from '../data/rules.js';
import { preload } from './preload.js';

const SIDES = [
  { side: 'F', name: 'The French', line: 'Hold the valley', blurb: 'Fifteen thousand men in strongpoints on a valley floor, supplied by air. Hold the line, keep the airstrip working as long as you can, and make every hill cost them.' },
  { side: 'V', name: 'The Viet Minh', line: 'Take the valley', blurb: 'Four divisions and their guns in the hills around the camp. Dig in close, choose where to strike, and take the strongpoints one by one.' },
];

let box = null;
export function showTitle(app) {
  box ||= document.body.appendChild(Object.assign(document.createElement('section'), { id: 'title', ariaLabel: 'Valley of Iron' }));
  box.innerHTML = `
    <div class="title-card">
      <p class="kicker">Dien Bien Phu · 13 March – 7 May 1954</p>
      <h1>Valley of Iron</h1>
      <p class="lede">A battle of cards and strongpoints, played over sixteen turns of the siege.</p>
      <div class="sides">${SIDES.map(s => `<button type="button" class="side side-${s.side.toLowerCase()}" data-side="${s.side}">
        <b>${s.name}</b><span class="line">${s.line}</span><span class="blurb">${s.blurb}</span></button>`).join('')}</div>
      <div class="options">
        <label for="title-level">Computer</label>
        <select id="title-level">${Object.entries(LEVELS).map(([k, l]) => `<option value="${k}"${k === app.level ? ' selected' : ''}>${l.name}</option>`).join('')}</select>
        <small>Regular lets some chances go by, as a person would. Veteran takes nearly every one it sees.</small>
      </div>
      <label class="tut-opt" for="title-tutorial"><input type="checkbox" id="title-tutorial"${tutorialWanted() ? ' checked' : ''}> Show me how to play first</label>
      <div class="loading" role="progressbar" aria-label="Getting the valley ready" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <div class="bar"><i></i></div><small>Getting the valley ready…</small>
      </div>
      <div class="more">
        <button type="button" data-rules>❓ Rules</button>
        ${app.state && !app.state.over ? '<button type="button" data-back>Back to the game</button>' : ''}
      </div>
    </div>`;
  box.hidden = false;
  document.body.classList.add('at-title');
  box.querySelector('#title-level').onchange = e => app.setLevel(e.target.value);
  box.querySelectorAll('[data-side]').forEach(b => { b.onclick = () => { app.tutorial = box.querySelector('#title-tutorial')?.checked; hideTitle(); app.newGame(b.dataset.side); }; });
  box.querySelector('[data-rules]').onclick = () => { const r = document.getElementById('rulesbox'); r.showModal(); r.scrollTop = 0; };
  const back = box.querySelector('[data-back]');
  if (back) back.onclick = hideTitle;
  // The game is got ready while the screen shows; the sides can be picked once it is (preload.js).
  const sides = box.querySelectorAll('[data-side]'), bar = box.querySelector('.loading');
  let finished = false;
  sides.forEach(b => { b.disabled = true; });
  preload((done, total, what) => {
    const pct = Math.round(done / total * 100);
    bar.setAttribute('aria-valuenow', pct);
    bar.querySelector('i').style.width = `${pct}%`;
    bar.querySelector('small').textContent = `Getting the valley ready… ${what} (${pct}%)`;
  }).then(() => {
    finished = true;
    sides.forEach(b => { b.disabled = false; });
    bar.classList.add('done');
    bar.querySelector('small').textContent = 'Ready';
    box.querySelector('[data-side]').focus();
  });
  // Never kept waiting long: after a few seconds the sides open anyway.
  setTimeout(() => { if (!finished) sides.forEach(b => { b.disabled = false; }); }, 6000);
}
export function hideTitle() {
  if (box) box.hidden = true;
  document.body.classList.remove('at-title');
}
