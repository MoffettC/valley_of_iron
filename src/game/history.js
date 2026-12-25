// Turns the record of one game into a dated tally and an invented history of it.
import { CARDS } from '../data/cards.js';
import { POINTS, RULES } from '../data/strongpoints.js';

const name = id => POINTS.find(p => p.id === id).name;
const list = items => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Fifteen turns span the siege: 13 March to 7 May 1954.
export function dateOf(turn) {
  const t = Math.min(turn, RULES.turns);
  const day = new Date(Date.UTC(1954, 2, 13 + Math.round((t - 1) * 55 / (RULES.turns - 1))));
  return day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
}

export function tally(state) {
  const losses = state.losses || [];
  const bySide = side => {
    const count = {};
    losses.filter(l => l.side === side).forEach(l => {
      const row = count[l.id] ||= { name: CARDS[l.id].name, n: 0, units: [] };
      row.n += 1;
      if (l.title && l.title !== 'Replacements') row.units.push(l.title);
    });
    return Object.values(count).sort((a, b) => b.n - a.n);
  };
  const points = state.points.map(p => ({
    id: p.id, name: name(p.id), owner: p.owner,
    changes: (state.captures || []).filter(c => c.point === p.id),
  })).sort((a, b) => (a.changes[0]?.turn ?? 99) - (b.changes[0]?.turn ?? 99));
  return { F: bySide('F'), V: bySide('V'), totals: { F: losses.filter(l => l.side === 'F').length, V: losses.filter(l => l.side === 'V').length }, points };
}

const RUSE = /assault is wasted|Feigned Retreat|Phantom Sortie|Feint Attack|collapses on the sortie|strike is wasted|shelling is wasted/;
const VIET_PLANS = {
  exploit: 'to pour men into any position left thinly manned',
  mass: 'to overwhelm a garrison that could not be everywhere at once',
  bombard: 'to let the guns unpick the wire and sandbags before the infantry moved',
  deceive: 'to show the French a great deal that was not there',
};

// The same game always reads the same way, and no line is used twice.
function picker(seed) {
  let n = seed + 1;
  const used = new Set();
  return options => {
    const fresh = options.filter(o => !used.has(o));
    const from = fresh.length ? fresh : options;
    const line = from[(n = (n * 48271) % 2147483647) % from.length];
    used.add(line);
    return line;
  };
}

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const times = n => COUNT[n] || String(n);

// Invented officers, so that no real person is given invented words or orders.
const LAM = 'Tran Van Lam';
const VESSIER = 'Lieutenant-Colonel Armand Vessier';

function chapter(state, entries, from, to, pick, first) {
  const span = entries.filter(e => e.turn >= from && e.turn <= to);
  if (!span.length) return null;
  const out = [];
  const captures = (state.captures || []).filter(c => c.turn >= from && c.turn <= to);
  const losses = (state.losses || []).filter(l => l.turn >= from && l.turn <= to);

  const plan = span.find(e => e.phase === 'Viet Minh plan')?.data?.name;
  const attacked = {};
  span.filter(e => e.data.fx === 'assault').forEach(e => { attacked[e.data.point] = (attacked[e.data.point] || 0) + 1; });
  const focus = Object.keys(attacked).sort((a, b) => attacked[b] - attacked[a]).slice(0, 2).map(name);
  if (focus.length) {
    const aim = VIET_PLANS[plan] || 'to keep up the pressure';
    out.push(first
      ? `A memorandum dated ${dateOf(from)}, from ${LAM}, a staff officer at Viet Minh headquarters, proposed ${aim}. The weight fell on ${list(focus)}.`
      : pick([`${LAM}’s next plan set out ${aim}, this time against ${list(focus)}.`,
        `By ${dateOf(from)} ${LAM} had redrawn his arrows. He now meant ${aim}, and ${list(focus)} took the weight of it.`,
        `Notes kept by ${LAM} show a change of emphasis towards ${list(focus)}. His intention was ${aim}.`]));
    const who = first ? `${VESSIER}, the garrison’s chief of operations,` : 'Vessier';
    out.push(pick([
      `${who} answered with a counter-plan: hold ${focus[0]} long enough to make the price unbearable, and trust the wire elsewhere.`,
      `${who} read the digging correctly, or thought he did, and argued for thickening ${focus[0]} at the expense of quieter sectors.`,
      `In the command dugout ${who} chalked a ring round ${focus[0]}. Not everyone at the table agreed.`,
    ]));
  }

  // Positions that fell on the same day are told together.
  for (const turn of [...new Set(captures.map(c => c.turn))]) {
    for (const side of ['V', 'F']) {
      const taken = captures.filter(c => c.turn === turn && c.side === side).map(c => c.point);
      if (!taken.length) continue;
      const names = list(taken.map(name));
      if (side === 'F') { out.push(`On ${dateOf(turn)}, against every expectation at Viet Minh headquarters, the French took ${names} back.`); continue; }
      const dead = [...new Set(losses.filter(l => taken.includes(l.point) && l.side === 'F').map(l => CARDS[l.id].name))];
      out.push(`On ${dateOf(turn)} ${names} fell. ${dead.length ? `The ${list(dead)} had been spent in the defence.` : pick([
        'No garrison was left to contest the ground, an omission the post-war inquiry would return to more than once.',
        'The ground was walked into rather than stormed: the relief that had been promised never set out.',
        'A runner sent to order reinforcements forward did not arrive in time, and no second runner was sent.',
        'The reserve earmarked for the sector was still arguing about the route when the sappers walked in.'])}`);
    }
  }

  const ruses = span.filter(e => RUSE.test(e.text));
  if (ruses.length) {
    const where = [...new Set(ruses.map(e => e.data.point).filter(Boolean))].map(name);
    const n = times(ruses.length), s = ruses.length === 1 ? '' : 's';
    out.push(pick([
      `Deception did its share${where.length ? ` at ${list(where.slice(0, 2))}` : ''}: on ${n} occasion${s} an attack or a barrage was spent on something that was not what it seemed.`,
      `Both staffs later admitted to being fooled. The record shows ${n} occasion${s} when effort was thrown at shadows${where.length ? `, notably at ${where[0]}` : ''}.`,
      `Feints and dummies earned their keep, with ${n} wasted blow${s} set down in the war diaries.`,
    ]));
  }
  const back = span.filter(e => e.phase === 'French orders' && /falls back/.test(e.text));
  if (back.length) out.push(`The French made ${times(back.length)} fighting withdrawal${back.length === 1 ? '' : 's'}, bringing men inward to ${list([...new Set(back.map(e => name(e.data.point)))])} rather than losing them where they stood.`);
  const hungry = span.filter(e => /could not be met|night drop gets through/.test(e.text)).length;
  if (hungry > 1) out.push(pick([
    'Supply became the true enemy. Parachutes drifted into the wrong lines, and quartermasters counted rounds by hand.',
    'The garrison lived from one night drop to the next. A surviving ration return lists tinned meat, plasma and very little else.',
    'Ammunition was rationed by the clip. One battery log records a fire mission refused for want of shells.']));
  if (!captures.length && losses.length) out.push(`No position changed hands, but ${plural(losses.length, 'unit')} ceased to exist as fighting formations.`);
  return out.length ? out : ['Little moved. Both sides dug, watched and waited.'];
}

export function history(state, entries) {
  const pick = picker((state.losses?.length || 0) * 31 + (state.captures?.length || 0) * 17 + entries.length);
  const last = Math.min(state.turn, RULES.turns);
  const won = state.over === 'Viet Minh';
  const t = tally(state);
  const first = (state.captures || []).find(c => c.side === 'V');
  const chapters = [
    ['The first nights', 1, 5], ['The tightening ring', 6, 10], ['The last weeks', 11, RULES.turns],
  ].filter(([, from]) => from <= last)
    .map(([title, from, to], i) => ({ title, dates: `${dateOf(from)} to ${dateOf(Math.min(to, last))}`, text: chapter(state, entries, from, to, pick, i === 0) }))
    .filter(c => c.text);

  const lost = t.points.filter(p => p.owner === 'V').map(p => p.name);
  chapters.push({
    title: won ? 'The fall' : 'The camp that held',
    dates: dateOf(last),
    text: [
      won ? `By ${dateOf(last)} the Viet Minh held Claudine and ${lost.length - 1} other strongpoints, and the command post could no longer be defended. Firing stopped that evening.`
        : `On ${dateOf(last)} the French still ${lost.includes('Claudine') ? 'held enough of the ring to deny the besiegers their victory' : 'held Claudine'}. ${lost.length ? `${list(lost)} had gone, but the camp had not.` : 'Not one strongpoint had been lost.'} The monsoon and the diplomats did the rest.`,
      first ? `Historians of this campaign that never was tend to date the turning point to ${dateOf(first.turn)} and the loss of ${name(first.point)}. ${won ? 'After it the initiative never really returned to the garrison.' : 'It taught the garrison what not to do twice.'}`
        : 'Historians of this campaign that never was still argue over why the ring never broke.',
      `The invented inquiry’s verdict: ${won
        ? pick(['the garrison was spread too widely and reinforced too late.', 'the French defended yesterday’s threat while the next one was being dug.', 'no single order lost the valley; a dozen small hesitations did.'])
        : pick(['the besiegers struck too many positions at once and finished too few.', 'patience in the trenches was not matched by patience at headquarters, and assaults went in half ready.', 'the French survived by giving ground they could spare and keeping the ground they could not.'])}`,
    ],
  });
  return chapters;
}
