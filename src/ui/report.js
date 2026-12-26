// The end-of-game report: what fell and when, who was lost, and why the game went as it did.
import { dateOf } from '../game/history.js';
import { review, timeline } from '../game/review.js';
import { grade } from '../game/state.js';
import { entries } from '../game/logger.js';
import { RULES } from '../data/strongpoints.js';

const WHO = { F: 'French', V: 'Viet Minh' };
const el = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });
const table = (head, rows) => {
  const node = el('table');
  const line = (cells, tag) => { const tr = el('tr'); tr.append(...cells.map(c => el(tag, String(c)))); return tr; };
  node.append(line(head, 'th'), ...rows.map(r => line(r, 'td')));
  const wrap = el('div', '', 'scroll');
  wrap.append(node);
  return wrap;
};

export function renderReport(app) {
  const box = document.getElementById('report');
  const s = app.state;
  const open = app.reportOpen && !!s.over && app.replay === null;
  document.body.classList.toggle('reporting', open);
  if (box.hidden === !open && !open) return;
  box.hidden = !open;
  if (!open) return;

  const sheet = el('div', '', 'sheet');
  const bar = el('div', '', 'bar');
  const button = (label, action) => Object.assign(el('button', label), { type: 'button', onclick: action });
  const copy = button('Copy report', async () => {
    try { await navigator.clipboard.writeText(sheet.innerText); copy.textContent = 'Copied'; }
    catch { getSelection().selectAllChildren(sheet); copy.textContent = 'Press Ctrl+C to copy'; }
  });
  bar.append(copy, button('New game: French', () => app.newGame('F')), button('New game: Viet Minh', () => app.newGame('V')), button('Close', () => app.report(false)));

  const days = Math.min(s.turn, RULES.turns);
  sheet.append(el('h2', `${grade(s)} ${s.over} victory`), el('p', `${s.over === WHO[s.me] ? 'You won' : 'You lost'} as the ${WHO[s.me]}. 13 March to ${dateOf(days)} 1954, ${days} turns.`));

  const losses = s.losses || [];
  const total = side => losses.filter(l => l.side === side).length;
  sheet.append(el('h3', 'Dates and losses'), table(['Date', 'Strongpoints', `French lost (${total('F')})`, `Viet Minh lost (${total('V')})`],
    timeline(s).map(r => [`${dateOf(r.turn)} (turn ${r.turn})`, r.points || '—', r.F || '—', r.V || '—'])));

  const why = review(s, entries);
  const bullets = items => { const ul = el('ul'); ul.append(...items.map(x => el('li', x))); return ul; };
  sheet.append(el('h3', why.title), el('p', why.lead), bullets(why.causes.length ? why.causes : ['No single weakness stands out; it was close across the board.']));
  if (why.more.length) sheet.append(el('h4', why.moreTitle), bullets(why.more));
  if (why.note) sheet.append(el('p', why.note, 'note'));
  box.replaceChildren(bar, sheet);
  box.scrollTop = 0;
}
