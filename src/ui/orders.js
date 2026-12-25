// The Orders bar in the header: the main effort, your order, and what has been played so far.
import { POINTS } from '../data/strongpoints.js';
import { ORDERS, effect, legal, seen, winner } from '../game/yomi.js';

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
    <div class="tablewrap"><table class="orders-table"><tr><th>Viet Minh ↓ · French →</th>${Object.entries(ORDERS.F).map(([f, o]) => `<th>${o.name}<small>${price('F', f)}</small></th>`).join('')}</tr>${rows}</table></div>
    <h3>This battle</h3>${past ? `<ul>${past}</ul>` : '<p>No orders shown yet.</p>'}`;
  box.querySelector('button').onclick = () => box.close();
  box.showModal();
}

export function ordersBar(app) {
  const s = app.state;
  if (!s.yomi || s.over || app.replay !== null) return null;
  const me = s.me, foe = me === 'F' ? 'V' : 'F', p = s.points.find(x => x.id === s.effort?.point);
  const bar = el('div', 'orders-bar');
  bar.append(el('b', 'effort', p ? `⚑ Main effort: ${name(p.id)}` : me === 'V' ? '⚑ Name a main effort on a strongpoint' : '⚑ No main effort'));
  if (p) {
    const open = legal(s, me, p), mine = s.effort[me.toLowerCase()], fallback = me === 'F' ? 'cover' : 'rush';
    bar.append(el('span', 'label', 'Your order'));
    for (const key of Object.keys(ORDERS[me])) {
      const b = button(`${ORDERS[me][key].name} · ${price(me, key)}`, () => app.order(key));
      const on = (mine || fallback) === key;
      b.className = on ? 'on' : '';
      b.setAttribute('aria-pressed', String(on));
      b.disabled = !open.includes(key);
      b.title = Object.keys(ORDERS[foe]).map(other => {
        const [v, f] = me === 'F' ? [other, key] : [key, other];
        return `Against ${ORDERS[foe][other].name}: ${effect(v, f, Math.max(2, men(p)), Math.max(1, p.F.length))}`;
      }).join('\n');
      bar.append(b);
    }
  }
  const count = seen(s, foe);
  bar.append(el('span', 'seen', `${foe === 'V' ? 'Viet Minh' : 'French'} so far: ${Object.entries(count).map(([k, n]) => `${ORDERS[foe][k].name} ${n}`).join(' · ')}`));
  const last = s.orders?.at(-1);
  if (last && last.turn === s.turn - 1) bar.append(el('span', `last ${last.win === me ? 'good' : last.win ? 'bad' : ''}`,
    `Last turn: ${ORDERS.V[last.v].name} against ${ORDERS.F[last.f].name}, ${!last.win ? 'even' : last.win === me ? 'you read it' : 'they read it'}`));
  bar.append(button('What beats what', () => table(app)));
  return bar;
}
