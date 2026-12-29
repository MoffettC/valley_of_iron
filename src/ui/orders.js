// The main-assault window: where the main assault falls, and each side's secret order there.
import { FRONTS, ORDERS, RESULT, RULES, winner } from '../data/rules.js';
import * as E from '../game/engine.js';

const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text });
const button = (label, action) => Object.assign(el('button', '', label), { onclick: action });

// What a pairing does, in words, with the boosts in play.
export function outcome(v, f, boost) {
  const r = RESULT[v][f], parts = [];
  if (r.a) parts.push(`Viet Minh Attack +${r.a}${r.works ? ' and Works −1' : ''}`);
  if (r.d) parts.push(`French Defence +${r.d}`);
  if (r.even) parts.push('even: both front units take 1');
  if (!parts.length) parts.push('even: nothing happens');
  if (boost.V === v) parts.push(`Viet Minh boost +${RULES.boost}`);
  if (boost.F === f) parts.push(`French boost +${RULES.boost}`);
  return parts.join(', ');
}

function table(app) {
  const s = app.state;
  let box = document.getElementById('ordersbox');
  if (!box) {
    box = Object.assign(el('dialog', 'panelbox'), { id: 'ordersbox' });
    box.setAttribute('aria-label', 'What beats what');
    box.onclick = e => { if (e.target === box) box.close(); };
    document.body.append(box);
  }
  const rows = Object.entries(ORDERS.V).map(([v, o]) => `<tr><th>${o.name}<small>${o.short}</small></th>${Object.keys(ORDERS.F).map(f => {
    const win = winner(v, f);
    return `<td class="${win ? `win-${win}` : ''}"><b>${win === 'F' ? 'French' : win === 'V' ? 'Viet Minh' : 'Even'}</b>${outcome(v, f, { V: null, F: null })}</td>`;
  }).join('')}</tr>`).join('');
  const past = [...s.orders].reverse().map(o => `<li>Turn ${o.turn}, ${FRONTS[o.front].name}: ${ORDERS.V[o.v].name} against ${ORDERS.F[o.f].name} · ${winner(o.v, o.f) ? `${winner(o.v, o.f) === 'F' ? 'French' : 'Viet Minh'} read it right` : 'even'}</li>`).join('');
  box.innerHTML = `<div class="log-head"><h2>What beats what</h2><button type="button">Close</button></div>
    <p>Once a turn the Viet Minh name a main assault among their Assault cards. Both sides choose an order there in secret, and both are shown at the reveal. Orders are free. Each order beats one, loses to one and is even against one, and the stakes differ: Human wave against Stand to swings the most.</p>
    <p>Order-boost cards, played face up in the Plan step, add +${RULES.boost} to one order that turn, so the other side can see what you are tempted to do.</p>
    <div class="tablewrap"><table class="orders-table"><tr><th>Viet Minh ↓ · French →</th>${Object.values(ORDERS.F).map(o => `<th>${o.name}</th>`).join('')}</tr>${rows}</table></div>
    <h3>This battle</h3>${past ? `<ul>${past}</ul>` : '<p>No orders shown yet.</p>'}`;
  box.querySelector('button').onclick = () => box.close();
  box.showModal();
}

// Whether the window was put away by hand this turn.
let hidden = { turn: 0, me: '' };
export function ordersButton(app) {
  const s = app.state;
  if (s.over || app.replay !== null || !s.commit.effort) return null;
  return button(s.commit.order[s.me] ? `⚑ Order: ${ORDERS[s.me][s.commit.order[s.me]].name}` : '⚑ Choose your order', () => { hidden = { turn: 0, me: '' }; app.refresh(); });
}

export function ordersWindow(app) {
  // Inside the turn panel now (owner, 2026-12-29 14:48): it takes the place of the panel's main-assault line.
  document.querySelectorAll('.mapwrap > .effort-window').forEach(n => n.remove());
  const spot = document.querySelector('.act-panel .todo-main');
  if (!spot) return;
  const box = el('section', 'effort-window in-panel');
  box.setAttribute('aria-label', 'Main assault');
  spot.replaceWith(box);
  const s = app.state, me = s.me, foe = E.foe(me), c = s.commit;
  const folded = hidden.turn === s.turn && hidden.me === me;
  const head = el('div', 'head');
  const shut = button(folded ? '+' : '–', () => { hidden = folded ? { turn: 0, me: '' } : { turn: s.turn, me }; app.refresh(); });
  shut.title = folded ? 'Show the orders' : 'Fold the orders away';
  const mine = c.order[me] ? `order: ${ORDERS[me][c.order[me]].name}` : `no order yet (${me === 'F' ? 'Under cover' : 'Bombard'})`;
  const title = el('div', 'title');
  title.append(el('b', '', `⚑ Main assault: ${FRONTS[c.effort].name}`), el('span', 'line', mine));
  head.append(title, shut);
  if (folded) { box.replaceChildren(head); return; }
  const body = el('div', 'body');
  if (me === 'V') {
    const placed = Object.keys(c.assault);
    if (placed.length > 1) {
      body.append(el('p', 'note', 'Which card is the main assault? The French see where, not how strong.'));
      for (const f of placed) {
        const b = button(`${FRONTS[f].name} · ${c.assault[f] === 0 ? '🎭 feint' : `⚔ real, card ${c.assault[f]}`}`, () => app.run(st => E.setEffort(st, f)));
        b.className = `pick ${c.effort === f ? 'on' : ''}`;
        body.append(b);
      }
    }
  } else body.append(el('p', 'note', 'How hard it is pushed stays hidden until the reveal.'));
  const boost = s.mods.boost;
  if (boost[foe]) body.append(el('p', 'boost', `Their boost, face up: ${ORDERS[foe][boost[foe]].name} +${RULES.boost}`));
  if (boost[me]) body.append(el('p', 'boost mine', `Your boost: ${ORDERS[me][boost[me]].name} +${RULES.boost}`));
  // The orders as a grid (owner, 2026-12-29 14:39): your orders down, theirs across, each cell what it does there, green
  // when it helps you and red when it hurts; the full wording is in each cell's tooltip. Click a row to choose it.
  const cell = (v, f) => {
    const r = RESULT[v][f], a = (r.a || 0) + (boost.V === v ? RULES.boost : 0), d = (r.d || 0) + (boost.F === f ? RULES.boost : 0), bits = [];
    if (a) bits.push(`Atk +${a}`);
    if (d) bits.push(`Def +${d}`);
    if (r.works) bits.push('Works −1');
    if (r.even) bits.push('both −1');
    return bits.join(', ') || 'even';
  };
  const grid = el('div', 'order-grid');
  const heads = el('div', 'og-row og-head');
  heads.append(el('span', '', 'Your order ↓ · theirs →'), ...Object.values(ORDERS[foe]).map(o => el('span', '', o.name)));
  grid.append(heads);
  for (const key of Object.keys(ORDERS[me])) {
    const b = button('', () => app.run(st => E.setOrder(st, me, key)));
    b.className = `og-row pick ${c.order[me] === key ? 'on' : ''}`;
    b.setAttribute('aria-pressed', String(c.order[me] === key));
    b.append(el('b', '', `${c.order[me] === key ? '✓ ' : ''}${ORDERS[me][key].name}`));
    for (const other of Object.keys(ORDERS[foe])) {
      const [v, f] = me === 'V' ? [key, other] : [other, key];
      const net = (RESULT[v][f].a || 0) - (RESULT[v][f].d || 0) + (boost.V === v ? RULES.boost : 0) - (boost.F === f ? RULES.boost : 0);
      const good = me === 'V' ? net > 0 : net < 0;
      const span = el('span', net === 0 ? 'even' : good ? 'gain' : 'loss', cell(v, f));
      span.title = `Against ${ORDERS[foe][other].name}: ${outcome(v, f, boost)}`;
      b.append(span);
    }
    grid.append(b);
  }
  body.append(grid);
  const last = s.orders.at(-1);
  body.append(el('p', 'note', `No order: ${me === 'F' ? 'Under cover' : 'Bombard'}.${last ? ` Last main assault (turn ${last.turn}): ${ORDERS.V[last.v].name} against ${ORDERS.F[last.f].name}.` : ''}`));
  const why = button('What beats what', () => table(app));
  why.className = 'why';
  body.append(why);
  box.replaceChildren(head, body);
}
