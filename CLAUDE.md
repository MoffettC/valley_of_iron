# Valley of Iron: start here

Read this first. It is enough to resume work. Open `PROJECT_NOTES.md` only for the part you are changing,
and search `PROMPT_LOG.md` (every request, verbatim) only if a past request is unclear. Last updated 2026-12-27 (late): the combat rebuild replaced the old rules.

**Handing this to another model or person?** Give them `HANDOVER.md`: a self-contained brief with rules, numbers and open problems.

## What it is
Asymmetric tactical card battler, Dien Bien Phu 1954 (French vs Viet Minh), plain HTML/CSS/ES modules, no build.
Run `start.bat` (Python) for http://localhost:8000.

## How to work (the owner's standing instructions)
- This folder is the only source of truth. Read the latest files from disk before changing them (they may have
  been edited outside Claude), edit on disk, then update the artifact with the same files. Never one without the other.
  Artifact: https://claude.ai/code/artifact/5baff5a7-a262-4be5-bc36-5145b50e63c9 (index.html, styles.css, src/**).
- Commit to git after each change, as Christopher Moffett <MoffettC@users.noreply.github.com> (set in the repo's git config).
  The owner pushes: `git push origin main` (Claude cannot).
- Game logs: src/logs (via start.bat). Each starts with the seed, side and level; reveals list every card; refused moves and
  script errors are logged as debug notes. Read the newest .txt first when the owner reports a bug.
- Log every request verbatim, with time and duration, in `PROMPT_LOG.md`. Keep this file and `PROJECT_NOTES.md` current.
- Keep the original layout and look. Do not bring back Morale. No gambles. Orders are free.
- The rules are the Claude Doc "Valley of Iron combat rebuild" (https://claude.ai/artifact/AUpi8XhJMA1wN9e5qXd243); the code follows it,
  with the decisions listed in PROJECT_NOTES "The rebuild is the game". Victory: a tug-of-war track over 12 turns, plus an instant
  Viet Minh win if both Claudine positions fall.
- Reminders owed to the owner: the heavier version (fully hidden units) once face-down cards have been played; the Viet Minh edge
  options if testing shows that side weaker; "your army is your deck"; new art for new cards; the main-assault access reward and
  secret objective cards (left out 2026-12-28).
- Names on screen: Attack (unit value, code: str), main assault (code: effort).

Latest (2027-01-01 16:46): see PROJECT_NOTES "Applied 2027-01-01 16:43-16:46". Owner 17:15: keep staging-fed positions immune to cut-offs (Viet Minh 58.5%, above target); Counter-battery is on hold.

## Done

- 2027-01-01 16:00: the French computer sends nothing back into a position it gave up that turn (nearest Claudine falls
  back first). Defences are drawn 1 hold : 4 delay (owner: holding is meant to lose more).
- 2027-01-01 16:04: the map says a minefield blocks your own marches, and where mountain guns can hit; the Siege box
  says whether the guns are ready, fired or destroyed.

- 2027-01-01 15:53: dashed red supply tracks run from each open camp to the front it feeds (links.js, camps.js map.campLines).

- 2027-01-01 15:46: forward camps are on the map from the start, greyed out, and stay open once opened (s.campsOpen,
  set in engine fall()). French 51%, Viet Minh 67% against the defence mix.
- 2027-01-01 15:48: tuning logs. Each turn each computer writes a plan note (personality, threats, cards, arrivals, moves,
  digs, Ammo or supply); the French also note every fall back and every stand, and when the outer line breaks.
  `node tools/balance.mjs --ai` reports win rate and behaviour per defence, spending style and temperament.
  600 battles: French win 18.6% holding, 47.5% delaying; careful 38%, stubborn 29%; digger 35%, reserves 33%.

- 2027-01-01 15:41: Hold defence made high risk, high reward: +3 Ammo every drop while all 6 outer positions are French,
  -1 every drop once one falls (STANCES_F.hold drop/dropEvery/dropHeld/lost). 2000 battles: Viet Minh 81% against Hold,
  49% against Delay, 67% against the 50/50 mix (above the 50-55% target, because Hold is meant to lose more).
- 2027-01-01 15:43: owner placed the South, East, West and Ridge camps; now the defaults (layout.json, arrange.js HOME).

- 2027-01-01 15:35: Move strongpoints also moves the staging camps (saved as 'camp:id' in layout.json, counted from
  Claudine 1; all camps show while moving). South camp no longer feeds Claudine; no camp does, so a front no camp leads to
  is reached only by marching. Lines have no arrows: tracks between strongpoints, zigzag trenches inside one.
  800 battles: French 49.8%, Viet Minh 52.6%. Hold defence kept as is (with the wide drop zone).

- 2027-01-01 15:17: two French computer defences, drawn 50/50 each battle (RULES.aiStancesF / STANCES_F, ai.js stanceF), told in the log.
  Hold: the pre-14:11 habits (units march forward, hopeless-only fall back, emptied Works first) plus a wide drop zone:
  +2 Ammo on even turns while 5 of the 6 outer positions are French (high risk, high reward). Delay: the 14:11 habits.
  Viet Minh 60% player, 2000 battles: against hold 51.1%, mixed 52.4%; hold without the drop zone was about 67%.
  balance.mjs: simulated French player always delays; --side V|F runs one side; --set takes a.b.c.

- 2027-01-01 14:55: digging keeps its fire except one unit's (RULES.digFireLoss 1); Sapper company digs 3 (sapperDig);
  a dig at Works 0 restores 3 (digRestore). 2000 battles: French 52.1%, Viet Minh 49.9%; never digging 51.8%.

- 2027-01-01 14:11: staging camps (rules.js CAMPS, ui/camps.js), Reserve rewards and penalties, Viet Minh win only by
  taking Claudine within 16 turns. Details in HANDOVER.md 4b and PROJECT_NOTES.md.
- The combat rebuild (2026-12-27): 8 fronts opening line by line, face-down Assault and Reserve cards, a main effort with free
  secret orders and order-boost cards, one combat sum with defensive fire, Works per position, Siege level, tug-of-war track,
  varied opening, about 20 cards a side in four kinds with a generic Or line. Either side can be played. Undo, turn replay,
  results window after each turn, battle report. Each turn plays out on the map before the results (src/ui/spotlight.js):
  every card played, the reveal, each fight with both sums (switch: "Turn playback" in the header; speeds ½×, 1×, 2×).
- Isabelle's guns are built but switched off (RULES.isabelleGuns 0) until the owner decides: see PROJECT_NOTES 2026-12-28 03:51.
- Every fall records how it happened (force, abandoned, empty) in the log, event data (`how`) and results. Since 2026-12-28 08:21: retakes cost 1 Ammo (free inside a strongpoint), no defensive fire on 0 feints, contest points scrapped at 18:32 (TRACK.contest 0). Still off: retakeWorth below 1, abandonWorth below 1, TRACK whole, holdTurn, set (see PROJECT_NOTES 2026-12-28 04:20 to 08:21).
- Rules of 2026-12-31 17:14 (these override older numbers): dead Regionals score nothing and their card cannot be cashed;
  barrage 3 damage or Works −2; each artillery card destroys 1 French Ammo; digging 1 Ammo; Viet Minh supply 4 + turn, cap 15.
  Goal: off-theme tactics must not pay.
- 2027-01-01 10:32: card trade-offs (see HANDOVER 4c); cost via E.costOf (Counter-battery can be free).
- 2027-01-01 10:30: (old dummy soak and wasted Assault card removed: decoyHp 0, decoyWaste none)
- 2027-01-01 10:30: Dummy garrison = lit dugouts (1 Ammo); Bigeard = sortie (1 Ammo, RULES.sortieDmg). Replaces the
  strip-a-unit dummy and the night counter-attack.
- 2027-01-01 13:49: French deck has no Dummy garrison or order boosts; mines 3; Tunnel mine (V); supplyBase 4, ammoStart 6. Open: Claudine-only victory at 16-17 turns, Reserve redesign, staging points (all proposed, not approved).
- 2027-01-01 11:37: dig +1, sappers dig 2, unit-card reinforcements score nothing when destroyed, 2 Reserve cards, 1 feint a turn, Ammo 7, track -1. Next: rework weak French tactic cards (Dummy garrison first); Claudine still open.
- 2027-01-01 10:46: a feint costs 1 supply and takes 1 Works; a French Reserve card catches it (RULES.feintCost/feintSap/feintCatch). feintFire 0, supplyBase 3, TRACK.start -2. Keep no habit over 55%, including feint-always and feint-never.
- 2027-01-01 10:00: Feigned withdrawal (3 Ammo) gives ground: garrison steps back, attackers take RULES.giveDmg 2, free
  retake next turn. Dummy garrison (2 Ammo): one unit marches next door, dummy stays. Track starts -1.
- 2027-01-01: dig +2 but no fire there; sap at the fight, 1/4/7; one V infantry, V cards not cashable; fall back when beaten by 3; wire/feint/dummy free; inner 5, track starts -3. Rules: src/data/rules.js VERSION.
- 2026-12-31 18:15: no French defensive fire at Works 0; dig from 0 restores 2; sap costs 3; inner 6, Claudine 5 10. Computer
  habits: French fill Works 0 first and cash wire/feign/decoy; V sap and shell only when it cannot be dug straight back.
  Open: Regional-only V wins 99% (fix awaiting owner); Claudine study in HANDOVER.md section 9 (final assault, not applied).
- 2026-12-31 17:38: Isabelle positions score 2 (TRACK.cut). Mountain guns stay in place (card `stays`, s.batteries,
  fireBattery/canFireBattery in engine.js), fire once a turn free, destroyed by French air or Counter-battery. The French
  computer spends a card to destroy them (RULES.aiKillGuns false turns that off). Track starts at 0 (older notes say −11).
- Taking ground back (2026-12-28 20:29, PROJECT_NOTES has every test): Dominique 2 joined to Dominique 3 and Éliane 1 to
  Éliane 4 (strongpoints.js RING, dotted on the map; corrected at 20:48 from every Dominique to every Éliane); the French retake behind an attack and cut it off (1 damage each); Viet Minh rear
  guards stop that and can be counter-attacked; rear guards rejoin when a front is wholly taken; the Viet Minh player is asked who stays behind after each capture (ui/garrison.js); the French computer fires and keeps damage cards and digs once a turn (ai.js strikes); a front's attack can swing between joined positions (engine.js reach/aim); retaken positions keep their
  Works; Claudine Works 4; new Viet Minh units may arrive at open inner fronts for 2 more supply; Bigeard's counter-attack card;
  track starts at −11, drawn as the middle of the bar (17:00: Minefield in the deck, only on positions not under attack; map ground drawn by PixiJS; 16:29: French damage cards +1; 15:50 scoring: inner 4, Claudine 5 6, every Viet Minh unit destroyed 1, no quiet-turn points; before that lookahead, Gabrielle Works 3, bluffs, drains, all-ins, Dummy garrison, learning) and Viet Minh supply is 11 + turn (since 22:19, when the computer learned to feint, hold and choose its main assault: RULES.aiAssault 'smart'). All through normal moves (engine moveF / moveV): no extra buttons.
- Computer (ai.js): French 'hard' retakes ranked by value (seals, road to Claudine, cut-offs), rear-guard attacks, Bigeard,
  giving a just-retaken position up before an attack; Viet Minh smart guards, sized rear guards, 'adaptive' rush or grind
  reweighed each turn, and per-battle temperaments with skill-based slips (aiMoods): not always optimal by design.
- Debug logs: a rules snapshot (RULES, TRACK, VERSION) at game start, a note per turn of each computer decision (plan,
  temperament, scores, retake options, rear guard sizing), a turn summary and a battle summary with counts (s.stats). All
  carry data.debug, so the playback skips them; they are in src/logs.
- Kept from before: the map (draggable positions, layout.json, ground that follows, links and outlines), zoom 67-130% with a compact
  view below 80%, painted art, playback animations and battle wear, the header and hand.

## Applied 2027-01-01 16:06-16:22: stranded cut-offs, split attacks, gun unit, staging
(Overrides older text. "Camp" is now "staging area" on screen; code ids are still camps, 'camp:<id>'.)
- Cut off (RULES.strand): retaking a position behind an attack strands the Viet Minh units ahead of it. They cannot
  attack or move, lose 1 HP at the end of each turn, and are freed only if the Viet Minh take that position again.
- Split attacks (RULES.split): units may divide between two open positions of one front. The second group fights with no
  card or order. The Viet Minh computer splits when both groups are strong enough; the French computer digs and reinforces.
- Mountain guns are a unit that does not move, in the staging area of the front they were played on. A French air or
  105mm strike on that staging area, or Counter-battery, destroys them. Bearcat no longer destroys guns.
- Staging: East feeds only Eliane; Ridge forward staging feeds only Dominique (opens when Beatrice loses a position), so
  Dominique gets no arrivals from staging before then. Viet Minh infantry is called Infantry Battalion.
- Popups (src/ui/popup.js): minefield block, confirm before a cut-off, and after a cut-off.
- tools/balance.mjs now tests a 70% player (--player). 2000 battles a side: French win 56%, Viet Minh win 54.1%.
  Split attacks are worth about 5 points to the Viet Minh, stranding about 11 to the French.

## To do, most useful first
Current open problems are in HANDOVER.md section 9 (Regional-only exploit, Claudine unreachable). The list below is older.
1. Human playtest of the rebuild on both sides, especially cut-offs and rear guards.
2. Open issue: a Viet Minh side that never guards a wholly taken front wins about 65% against the computer French.
3. The main assault fixed on one outpost wins 56-58% in the fixed-plan test: look at how the French computer places Reserve cards.
4. Owner to choose how Claudine opens (RULES.claudineOpens, tests in PROJECT_NOTES). New art for new cards (they reuse paintings).

## Where things are
| Change | File |
|---|---|
| Every number: units, fronts, orders, track, Siege, computer levels | src/data/rules.js |
| Cards | src/data/cards.js |
| Positions on the map, stories | src/data/strongpoints.js |
| The game: state, actions, fights | src/game/engine.js |
| Turn order | src/game/flow.js |
| Computer opponent | src/game/ai.js |
| Map and positions | src/ui/board.js, styles.css |
| Zoom and drag (one scaled picture, layout per zoom band) | src/ui/view.js |
| Ground picture and effect bursts (PixiJS + GSAP, vendor/): one world layer behind the map window | src/ui/pixi-map.js |
| The far country round the valley (zoomed out) | src/ui/far.js |
| Title screen (and preloading: src/ui/preload.js) | src/ui/title.js |
| The optional tutorial at the start of a battle | src/ui/tutorial.js |
| Per-card, Ammo and per-turn balance report | `node tools/balance.mjs --cards` (counters: s.stats, s.curve in engine.js) |
| Animations: card flights, playback effects (GSAP + PixiJS) | src/ui/anim.js (called from fx.js and main.js) |
| Playback bar | src/ui/panel.js renderBanner |
| Contour rings (height field), off the main thread | src/ui/relief.js, src/ui/relief-worker.js |
| Paintings | src/art/*.webp (the .jpg originals are kept) |
| Viet Minh approach trenches (how far dug: board.js trenchProgress) | src/ui/follow.js |
| Right-hand panel / main-effort window / turn results | src/ui/actions.js / orders.js / results.js |
| Header, hand, log, playback (stages, stage card, bar) | src/ui/panel.js |
| The app (clicks, undo, replay) | src/main.js |
| Rough simulator of the draft (before the build) | tools/rebuild-sim |

## Checks before handing over
- Balance: `node tools/balance.mjs` (a 60% player against Regular, both sides), `--profiles` (50/60/70%), `--habits` (one forced habit a line), `--combos` (habits together), `--habit A+B` (both sides), `--fixed` (fixed-plan test:
  any fixed plan over 55% is dominant), `--games N`, `--set key=value` (RULES or TRACK). Target: a 60% player wins 50-55% against
  Regular on either side; retune LEVELS.regular in src/data/rules.js after rule changes.
- `node --check` on changed files.
- Play a game on each side in a browser with no console errors.

## Next release (v0.10)
Goals are in PROJECT_NOTES.md, "v0.10 goals": performance, punchier animations, better logging, smarter AI, docs.
The current to-do list is in PROJECT_NOTES.md, "To do". Animation work (goal 2 and the painted card scenes, tools/card-scenes/) is ON HOLD since 2026-12-30: do not work on it unless asked. Card art updates are active.

- French cards never reshuffle (`RULES.reshuffleF`). Bigeard is a night counter-attack on a position just lost. The computers log their skill slips each turn. The map must keep one height in play and while a turn plays out, or the ground drawings stretch.
