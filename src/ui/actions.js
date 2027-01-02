// The panel down the right side of the map: what is left to do this turn, the picked card, and the actions at the
// picked position (dig in, saps, reinforcements, and the face-down Assault or Reserve card for its front).
import { POINTS, neighbours } from '../data/strongpoints.js';
import { FRONTS, RULES, ORDERS, UNITS, TRACK, CAMPS } from '../data/rules.js';
import { CARDS } from '../data/cards.js';
import * as E from '../game/engine.js';

let panel, current;
const chip = (id, text) => `<button type="button" class="chip" data-go="${id}">${text}</button>`;
const act = (attrs, label, note, error) => `<button type="button" class="dig" ${attrs}${error ? ` disabled title="${error}"` : ''}>${label}${note ? `<small>${error || note}</small>` : error ? `<small>${error}</small>` : ''}</button>`;

// What still needs doing this turn, with the places it can be done. Kept to one line a job, the explanations in
// tooltips (owner, 2026-12-29 14:39).
const esc = t => t.replace(/"/g, '&quot;');
const row = (title, line, tip, chips = '') => `<div class="todo" title="${esc(tip)}"><b>${title}</b>${line ? `<span class="line">${line}</span>` : ''}${chips ? `<span class="chips">${chips}</span>` : ''}</div>`;
function todo(app) {
  const s = app.state, me = s.me, c = s.commit, rows = [];
  const fronts = list => list.map(f => chip(E.target(s, f).id, FRONTS[f].name)).join('');
  if (me === 'F') {
    if (s.offer) rows.push(row('Draw', 'keep 2 of the 3 offered', 'Keep 2 of the 3 cards offered first.'));
    const seen = E.marked(s);
    rows.push(row('⚔ Assault cards', seen.length ? '' : 'none: they are holding back', 'Face down: you see where, not how strong. A feint (0) looks the same as a real card.', fronts(seen)));
    if (c.effort) rows.push('<div class="todo-main"></div>');
    if (false) rows.push(row(`⚑ Main assault: ${FRONTS[c.effort].name}`, `${c.order.F ? `your order: ${ORDERS.F[c.order.F].name}` : 'no order yet (Under cover)'}${s.mods.boost.V ? ` · their boost: ${ORDERS.V[s.mods.boost.V].name} +${RULES.boost}` : ''}`, 'Choose your order in the Main assault window. Without one you stay Under cover.'));
    if (E.gunsReady(s)) {
      const reach = E.activeFronts(s).filter(f => !E.canGuns(s, f));
      if (reach.length) rows.push(row("💥 Isabelle's guns", 'ready', `Free, once a turn while you hold Isabelle 1 with a unit in it: ${RULES.isabelleGuns} damage to the attackers at one front of the main camp. Pick a position to fire.`, fronts(reach)));
    }
    const placed = Object.keys(c.reserve);
    rows.push(row(`🛡 Reserve cards ${placed.length}/${E.reserveMax(s)}`, placed.length ? '' : 'pick a position', 'Face down on any open front but Isabelle: 1 to 3, costing that much Ammo, or the Mobile reserve. A Reserve that holds hurts the attackers more; an assaulted front without one suffers more if they get through. Pick a position to place one.', fronts(placed)));
  } else {
    if (E.gunsIn(s)) {
      const reach = E.activeFronts(s).filter(f => E.target(s, f) && !E.canFireBattery(s, E.target(s, f).id));
      rows.push(row('💥 Mountain guns', reach.length ? 'ready' : 'fired this turn', 'In place in a staging area until Counter-battery or a French strike on that area destroys them. Free, once a turn: Works −1 at the position attacked and the next one of its strongpoint, and 1 French Ammo destroyed. Pick a position to fire.', fronts(reach)));
    }
    const placed = Object.keys(c.assault), feints = placed.filter(f => c.assault[f] === 0).length;
    rows.push(row(`⚔ Assault cards ${placed.length}/${Math.min(RULES.assaultMax, E.activeFronts(s).length)}`, feints ? `${feints} feint${feints > 1 ? 's' : ''} (max ${RULES.feintMax})` : '', `Face down, one per open front where you have units: 0 to 3, costing that much supply. A 0 is a free feint (at most ${RULES.feintMax} a turn): the front still fights, but draws no defensive fire. Every front with one fights.`, placed.map(f => chip(E.target(s, f).id, `${FRONTS[f].name} ${c.assault[f] === 0 ? '🎭' : `⚔${c.assault[f]}`}`)).join('')));
    if (c.effort) rows.push('<div class="todo-main"></div>'); else rows.push(row('⚑ Main assault', c.effort ? `${FRONTS[c.effort].name} · ${c.order.V ? `order: ${ORDERS.V[c.order.V].name}` : 'no order yet (Bombard)'}` : placed.length ? 'pick one of your cards' : 'needs an Assault card first', `Pick one of your Assault cards to be the main assault: the French see where, not how strong. Choose your order in the Main assault window (Bombard if you do not).${s.mods.boost.F ? ` French boost in play: ${ORDERS.F[s.mods.boost.F].name} +${RULES.boost}.` : ''}`));
    const fresh = E.activeFronts(s).filter(f => E.canArrive(s, f));
    rows.push(row('➕ Reinforcements', `${s.supply} supply left`, `An Infantry Battalion costs ${RULES.recruit.main} supply, at the outer line, Isabelle, or a front where you hold a position. They wait one turn in a staging area. Supply left over at the end of the turn is lost.`, fronts(fresh)));
  }
  return `<section class="list"><h3>Turn ${s.turn} · plan, then commit</h3>${rows.join('')}<p class="note">End turn: the cards turn over and every front with one fights.</p></section>`;
}

// The picked card: play it, or turn it into Ammo or supply.
function chosen(app) {
  const s = app.state, me = s.me, id = app.selected === null ? null : s.hands[me][app.selected];
  if (!id) return '';
  const c = CARDS[id], error = c.target ? '' : E.canPlay(s, me, id, null);
  const gain = me === 'F' ? `+${RULES.orAmmo} Ammo` : `+${RULES.orSupply} supply`, dump = me === 'V' && !RULES.orSupply;
  return `<section class="choose"><h3>${c.name}</h3><p>${c.text}</p>`
    + (c.target ? `<p class="note">Click a lit position on the map to play it (${E.costOf(s, id)} ${E.money(me)}).</p>` : act('data-playnow', `▶ Play it now (${E.costOf(s, id)} ${E.money(me)})`, '', error))
    + (c.choice ? `<div class="aim"><span>Use:</span>${c.choice.map(k => `<button type="button" data-choice="${k}" class="${(app.choice || c.choice[0]) === k ? 'on' : ''}">${k === 'damage' ? 'Damage' : `Works −${RULES.barrageWorks}`}</button>`).join('')}</div>` : '')
    + (c.noCash ? '<p class="note">This card has no Or line: it cannot be cashed.</p>' : act('data-or', dump ? '↺ Discard it' : `↺ Play it for its Or line: ${gain}`, dump ? 'Makes room in your hand. You get nothing for it.' : 'Most cards can be used this way instead.'))
    + '</section>';
}

// What a lost position means for each side: retakes, cut-offs and rear guards.
function lostNote(s, p, me) {
  if (p.owner !== 'V') return '';
  const t = E.target(s, p.front), behind = t && FRONTS[p.front].pos.indexOf(p.id) < FRONTS[p.front].pos.indexOf(t.id);
  const guards = behind ? p.V.length : 0;
  if (me === 'V') {
    if (!t) return 'Taken. Keep a unit at this front as a guard: without one, French units next door can retake it.';
    return guards ? `Rear guard: ${guards} unit${guards > 1 ? 's' : ''} here stop the French cutting off the attack on ${E.name(t.id)}. Select one and click ${E.name(t.id)} to send it back into the attack.`
      : `Behind your attack on ${E.name(t.id)}. If French units next door retake it, the attackers are cut off: stranded, losing ${RULES.strand} health a turn until you take this back. To leave a rear guard, select an attacker and click here.`;
  }
  if (!t) return 'Held by the Viet Minh. March a unit in from next door to retake it, once no Viet Minh units are left at this front: 1 Ammo, or free from a position of the same strongpoint. It keeps the Works it had when it fell.';
  return guards ? `Held by a rear guard behind the attack on ${E.name(t.id)}. Units next door can attack it (1 Ammo, or free inside the strongpoint): win, and the position is yours and the attackers are stranded, losing ${RULES.strand} health a turn.`
    : `Behind the attack on ${E.name(t.id)}, and empty. March a unit in from next door to retake it: the attackers are stranded and lose ${RULES.strand} health a turn.`;
}

// The actions at the picked position.
function here(app) {
  const s = app.state, me = s.me, id = app.picked;
  if (!id) return '';
  const p = E.point(s, id), f = p.front, t = E.target(s, f), name = POINTS.find(x => x.id === id).name;
  const out = [];
  if (me === 'F') {
    if (t === p && f !== 'isabelle' && E.vUnits(s, f).length && E.gunsReady(s)) out.push(act('data-guns', `💥 Isabelle's guns: ${RULES.isabelleGuns} damage to the attackers here`, 'Free, once a turn, front unit first.', E.canGuns(s, f)));
    if (p.owner === 'F' && s.mods.dug?.[id]) out.push(`<div class="done-act">✓ Dug in here this turn: Works ${p.works}/${RULES.worksMax}. Again next turn.</div>`);
    else if (p.owner === 'F') out.push(act('data-dig', `⛏ Dig in: Works +${E.digGainAt(p)} (${E.digCostAt(s, id) ? `${E.digCostAt(s, id)} Ammo` : 'free: no attack coming here'})`, `Works ${p.works}/${RULES.worksMax}. Once a turn here.${RULES.digBusy ? ' One unit does the digging and does not fire this turn; the others still do.' : ''}${s.mods.pend?.[id] ? ' A sap is on its way: 1 Works less at the fight.' : ''}`, E.canDig(s, id)));
    if (t === p && E.active(s, f) && f !== 'isabelle') {
      const now = s.commit.reserve[f];
      const values = [1, 2, 3].map(v => `<button type="button" data-reserve="${v}" class="${now === v ? 'on' : ''}"${E.canReserve(s, f, v) && now !== v ? ` disabled title="${E.canReserve(s, f, v)}"` : ''}>${v}<small>${v} Ammo</small></button>`).join('');
      const m = E.mobileUnit(s);
      const mobile = f !== 'claudine' ? `<button type="button" data-reserve="mobile" class="${now === 'mobile' ? 'on' : ''}"${E.canReserve(s, f, 'mobile') && now !== 'mobile' ? ` disabled title="${E.canReserve(s, f, 'mobile')}"` : ''}>Mobile<small>${m ? `${UNITS[m.u.type].name}, ${RULES.mobileCost} Ammo` : 'nobody at Claudine'}</small></button>` : '';
      out.push(`<div class="todo"><b>🛡 Reserve card for ${FRONTS[f].name}</b><small>Added to your Defence here if they attack; if the defence holds, the attackers take ${RULES.reserveHold} more damage. Spent even if they do not come. Without one, an attack that gets through does ${RULES.noReserveHit} more. Against a feint it catches the sappers: ${RULES.feintCatch} damage, no Works lost. The Mobile reserve sends your strongest unit from Claudine to fight here (its Attack, no defensive fire), and it goes back afterwards.</small><div class="aim values">${values}${mobile}</div>${now !== undefined ? '<button type="button" class="chip" data-reserve="none">✕ Take it back</button>' : ''}</div>`);
    }
  } else if (t) {
    if (p !== t && E.reach(s, f).includes(p)) out.push(act('data-aim', '⚔ Switch the attack to here', `Free. The units attacking ${E.name(t.id)} come here instead; the French see it.`, E.canAim(s, f, id)));
    if (E.gunsIn(s) && p === t) out.push(act('data-battery', '💥 Fire the mountain guns here', 'Free, once a turn: Works −1 here and at the next position of the strongpoint, and 1 French Ammo destroyed.', E.canFireBattery(s, id)));
    out.push(act('data-sap', `⛏ Push a sap: Works −1${RULES.sapLate ? ' at the fight' : ''} (${E.sapPrice(s)} supply)`, `At ${E.name(t.id)}, Works ${t.works}. Once a turn per front; each further sap this turn costs ${RULES.sapStep} more.${RULES.sapNoFire ? ' At Works 0 the French get no defensive fire.' : ''}`, E.canSap(s, f)));
    for (const type of ['main']) out.push(act(`data-recruit="${type}"`, `➕ ${UNITS[type].name} (${E.recruitCost(s, f, type)} supply)`, `Attack ${UNITS[type].str}, ${UNITS[type].hp} HP, ${RULES.staging ? `waits a turn in the ${CAMPS[E.campFor(s, f)].name}, then joins` : 'joins'} ${FRONTS[f].name}.`, E.canRecruit(s, f, type)));
    if (E.active(s, f)) {
      const now = s.commit.assault[f];
      const values = [0, 1, 2, 3].map(v => `<button type="button" data-assault="${v}" class="${now === v ? 'on' : ''}"${E.canAssault(s, f, v) && now !== v ? ` disabled title="${E.canAssault(s, f, v)}"` : ''}>${v}<small>${v || RULES.feintCost} supply</small></button>`).join('');
      out.push(`<div class="todo"><b>⚔ Assault card for ${FRONTS[f].name}</b><small>Added to your Attack. The French see that a card is here, not its value. A 0 is a feint (costs 1 supply): no fight, and the sappers take 1 Works behind it, unless a French Reserve card catches them.</small><div class="aim values">${values}</div>${now !== undefined ? `${s.commit.effort === f ? '<small>⚑ This is the main assault.</small>' : '<button type="button" class="chip" data-effort>⚑ Make it the main assault</button>'}<button type="button" class="chip" data-assault="none">✕ Take it back</button>` : ''}</div>`);
    }
  }
  // Contesting an unguarded taken position: a French unit next door spends its turn on it.
  if (me === 'F' && p.owner === 'V' && RULES.contestBy === 'unit') {
    const by = s.mods.contest[f];
    if (by) out.push(`<p class="note">⚑ Contested this turn from ${E.name(by)}: the track moves ${TRACK.contest} towards you at the End step if the Viet Minh leave it unguarded.</p>`);
    else for (const n of neighbours(id)) {
      const q = E.point(s, n), i = q.owner === 'F' ? q.F.findIndex(u => u.moved !== s.turn) : -1;
      if (i < 0) continue;
      const error = E.canContest(s, n, i, id);
      if (error && /still hold|Cut|Contest a lost/.test(error)) continue;
      out.push(act(`data-contest="${n}:${i}"`, `⚑ Contest it from ${E.name(n)} (${UNITS[q.F[i].type].name})`, `The unit stays put this turn. If no Viet Minh unit is here at the End step, the track moves ${TRACK.contest} towards you.${RULES.contestCost ? ` ${RULES.contestCost} Ammo.` : ''}`, error));
    }
  }
  if (lostNote(s, p, me)) out.unshift(`<p class="note">${lostNote(s, p, me)}</p>`);
  if (!out.length) out.push('<p class="note">Nothing to order here now.</p>');
  return `<section class="spot" data-at="${id}"><div class="head"><h3>${name}</h3><button type="button" data-close aria-label="Close">×</button></div>${out.join('')}</section>`;
}

function find(lane) {
  const port = lane.closest('.viewport');
  if (!port) return lane.scrollIntoView({ block: 'center', behavior: 'smooth' });
  const a = lane.getBoundingClientRect(), b = port.getBoundingClientRect();
  port.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2, top: a.top + a.height / 2 - b.top - b.height / 2, behavior: 'smooth' });
}

function build() {
  panel = Object.assign(document.createElement('aside'), { className: 'act-panel' });
  panel.setAttribute('aria-label', 'Actions');
  draggable();
  panel.addEventListener('click', e => {
    const { app, map } = current;
    const go = e.target.closest('[data-go]');
    if (go) { app.pick(go.dataset.go); return find(map.querySelector(`:scope > [data-point="${go.dataset.go}"]`)); }
    if (e.target.closest('[data-close]')) return app.pick(null);
    if (e.target.closest('[data-playnow]')) return app.playNow();
    if (e.target.closest('[data-or]')) return app.playOr();
    const choice = e.target.closest('[data-choice]');
    if (choice) { app.choice = choice.dataset.choice; return app.refresh(); }
    const at = e.target.closest('[data-at]')?.dataset.at;
    if (!at) return;
    const f = E.point(app.state, at).front;
    const con = e.target.closest('[data-contest]');
    if (con) { const [n, i] = con.dataset.contest.split(':'); return app.run(s => E.contest(s, n, Number(i), at)); }
    if (e.target.closest('[data-dig]')) return app.run(s => E.dig(s, at));
    if (e.target.closest('[data-guns]')) return app.run(s => E.guns(s, f));
    if (e.target.closest('[data-battery]')) return app.run(s => E.fireBattery(s, at));
    if (e.target.closest('[data-sap]')) return app.run(s => E.sap(s, f));
    if (e.target.closest('[data-aim]')) return app.run(s => E.aim(s, f, app.picked));
    const rec = e.target.closest('[data-recruit]');
    if (rec) return app.run(s => E.recruit(s, f, rec.dataset.recruit));
    const res = e.target.closest('[data-reserve]');
    if (res) { const v = res.dataset.reserve; return app.run(s => E.setReserve(s, f, v === 'none' ? null : v === 'mobile' ? 'mobile' : Number(v))); }
    const asl = e.target.closest('[data-assault]');
    if (asl) {
      const v = asl.dataset.assault;
      return app.run(s => {
        const error = E.setAssault(s, f, v === 'none' ? null : Number(v));
        // The first Assault card placed becomes the main assault until another is chosen.
        if (!error && v !== 'none' && !s.commit.effort) E.setEffort(s, f);
        return error;
      });
    }
    if (e.target.closest('[data-effort]')) return app.run(s => E.setEffort(s, f));
  });
}

export function actions(app, map) {
  if (!panel) build();
  current = { app, map };
  const wrap = map.closest('.mapwrap');
  if (panel.parentNode !== wrap) wrap.append(panel);
  const live = app.replay === null && !app.state.over;
  panel.hidden = !live;
  if (!live) return;
  panel.innerHTML = `<div class="grip" title="Drag to move this panel. Double-click to put it back.">⠿ ⠿ ⠿</div><div class="list">${chosen(app)}${here(app)}${todo(app)}</div>`;
  place();
}

// The panel can be dragged anywhere over the map by its top strip or its turn heading (owner, 2026-12-29 14:54). Where
// it was left is kept, also after a reload; a double-click on the strip puts it back at the top left.
let spot = (() => { try { return JSON.parse(localStorage.getItem('panel-spot')) || null; } catch { return null; } })();
function place() {
  const wrap = panel.parentNode;
  if (!wrap || getComputedStyle(panel).position !== 'absolute') return;
  if (!spot) { panel.style.left = panel.style.top = ''; return; }
  const W = wrap.clientWidth, H = wrap.clientHeight;
  panel.style.left = `${Math.max(0, Math.min(spot.x, W - panel.offsetWidth))}px`;
  panel.style.top = `${Math.max(0, Math.min(spot.y, H - 40))}px`;
}
function draggable() {
  let from = null, lastDown = 0;
  panel.addEventListener('pointerdown', e => {
    if (!e.target.closest('.grip, .list > section.list > h3') || getComputedStyle(panel).position !== 'absolute') return;
    e.preventDefault(); e.stopPropagation();
    // Two presses on the strip within 400 ms: back to the corner (the browser's dblclick is lost to the drag).
    const now = performance.now();
    if (e.target.closest('.grip') && now - lastDown < 400) {
      lastDown = 0; spot = null;
      try { localStorage.removeItem('panel-spot'); } catch { /* private window */ }
      return place();
    }
    lastDown = now;
    const r = panel.getBoundingClientRect(), w = panel.parentNode.getBoundingClientRect();
    from = { dx: e.clientX - r.left, dy: e.clientY - r.top, wx: w.left, wy: w.top };
    panel.setPointerCapture(e.pointerId);
    panel.classList.add('dragging');
  });
  panel.addEventListener('pointermove', e => {
    if (!from) return;
    spot = { x: e.clientX - from.wx - from.dx, y: e.clientY - from.wy - from.dy };
    place();
  });
  const stop = () => {
    if (!from) return;
    from = null;
    panel.classList.remove('dragging');
    try { localStorage.setItem('panel-spot', JSON.stringify(spot)); } catch { /* private window */ }
  };
  panel.addEventListener('pointerup', stop);
  panel.addEventListener('pointercancel', stop);

  addEventListener('resize', () => place());
}
