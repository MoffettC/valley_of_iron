// The two decks (rules draft, 2026-12-27): about 20 cards a side in four kinds.
// target: what the card is played on ('pos' a position, 'front' any position of a front, none: played straight away).
// art: the painting in src/art. count: copies in the deck. Every card can instead be played for its "Or" line.
const F = (id, kind, name, cost, text, extra = {}) => ({ id, side: 'F', kind, name, cost, text, ...extra });
const V = (id, kind, name, cost, text, extra = {}) => ({ id, side: 'V', kind, name, cost, text, ...extra });

const LIST = [
  // French units: placed on a position you hold, not Isabelle (paratroops may drop there).
  F('legion', 'unit', 'Foreign Legion', 3, 'A Legion battalion arrives at a position you hold.', { unit: 'legion', target: 'pos', art: 'legion', count: 2 }),
  F('paradrop', 'unit', 'Paratroop drop', 3, 'A paratroop battalion drops on a position you hold, Isabelle included.', { unit: 'para', target: 'pos', art: 'para', count: 2 }),
  F('colonial', 'unit', 'Colonial infantry', 2, 'Colonial riflemen arrive at a position you hold.', { unit: 'colonial', target: 'pos', art: 'tirail', count: 2 }),
  F('chaffee', 'unit', 'Chaffee tanks', 3, 'The tank squadron joins a position you hold. There is only one.', { unit: 'chaffee', target: 'pos', art: 'chaffee', count: 1 }),
  F('thai', 'unit', 'Thai partisans', 1, 'Cheap local troops arrive at a position you hold.', { unit: 'thai', target: 'pos', art: 'volunteers', count: 1 }),
  // French support. Air cards do 1 less at Siege level 3 or more, and 1 less again after 37mm flak.
  F('napalm', 'support', 'Napalm', 2, '3 damage to every attacker at one front or staging area. Destroys mountain guns in the staging area it hits. The fire also costs Works −1 at the position attacked.', { target: 'front', air: true, art: 'napalm', count: 1 }),
  F('b26', 'support', 'B-26 raid', 2, '4 damage to the attackers at one front or staging area: the front unit first, and what it cannot take carries on to the next. Destroys mountain guns in the staging area it hits. The bombing also costs Works −1 at the position attacked.', { target: 'front', air: true, art: 'b26', count: 1 }),
  F('guns105', 'support', '105mm fire', 1, '3 damage to the attackers at one front or staging area: the front unit first, and what it cannot take carries on to the next. Short rounds: 1 damage to one of your units there. Destroys mountain guns in the staging area it hits.', { target: 'front', art: 'bty105', count: 1 }),
  F('counterbty', 'support', 'Counter-battery', 2, 'The Siege level counts 1 lower this turn and next, and 3 damage to their Heavy weapons companies (the guns), one after another. Destroys mountain guns in place.', { art: 'counterbty', count: 1 }),
  F('bearcat', 'support', 'Bearcat strafing', 2, 'Fills a sap: Works +1 at one position, and 2 damage to the attackers there (the front unit first).', { target: 'pos', air: true, art: 'strafe', count: 1 }),
  // French tactics
  F('hold', 'tactics', 'Hold at all costs', 1, 'Defence +2 at one front this turn. Units there cannot march or fall back this turn.', { target: 'front', art: 'standfast', count: 1 }),
  F('wire', 'tactics', 'Barbed wire', 0, 'Works +1 at one position and at every other position you hold in the same strongpoint. Attackers who fight at that front this turn take 3 damage. No unit can march out of that strongpoint this turn.', { target: 'pos', art: 'wire', count: 1 }),
  F('mines', 'tactics', 'Minefield', 1, 'At a position you hold that is not under attack, with or without units: the Viet Minh see one more unit there. The first time they attack it or walk in, the mines hit their front unit for 3 damage before the fight. It adds no Defence and no defensive fire. Your own units cannot march into the mined position.', { target: 'pos', art: 'wire', count: 1 }),
  F('decoy', 'tactics', 'Dummy garrison', 1, 'Lit dugouts at any position you hold, even an empty one: the Viet Minh see one more unit there for their next two turns. Only a real assault takes an empty position. The garrison gives no defensive fire while it stands.', { target: 'pos', art: 'hollow', count: 0 }), // out of the deck (owner, 2027-01-01 13:49)
  F('feign', 'tactics', 'Feigned withdrawal', 3, 'At a position with an Assault card against it (not Claudine): the garrison falls back unhurt before the fight and every attacker takes 2 damage. The position falls; next turn you can retake it free, even while the attack goes on. Against a feint the garrison stays and the card is wasted.', { target: 'pos', art: 'feign', count: 1 }),
  F('oncall', 'tactics', 'Napalm on call', 1, 'Order boost, played face up: Stand to gets +3 at the main assault this turn.', { boost: 'stand', art: 'flare', count: 0 }), // out of the deck (owner, 2027-01-01 13:49)
  F('dugouts', 'tactics', 'Deep dugouts', 1, 'Order boost, played face up: Under cover gets +3 at the main assault this turn.', { boost: 'cover', art: 'salvage', count: 0 }), // out of the deck (owner, 2027-01-01 13:49)
  F('bigeard', 'tactics', 'Bigeard’s counter-attack', 1, 'A sortie from a position under attack, before the fight: its Works are fully restored and the attackers take 2 damage (the front unit first). The position cannot dig in next turn.', { target: 'pos', art: 'bigeard', count: 1 }),
  F('plan', 'tactics', 'Counter-attack plan', 1, 'Order boost, played face up: Counter-attack gets +3 at the main assault this turn.', { boost: 'counter', art: 'sally', count: 0 }), // out of the deck (owner, 2027-01-01 13:49)
  // French logistics
  F('airlift', 'logistics', 'Airlift', 0, '+3 Ammo (+2 once all of Huguette, the airstrip, is lost).', { art: 'airdrop', count: 1 }),
  F('medevac', 'logistics', 'Medical evacuation', 1, 'Heal 3 HP among your units at one position. Healed units cannot march this turn.', { target: 'pos', art: 'triage', count: 1 }),
  F('nightdrop', 'logistics', 'Night supply drop', 0, '+2 Ammo (1 at Siege level 4 or more), arriving next turn.', { art: 'packet', count: 1 }),
  F('flight', 'logistics', 'Reinforcement flight', 2, 'Draw 2 cards.', { art: 'reserve', count: 1 }),

  // Viet Minh units: placed at any active front.
  // Force the pace (RULES.earlyLoan 'card'): not in the deck; dealt into the Viet Minh opening hand.
  V('forcepace', 'logistics', 'Force the pace', 0, 'Turn 1 only: +3 supply now and on turns 2 and 3, paid back with −2 supply on turns 4 to 8.', { art: 'assembly', count: 0 }),
  V('main', 'unit', 'Infantry Battalion', 1, 'A battalion of infantry joins one front.', { unit: 'main', target: 'front', art: 'bodoi', count: 6 }),
  V('sapper', 'unit', 'Sapper company', 2, 'Joins one front, and digs 2 sap steps there at the start of every turn.', { unit: 'sapper', target: 'front', art: 'sapper', count: 2 }),
  V('heavy', 'unit', 'Heavy weapons company', 3, 'Machine guns and recoilless rifles join one front.', { unit: 'heavy', target: 'front', art: 'hmg', count: 2 }),
  V('levy', 'unit', 'Mass levy', 3, 'Two Infantry Battalions join one front.', { unit: 'main', units: 2, target: 'front', art: 'd308', count: 2 }),
  // Viet Minh support. Artillery is played on a French position at an active front and does 1 more at Siege level 2 or more.
  V('barrage', 'support', 'Artillery barrage', 2, 'At one position: 3 damage to the defenders (the front unit first, and what it cannot take carries on to the next), or Works −2. The French also lose 1 Ammo. It shows your guns: the next French Counter-battery is free.', { target: 'pos', artillery: true, choice: ['damage', 'works'], art: 'barrage', count: 2 }),
  V('katyusha', 'support', 'Katyusha rockets', 3, '1 damage to every defender at one position. The French also lose 1 Ammo. It shows your guns: the next French Counter-battery is free.', { target: 'pos', artillery: true, art: 'katyusha', count: 1 }),
  V('mountain', 'support', 'Mountain guns', 2, 'Works −1 at one position and at the next French position of the same strongpoint. The French also lose 1 Ammo. The guns are set up in a staging area and do not move: from your next turn fire them again once a turn, free, until Counter-battery, or a French strike on their staging area, destroys them.', { stays: true, target: 'pos', artillery: true, art: 'gun75', count: 1 }),
  V('flak', 'support', '37mm flak', 1, 'French air cards do 1 less this turn.', { art: 'aa', count: 1 }),
  V('hidden', 'support', 'Hidden batteries', 1, 'The next French Counter-battery fails.', { art: 'howitzer', count: 1 }),
  V('tunnel', 'support', 'Tunnel mine', 2, 'At a position you have sapped and the French have not dug back since: Works −3.', { target: 'pos', art: 'tunnel', count: 1 }),
  // Viet Minh tactics
  V('commissar', 'tactics', 'Political commissars', 1, 'Attack +1 at one front this turn. If that attack fails, each attacker takes 1 more damage.', { target: 'front', art: 'commissar', count: 1 }),
  V('zigzag', 'tactics', 'Zig-zag trenches', 2, 'Saps +2: Works −2 at the position a front is attacking. Needs your units there. No Assault card on that front this turn.', { target: 'front', art: 'zigzag', count: 1 }),
  V('dummy', 'tactics', 'Dummy positions', 1, 'The French see an Assault card on one front that has none.', { target: 'front', art: 'dummy', count: 0 }), // out of the deck (owner, 2026-12-28 23:03): the Viet Minh fake with feints; the dummy is French only
  V('wavedoc', 'tactics', 'Human wave doctrine', 1, 'Order boost, played face up: Human wave gets +3 at the main assault this turn.', { boost: 'wave', art: 'wave', count: 1 }),
  V('nightinf', 'tactics', 'Night infiltration', 1, 'Order boost, played face up: Infiltrate gets +3 at the main assault this turn.', { boost: 'infil', art: 'dac', count: 1 }),
  // Viet Minh logistics
  V('porters', 'logistics', 'Cycle porters', 0, '+4 supply this turn. The next French air card does 1 more damage.', { art: 'porters', count: 1 }),
  V('column', 'logistics', 'Reinforcement column', 2, 'Draw 2 cards.', { art: 'column', count: 1 }),
  V('shootdown', 'logistics', 'Shoot down the drop', 1, 'The next French air drop brings 1 less Ammo, and you get +2 supply.', { art: 'shootdrop', count: 1 }),
  V('dumps', 'logistics', 'Supply dumps', 0, 'Keep up to 4 unspent supply into next turn. A French air card this turn destroys the store.', { art: 'assembly', count: 1 }),
];

export const CARDS = Object.fromEntries(LIST.map(c => [c.id, c]));
export const KINDS = { unit: 'Unit', support: 'Support', tactics: 'Tactics', logistics: 'Logistics' };
export const deckOf = side => LIST.filter(c => c.side === side).flatMap(c => Array(c.count).fill(c.id));
