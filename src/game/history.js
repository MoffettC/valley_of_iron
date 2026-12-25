// Turns the record of one game into a dated tally and an invented history of it.
import { CARDS } from '../data/cards.js';
import { POINTS, RULES } from '../data/strongpoints.js';
import { CAST, STAFF } from '../data/chronicle.js';
import { HEADLINES, PLANS, REASONS, PRIZE, WALKED, WITHDRAWN, LAST_STAND, OCCUPIED, BLOWN, STORMED, RUSED, CHEWED, SANDBAGS, STOOD, EMPTIED } from '../data/prose.js';
import { verdict } from './historian.js';
import { UNIT_STORIES } from '../data/units.js';

export const name = id => POINTS.find(p => p.id === id).name;
export const list = items => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

// The turns span the siege: 13 March to 7 May 1954.
export function dateOf(turn) {
  const t = Math.min(turn, RULES.turns);
  const day = new Date(Date.UTC(1954, 2, 13 + Math.round((t - 1) * 55 / (RULES.turns - 1))));
  return day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
}

// How a strongpoint came to be empty when it changed hands: its garrison killed, marched away, or never there.
export function fate(state, entries, c) {
  const loser = c.side === 'V' ? 'F' : 'V';
  const all = state.captures || [];
  const since = all.slice(0, all.indexOf(c)).filter(x => x.point === c.point).at(-1)?.turn ?? 0;
  const inSpell = turn => turn > since && turn <= c.turn;
  const dead = (state.losses || []).filter(l => l.point === c.point && l.side === loser && inSpell(l.turn));
  const left = entries.filter(e => e.data.move === loser && e.data.from === c.point && inSpell(e.turn));
  const lastDeath = Math.max(0, ...dead.map(l => l.turn)), lastLeft = Math.max(0, ...left.map(e => e.turn));
  const how = dead.some(l => l.by === 'Scorched Earth') ? 'scorched'
    : dead.length && lastDeath >= lastLeft ? 'fought' : left.length ? 'withdrew' : 'unheld';
  return { how, dead, turn: how === 'withdrew' ? lastLeft : lastDeath };
}
export const FATES = { fought: 'garrison destroyed', withdrew: 'garrison pulled out', unheld: 'no garrison', scorched: 'given up' };

export function tally(state, entries) {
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
    changes: (state.captures || []).filter(c => c.point === p.id).map(c => ({ ...c, fate: fate(state, entries, c) })),
  })).sort((a, b) => (a.changes[0]?.turn ?? 99) - (b.changes[0]?.turn ?? 99));
  return { F: bySide('F'), V: bySide('V'), totals: { F: losses.filter(l => l.side === 'F').length, V: losses.filter(l => l.side === 'V').length }, points };
}

// The same game always reads the same way, and no line is used twice.
export function picker(seed) {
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

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const words = n => WORDS[n] || String(n);
const cap = s => s[0].toUpperCase() + s.slice(1);
// Read after "the": a commander's name needs "men of" in front.
const unitsOf = ids => list([...new Set(ids.map(id => (id === 'bigeard' ? 'men of ' : '') + CARDS[id].name))].slice(0, 3));

// Everything that happened on one turn, gathered from the record.
export function day(state, entries, turn) {
  const span = entries.filter(e => e.turn === turn);
  const count = test => span.filter(test);
  const assaults = {};
  count(e => e.data.fx === 'assault').forEach(e => { assaults[e.data.point] = e; });
  const played = side => count(e => e.phase === `${side} cards` && e.data.card && e.data.point)
    .map(e => ({ id: e.data.card, point: e.data.point }));
  return {
    turn, span, assaults,
    weather: state.ledger?.find(l => l.turn === turn)?.weather || 'Clear',
    before: state.ledger?.find(l => l.turn === turn)?.points || [],
    captures: (state.captures || []).filter(c => c.turn === turn),
    losses: (state.losses || []).filter(l => l.turn === turn),
    plan: span.find(e => e.phase === 'Viet Minh plan')?.data?.name,
    F: played('French'), V: played('Viet Minh'),
    blocked: count(e => e.data.fx === 'block' && /block/.test(e.text)).map(e => e.data.point),
    wrecked: count(e => /wrecks? \d+ French trench/.test(e.text)).map(e => e.data.point),
    ruses: count(e => /assault is wasted|Feigned Retreat|Phantom Sortie|Feint Attack|collapses on the sortie|strike is wasted|shelling is wasted/.test(e.text)),
    retreats: count(e => e.phase === 'French orders' && /falls back/.test(e.text)),
    claims: count(e => e.phase === 'Control' && (e.data.claim || /is undefended/.test(e.text))).map(e => e.data.point),
    hungry: count(e => /could not be met|night drop gets through/.test(e.text)).length,
  };
}

// Each kind of sentence is used at most once in a report, whatever place it names.
function teller(seed) {
  const pick = picker(seed), used = new Set();
  return (key, lines, ...args) => {
    const fresh = lines.map((line, i) => `${key}${i}`).filter(id => !used.has(id));
    if (!fresh.length) return '';
    const id = pick(fresh);
    used.add(id);
    return lines[Number(id.slice(key.length))](...args);
  };
}

// The fighting of one day, told as headline, account and reason.
function account(state, entries, d, say) {
  const fell = d.captures.filter(c => c.side === 'V').map(c => c.point);
  const back = d.captures.filter(c => c.side === 'F').map(c => c.point);
  const hit = Object.keys(d.assaults);
  const fates = Object.fromEntries(d.captures.filter(c => c.side === 'V').map(c => [c.point, fate(state, entries, c)]));
  const killed = id => d.losses.filter(l => l.point === id && l.side === 'F');
  // Garrisons destroyed today on ground that does not change hands until tomorrow.
  const wiped = d.claims.filter(id => !fell.includes(id) && killed(id).length);
  const standing = hit.filter(id => !fell.includes(id) && !d.claims.includes(id));
  const stood = standing.find(id => d.wrecked.includes(id)) || standing.find(id => d.blocked.includes(id)) || standing[0];
  const main = fell[0] || back[0] || wiped[0] || stood || d.claims[0];
  const kind = fell.length ? 'fall' : back.length ? 'retake' : wiped.length ? 'last' : stood ? (d.wrecked.includes(stood) ? 'breach' : 'held') : main ? 'siege' : 'quiet';
  const headline = say(kind, HEADLINES[kind], fell.length ? list(fell.map(name)) : main ? name(main) : '')
    || (main ? `${name(main)} again` : 'Another quiet day');
  const out = [];
  const dying = dead => (dead.length ? unitsOf(dead.map(l => l.id)) : 'last defenders');
  // A day's fighting that destroys a garrison.
  const stormed = (id, dead) => {
    const blown = dead.some(l => /Artillery|Katyusha|Mortar|Mine|Ranging/.test(l.by));
    return say(blown ? 'blown' : 'storm', blown ? BLOWN : STORMED, name(id), dying(dead), PRIZE[id])
      || say('storm', STORMED, name(id), dying(dead), PRIZE[id]) || `The garrison of ${name(id)} was destroyed where it stood.`;
  };

  // Several positions never held on one day share one account.
  const empty = fell.filter(id => fates[id].how === 'unheld');
  if (empty.length > 1) out.push(say('many', [
    x => `${x} were found deserted and simply occupied. One relief column could not be in ${empty.length === 2 ? 'two' : 'several'} places, and so went to none.`,
    x => `In a single morning the garrison discovered that ${x} had nobody left to defend them.`,
    x => `${x} went together, without a fight worth the name, while headquarters was still debating which to reinforce.`], list(empty.map(name))));
  else if (empty.length) out.push(say('walk', WALKED, name(empty[0]), PRIZE[empty[0]]));
  for (const id of fell.filter(x => !empty.includes(x))) {
    const { how, dead, turn } = fates[id];
    if (how === 'withdrew') out.push(say('withdrawn', WITHDRAWN, name(id), PRIZE[id]) || `The garrison had left ${name(id)} before the enemy arrived.`);
    else if (how === 'scorched') out.push(`${name(id)} was given up on purpose, and everything in it destroyed.`);
    // Its defenders died on an earlier day, already told: this is the flag going up.
    else if (turn < d.turn) out.push(say('occupied', OCCUPIED, name(id), dying(dead), PRIZE[id]) || `With its garrison gone, ${name(id)} was occupied.`);
    else out.push(stormed(id, dead));
  }
  for (const id of wiped) out.push(say('stand', LAST_STAND, name(id), dying(killed(id)), PRIZE[id]) || stormed(id, killed(id)));
  for (const id of back) out.push(say('back', [
    x => `A counter-attack that Hanoi had not dared to hope for put the tricolour back on ${x}. It was, said one signaller, the only good message he sent all month.`,
    x => `The French went back up ${x} with fixed bayonets and found their own blankets where they had left them.`,
    x => `${x} changed owners again before breakfast, to the astonishment of both.`], name(id)));

  if (stood && !fell.length) {
    const sent = d.F.filter(c => c.point === stood && CARDS[c.id].type === 'unit' && !CARDS[c.id].hidden).map(c => c.id);
    if (sent.length) out.push(say('why', REASONS, name(stood), unitsOf(sent), PRIZE[stood]));
    const ruse = d.span.some(e => e.data.point === stood && /assault is wasted|Feigned Retreat|Phantom Sortie/.test(e.text));
    const [key, lines] = ruse ? ['ruse', RUSED] : d.wrecked.includes(stood) ? ['chew', CHEWED] : d.blocked.includes(stood) ? ['bags', SANDBAGS] : ['stood', STOOD];
    out.push(say(key, lines, name(stood)) || say('stood', STOOD, name(stood)));
  }

  if (main && (hit.length || fell.length)) {
    // The "found a gap" account is only for ground nobody died holding.
    const gap = d.plan === 'exploit' && (killed(main).length || fates[main]?.how === 'fought');
    const plan = state.me === 'V' || !PLANS[d.plan] || gap ? 'own' : d.plan;
    out.push(say(plan, PLANS[plan], name(main)) || say('own', PLANS.own, name(main)));
  }
  const lost = d.claims.filter(id => !fell.includes(id) && !wiped.includes(id));
  if (!d.captures.length && lost.length) out.push(say('emptied', EMPTIED, name(lost[0])));
  if (d.retreats.length) out.push(say('retreat', [
    x => `Rather than die where they stood, a party filed back towards ${x} under covering fire.`,
    x => `The order to fall back on ${x} was obeyed slowly, with the wounded in the middle.`,
    x => `Men came stumbling into ${x} after dark, carrying a machine gun they had refused to leave behind.`], name(d.retreats[0].data.point)));
  if (d.hungry) out.push(say('hungry', [
    () => 'A parachute load of ammunition drifted into the enemy lines, and the quartermaster was heard to weep with rage.',
    () => 'Shells were counted out by hand that morning. One battery was allowed four rounds a gun.',
    () => 'The radio to Hanoi carried a single repeated request, for cartridges, and received a single answer, about the weather.',
    () => 'Men emptied the pouches of the dead before daylight; there was nowhere else to find rounds.']));
  if (!out.filter(Boolean).length) out.push(say('quiet', [
    () => 'Neither side pressed. The Viet Minh lengthened their trenches by lamplight and the French listened to them do it.',
    () => 'Mortar bombs fell at intervals, more out of habit than purpose, while both staffs redrew their maps.',
    () => 'It was quiet enough to hear frogs in the river, which the older hands disliked intensely.',
    () => 'Reinforcement returns, ration returns, a court of inquiry into a missing generator: the paper war went on.']));
  return { headline, text: out.filter(Boolean) };
}

// Follows the invented people through the days, in turn.
function storyteller(state) {
  const order = ['dubreuil', 'duc', 'hamadi', 'hoa', 'merit'];
  const firstFall = (state.captures || []).find(c => c.side === 'V')?.point;
  const lastV = state.ledger?.[0]?.points.find(p => p.V)?.id;
  const posts = { dubreuil: firstFall && !['isabelle', 'claudine'].includes(firstFall) ? firstFall : 'gabrielle',
    hamadi: 'isabelle', merit: 'claudine' };
  posts.duc = firstFall || lastV || 'beatrice';
  const fallen = id => (state.captures || []).find(c => c.side === 'V' && c.point === posts[id])?.turn;
  const seen = {}, told = {};
  let next = 0;
  const line = (id, turn) => {
    const who = CAST[id], at = fallen(id), post = name(posts[id] || 'claudine');
    if (who.fall && at !== undefined && turn >= at) {
      if (!told[id]) { told[id] = true; return who.fall.replaceAll('{post}', post); }
      return who.after?.[(seen[`${id}+`] = (seen[`${id}+`] ?? -1) + 1)]?.replaceAll('{post}', post);
    }
    return who.before[(seen[id] = (seen[id] ?? -1) + 1)]?.replaceAll('{post}', post);
  };
  return turn => {
    // A post that has just fallen takes the story first.
    const urgent = order.find(id => CAST[id].fall && !told[id] && fallen(id) !== undefined && turn >= fallen(id));
    if (urgent) return line(urgent, turn);
    for (let k = 0; k < order.length; k++) {
      const text = line(order[next++ % order.length], turn);
      if (text) return text;
    }
    return '';
  };
}

// What became of one unit after it stood at a strongpoint.
function outcome(state, r) {
  const dead = (state.losses || []).find(l => l.uid === r.uid);
  if (dead?.point === r.point) return { died: dead.turn, text: dead.by === 'Scorched Earth' ? `Given up with the position on ${dateOf(dead.turn)}.` : `Destroyed there on ${dateOf(dead.turn)} (${dead.by}).` };
  const next = state.served.slice(state.served.findIndex(x => x.uid === r.uid && x.point === r.point) + 1).find(x => x.uid === r.uid);
  if (next) return { text: `Moved on to ${name(next.point)}.` };
  const there = state.points.find(p => p.id === r.point);
  if ([...there.F, ...there.V].some(u => u.uid === r.uid)) return { text: 'Still there when the fighting ended.' };
  return dead ? { text: `Later destroyed at ${name(dead.point)}.` } : { text: '' };
}

// Formation names where there is one, otherwise the unit type.
const formation = r => (r.title && r.title !== 'Replacements' && !/\.$/.test(r.title) ? r.title : '');

// One chapter for each strongpoint that saw fighting: who stood there and what became of them.
function musters(state, order, say) {
  return order.flatMap(point => {
    const served = (state.served || []).filter(r => r.point === point.id && UNIT_STORIES[r.id])
      .map(r => ({ ...r, ...outcome(state, r) }));
    const losses = (state.losses || []).filter(l => l.point === point.id);
    if (!served.length || (!losses.length && !point.changes.length)) return [];
    const told = [], text = [];
    for (const side of ['F', 'V']) {
      // The fallen are remembered first.
      const ranked = served.filter(r => CARDS[r.id].side === side).sort((a, b) => (a.died || 99) - (b.died || 99) || a.turn - b.turn);
      let count = 0;
      for (const r of ranked) {
        if (count === 2) break;
        const who = formation(r);
        const story = say(`unit-${r.id}-`, UNIT_STORIES[r.id], who || `${CARDS[r.id].name} company`, point.name);
        if (!story) continue;
        count += 1;
        told.push(r.uid);
        text.push(`${!who ? CARDS[r.id].name : who.includes(CARDS[r.id].name) ? who : `${who}, ${CARDS[r.id].name}`}. ${story} ${r.text}`.trim());
      }
    }
    const rest = served.filter(r => !told.includes(r.uid)).map(r => `${formation(r) || CARDS[r.id].name}${r.died ? ' †' : ''}`);
    if (rest.length) text.push(`Also at ${point.name}: ${rest.join('; ')}.`);
    const fell = point.changes.find(c => c.side === 'V');
    const count = side => served.filter(r => CARDS[r.id].side === side).length;
    return [{ title: `${point.name}: the men who fought there`,
      dates: `${fell ? `Fell ${dateOf(fell.turn)}` : 'Held to the end'} · ${count('F')} French and ${count('V')} Viet Minh units served here · † destroyed there`, text }];
  });
}

export function history(state, entries) {
  const say = teller((state.losses?.length || 0) * 31 + (state.captures?.length || 0) * 17 + entries.length);
  const last = Math.min(state.turn, RULES.turns);
  const won = state.over === 'Viet Minh' ? 'V' : 'F';
  const story = storyteller(state);
  const chapters = [{ title: 'Those you will meet', dates: 'All of them invented', text: [],
    list: [...Object.values(CAST).map(c => `${c.name}, ${c.role}.`), `${STAFF.F} and ${STAFF.V}, who plan against each other.`] }];
  for (let turn = 1; turn <= last; turn++) {
    const d = day(state, entries, turn);
    if (!d.span.length) continue;
    const { headline, text } = account(state, entries, d, say);
    const vignette = story(turn);
    chapters.push({ title: `${dateOf(turn)}: ${headline}`, dates: `Turn ${turn} · ${d.weather.toLowerCase()} weather`,
      text: vignette ? [...text, vignette] : text });
  }
  chapters.push(...musters(state, tally(state, entries).points, say));
  chapters.push({ title: 'Afterwards', dates: 'What became of them', text: Object.values(CAST).map(c => c.ending[won]) });
  return [...chapters, ...verdict(state, entries)];
}
