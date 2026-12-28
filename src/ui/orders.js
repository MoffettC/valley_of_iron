// Orders: the header button, the window where the main effort and order are chosen, and the table of what beats what.
import { POINTS, RULES } from '../data/strongpoints.js';
import { isOpen } from '../game/state.js';
import { ORDERS, effect, gains, legal, seen, winner } from '../game/yomi.js';

const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text });
const button = (label, action) => Object.assign(el('button', '', label), { onclick: action });
const name = id => POINTS.find(p => p.id === id).name;
const men = p => p.V.filter(u => u.atk > 0 && !['howitzer', 'gun75'].includes(u.id)).length;
const price = (side, key) => {
  const n = ORDERS[side][key].cost;
  return n ? `${n} ${side === 'F' ? 'Ammo' : 'supply'}` : 'free';
};

// Every pairing, with its stakes as the board stands, and everything seen so far.
function table(app) {
  const s = app.state;
  let box = document.getElementById('ordersbox');
  if (!box) {
    box = Object.assign(el('dialog', 'panelbox'), { id: 'ordersbox' });
    box.setAttribute('aria-label', 'What beats what');
    box.onclick = e => { if (e.target === box) box.close(); };
    document.body.append(box);
  }
  const p = s.points.find(x => x.id === s.effort?.point);
  const n = p ? Math.max(2, men(p)) : 3, m = p ? Math.max(1, p.F.length) : 2;
  const rows = Object.entries(ORDERS.V).map(([v, o]) => `<tr><th>${o.name}<small>${price('V', v)}</small></th>${Object.keys(ORDERS.F).map(f => {
    const win = winner(v, f);
    return `<td class="${win ? `win-${win}` : ''}"><b>${win === 'F' ? 'French' : win === 'V' ? 'Viet Minh' : 'Even'}</b>${effect(v, f, n, m)}</td>`;
  }).join('')}</tr>`).join('');
  const past = [...(s.orders || [])].reverse().map(o => `<li>Turn ${o.turn}, ${name(o.point)}: ${ORDERS.V[o.v].name} against ${ORDERS.F[o.f].name} · ${o.win ? `${o.win === 'F' ? 'French' : 'Viet Minh'} read it right` : 'even'}</li>`).join('');
  box.innerHTML = `<div class="log-head"><h2>What beats what</h2><button type="button">Close</button></div>
    <p>Once a turn the Viet Minh name a main effort. Both sides order in secret, and the orders are shown as the assault goes in. ${p
    ? `Figures are for ${name(p.id)}: ${n} attacking, ${m} defending. They grow as more men arrive.` : 'Figures assume 3 attacking and 2 defending.'}</p>
    <p>Reading it right also pays, on top of the table: your order is paid back with ${RULES.readAmmo} Ammo (French) or ${RULES.readSupply} supply (Viet Minh) more, and if the position falls in the next two turns the positions behind it open at once (a Viet Minh read) or stay shut a turn longer (a French read).</p>
    <div class="tablewrap"><table class="orders-table"><tr><th>Viet Minh ↓ · French →</th>${Object.entries(ORDERS.F).map(([f, o]) => `<th>${o.name}<small>${price('F', f)}</small></th>`).join('')}</tr>${rows}</table></div>
    <h3>This battle</h3>${past ? `<ul>${past}</ul>` : '<p>No orders shown yet.</p>'}`;
  box.querySelector('button').onclick = () => box.close();
  box.showModal();
}

// Whether the choosing window was opened or put away by hand. It goes back to deciding for itself each turn.
let hand = { turn: 0, me: '', open: null };
const byHand = s => (hand.turn === s.turn && hand.me === s.me ? hand.open : null);
const setHand = (app, open) => { hand = { turn: app.state.turn, me: app.state.me, open }; app.refresh(); };

const targets = s => s.points.filter(p => p.owner === 'F' && isOpen(s, p.id));
// Is there a choice still to make? Viet Minh: where, then how. French: how, once they know where.
const pending = s => (s.me === 'V' ? (s.effort ? !s.effort.v : targets(s).length > 0) : !!s.effort && !s.effort.f && !s.effort.done);
const canChoose = s => (s.me === 'V' ? targets(s).length > 0 : !!s.effort);

// The one thing about orders in the header: the button that opens the window.
export function ordersButton(app) {
  const s = app.state;
  if (!s.yomi || s.over || app.replay !== null || !canChoose(s)) return null;
  const b = button(pending(s) ? '⚑ Choose main effort' : '⚑ Change main effort', () => setHand(app, true));
  b.title = 'Open the main effort window';
  return b;
}

// What the other side has ordered so far, and how last turn went.
function history(s, me) {
  const foe = me === 'F' ? 'V' : 'F', last = s.orders?.at(-1);
  const box = el('div', 'past');
  box.append(el('p', 'note', `${foe === 'V' ? 'Viet Minh' : 'French'} so far: ${Object.entries(seen(s, foe)).map(([k, n]) => `${ORDERS[foe][k].name} ${n}`).join(' · ')}`));
  if (last && last.turn === s.turn - 1) box.append(el('p', 'note',
    `Last turn: ${ORDERS.V[last.v].name} against ${ORDERS.F[last.f].name}, ${!last.win ? 'even' : last.win === me ? 'you read it' : 'they read it'}`));
  return box;
}

export function ordersWindow(app) {
  const wrap = document.querySelector('.mapwrap');
  if (!wrap) return;
  let box = wrap.querySelector('.effort-window');
  if (!box) {
    box = Object.assign(el('aside', 'effort-window'), {});
    box.setAttribute('aria-label', 'Main effort');
    wrap.append(box);
  }
  const s = app.state;
  const open = !!s.yomi && !s.over && app.replay === null && canChoose(s) && (byHand(s) ?? pending(s));
  box.hidden = !open;
  if (!open) return;
  const me = s.me, foe = me === 'F' ? 'V' : 'F', p = s.points.find(x => x.id === s.effort?.point);
  const head = el('div', 'head');
  const shut = button('–', () => setHand(app, false));
  shut.title = 'Minimise (reopen with the main effort button in the header)';
  shut.setAttribute('aria-label', 'Minimise');
  head.append(el('h3', '', '⚑ Main effort'), shut);
  const body = el('div', 'body');
  if (me === 'V') {
    body.append(el('p', '', 'Where does the assault fall this turn?'));
    for (const point of targets(s)) {
      const b = button(`${name(point.id)} · ${men(point)} of yours, ${point.F.length} French`, () => { if (s.effort?.point !== point.id) app.effort(point.id); });
      b.className = `pick ${p?.id === point.id ? 'on' : ''}`;
      b.setAttribute('aria-pressed', String(p?.id === point.id));
      body.append(b);
    }
  } else body.append(el('p', '', `The Viet Minh are massing against ${name(p.id)}.`));
  if (p) {
    body.append(el('p', '', 'Your order, secret until the assault goes in:'));
    const allowed = legal(s, me, p), mine = s.effort[me.toLowerCase()];
    for (const key of Object.keys(ORDERS[me])) {
      const b = button(`${ORDERS[me][key].name} · ${price(me, key)}`, () => { hand.open = null; app.order(key); });
      b.className = `pick ${mine === key ? 'on' : ''}`;
      b.setAttribute('aria-pressed', String(mine === key));
      b.disabled = !allowed.includes(key);
      // Each line says who comes out ahead, so the enemy's gain is as plain as your own.
      const stakes = Object.keys(ORDERS[foe]).map(other => {
        const [v, f] = me === 'F' ? [other, key] : [key, other];
        const won = winner(v, f), tag = !won ? '= Even' : won === me ? '✔ You come out ahead' : '✖ They come out ahead';
        const g = gains(v, f, Math.max(2, men(p)), Math.max(1, p.F.length)), cost = ORDERS[foe][other].cost;
        // The read itself pays: stores back, and how soon the positions behind open if this one falls (yomi.js).
        const reward = side => side === 'F' ? `order paid back, +${RULES.readAmmo} Ammo, and the positions behind stay shut a turn longer if it falls soon`
          : `order paid back, +${RULES.readSupply} supply, and the positions behind open at once if it falls soon`;
        const add = (side, text) => won === side ? (text ? `${text}; ${reward(side)}` : reward(side)) : text;
        g[me] = add(me, g[me]); g[foe] = add(foe, g[foe]);
        const theirs = `${g[foe] || 'nothing'}${cost && won !== foe ? ` (they pay ${cost} ${foe === 'F' ? 'Ammo' : 'supply'})` : ''}`;
        return { text: `Against ${ORDERS[foe][other].name} · ${tag}. You: ${g[me] || 'nothing'}. Enemy: ${theirs}.`, cls: !won ? 'even' : won === me ? 'gain' : 'loss' };
      });
      b.title = stakes.map(x => x.text).join('\n');
      b.append(...stakes.map(x => el('small', x.cls, x.text)));
      body.append(b);
    }
    body.append(el('p', 'note', `Choose nothing and you ${me === 'F' ? 'close up' : 'rush'}.`));
  }
  const why = button('What beats what', () => table(app));
  why.className = 'why';
  body.append(history(s, me), why);
  box.replaceChildren(head, body);
}
