// The end-of-game report: what it cost, when each strongpoint changed hands, and the story of it.
import { tally, history, dateOf, FATES } from '../game/history.js';
import { grade } from '../game/state.js';
import { summarise } from '../game/profile.js';
import { styleName } from '../game/style.js';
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

  const t = tally(s, entries);
  const sheet = el('div', '', 'sheet');
  const bar = el('div', '', 'bar');
  const button = (label, action) => Object.assign(el('button', label), { type: 'button', onclick: action });
  const copy = button('Copy report', async () => {
    try { await navigator.clipboard.writeText(sheet.innerText); copy.textContent = 'Copied'; }
    catch { getSelection().selectAllChildren(sheet); copy.textContent = 'Press Ctrl+C to copy'; }
  });
  bar.append(copy, button('New game: French', () => app.newGame('F')), button('New game: Viet Minh', () => app.newGame('V')), button('Close', () => app.report(false)));

  const days = Math.min(s.turn, RULES.turns);
  sheet.append(el('h2', `${grade(s)} ${s.over} victory`), el('p', `${s.over === WHO[s.me] ? 'You won' : 'You lost'} as the ${WHO[s.me]}. The fighting ran from 13 March to ${dateOf(days)} 1954, over ${days} turns.`));
  const game = summarise('now', entries);
  if (game) {
    const foe = s.me === 'F' ? 'V' : 'F';
    sheet.append(el('p', `Your style this game: ${styleName(s.me, game.sides[s.me].style)}. The enemy set out to fight as: ${styleName(foe, game.approach)}. See 📒 Record for the running tally.`, 'note'));
  }

  sheet.append(el('h3', 'Strongpoints'), table(['Strongpoint', 'What happened', 'At the end'], t.points.map(p => [
    p.name,
    p.changes.length ? p.changes.map(c => `${c.side === 'V' ? 'Taken' : 'Retaken'} ${dateOf(c.turn)} (turn ${c.turn}, ${FATES[c.fate.how]})`).join('; ') : 'Never changed hands',
    WHO[p.owner],
  ])));

  sheet.append(el('h3', 'Units lost'));
  for (const side of ['F', 'V']) {
    sheet.append(el('h4', `${WHO[side]}: ${t.totals[side]}`), t[side].length
      ? table(['Unit type', 'Lost', 'Formations'], t[side].map(r => [r.name, r.n, r.units.join(' · ') || '—']))
      : el('p', 'No units lost.'));
  }

  sheet.append(el('h3', 'A history of the battle'), el('p', 'Fiction written from your game. Every person, document and verdict in it is invented.', 'note'));
  for (const c of history(s, entries)) {
    sheet.append(el('h4', c.title), el('p', c.dates, 'note'), ...c.text.map(p => el('p', p)));
    if (c.list) {
      const items = el('ul');
      items.append(...c.list.map(x => el('li', x)));
      sheet.append(items);
    }
  }
  box.replaceChildren(bar, sheet);
  box.scrollTop = 0;
}
