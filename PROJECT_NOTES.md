# Valley of Iron: project notes

Resuming work? Read CLAUDE.md first (status and to-do). This file is the detail.

Asymmetric card battler, Dien Bien Phu 1954. HTML/CSS board, ES modules, no build.

## Run
Double-click `start.bat` (needs Python). It runs `server.py` on http://localhost:8000 and saves logs
to `src/logs/`. Other servers and the claude.ai artifact can run the game but do not save logs.

## Sync rule
This folder is the only source of truth. For every change: read the latest files from disk, edit them,
then update the artifact https://claude.ai/code/artifact/5baff5a7-a262-4be5-bc36-5145b50e63c9
(index.html, styles.css, src/**) with the same files, and commit to git.

At the end of every request, add an entry to PROMPT_LOG.md: the prompt as written, the date and time,
and how long it took.

git push cannot run from Claude's session. Push from a terminal on this computer:
`git push -u origin main`

## Rules
- Play either side. 10 turns. Viet Minh win by holding Claudine plus 2 others, or any 7 of the 8; otherwise French win.
- Consolidation: after a capture, the next points inward stay closed for one full turn (RULES.consolidate, gate() in state.js).
- Claudine falls the moment its last defender dies; it needs no second turn.
- 8 strongpoints on a map. Outer: Gabrielle, Anne-Marie, Béatrice, Isabelle. Inner: Huguette, Dominique, Éliane. Then Claudine.
- At most 3 units per side per strongpoint (4 Viet Minh with Assembly Trenches).
- Viet Minh choose per strongpoint to assault the Defenders or the Trenches. Defences block first and are used up.
  - Trenches: 1 broken per 3 damage (at least 1, at most 2). Defenders are not hit; French fire back with 1 less.
  - Defenders: front unit first. With no trenches left, the assault gets +1.
- French trench buffs: 2+ Cover (-1 damage to defenders), 3+ Fire steps (+1 French fire), 4+ Dugouts (heal 1 a turn).
- Saps: at 2 the assault gets +1 (Bo Doi +1 more, Mine usable); at full track +2 more. Trenches and saps never reset on capture.
- Combat order (2026-12-25): French defensive fire lands first; attackers it kills never strike. Approach trenches cut that fire by 3 at 2 saps, 5 at a full track (RULES.sapCover).
- New Viet Minh units deploy on the outer line only (Gabrielle, Anne-Marie, Béatrice, Isabelle) and march inward. Éliane is an inner point.
- 3 attackers are bunched: French fire +1.
- Capture: no French units and Viet Minh infantry present for a full turn. Guns cannot capture. French retake the same way.
- French supply: stock caps at 12. Air drop 1, +1 for every two outer strongpoints held (OUTER_LINE), -1 in monsoon.
  Night drop: a turn never starts with less than 1 Ammo. (Rations were removed on 2026-12-25: they rarely applied.)
- Viet Minh supply min(19, 9 + turn), opening hand 7, draw 6 a turn. French draw 1, then are topped up to 5 cards ("Reinforcement drop").
  When the French deck runs out it refills from RESUPPLY (src/data/cards.js).
- French support cards: Volunteer Jumpers (0 Ammo, 1 attack, 3 HP), Night Patrol (0, saps back 1),
  Salvage Party (1, +2 Defences and draw 1), Fighter-Bomber Strafe (1, 1 damage to every Viet Minh unit there, saps back 1,
  draw 1; not in monsoon), Wire and Mines (1, +3 Defences and 1 trench), Triage (1, 4 HP and draw 1).
- Regional Infantry 4 attack / 5 HP, Bo Doi 5 / 6, Sapper Tunnelers attack 2. Scorched Earth was cut (2026-12-25, weak even after a buff). Galard and Sally Sortie cost 1.
- Burn (src/game/burn.js): once a turn either side gives up a card for +1 Ammo (French) or +2 supply (Viet). A burnt French
  card is not replaced by the refill (RULES.burnRefill 0).
- Burn for trenches (burn.js): the same once-a-turn burn can go into one strongpoint instead: +1 Defence, or 1 trench if
  Defences are full (French); 1 sap step (Viet Minh).
- Second ability (src/data/seconds.js, src/game/second.js): every card has an "Or" ability. It replaces the printed text,
  costs 1 Ammo/supply (RULES.secondCost) and each side may use one a turn.
- When a strongpoint falls the French draw 1 card next turn (RULES.lossDraw).
- Short lines (RULES.shortAt 4): with 4 or fewer strongpoints a French burn gives 2 Ammo and the hand refills to 6.
- Dig in: once a turn, 1 Ammo for +1 Defences at a French-held strongpoint with French units.
- Marching (src/game/retreat.js): once a turn per unit, along the map lines, not on the turn it arrives. 1 Ammo/supply; leaving a
  fight also costs 1 HP, and the unit can still fight (RULES.engagedStun false). Isabelle is cut off. Costs are in RULES.
- Trenches / saps per point: Gabrielle 3/3, Anne-Marie 1/3, Béatrice 1/3, Huguette 2/4, Dominique 2/3, Claudine 2/3, Éliane 4/5, Isabelle 3/4.
- Counter-attack order (retreat.js): once a turn, on a strongpoint lost in the last 2 turns (RULES.freshTurns), 1 Ammo sends up to
  3 infantry, neighbours first, then from any French point (RULES.counterReserve), +1 attack each. A garrison under fire keeps one unit.
  Isabelle takes no part. It succeeds if no more than one Viet Minh infantry unit is left standing. RULES.counterPrep (covering fire) is 0.
- Wounds weaken attackers only (Viet Minh assaults and French counter-attacks, `charge()` in combat.js). Defenders fight at full strength.
- Viet Minh order: once a turn, 2 supply pushes a sap one step where they have infantry.
- Monsoon floods the works (dugouts do not heal, saps do not creep). Fog is a night assault (French defensive fire -1).
- Huguette lost: the airstrip closes (no dugout or Airlift healing, Triage heals 2).
- Victory grades (`grade()` in state.js): French Heroic (4+ held), Clear (2-3), Narrow; Viet Minh Decisive (by turn 8), Clear (9), Narrow (10).
- Weather and strongpoint perks (PERKS). No morale, no Last Stand. The card counter wheel was removed on 2026-12-25 (the Orders are the one mind game);
  doctrines.js now only sorts cards into kinds for play styles.
- Opening (RULES.opening): 13 March, Béatrice starts with III/13 DBLE, two Viet Minh units, 1 sap, 1 Defence wrecked; it is the first main effort.
- Viable options (src/game/usage.js): the war record shows what each side uses and how games went with and without it.
  `node tools/balance.mjs --viable --variant orders:yomi=1` counts usage and what each card or move is worth.

## Smoke and assembly (Viet Minh cards, 2026-12-25)
- Smoke Screen (1 supply, 3 copies): for the coming assault there French fire is 3 less and the assault does +2. In the next
  French turn their men can leave that point with no HP loss.
- Assembly Trenches (1 supply, 2 copies): needs a sap. 4 Viet Minh units fit there, not counted as bunched, saps +1.
  Lasts until the French retake it.

## Computer opponent and war record (2026-12-25)
- Each game the computer picks an approach (balanced, assault, guns, works, tricks: `style.js`). Approaches that have won against
  this player are picked more often, and the one answering the player's habit a little more. It is shown only in the end report.
- `adapt.js`: from the last 8 finished games it meets or avoids the player's favourite strongpoints, spreads out against a
  gunner, and favours area, breaching or searching cards to match. It never reads the hand or face-down cards.
- It takes an eligible gamble 3 times in 4, so it is not fully predictable.
- `profile.js` keeps the record in localStorage (`voi-history`) and, through server.py, in `src/logs/history.json`.
  "📒 Record" in the header shows it. Full step-by-step logs are still `src/logs/game-*.json` (start.bat only).
- Design reference: Sirlin, "Designing Yomi" (hidden simultaneous choices, unequal payoffs). Not yet applied to the rules
  themselves: a secret per-strongpoint "orders" choice for both sides is the main idea on the table.

## Gambles (src/game/gamble.js, odds in GAMBLE)
One gamble a turn per side, plus forced march. Each side has four.
- French: Night air drop (1 Ammo: 50% +4, 25% lost, 25% Viet Minh +3 supply; not in monsoon), Hold to the wire (65% double fire
  there this turn, 35% no fire at all).
- Viet Minh: Night assault (2 supply: 60% surprise, +2 attack and French fire halved; else flares, fire +3; no sap cover),
  Rush the saps (2 supply: +2 saps, or 35% collapse, 50% in monsoon).
- Both: Massed barrage (2: 2 damage each enemy; French 65% hit, 25% miss, 10% 1 damage to own units; Viet Minh 50/30/20), Forced march (free or second move, 1 in 3 loses 2 HP).
- A gamble with a dice roll clears Undo.
- Each opens a pop-up (src/ui/gamblebox.js) with odds, price and then the result; playback shows gambles from both sides.

## Placement
French units can only be played on strongpoints they hold; retake others by march or counter-attack.
Isabelle cannot be marched into or out of, so once lost it stays lost (noted on its card).

## Animations and battle wear
- Card spotlight (src/ui/spotlight.js): during playback the acting cards show left of the strongpoint with the effect
  between them. Card animations checkbox in the playback banner (remembered). Still under reduced motion.
- Battle wear (src/ui/scars.js): craters, fires, wrecked trenches, wire, saps, graves, flags, parachutes and mud,
  built from the action log, so replay shows the ground as it was. Hidden on narrow screens. Marks are per strongpoint, from
  what happened there; faint dugouts, gun pits, the command post and hospital stand in approximately historical places (`BATTERIES` in scars.js). No crosses and no drawn trench pieces (owner disliked them).
- When cards face each other in the spotlight the French card is on the right.

## Arrival abilities
Held until first contact (`firstContact` in effects.js, called after every change of position or saps), once each:
para and bpvn need an enemy there; chaffee and bigeard need saps (and no Division 308); observers need French units or traps;
pioneer needs French Defences.

## What the screen shows
- Docked hand: hover a card to raise it. Cards grounded by weather (Napalm in monsoon) are greyed, marked, and cannot be picked up.
- With a card picked up, hovering a strongpoint shows what changes when played, at the end of the turn, and later.
- Trench bar: lists which buffs are on or lost; hover it for the full breakdown.
- Replay any turn: menu in the top bar, or ▶ Replay on a turn heading in the log.
- Ammo in the top bar shows the expected total next turn. Sap and trench effects show on each strongpoint (hover for detail).
- Turn replay: a stage tracker (your cards, French fire, enemy cards, assault, saps, new turn) highlights the current step.
- The page does not scroll on desktop: only the map moves. Log and rules open from 📜 Log and ❓ Rules.
- Desktop map: one ground plan at every zoom (width, margins and row heights all scale with --k at the end of styles.css).
  Strongpoints keep the same map fractions from 46% to 185%; keep new offsets in the map scaled by --k.
- Orders (yomi), src/game/yomi.js and src/ui/orders.js: one main effort a turn, Viet Rush/Bombard/Infiltrate against French Stand to/Close up/Sortie.
  Switch in the New game menu (on by default, takes effect next game). Effects are in ordersFight() in combat.js; previews leave orders out.
  Close up draws the French a card unless rushed (in reveal(), only when an assault arrives).
  Balance (2500 games a matchup): French 50.7% with orders, 48.7% without (`--variant orders:yomi=1`). Not yet played by a person.
- Strongpoints are shifted west/east at the end of styles.css to match the real layout (Huguette, Claudine west; Dominique, Éliane east).
- Open suggestions (not agreed): scouting; soften the slippery slope; rework weak cards (see Balance).
- Header buttons sit on their own row, left, grouped: turn (End turn, Undo), playback (Replay, Auto-skip), game (New game, Record, Log, Rules).
- 📒 Record explains every play style and lists those not yet played or faced.
- Action log and saved .txt logs: newest first by turn, stage and step. The .json log stays oldest first.
  Restart start.bat after updating so server.py writes the new order.

- Top bar: turn, Ammo with next turn and each reason for the change, what the Viet Minh still need, weather, End turn and Undo.
- Undo (button or Ctrl+Z) takes back moves in the current turn. A move that reveals something hidden or draws a card stands.
- Turn playback can stop at every French fire step (checkbox, off by default). Skip button ends the playback; Auto-skip
  turns it off altogether. Both choices are remembered in the browser.
  The hand is hidden during playback.
- Animations (src/ui/fx.js, prototypes): tracers, assault arrows, bursts, damage numbers, sap digging, flags, parachutes.
  Each log entry carries data.fx and data.point to drive them.
- Map window (src/ui/view.js): the map is larger than the window. Scroll or drag it; a press that does not move is still a click.
  Mouse wheel zooms towards the pointer (30-120%, where 100% is the old 65% size; 50% and below shows compact strongpoint cards without art, remembered); scroll the page over the header or hand.
  Off on narrow screens, where the map is a plain column.
  The window runs edge to edge; controls float on it. On desktop the hand peeks 112px (--peek) and pops up on hover.
  Open country (.ground padding, outer hills and woods in terrain.js) surrounds the map on all sides.
  Grid, lines, hills and woods run to the edge of the scroll area (outerMarks in decor.js). Weather (.sky) covers the whole window.
  Zoom detail (src/ui/detail.js): streams, paddies, scrub from 80%; earthworks and place names from 120%.
- Hills (src/ui/hills.js, SUMMITS): fixed map positions after the reference maps, partly under cards. West of the river is flat ('Valley floor').
- Header: Compact / Expand button (panel.js, body.compact-hud, remembered). The map height follows --hud-h.
- Map detail (src/ui/decor.js): map grid, air-drop flight paths, porter columns, flak belts, spot heights, regiment symbols,
  siege phase notes, headquarters, aid post, tanks, wrecked aircraft and a title block. Hidden on narrow screens.
- Hovering a unit on a strongpoint shows a large view of its painting beside its details.
- Map positions and geography follow the user's reference maps (2026-12-25, not copied into the project): Gabrielle north, Béatrice high north-east, Anne-Marie above Huguette west of the airstrip,
  Dominique and Eliane on the hills east of the Nam Youm, Claudine south of the centre, Isabelle far south.
  Card nudges are left/top offsets at the end of styles.css (top does not disturb the grid). Background: river with NE tributary, Pavie track, RP41,
  two airstrips, Françoise and Junon outlines. Unit symbols (UNITS, FRENCH in decor.js): XX division, III regiment, II battalion; cross infantry,
  dot guns, oval armour, arc parachute; red Viet Minh, blue French.
- Map background (src/ui/terrain.js): contours, woods, river, French perimeter, Viet Minh division arrows. Not to scale.
- Copy action log button above the log.
- Strongpoint history text shows only in the hover popup (not on the map cards).
- Header is one row on desktop. One New game button, which then asks French or Viet Minh.
- Lines between neighbouring strongpoints (src/ui/links.js): blue if both French, red dashed if one is taken. Hidden on narrow screens.
- Trenches and Defences each have their own bar. Cost, attack, HP and type icons sit in the bottom-left corner of card art.
- Battle report at game end (src/ui/report.js): one dated table of strongpoints and unit losses, then one "Why you won /
  lost" section (src/game/review.js) from the game's own record. The invented history was removed from the report
  (2026-12-26); historian.js, history()'s chapters, prose.js, chronicle.js and units.js stories are no longer shown.

## Files
- src/data: cards, strongpoints (rules, buffs, position numbers, stories), flavour (formations and one quote per card copy), doctrines
- src/game: state, turn, combat, retreat, effects, preview, matchup, ai, aiFrench, aiViet, aiGamble, gamble, usage, style, adapt, profile, logger, history, historian
- src/ui: board (map), terrain, decor (background detail), fx, panel (top bar, docked hand, log), actions (list of orders), orders (main effort), follow, arrange, art, tooltip, links, view, report, record, gamblebox, spotlight, scars. BoardScene.js is unused.
- src/art: painted art, `<card id>.jpg` (512x320) for every card and `point_<id>.jpg` (512x224) for every strongpoint.

## Balance (2026-12-25, after burn, buffs and detachment tuning)

1500 games a matchup, 7 matchups. French win 51.1% with orders, 57.5% without. With orders the matchups run 48.1-54.1%
(French detachments: none 54.1, gunners 51.5, colonial 50.5, air 49.4). Turns from 6 on where the French do nothing: 3.1%.
- Burn alone (+1 each, card replaced) took the French from 49% to 72%: Ammo is their limit. Hence the air drop of 1 and no replacement.
- Detachment numbers: 105mm Battery 6 HP, Quad .50s free, B-26 3 Ammo, C-119 1 Ammo, Zigzag 1, Bangalore 1.
- Buffed: Wire and Mines, Triage, Salvage Party, Strafe, Artillery Barrage (free since 2026-12-26, 3 damage), Leaflet Drop (1 supply, 2 cards, 2 Ammo).
- Still measuring weak for the computer: Wire and Mines (about -7), 155mm Counter-Battery (about -7). Wire was fine when free,
  but free works cards put the French far ahead. Not cut; the owner's call.
- The computer only. `--styles` has not been re-run since these changes.

### Other options, not done
- Second use of a card: a different effect by card type (troops +1 HP, guns 1 damage, works +1 Defence); spend a card to
  pay for or raise an order; keep the card face down as a bluff; let only some cards have a second use; burn two for one.
- Weak cards: merge Wire with Salvage; give Wire mines that hurt the next assault; make Counter-Battery destroy guns outright;
  drop one copy instead of the whole card; draft the deck so weak cards are a choice.
- Detachments: each side picks after seeing the other; a fixed handicap (extra Ammo) for the weaker one; swap single cards
  rather than tune numbers; rotate detachments between games.
- Dead endgames: French choose to withdraw and score the days held; the game ends once the result is settled; a one-off
  last reinforcement drop; points for Viet losses so a lost game still has a goal; outer points worth less Ammo, inner more.

## Balance after second abilities, burn for trenches and draw on fall (2026-12-25 23:38)
Added to the game. French win % with Orders, 1500 games x 7: 53.9 (was 51.1); 51.4 to 57.0 by matchup.
- Without the draw on a fall: about 49. Second abilities are close to neutral overall (53.5 without them).
- Free second abilities would be 69, so they keep their price.
- The computer rarely or never picks some second abilities (counterbty, strafe, dummy, phantom, feint, feign, flare, wave);
  assembly, searchlight and galard are picked most. The computer's judgement is rough; check in play.
- For the French the computer's burn for trenches is worth about -4 (it would do better burning for Ammo); small sample.

## Correction to the two sections below
The test code had the Viet Minh "dig" second use and burn-to-fortify push their own saps backwards. That inflated the
French figures for two abilities (22:39) and burn to fortify (23:22). Use the figures above.

## Explored, not adopted (2026-12-25 22:39)
Measured in a throwaway copy; none of it is in the game. French win % with Orders, today's rules 51.1.
- Two abilities per card (second use by type: troops +1 Defence or dig 1 sap, guns 1 damage, others heal 2): free 62.4; free once a turn 61.3; costs 1 once a turn 48.8 (French rarely use it).
- Cards as payment (discard 1 = 1 Ammo/supply): 81.2; paid cards not replaced 65.7; also capped at 1 a turn, replacing Burn, 54.7; cards as the only price 37.0.
- Wire: merged with Salvage 54.0; mines (1 damage) 52.6; mines (2) 53.9; merge and mines 56.6. Counter-Battery destroys guns 50.7 (no real change).
- Mines (2) with second use at cost 1 once a turn: 51.2.
- Detachments, all 16 pairs: 45.5 to 51.7 among the 9 detachment pairs. Picking second changes nothing (air v assault either way). +2 starting Ammo for the weaker is too much (about +9 French).
- Endgames: a last drop on turn 7 or 8 adds 8 to 12 French and barely changes dead turns. Few games are decided early (about 16% at turn 6, 20% at turn 10, coarse measure). French withdrawal with days scored was not built.
- The computer's judgement of the new options is new and untuned, so treat these as a guide.

## Explored, not adopted (2026-12-25 23:22)
French win % with Orders, today's rules 51.1. Throwaway copy, computer against computer.
- Moves on weak cards (Salvage: Dig in, Wire: Hold to the wire, Counter-Battery and Artillery Barrage: Massed barrage, Night Dig: rush). Moved off the buttons 51.4 (52.6 if the card is the whole price), but the computer then almost never used them. Card as an extra, free way 50.1; mostly Salvage was used (Dig in 1.1 to 3.5 a game).
- Burn a card for +1 Defences or trench (French) or +1 sap (Viet), sharing the once-a-turn burn: 52.6; burnt card replaced 59.9.
- Relief when a strongpoint falls: 1 card 54.7; 1 card and 1 Ammo 64.7; 2 and 2 73.1.
- Map: the plan is 2916 x 4703 at 100% with strongpoints in the middle 45% of the width. A wider spread (CSS mock-up) helps only a little. Untried: turning the map so north is left.

## Applied 2027-01-01 10:46: feints cost something (option A, "Sap under cover")
- A 0 Assault card costs 1 supply. No fight; the position loses 1 Works. A French Reserve card on the front catches the sappers: 2 damage, no Works lost.
- Tuning needed to hold balance: defenders no longer fire on feints; Viet Minh supply 4 -> 3 + turn; track starts 2 to the French side (was 1).
- Computer: Viet Minh budgets feints; French put a 1 card on a marked front with Works when Ammo allows (catches sappers).
- At 60% play: French 51.9%, Viet Minh 49.5% (2000 games). Highest Viet Minh habit: feint every other front 54%; never feint 50%.

### Feint ideas kept for later (owner likes B and C; not built)
- B "Keep them standing to": feint costs 1; that garrison cannot dig or march next turn; wasted if the position was quiet anyway. French counter: a Reserve card relieves the garrison; that Ammo is not there for real assaults.
- C "Draw the fire": feint costs 1; if the French answer it, real assaults get +1 this turn; if ignored, French gain 1 Ammo. French counter: leave it unanswered; if the assault was real it hits with no Reserve.
- Add-on (left out for now): a beaten assault costs the Viet Minh 1 supply next turn; a Reserve card winning by 2+ restores 1 Works.

## Applied 2027-01-01 11:37: tactic gaps
- Dig adds 1 Works (was 2). Sapper companies dig 2 steps a turn (was 1).
- French units brought in by cards (reinforcements) do not move the track when destroyed (RULES.reinfNoScore).
- Reserve cards: 2 a turn, also after the inner line opens. Feints: 1 a turn.
- Retune: French start with 7 Ammo (was 6), track starts 1 to the French side (was 2).
- At 60% play: French 52.1%, Viet Minh 49.8%. "F never plays tactic cards" 57% (over 55%).
- Each French tactic card never played (cashed), 1200 games, French win; baseline 51.3: Dummy garrison 60.4, Counter-attack plan 55.4, Minefield 54.3,
  Napalm on call 53.6, Deep dugouts 53, Hold 50.4, Barbed wire 49.7, Feigned withdrawal 46.3, Bigeard 41.3.
- Claudine: options of 11:26 not chosen; iterate more.

## Applied 2027-01-01 13:49
- Out of the deck: Dummy garrison, Counter-attack plan, Napalm on call, Deep dugouts (French deck 27 -> 22). Minefield does 3.
- New Viet Minh card Tunnel mine (2 supply): Works -3 at a sapped position; a French dig there clears the sap.
- Retune: Viet Minh supply 4 + turn (was 3), French start 6 Ammo (was 7). At 60% play: French 51.7, Viet Minh 49.2.
- Claudine study (track unable to end the game): Claudine 5 / HQ fallen by turn 12: 9/2%, 14: 33/13, 16: 66/40, 18: 87/72; median 15 / 17.
  More turns with the track rules as they are: Viet Minh 93% at 16. "Viet Minh win only by taking Claudine": V 43% at 16 turns, 57% at 17.
- Proposed, not built: Reserve card rewards and costs; Viet Minh staging points and French reinforcement hubs.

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

## Applied 2027-01-01 14:11: staging camps, Reserve rewards, Claudine-only victory
- Victory: the Viet Minh win only by taking both Claudine positions. If Claudine holds after turn 16, the French win
  (RULES.claudineOnly; TURNS 16). The old track is still counted in the code but decides nothing.
- Staging (RULES.staging): new Viet Minh units (cards and hill recruits) wait one turn in a camp, then move to their
  front at the start of their next turn. Camps (rules.js CAMPS): North (Gabrielle, Anne-Marie, Beatrice), East
  (Eliane; was also Dominique until 16:17), South (Huguette, Claudine, Isabelle); forward camps appear when Anne-Marie or Gabrielle
  (Huguette) and Beatrice (Dominique) fall. Napalm, B-26 and 105mm can hit a camp ('camp:north' as the target).
- French unit cards arrive only at Claudine or Huguette (paratroops also Isabelle) and may march the same turn.
- Reserve: if an assault meets a Reserve card and the defence holds, attackers take 1 more. If an attack wins where there
  is no Reserve, defenders take 1 more (not Isabelle). An attack winning by 3+ does 1 more (stacks).
- Numbers: supply 6 + turn, at most 17; Claudine Works 3.
- French computer: new units stay at the hubs (aiNoForward), weak garrisons pull back early (aiGiveUp 0, aiGiveHp 99),
  emptied Works are no longer refilled first (fillFirst false).

Balance (60% player against Regular, 2000 battles): French 49.0%, Viet Minh 52.2%. Habits over 55%: French never digging
56.9%; Viet Minh artillery before units 55.7%. Before retuning, the three changes together left the Viet Minh at 39%.
Code: engine.js (campFor, staged, camp targets), ui/camps.js (camp cards on the map).

## Applied 2027-01-01 14:55: digging tweak
- 2027-01-01 14:55: digging keeps its fire except one unit's (RULES.digFireLoss 1); Sapper company digs 3 (sapperDig);
  a dig at Works 0 restores 3 (digRestore). 2000 battles: French 52.1%, Viet Minh 49.9%; never digging 51.8%.

## Applied 2027-01-01 15:17: two French computer defences
- 2027-01-01 15:17: two French computer defences, drawn 50/50 each battle (RULES.aiStancesF / STANCES_F, ai.js stanceF), told in the log.
  Hold: the pre-14:11 habits (units march forward, hopeless-only fall back, emptied Works first) plus a wide drop zone:
  +2 Ammo on even turns while 5 of the 6 outer positions are French (high risk, high reward). Delay: the 14:11 habits.
  Viet Minh 60% player, 2000 battles: against hold 51.1%, mixed 52.4%; hold without the drop zone was about 67%.
  balance.mjs: simulated French player always delays; --side V|F runs one side; --set takes a.b.c.

## Applied 2027-01-01 15:35: camps movable, new lines
- 2027-01-01 15:35: Move strongpoints also moves the staging camps (saved as 'camp:id' in layout.json, counted from
  Claudine 1; all camps show while moving). South camp no longer feeds Claudine; no camp does, so a front no camp leads to
  is reached only by marching. Lines have no arrows: tracks between strongpoints, zigzag trenches inside one.
  800 battles: French 49.8%, Viet Minh 52.6%. Hold defence kept as is (with the wide drop zone).

## Applied 2027-01-01 15:41: Hold retuned, camp positions
- 2027-01-01 15:41: Hold defence made high risk, high reward: +3 Ammo every drop while all 6 outer positions are French,
  -1 every drop once one falls (STANCES_F.hold drop/dropEvery/dropHeld/lost). 2000 battles: Viet Minh 81% against Hold,
  49% against Delay, 67% against the 50/50 mix (above the 50-55% target, because Hold is meant to lose more).
- 2027-01-01 15:43: owner placed the South, East, West and Ridge camps; now the defaults (layout.json, arrange.js HOME).

## Applied 2027-01-01 15:46-15:48: camps greyed until open, tuning logs
- 2027-01-01 15:46: forward camps are on the map from the start, greyed out, and stay open once opened (s.campsOpen,
  set in engine fall()). French 51%, Viet Minh 67% against the defence mix.
- 2027-01-01 15:48: tuning logs. Each turn each computer writes a plan note (personality, threats, cards, arrivals, moves,
  digs, Ammo or supply); the French also note every fall back and every stand, and when the outer line breaks.
  `node tools/balance.mjs --ai` reports win rate and behaviour per defence, spending style and temperament.
  600 battles: French win 18.6% holding, 47.5% delaying; careful 38%, stubborn 29%; digger 35%, reserves 33%.

## Applied 2027-01-01 15:53: camp lines
- 2027-01-01 15:53: dashed red supply tracks run from each open camp to the front it feeds (links.js, camps.js map.campLines).

## Applied 2027-01-01 16:00-16:04
- 2027-01-01 16:00: the French computer sends nothing back into a position it gave up that turn (nearest Claudine falls
  back first). Defences are drawn 1 hold : 4 delay (owner: holding is meant to lose more).
- 2027-01-01 16:04: the map says a minefield blocks your own marches, and where mountain guns can hit; the Siege box
  says whether the guns are ready, fired or destroyed.

Review 16:00 (300 battles a habit): baselines French 53, Viet Minh 58.3 (defence mix). Over baseline for French only
never digging (58.3) and never Counter-battery (55.7). Several Viet Minh habit switches give exactly the baseline
(artillery first, both Barrage aims, build up one/three fronts, drive for Claudine): they no longer do anything and need
rewriting before they can be judged. Open question to the owner: cut-off rework.

## Applied 2027-01-01 16:43-16:46: both roads from staging, Viet Minh strategies, briefing, battle animation
- East staging can attack Eliane 1 or Eliane 2; Ridge forward staging can attack Dominique 1 or 2 (once open). `CAMPS[c].attacks`, `E.direct`. A position fed straight from open staging cannot be cut off. Front opening rules are unchanged.
- Viet Minh computer strategies (`aiStancesV` in rules.js, one drawn per battle, hidden from the French player): flex, squeeze, strangle, feint, rush, sap, stretch, massed. Force one with `node tools/balance.mjs --strategy <name>`.
- Balance (70% player vs Regular, 2000 games a side): French player wins 54.9%, Viet Minh player wins 58.5%. With cut-offs allowed on staging-fed positions: 59.5% and 51.5%. Owner 2027-01-01 17:15: keep the current rule; Counter-battery changes on hold. By strategy, French player wins: flex 53.5, rush 60.8, feint 51.9, sap 55.9, squeeze 48.7, stretch 60.5, strangle 52.5, massed 62.8.
- Counter-battery with no heavy weapons companies on the map: still playable; Siege counts 1 lower this turn and next and mountain guns are destroyed. At Siege 0-1 with no guns it does nothing.
- `src/ui/briefing.js`: shown before turn 1, after the tutorial or instead of it.
- Fight animation: one damage tag per card, shorter part names, a verdict stamp, bigger clash; FIGHT_MS 8500, STEP_MS 2500.

## Applied 2027-01-01 17:18: East staging waits for Béatrice; second speed pass
- East staging has `opens: ['beatrice']`, like Ridge. Before that no staging area feeds Éliane: units march in. Balance (2000 a side): French player 54.9%, Viet Minh player 57.5%.
- `hills.js` beneath(): every card is measured before any is written (it laid the map out once per card). `camps.js` stand(): same.
- `panel.js`: the action log is built only while open; an unchanged hand card is kept. `offer.js`: the drop window is rewritten only when it changes.
- Headless timing, mid-game: selecting a card 33 ms -> 6 ms, refresh 8 ms -> 6 ms, contour pieces about 1.2 s -> 0.46 s of idle-time work.
- Still slow: opening the map (hills, ground picture) and showModal on the supply drop. Not measured on a real graphics card.

## Applied 2027-01-01 17:48: staging hover card
- Hovering a staging area shows the large card (tooltip.js showPoint takes .camp too; camps.js details()): units waiting, where it leads, direct assaults, opening condition. Below 760px it is a plain tooltip.

## To do
See the list in CLAUDE.md.

## Card art
Made with ComfyUI on the PC (Z-Image Turbo, 8 steps, cfg 1), cream border cropped, saved at 512x320.
Pass of 2027-01-01 21:52: new minefield, shootdrop, thai, dumps and howitzer pictures; cream borders trimmed (21). Still stand-ins, not in the decks: flaktrap (=aa), probe (=dac), fakesap (=zigzag). Isometric view work is on hold.
Style: flat gouache Art Deco war poster, sunburst sky, ochre/sienna/olive/teal/cream, no border or text.

## Detachments

Chosen in the New game menu, one a side or none. Each swaps cards so the deck stays the same size (src/data/cards.js, DETACHMENTS).

- French: Gunners (105mm, Quad .50s, Spotters), Colonial infantry (Moroccan Tirailleurs, 5th Vietnamese Paratroops, Tirailleurs),
  Air support (B-26 Invader, Flying Boxcars, Strafe).
- Viet Minh: Heavy weapons (Mountain Gun, Mortar, Sniper), Assault regiments (Shock Pioneers, Political Commissar, Bo Doi),
  Siege engineers (Zigzag Saps, Bangalore Torpedoes, Sapper Tunnelers).

Contour lines (src/ui/relief.js): all hills feed one height field, so lines merge and never cross. Strongpoint hills are fixed positions in hills.js.

## Wounded units and capture reports

- A wounded Viet Minh assault unit's attack falls with its lost health (never below 1): `strike()` in combat.js. It does not change French fire or Viet Minh defenders.
- A strongpoint changes hands a turn after its last defender dies, so reports and stories read how it emptied (`fate()` in history.js): fought (garrison destroyed), withdrew, unheld or scorched.

## Map speed

- The map node is kept between turns: terrain is drawn once and only changed strongpoints are redrawn (board.js).
- Background symbols are stamped with SVG `<use>`; contour recalculation waits for idle time.
- Drag scrolling is batched to one update per frame.
- logger.js sends only new log lines (/log-append); restart start.bat after updating server.py.
- Fonts: run `python get_fonts.py` once to keep them in src/fonts for offline play.

- Zooming stretches the drawn map (CSS transform) while the wheel or slider moves, then lays it out once (view.js). Do not resize on each wheel event.
- Contour lines are cached and stretched; they are recalculated only when strongpoints move noticeably (hills.js).
- Animate only transform and opacity (rain, warning glow). Zoom detail layers use display:none when not shown.

## Aircraft and artillery

- `RANGED` in cards.js (Counter-Battery, Napalm, Strafe, Barrage, Katyusha, Mortar Salvo, Howitzer, Mountain Gun) can be played on any strongpoint.
- Since 2026-12-26 11:01 Viet Minh artillery (`SHELLING` in cards.js: Barrage, Katyusha, Mortar Salvo, Howitzer, Mountain
  Gun, their second abilities and the Viet massed barrage) needs a contested strongpoint: French units and Viet Minh
  infantry together. Guns already placed keep firing. Switch: `RULES.shellContested`. 800 games a matchup, yomi on: French
  win 54.9% before, 59.0% after. Artillery Barrage then made free (11:07): 57.9%.
- Viet Minh guns on a position not yet open do 1 damage, dig no saps and do not pin French units there.
- To keep balance: Counter-Battery costs 1 (3 copies); the Gunners detachment keeps Wire and drops a third Volunteers instead.
- The report has a chapter per contested strongpoint on the units that served there: invented stories in src/data/units.js, tracked through `state.served` (`serve()` in state.js).

## Second abilities: fairness check and stronger Viet Minh (2026-12-26)
- `node tools/balance.mjs --seconds --games 1500 --variant y:yomi=1` plays each card both ways on the same deals:
  "second gains" = win % when the second ability is always preferred, minus when it is never used. Detachment cards
  are tested in their detachment's deck.
- The computer was biased towards printed text (printed cards get strongpoint bonuses, second abilities hardly any).
  Fixed: +2 for a second ability at a planned target (ai.js), and `LEAN` in second.js for Salvage, Porters, Human Wave,
  Division 308. After the fix no tested card's second ability is ignored while winning much more than about 4 points.
- Viet Minh second abilities strengthened (data/seconds.js). French win 54.4% overall (matchups 50-57).
  With the old abilities and the fairer computer it was 58.0%, so the stronger ones are worth about 3.6 to the Viet Minh.
- Bo Doi's second ability is still much weaker than playing the unit (-13); that is expected for the core infantry.

## Moving strongpoints by hand (2026-12-26)
- Map bar: "Move strongpoints" (src/ui/arrange.js). Drag a strongpoint; open ground still pans.
- Offsets from the stylesheet positions, in map units, are saved to `src/data/layout.json` (server.py `POST /layout`,
  restart start.bat once after this change) and in the browser. The newer of the two is used.
- The ground is 1.35 times bigger than before with cards unchanged (`--k` in styles.css, `GROUND` in arrange.js).
- The ground follows the strongpoints (src/ui/follow.js): river, roads, perimeter and airstrip bend, unit symbols,
  arrows and labels move with them, and each hill moves with its own strongpoint (`OWNERS` in hills.js).
  It is all worked out from layout.json, so later drags need no redraw by hand. It redraws when the drag ends.
  A new hill in relief.js needs an entry in `OWNERS`.
- "Starting positions" (two clicks) goes back to `HOME` in arrange.js, the owner's placing of 2026-12-26 09:55.
- The owner has placed all eight.

## Zoom and map edges (2026-12-26 09:42)
- 100% is now what used to read 50% (card scale .325, compact strongpoints). Range 60% to 360%. `BASE` in view.js;
  the saved zoom key is now `map-view`, so everyone starts at the new 100%. Map units (`--k`) are still measured from .65.
- The window scrolls 44% of the map's width of open country past every side (`.ground --buffer`, was a fixed 280px + 360px x scale).
  Contours are worked out to 55% past the map (relief.js FROM/TO).

## Max zoom 150% and roomier ground (2026-12-26 09:47)
- Zoom is 60% to 150%. Compact strongpoints only below 100%; from 100% they are full cards at `--card * 1.7`
  (styles.css). Ground detail layers: near from 120%, close from 140%.
- follow.js `spread` draws what lies outside the French perimeter up to 24% further out, and `part` eases apart
  symbols and labels that sit on each other or under a strongpoint. Summits and movement arrows are not spread.
- Named French positions drawn as dashed outlines: Françoise, Junon, Épervier (west bank below the airstrip, formerly
  Dominique 4) and Lily (between Huguette and Claudine, formed early April). terrain.js `strongline` and notes in decor.js.

## Hover card (2026-12-26 09:55)
- Over a strongpoint on the map, `#tip.centre` shows a large copy of its card mid-screen with the details beside it
  (tooltip.js `showPoint`), after 300 ms. It slides aside if it would cover the strongpoint under the pointer, and
  stays away while the pointer is on a button. Hand cards and header tips are as before.
- The game always opens at 100%; the zoom is no longer remembered.

- French unit symbols, guns, stores, HQ, aid post and the named positions (outline and name) are drawn a quarter of the
  way towards their nearest strongpoint (`PULL` in follow.js). The perimeter line is not moved.

## Contours, action list, main effort window (2026-12-26 10:02-10:07)
- Each strongpoint card shows the contour lines of the ground under it (hills.js `beneath`, `--contours`).
- Orders at the strongpoints are no longer on the cards: they are listed down the right side (src/ui/actions.js), written
  per strongpoint by board.js (`node.acts`). With a hand card picked, the list starts with "Use <card> as...": the
  marked choice is what a click on a strongpoint does.
- Main effort and order are chosen in a window on the left (orders.js `ordersWindow`). It opens while a choice is
  pending, closes once the order is chosen, and reopens from the header button (Choose / Change).
- End turn and Undo are by themselves at the bottom right (`#turnbar`). Turn, Ammo and the night drop sit together at
  the left of the header.
- Isabelle's wire and nearby details move with her card as one piece (follow.js `isabelle`); her garrison symbols, gun
  pits and ammunition are inside the wire.
- Playback speed (0.5x to 4x) is picked beside Auto-skip or in the replay pop-up; it paces the steps and the animations.
- When a turn's playback ends or is skipped, a pop-up (src/ui/results.js) gives the main effort result and every gamble
  of the turn, both sides, with what came of it.
- Click a strongpoint to select it: only then are its actions listed on the right (× or Esc closes). The header has just a
  main effort button; the record of orders is inside the main effort window.

## French fire fixes and the reminder box (2026-12-26 10:33)

- The point of damage the Foreign Legion shrugs off is now used up. It no longer spills onto the next unit.
- In a French counter-attack contest, only surviving Viet Minh shoot back.
- When approach trenches (or smoke, fog) cancel all French fire, the log says "No French fire" and why.
- Sap cover stays at 3 and 5. Tested with 1200 games a matchup, yomi on: French win 54.9% as is, 58.5% with cover 2 and 4,
  58.6% with at least 1 French fire always (`RULES.coverFloor: 1`, kept at 0). Both softenings move away from even.
- Right side: "Not used this turn" lists dig in, extend saps, counter-attack and the turn's gamble with strongpoint chips
  (src/ui/actions.js `unused`). It shows when no strongpoint or card is selected; × hides it until the next turn.

## Test harness: player profiles (2026-12-26)
- `tools/balance.mjs`: Orders are now on by default (`--variant open:yomi=0` turns them off), and the enemy studies each
  French profile for 8 games first, as in the real game (`--no-study`).
- `--profiles [names]` win % and habits of each kind of player (add `--variant` to see what a rule change does to each);
  `--cross` French profile x Viet Minh profile grid; `--profile "name:cards=2,skill=0.6"` defines one; `--check` self-test.
- Imperfect players: `skill-50/60/70/90` take the computer's best card play and order that share of the time, another
  sensible one otherwise, and take the same share of chances to march, burn, gamble, dig and use second abilities.
  "Best" is the computer's choice, not perfect play (holds-the-centre beats it by about 8 points).
- The user does not want the game balanced against optimal play: judge balance on a 50-70% French player against the
  standard Viet Minh. No target win rate chosen yet.
- Baseline (current rules, about 1,400 games each): French standard 59%, skill-70 40%, skill-60 35%, skill-50 30%.
- `like-you` (2 cards a turn, no marches or second abilities) wins only 4% against the user's 2 of 5 (rules changed
  between those games), so it is not calibrated yet: it copies how much the user does, not how well they choose.
- Old bug fixed: burning a card counted against a profile's cards-per-turn limit.

## Computer strength: Regular and Veteran (2026-12-26)
- User's target: a player right about 60% of the time should win 50-55% against the regular computer.
- `src/game/level.js`: each level gives the share of chances the computer takes (best card and order; march, burn,
  gamble, dig, second ability). Regular (default, New game menu): Viet Minh 0.74, French 0.34. Veteran: 1 and 1.
- Measured (5,600 games a row): skill-60 wins 53% as French and 54% as Viet Minh against Regular. As French: skill-70
  59%, skill-50 46%, full strength 75%. Veteran plays as before (skill-60 French 34%).
- Done with computer strength, not rules, because French buffs would also have strengthened the French computer against
  a Viet Minh player. No card or rule changed.
- `tools/balance.mjs`: --profiles and --cross face Regular unless `--level veteran`; rule comparisons stay at Veteran.
  `--variant try:cpuV=0.8,cpuF=0.4` tries other figures. Retune after any rule change.

## Sally Sortie's second ability (2026-12-26)
- Was Trench raid (saps back 2), only the back half of the printed card. Now Fighting withdrawal: this turn French units
  there march out free with no HP loss, even if they just arrived or moved. Needs a held neighbour with room.
- --seconds, 3,000 games a matchup: always preferring it costs 1.0 win points (Trench raid cost 3.2).

## Decoy popups (2026-12-26)
- A log entry from a face-down card carries `fooled` (side) and `decoy` (card id, or `trap` for Trip-Flares).
- `ui/results.js`: your own move shows "A decoy!" at once; decoys sprung while the turn plays out appear in the turn results, including "Your decoy worked". `TRICKS` holds the explanations: add a line for any new decoy card.

## French rework (2026-12-26)
Asked for: split strongpoints on a bigger map, neighbours join counter-attacks, dummy positions and fake withdrawals,
free retreats and resting heals, draw-and-choose, a longer game with less damage and slower saps, victory points,
outer and inner bonuses, strategy tags with pair bonuses, air as the backbone, a flak track, French guns on fire
orders, unit action cards, computer fall-back, and a check that the harness plays with only what a person can see.

- Positions (src/data/strongpoints.js, POINTS): 15. Main positions keep the old ids (huguette = Huguette 6,
  dominique = Dominique 2, eliane = Éliane 2, claudine = the command post); new ones are huguette1, dominique1,
  dominique3, eliane1, eliane4, claudine5, isabelle5. `group` names the strongpoint for art, perk and story.
  The next position of the same strongpoint opens at once (state.js gate); a new strongpoint waits a turn.
  Viet Minh units may also be placed on ground they hold. Map: a 12-column grid in styles.css; layout key reset.
- Victory (score.js): all of Claudine falls = Viet Minh win at once. Otherwise at turn 14: Viet Minh 2 per outer and
  3 per inner position held, 1 per French unit destroyed; French 1 per turn per drop zone held (Gabrielle, Anne-Marie,
  Béatrice), 1 per 3 Viet Minh units destroyed. Ties to the French. Decoys do not count.
- Pace: RULES.turns 14, hurtF 0.75 (French units take a quarter less; every blow at least 1), sapExtra 1.
- Survival: a French march back to a held position nearer Claudine (behind) is free with no HP loss; units with no
  enemy present heal 1, Claudine hospital 2 more, drop-zone garrisons heal 1 even under attack (zoneHeal).
- Help from next door: covering fire (up to +2) from neighbouring positions with a gun or 2 fighting units; relief
  attack (1 Ammo, once a turn per position) strikes the attackers and the survivors join the garrison.
- Bluffs: feigned withdrawal (1 Ammo, 2 infantry, attackers take 2 first); real withdrawals set the same visible
  `pullout` flag. Decoy garrison (1 Ammo) puts a face-down Hollow Bunker in an empty open position.
- Draw and choose: see 3 keep 2 (4 with Anne-Marie); the hand top-up counts the 2 kept. Computer picks in ai.js.
- Strategies (cards.js STRATEGIES): Forward defence, Inner keep, Defence in depth, Point defence. The second card of one
  strategy in a turn gives its bonus (effects.js strategyBonus). Face-down cards carry none.
- Air and flak: more air cards (Airlift 3, Napalm 2 at cost 2, Strafe 3, B-26 2 at cost 2 and C-119 2 in the base
  deck), Flak Suppression card. Flak rises 1 a turn from turn 3 to 6 (+2 for a 37mm Flak unit): strikes −1 at 2,
  −2 and drops −1 at 4. Counter-Battery 2 damage (3 with Isabelle).
- Guns (guns.js): Mortars and 105mm fire only on orders, 1 Ammo (free from Dominique), once a turn, own position or
  next door; the 105 picks its target. Removed the automatic end-of-turn fire.
- Unit action cards: Bayonet Charge, Paratroop Reserve, Tank Sortie, Legion Stands Fast, Demolition Charges
  (NEEDS in cards.js). Art for these and Flak Suppression made with Hugging Face Z-Image Turbo, same style.
- Computer French: picks a strategy each battle (state.style.F: outer, inner, depth, points), falls back out of
  doomed or unwanted fights, fires its guns, feigns, decoys, sends relief. Fair play fixes: it no longer reads the
  attack or HP of face-down units (counter-battery choice, overrun, counter-attack odds).
- Harness: profiles outer-60, inner-60, depth-60, points-60; columns for points, retreats, reliefs, fire orders,
  feints, strategy bonuses; a check that the computer falls back. Victory variants (`win=`) no longer apply.

Results (400 games x 7 matchups, against Regular): skill-60 French 52.9%, skill-70 62, skill-50 45; strategies
outer 52.4, inner 54.7, depth 55.8, points 54.8. Almost every game is decided on points (Claudine falls under 5%).
French lose about 11 units a game over 14 turns (was about 13 in 10). like-you (2 cards, no marches) 0.1%.
Viet Minh as a player (skill-60) 67%. Tuning used: zoneHeal 1, vpVietUnits 3, outer strategy = drop zones only.

## Viet Minh proposals (2026-12-26, for the owner's review; none built)
1. General offensive: once a game, announced a turn ahead, every assault +2 and units may march twice (the three waves: 13 March, 30 March, 1 May).
2. Rolling up a strongpoint: units that take a position may assault the next position of the same strongpoint that turn.
3. Trench net: a full sap track at one position starts the next position of the same strongpoint at 1.
4. Exhausted victors: units that just took a position fight at half strength next turn unless fresh units join them (a window for French counter-attacks).
5. Viet Minh counter-attacks: retaken positions can be stormed back at once with +1, free.
6. Flak as a choice: the Viet Minh spend supply to raise flak instead of it rising by itself.
7. Choking the airstrip: +1 point a turn while they hold Huguette 6; drops −1.
8. Manpower pool: destroyed Viet Minh infantry come back as cheap Regional Infantry a few turns later; the French score for kills stays.
9. Late monsoon: from turn 9 the monsoon is more likely (it came in late April).
10. The mine at Éliane 2: Underground Mine does double there (the 6 May crater).
11. Viet Minh bluffs to match: a false withdrawal of their own, and dummy saps that show progress that is not there.
12. Computer Viet Minh: mass on one strongpoint at a time and push toward Claudine once inside; use captured inner positions as staging.

## Viet Minh rework and unit action "Or" options (2026-12-27)
Owner: stronger "Or" options for the unit action cards; build the Viet Minh theme rules, with the rush and artillery tools toned down (Viet Minh were already ahead).

- "Or" options: Bayonet Charge = saps back 2 + 2 damage; Paratroop Reserve = Call up the reserve (strongest unit at another Claudine position marches here free, new kind `callup` in second.js); Tank Sortie = 2 damage + 1 Defence; Legion Stands Fast = +2 Defences and 1 trench repaired; Demolition Charges = saps back 2 + 1 damage to every Viet Minh unit.
- Massed infantry: Bo Doi 8 copies, Regional Infantry 12; Viet Minh room 4 a position (RULES.roomV), 5 with Assembly; no bunching under a Rush order.
- No healing: Political Commissars (cost 1) now give full attack despite wounds this turn (p.fearless, combat.js sapBonus). Healing "Or" options replaced with digging or wrecking.
- No redeployment: Viet Minh march only forward (retreat.js reach: behind or nearer Claudine) and never out of a position with French defenders. Feint Attack at Dawn replaced by Dummy Assault Column.
- Guns track (state.guns, effects.js raiseGuns): +1 on turn 4 and every 3 turns, +1 per Cycle Porters. 2: shells +1 (combat.js gunBonus); 3: shelling reaches French positions next to Viet Minh ground (effects.js inRange); 4: free Artillery Barrage each turn; 5: Counter-Battery halved. Barrage is now 2 damage base.
- Flak by choice: no automatic rise (RULES.flakFrom 99). Flak Emplacement, Flak Trap (p.flaktrap), Shoot Down the Drop (state.dropTrap, effects.js airDrop).
- Decoys and scouting: Dummy Assault Column, Dummy Saps (p.fake; shown to the French; pushSaps clears dummies first; French computer sees them as real), Probing Attack.
- General offensive (offensive.js): once a battle from turn 3, announced a turn ahead, assaults +1. Trench net and harassing fire in turn.js.
- Computer Viet Minh: state.style.V = { how: rush|buildup|artillery, where: wide|deep|grind } (aiViet.js leaning). Harness profiles rush-60, buildup-60, artillery-60, wide-60, deep-60, grind-60.
- Tuning: French kills score 1 per 2 Viet Minh units (vpVietUnits 2), guns from turn 4 every 3 turns, Regional Infantry stays at 1 supply, Regular French computer 0.34 to 0.47 (level.js).
- Art: Dummy Assault Column and Flak Emplacement painted with Hugging Face; Flak Trap, Shoot Down the Drop, Dummy Saps and Probing Attack use stand-in copies of aa, airdrop, zigzag and dac art (Hugging Face quota ran out; ComfyUI unreachable) and should be repainted.

Results (400 games x 7, against Regular): French skill-60 52.9%, skill-70 63, skill-50 44.5; outer 56.2, inner 51.3, depth 55.7, points 52.3.
Viet Minh skill-60 55.0%, skill-70 55.5, skill-50 50.5; rush 53.8, buildup 54.0, artillery 54.1, wide 55.0, deep 48.5, grind 56.3.

## Moving positions (2026-12-27)
- The seven new positions could not be dragged: the drag offset was applied only in per-strongpoint left/top rules for the old eight. One rule in styles.css now moves every position (--ax/--ay base shift plus --dx/--dy drag).
- The map grows to hold the farthest drag plus 500 map units each side (arrange.js sets --gl/--gr/--gt/--gb). While moving strongpoints, the hand and pop-up panels are hidden so every card can be grabbed.

## Ground, links and zoom after the new layout (2026-12-27 08:08)
- The user's dragged positions are saved in src/data/layout.json.
- Landmarks drawn from where the positions stand (follow.js landmarks()), not bent from the old plan: the wire round the main position (Huguette, Claudine, Dominique, Éliane) and its outer barbed belt, Isabelle's wire, the main airstrip between Huguette and Dominique down to Claudine, the reserve strip north of Isabelle, and the Nam Youm (east of the airstrip, between Claudine and Éliane, past Isabelle, joining the river beyond the map's edges). Their names follow. The old single-position outlines (.strongline) are hidden.
- Links (links.js): each split strongpoint has a trench-and-wire outline with its name, which turns red as it falls. Lines inside a strongpoint are dotted sand-coloured trenches; lines between strongpoints are march routes; every line has a chevron for the way the attack runs; a line between two lost positions fades. Pointing at a position lights its lines and strongpoint and dims the rest. The legend says all this.
- Adjacency: Éliane 1 now opens from Béatrice or Dominique 1 (was Dominique 2), the nearer position on the map; it no longer crosses the Dominique 1-3 trench. Balance after (400 games): French skill-60 52.4%, 70 64.0, 50 44.4; Viet Minh skill-60 53.8, 70 54.9, 50 50.8. --check passes.
- Zoom: the old 60% view is now 100% (view.js BASE 19.5, range 67% to 250%, buttons step 20%). Compact cards, near and close detail switch at the same true sizes as before (FULL 32.5, NEAR 39, CLOSE 45.5), so 100% shows compact cards and full cards start at 167%.

## Zoom 67% to 130% (2026-12-27 08:31)
- view.js: MAX 25.35 (130%). Compact strongpoints only below 80% (FULL 15.6); ground detail at 105% (NEAR) and 120% (CLOSE).
- Full cards were too small at these sizes (zoom 1.7 x card, about .33 at 100%), so they now have a floor like the compact cards: --full is max(.45, card x 2.6) and the lane is 323px x --full wide. At 80-100% neighbouring cards in the Dominique/Éliane cluster nearly touch; spread them with Move strongpoints if needed.

## Free actions in the popup and a rules rewrite (2026-12-27 08:41)
- "Not used this turn" (actions.js unused()) now opens with a "Free this turn" block: free fall-backs and marches (chips for the positions that have one, using moveOptions and moveCost), burn a card for trenches, free gun fire from Dominique, the General offensive, and a note on the Forced march. A "March a unit" row lists positions where a march costs something. The gun row says what it costs.
- The Rules box (index.html) is now in sections (The battle, What you can do on your turn, Fighting, Supplies cards and healing, The Viet Minh, Weather). Corrected: French score 1 per 2 (not 3) Viet Minh units destroyed; the opening text about mortars firing automatically (they fire on orders); each strongpoint's perk (Gabrielle +1 Ammo, Anne-Marie +1 card); Gabrielle's +1 in the air drop; Assembly Trenches fit five. Added: turn order, unit limits (3 French, 4 Viet Minh), a free-actions list, paid-action prices, Viet Minh supply 9 plus turn (max 19, not carried over) and 6 cards, weather odds, Combat Engineers, the strategy and unit-action rules.
- Header: "Next draw" counts Anne-Marie's extra card; Viet Minh supply says unspent supply is lost.

## Card text and tooltips brought up to date (2026-12-27 08:51)
- Checked every card's printed text and the unit and card tooltips (matchup.js) against effects.js and combat.js. Text changed only; no rules changed.
- Artillery Barrage does 3 damage (+1 at guns 2), as the code always had; the card said 2 and the 2026-12-27 note "Barrage is now 2 damage base" was never put into code. Balance was measured at 3.
- Card text: mortars and 105mm say free from Dominique; Dummy Tanks give +1 Ammo when they soak an assault; Airlift +1 at Huguette, −1 in monsoon; Counter-Battery 3 with Isabelle, half at guns 5; Napalm, Strafe and B-26 say what flak takes off (Napalm also grounded by the monsoon); howitzer and mountain gun +1 at guns 2; 37mm Flak is "flak +2" (it no longer cuts Airlift on its own); Cycle Porters raise the guns.
- Tooltips (matchup.js conditions): flak worked out from the flak track plus 37mm Flak, not from the unit alone; Gabrielle's +1 and flak 4's −1 on drops; guns +1 to shells; Counter-Battery 3 (was "4"); monsoon grounds all four air cards. Mortar tooltip said it fires each turn: it fires on orders. Commissars show "fights at full attack".
- Béatrice perk: shelling does 1 less (not "1 instead of 2"). Dugouts note monsoon and the airstrip. Viet Minh "march" second abilities say forward. Ammo forecast lost its stale "37mm Flak: Airlift −1" chip. Monsoon weather note lists every grounded aircraft card.

## Steady French Ammo, Barrage 2, numbered positions, map details (2026-12-27 08:59)
- Artillery Barrage now does 2 (+1 at guns 2), as the card says (effects.js).
- Every position of a split strongpoint has a number: Claudine 1 (the command post) and Isabelle 1. review.js checks the command post by id, not by name.
- Default layout: arrange.js HOME holds the user's arrangement (09:14, with Huguette 6 nudged); "Starting positions" returns to it and a fresh browser starts there. layout.json matches.
- French Ammo on a timetable (strongpoints.js, state.js airdropSize): 2 a turn (dropBase 2), +1 on even turns ("transport run", convoyEvery 2), +1 while Gabrielle holds; the outer-line bonus is gone (dropOuter 0). The French can no longer burn cards for Ammo (burnLow 0; burn for trenches still works) and the Night air drop gamble is off (GAMBLE.drop.below -1, canDrop checks it). Regular French computer 0.47 to 0.42 (level.js).
  Tried on the way: +1 base with everything else kept (French 79%); base 3, no burn (70%); base 2, no burn (46%); base 2 plus the run every 3 turns (54/48).
- Main effort orders: each line says "You gain", "Enemy gains" or "Even" before the effect, coloured (orders.js, styles.css).
- Map: Françoise, Lily, Junon and Épervier placed from their neighbours; the French battalions, guns, aid post, stores, Chaffees and headquarters each sit beside their own position (follow.js FRENCH_HOME, in card widths); the river leaves the map and runs on south from where it actually ends; airstrip and reserve-strip names sit beside their strips. Red Viet Minh approach trenches zigzag in toward every position from outside the wire, with a side trench each (follow.js landmarks, .inner-siege).
- Results (400 games against Regular): French skill-60 54.8%, 70 58.1, 50 50.0; Viet Minh skill-60 51.2, 70 56.5, 50 48.6. Strategies (300 games): outer 57.0, inner 52.2, depth 54.2, points 55.8; rush 54.0, buildup 52.1, artillery 51.8, wide 53.7, deep 47.8, grind 55.3. --check passes.

## Main effort: both sides' gains (2026-12-27 10:21)
- The 08:59 labels only said who came out ahead and gave one effect. Each line now reads "Against <order> · <who comes out ahead>. You: <what you get>. Enemy: <what they get> (they pay N)." from yomi.js gains(), which splits every pairing by side. The What beats what table is unchanged.

## Tests only, no rule change (2026-12-27 10:27)
- Decoy garrison: used about 0.2 times a game by the 60% French player. Turning it off (decoyCost 99) moved win rates by under 1 point (French 60%: 54.8 to 53.9; 70%: 58.1 to 58.8), inside the noise. It rarely matters: an empty position is usually taken without an assault, so there is nothing for the decoy to waste.
- Air drop 2, night-drop gamble 60% +2 (30% lost, 10% the Viet Minh get 2), no French burn, no transport run (400 games against Regular):
  with the outer-line bonus kept: French 60% 66.5, French 50% 60.8; Viet Minh 60% 40.9, 50% 37.7.
  without it: French 60% 40.9, 50% 34.7; Viet Minh 60% 66.0, 50% 62.7.
  The live rules plus that softened gamble (transport run kept): French 60% 56.5, 50% 49.6; Viet Minh 60% 50.2, 50% 49.3.

## No decoy garrisons; main-effort stores and access; the user's air-drop setup (2026-12-27 16:22)
- Decoy garrisons removed (retreat.js, ai.js, board.js, actions.js, main.js, rules text; RULES.decoyCost gone).
- Main effort (yomi.js reveal): the side that reads it right gets its order cost back plus readAmmo 1 (French) or readSupply 2 (Viet Minh), and marks the position (p.readV / p.readF). If it falls within two turns, gate() in state.js opens the positions behind at once after a Viet Minh read, or one turn later than usual after a French read. The computer's order choice (value()) counts the read's worth. The order picker and What beats what explain both.
- Air drop as the user asked: 2 a turn (+1 with Gabrielle), no outer-line bonus, night-drop gamble back at 60% +2 Ammo / 30% lost / 10% the Viet Minh get 2, no French burn for Ammo. The transport run is off (convoyEvery 0). A new option, dropAirstrip (+1 while any Huguette position holds), is in the code but off.
- What replaces the outer-line bonus: the main-effort stores. With them, the base setup already balances; adding anything else overshoots (400 or 300 games, 60% player against Regular):
  base setup with stores: French 52.0, Viet Minh 55.2.
  plus the transport run every other turn: French 65.4, Viet Minh 42.1.
  plus +1 while the airstrip holds: French 75.8, Viet Minh 31.8.
- Regular French computer 0.42 to 0.46 (level.js) to bring the Viet Minh player inside 55.
- Final (400 games): French skill-60 52.0, 70 56.1, 50 44.9; Viet Minh skill-60 54.5, 70 55.7, 50 49.9. Strategies (300): outer 54.0, inner 49.3, depth 53.0, points 52.8; rush 55.7, buildup 52.5, artillery 51.7, wide 53.3, deep 49.5, grind 56.6. --check passes.

## Combat rebuild: rules draft and rough simulator (2026-12-27 21:11-22:15)
- Decided: full rebuild to a simpler core. The rules draft lives in a Claude Doc, "Valley of Iron combat rebuild" (https://claude.ai/artifact/AUpi8XhJMA1wN9e5qXd243); it is the source for the rebuild until the code exists.
- Core: one sum per side (units + Works + main-effort order, plus face-down Assault/Reserve cards), loser takes the difference, attackers always take 1 per defending French unit (defensive fire). 8 fronts opening by line (outer, inner, Claudine; Isabelle cut off). Main-effort front announced, strength hidden; 3x3 free orders with unequal stakes. Tug-of-war victory track (start 10 French side, Viet win at 12 their side or by taking Claudine; else whichever side at turn 12). Varied opening at one of the three outposts. No gambles, no stores, Siege level replaces guns and flak.
- tools/rebuild-sim/: a rough simulator of the draft (no cards, simple players) and an order-matrix solver. Current settings: Regional infantry 1/1, Heavy weapons 3/3, Viet supply 12+turn (max 22). Result: both 60%: Viet 47.7%, losses 3.0 Viet per French, 3.7 fights per position lost; skill matters both ways; all three orders used in the best mix (mixed game). Still early: first position falls about turn 2.5.
- Saved for later, with reminders promised: fully hidden units (block style) once face-down cards play; extra Viet Minh edges (free feints, fog hides Assault markers, paid late switch, losing attacks still cut Works) if testing shows the Viet side weaker; "your army is your deck".

- (22:06) Main-effort stakes measured per main effort (tools/rebuild-sim/stakes.mjs: force one pairing on one turn, same seeds, change in final Viet win %). Old values W4/4 B3/2 I3/3 swung 12/8/15 points, too even. New W6/6 B2/2 I3/3 swing 18/8/15; best mix Viet 23/47/30 (wave/bombard/infiltrate), French 30/34/36. W7/6 B2/1 rejected: Bombard swing 3, played 68%.
- (22:06) Opening outpost holds to a median turn 8 (60% French), 9 (90%), 10-11 if reinforced from the start; the early first loss was Isabelle 5's one-unit garrison, so it starts with two.

- (22:16) Order-boost cards (tools/rebuild-sim/boost.mjs: solves the order game for each boost card in play, weighted by how often it is held). With unequal stakes alone the Viet Minh settle on Bombard half the time or more, and stakes cannot reach thirds without making all three equal. Adopted: stakes Human wave 5, Infiltrate 4 (no side effects), Bombard 3 (+Works -1); boost cards +3, played face up, held about half the turns; Viet Minh boosts for Human wave and Infiltrate only (Human wave doctrine, Night infiltration), French for all three (Napalm on call, Deep dugouts, Counter-attack plan). Average mix: Viet 26/38/35, French 32/39/29. Swings 15/12/8.5. Both 60%: Viet 46.6%, losses 3.1:1.

- (22:21) Turn steps simplified: every move (marches, digging, free fall-backs toward Claudine) happens in the Plan step; End is bookkeeping only. The secret mobile reserve became a Mobile reserve card placed with the Reserve cards (a unit from Claudine fights at that front and returns).

## The rebuild is the game (2026-12-27 22:25-23:05)
The owner chose to replace the old rules outright. The old engine (src/game: state, turn, combat, yomi, retreat, gamble, guns,
effects, score, the old AI and learning files) and the old card data are gone; they stay in git history (last commit before:
cda484a). The map, layout, zoom, links, ground and art are kept, and the screen keeps its look.
- Rules: src/data/rules.js (all numbers), src/data/cards.js (19 French and 19 Viet Minh card types, 23 and 30 cards with copies).
- Engine: src/game/engine.js (state, the turn steps, every action, the fight). Turn order: src/game/flow.js. The Viet Minh plan and
  commit first, then the French (who see the markers), then reveal and combat.
- Computer: src/game/ai.js. Orders are half the equilibrium of this turn's 3x3 order game (boosts included) and half regret matching
  on the other side's past orders. Placement is a heuristic with a skill level: how often a choice is the sensible one.
- Screen: src/ui/board.js (positions), actions.js (panel on the right: card, picked position, what is left this turn),
  orders.js (main-effort window), results.js (the reveal after each turn), offer.js, report.js, panel.js (header, hand, log, playback).
- Balance: tools/balance.mjs (real game code, about 200 battles a second). The old harness, war record and learning profile are gone.

Decisions made while building (not in the draft, flagged to the owner):
- Claudine opens once the Viet Minh hold a position joined to it by a line (Huguette 1, Dominique 3 or Éliane 4), not as soon as any
  inner position falls: with the draft's rule Claudine fell in about 1 battle in 3.
- Claudine positions start at Works 4 (the best-built ground). With Works 2, Claudine decided 30% of battles; with 4, about 17%.
- New Viet Minh units arrive at the outer line, Isabelle, or a front where they already hold a position; elsewhere they march in.
- Viet Minh can buy units without a card: Regional infantry 1 supply, Main-force 3 (the draft's "supply spent on new units").
- Thai partisans 1/2. Room: 3 French units a position, 6 Viet Minh units a front. Hands: French 7, Viet Minh 8.
- A Reserve card where no assault comes is spent. The Mobile reserve sends the strongest unit at Claudine.
- Not built yet: the draft's "main effort won by 3 or more opens the position behind early / keeps it shut longer" (fronts open
  line by line now, with no waiting turn to shorten), secret objective cards.

Balance (tools/balance.mjs, 3,000 battles a line, Regular computer French 0.58, Viet Minh 0.52):
| Player against Regular | Wins |
|---|---|
| French at 50 / 60 / 70% | 47.8 / 54.0 / 58.7% |
| Viet Minh at 50 / 60 / 70% | 44.7 / 50.5 / 57.0% |
| Both at 60% | Viet Minh 51.2% |
Endings: about 17% Claudine, 10% the track, 73% after turn 12. Losses about 38 Viet Minh to 15 French; 9 positions lost a battle.
Fixed-plan test (`--fixed`): no fixed order wins (best: Viet Minh always Bombard 46%, French always Stand to 43%). A Viet Minh
main effort fixed on one outpost wins 56-58%, about as well as a 70% player: watch it, it may mean the computer French over-react to
the named main effort. Opening outpost (computer French at 60%): falls at a median of turn 7, by turn 3 in 24%, never in 13%.

## Alternatives tested for the build decisions (2026-12-28 02:31, no rule change)
60% player against Regular, 1,500 battles a line (French win when the French play / Viet Minh win when they play; now 54 / 51):
- Claudine Works 3: 51 / 53, Claudine ends 21-24%. Works 2: 49 / 55, Claudine 26-29%.
- Viet Minh room 5 a front: 67 / 37. Room 4: 88 / 14. Room is the strongest lever in the game.
- Main-force for 2 supply: 33 / 72. No Main-force without a card: 76 / 29. No Regional without a card: 60 / 47.
- French room 4: 54 / 49. Free French marches: 55 / 50 (small effect).

## Free French marches, renames, Claudine options (2026-12-28 02:42)
- French marches are free (RULES.marchF 0); falling back is still shown as a fall-back. Regular computer retuned: French 0.55
  (was 0.58), Viet Minh 0.52. A 60% player now wins 54.5% as the French and 53.7% as the Viet Minh (3,000 battles).
- On screen, a unit's Strength is now "Attack" (it counts in Defence too) and the main effort is the "main assault". In the code
  the names stay str and effort.
- Kept as recommended: the Viet Minh arrival rule; buying Regional (1) and Main-force (3) without a card.
- Reminder owed: the main-assault access reward and secret objective cards (left out for now).
- New setting RULES.claudineOpens: 'gate' (now: Huguette 1, Dominique 3 or Éliane 4 falls) or 'two' (two inner strongpoints
  broken). balance.mjs --set now takes plain words too. With free marches, 2,000 battles a line, French / Viet Minh win:
  gate, Works 4: 54.5 / 53.7, Claudine 16-17% · gate, Works 3: 50.9 / 52.1, Claudine 21-22% · two, Works 3: 57.4 / 44.8,
  Claudine 12-13% · two, Works 3, track start −8: 54.0 / 50.0, Claudine 10-12%. Not changed yet: the owner chooses.

## Logs for debugging, git author (2026-12-28 02:46)
- Game logs still go to src/logs/game-<time>.json and .txt through start.bat (server.py), now grouped by step.
- New in the log: the game's seed, side and computer level (the shuffle and computer use a seeded random, so a logged game can be
  replayed move for move); every Assault and Reserve card at the reveal; refused moves with the reason; any script error with its
  stack; the track and Siege level with each entry's Ammo and supply. Debug notes are skipped in the playback.
- Git: 96 commits were authored "Valley of Iron <dev@localhost>" (the repo's own git config), so GitHub did not count them as the
  owner's. The repo now commits as Christopher Moffett <MoffettC@users.noreply.github.com>, the identity of the owner's own commit.
  Rewriting the older commits needs a force push: owner to decide.
- 2026-12-28 02:52: history rewritten with git filter-branch; all 98 commits are now Christopher Moffett
  <MoffettC@users.noreply.github.com>. Every commit id changed (the ids in these notes before this line are the old ones; the old
  history is kept in the branch backup-before-author-fix). Claude cannot push from here: the owner runs `git push --force origin main`.

## Claudine Works 3 (2026-12-28 02:55)
Owner's choice: Claudine keeps its opening rule (Huguette 1, Dominique 3 or Éliane 4) and starts at Works 3. Regular retuned to
French 0.60, Viet Minh 0.52 (3,000 battles). 60% player: French 51.2%, Viet Minh 51.5%. Profiles 50/60/70%: French 47.1 / 51.2 /
57.9, Viet Minh 46.8 / 51.5 / 58.4. Claudine ends 21-24% of battles. Fixed plans: no fixed order wins (best 43.9%); a Viet Minh main
assault fixed on Gabrielle wins 56.8%, Béatrice 54.7% (still to watch).

## Fix: "Neither side gained" when the defence won (2026-12-28 03:07)
The results window took the damage actually dealt to the attackers and subtracted defensive fire. Damage stops once no attackers
are left, so when the Defence won by more than the attackers' remaining HP (turn 1 of the owner's game: Anne-Marie, Defence 5 against
Attack 2, one Regional infantry) the result came to 0 and read "Neither side gained". The fight itself was right. The window and the
log now say who won the sums and by how much, the damage due, defensive fire, units destroyed, and when the attackers ran out of
units before all of it landed.

## The 0 card is dominated (2026-12-28 03:09, no rule change yet)
A 0 costs the same as a 1 (cost is at least 1) and the other side never learns the value before the reveal, so 1 is always
better, on both sides (French Reserve cards are never seen by the Viet Minh at all). Tested, 3,000 battles, 60% player vs Regular,
French / Viet Minh win (now 51.2 / 51.5): cards 1-3 only (a 0 counts as 1): 50.4 / 53.7. A Viet Minh 0 that shows the marker but
does not fight (no defensive fire taken): 31 / 71, far too strong without retuning. Owner to choose.
- 2026-12-28 03:12, keeping the 0 (owner wants bluffing). Tested, 3,000 battles, French / Viet Minh win for a 60% player vs Regular:
  a 0 that costs nothing (cost = value): 54.7 / 46.1. A Viet Minh 0 that does not fight, at most 1 a turn: 33.8 / 68.6 (the
  computer Viet Minh stop throwing units at hopeless fronts; needs retuning). Both: 38.6 / 66.3. Not changed yet.

## Free feints, French Reserve 1-3, turn playback (2026-12-28 03:21)
- Cards cost their value. A Viet Minh 0 Assault card is a free feint: the French cannot tell it from a real card, and the front still
  fights (the attackers take defensive fire). French Reserve cards are 1 to 3 (a French 0 could fool nobody: the Viet Minh never see
  Reserve cards before the reveal). Regular retuned: French 0.57, Viet Minh 0.56. 60% player: French 52.2-52.9%, Viet Minh
  52.3-52.6%. Profiles 50/60/70: French 46.0 / 52.2 / 58.0, Viet Minh 45.2 / 52.3 / 56.2.
- After End turn (and at the start of a French game), the turn plays out on the map before the results window: every card played
  (the computer's too) shown large in the middle with a line to its position, the cards turning over at the reveal, and each fight
  with the attacking and defending units, both sums and the losses. Skip jumps to the results. src/ui/spotlight.js (rewritten for the
  new rules); the engine puts each fight's details in its log entry (data.fight).
- Owner's idea, not built: French decoy cards to bluff the Viet Minh into attacking. Options are in the chat reply of 03:21.

## Cost icons and deck counts on cards (2026-12-28 03:25)
- The cost badge now shows a shell (French Ammo) or a rice sack (Viet Minh supply) beside the number.
- Each card in the hand has a corner badge "played/copies" (for example 1/2), and a line under the Or line: copies in the deck,
  played so far this battle, still left to draw (the draw-and-keep cards show the line too). The engine keeps a tally of plays
  (state.tally, counting Or-line plays) and E.deckCount() gives the numbers.

## Anne-Marie fight checked; playback board fix (2026-12-28 03:28)
Owner's game of 11:21, turn 2, Anne-Marie (main assault): Attack 10 = 4 Regional infantry 4 + Assault card 3 + Bombard beats
Stand to 3. Defence 6 = Colonial infantry 2 + Paratroops 3 + Works 1, no Reserve card. Attack won by 4: the Colonial (1 HP left
after an Artillery barrage that turn) and the Paratroops (3 HP) died, 4 in all; defensive fire 2 killed 2 Regional infantry; Works
fell to 0 (Bombard against Stand to); the empty position fell. All correct.
Found on the way: each log entry's board was copied again when the next entry started, a leftover from the old rules, so the
playback showed every action one step early (the barrage's damage appeared on the Mountain guns step). Fixed in logger.js: an entry
keeps the board as it was when it was logged.

## Card damage in the log and results (2026-12-28 03:32)
- Every card's log line ends with each unit it hurt, before and after: "Hit: Colonial infantry 3 → 1 HP" (or "destroyed").
- Each fight's log line and results entry list the attackers and defenders with their HP as the fight starts, then every hit.
- The results window opens with "Cards played this turn": every card both sides played that turn, with its hits.
- 2026-12-28 03:36: card text, log lines and the unit tooltip now say damage hits the front unit first and what it cannot take
  carries on to the next (B-26 raid, 105mm fire, Bearcat strafing, Artillery barrage, Katyusha's Siege bonus). The rule was
  already working that way.
- 2026-12-28 03:41, Isabelle's worth (3,000 battles, computer French at 60% vs Regular): Isabelle is fully lost by the end in 77%
  of battles, one position held in 8%, both in 15%. Holding it brings no gain of its own: only denial (2 track spaces a position,
  units tied down there, about 2.8 Viet Minh units a turn). Ideas for a reason to hold it are in the chat reply.

## Isabelle's guns; playback switch (2026-12-28 03:43)
- Isabelle's guns (RULES.isabelleGuns 2): while the French hold Isabelle 1 with a unit in it, once a turn in the Plan step, free,
  2 damage to the attackers at one front of the main camp (not Isabelle's own). In the action panel when a front position is picked,
  and listed in "this turn". The computer French fire them at their worst threat; the computer Viet Minh no longer shun Isabelle
  while its guns fire (RULES.aiIsabelle).
- Tests (2,000 battles, 60% player vs Regular, French / Viet Minh win): guns 2, no other change: 85.5 / 14.9. Guns 1: 73 / 28.5.
  Guns 1 + supply 14: 50.1 / 56. Guns 2 + supply 15: 53.8 / 49.2 (chosen). Guns 2 + supply 16: 42.7 / 59.6.
- Viet Minh supply is now 15 + the turn (at most 22). Regular retuned: French 0.50, Viet Minh 0.58. 3,000 battles: 60% player
  French 53.0%, Viet Minh 52.6%; profiles 50/60/70: French 47.9 / 53.0 / 58.6, Viet Minh 50.2 / 52.6 / 57.1. No fixed order wins
  (best 45.7%); fixed main assault on Gabrielle 56.5%, Anne-Marie 56.1% (still to watch). Isabelle fully lost by the end in 84%
  of battles (77% before).
- Turn playback can be switched off: "Always skip" in the playback banner, and "🎬 Turn playback: on/off" in the header to switch it
  back. Kept in the browser (localStorage 'autoplay').
- 2026-12-28 03:51: Isabelle's guns switched off until the owner decides (RULES.isabelleGuns 0; the code stays). Supply back to
  12 + the turn, Regular back to French 0.57, Viet Minh 0.56: 60% player French 52.9%, Viet Minh 52.6% (3,000 battles).
  To switch the guns on: isabelleGuns 2, supplyBase 15, Regular French 0.50, Viet Minh 0.58.
- Playback is slower: a step every 1.8 s at normal speed (was 1.2 s). Speed buttons ½×, 1×, 2× in the playback bar, remembered in
  the browser (localStorage 'speed').
- 2026-12-28 03:55: hover cards (tooltips) are off while a turn plays out or is replayed; they come back on the live board.

## On hold (list given to the owner 2026-12-28 03:59)
Waiting on the owner: Isabelle's guns (built, off); French decoys (bait marker, prepared plans, dummy units); main-assault access
reward; secret objective cards; fully hidden units (the heavier version); "army is your deck"; Viet Minh edge options if that side
proves weaker (fog over Assault markers, paid late switch, a losing attack still cuts Works). Tested and not chosen: a 0 feint that
does not fight; French Reserve placed first; a Viet Minh scouting card; Claudine opening after two inner strongpoints; limits or
rising prices on Viet Minh units bought without a card; discarding down to the hand limit. To watch: a Viet Minh main assault fixed
on Gabrielle or Anne-Marie wins about 56%. Chores: the owner's force push; deleting backup-before-author-fix; art for new cards.
- 2026-12-28 04:01, owner's game of 11:38, turn 6, Béatrice: one Main-force battalion (1 HP) against one Foreign Legion. Attack 8
  won by 5 and killed the Legion, but defensive fire killed the last attacker, so nobody was left to take the position: it stays
  French and empty (a position falls only with Viet Minh units there). The turn still counted as "no position lost" (−2 track).
  Options offered: keep it; the winning Attack takes the position even if wiped out; or defensive fire lands only on survivors.
- 2026-12-28 04:03: a position now also falls when the Attack wins and no defenders are left, even if defensive fire killed the
  last attackers (it falls empty to the Viet Minh, and the track moves). Retest, 3,000 battles, Regular unchanged (French 0.57,
  Viet Minh 0.56): 60% player French 52.5%, Viet Minh 53.0%; profiles 50/60/70 French 45.1 / 52.5 / 58.7, Viet Minh 44.6 / 53.0 /
  56.6; both at 60%: Viet Minh 50.1%. No fixed order wins (best 42.9%); fixed main assault on Gabrielle 55.9% (watch).
- 2026-12-28 04:11: a click on open map ground (not a position or a button) puts down the picked card, the unit waiting to march and
  the picked position (app.deselect). Dragging to pan does not count as a click. Esc still does the same one step at a time.

## Analysis of the owner's game of 11:38 (2026-12-28 04:15)
French (owner) against Regular, opening at Gabrielle. French won after turn 12 with the track 20 spaces on the French side (it never
came near the Viet Minh side: low point 9 French). Positions lost: Gabrielle (twice), Anne-Marie, Béatrice, Isabelle 5, Isabelle 1;
the French retook Gabrielle twice and Béatrice once. Six quiet turns gave −12. The owner placed Reserve cards in only 2 of 12 turns.
Bugs fixed: the Siege level 1 and 4 messages were empty or vague; units killed in the even exchange (Human wave against
Counter-attack) were left out of the "Destroyed" counts; a French unit killed by a Viet Minh card in the Plan step was logged as
Combat. Balance points for the owner:
- Retaking is free now (marches are free) and worth 1-2 track each time; the owner retook 3 times for +3. The computer French never
  retake (0 a battle in tests), so the balance tool does not see it. Setting added, off: RULES.retakeCost (Ammo); costs 1 or 2 change
  nothing for the computer. Options: a retake cost, the computer Viet Minh leaving a unit behind on taken ground, or both.
- The computer Viet Minh lose about 4 fights a battle with a single attacking unit (free feints still fight and take defensive fire).

## Retake and feint-fire tests (2026-12-28 04:20, nothing changed in play)

3000 battles each, 60% player against Regular. To test retakes fairly, the computer French were given a test-only retake routine (about 0.7 retakes a battle); it was not kept.

| Option | French player | Viet Minh player |
|---|---|---|
| Free retakes (today) | 46.9 | 57.8 |
| Retake costs 1 Ammo | 51.6 | 52.8 |
| Retake costs 2 Ammo | 51.9 | 52.1 |
| Computer Viet Minh leave one unit behind | 69.0 | 36.4 |
| Retake wins back no track | 44.4 | 60.3 |

At 1 Ammo the computer retakes almost never (0.06 a battle); at 2, never. The owner's free retakes came from the computer Viet Minh moving every unit forward.

Defensive fire hits every Viet Minh assault today, 0 feints included. With no fire on 0 cards: French 40.9 / Viet Minh 64.0. Track start −13 brings it back to 47.7 / 57.4; supply 11 to 55.4 / 47.3. Settings `retakeCost`, `retakeWorth`, `fireOnFeint` are in rules.js at today's values.

## How a position fell (2026-12-28 04:21)

Every fall now records how: `force` (taken in a fight), `abandoned` (the French fell back or marched out this turn and it stood empty), or `empty` (no defenders were left from shelling or an earlier fight). The log line says which, the event data carries `how`, the turn results list falls without a fight with the reason, and the point keeps `lostHow` until retaken. In 300 battles: 7.8 by assault, 0.5 empty, 0.3 abandoned per battle. A new setting `abandonWorth` (share of track value for an abandoned position, today 1) was tested: 0 gives 54.1 / 51.3, 0.5 gives 53.3 / 52.6.

## Guards, 1 Ammo retakes and no fire on feints together (2026-12-28 04:32, test only)

Why guards hurt (04:27): a guard is a unit that stops pushing. Idle Viet Minh units at turn 10 go from 3.5 to 5.5, assaults on Claudine halve (0.43 to 0.22 a battle) and Claudine wins fall from 24% to 12%, while ordinary fights barely change.

New test settings in rules.js, both off: `aiLeaveOne` (computer Viet Minh leave a guard at each position they take) and `aiRetake` (computer French march back into empty lost positions). 3000 battles, 60% player:

| Rules | French player | Viet Minh player |
|---|---|---|
| Today | 52.5 | 53.0 |
| Computer French retake, free | 48.1 | 56.8 |
| Retake 1 Ammo | 49.9 | 53.8 |
| Guards | 68.9 | 36.4 |
| Guards + retake 1 Ammo | 68.9 | 36.5 |
| Guards + retake 1 Ammo + no fire on feints | 57.7 | 48.2 |
| Same, track start −9 | 54.8 | 50.9 |

With guards the French can hardly retake at all (0.01 a battle), since a front with a Viet Minh unit cannot be retaken; the Ammo cost then makes no difference. All three plus track −9: profiles 50/60/70 French 47.8/54.8/60.2, Viet Minh 43.8/50.9/54.5; no fixed plan over 52.7%. Guards are a computer behaviour only so far: a rule for human players would need the engine to stop the last unit at a taken front from marching on.

## Free retakes inside a strongpoint (2026-12-28 04:40, test only)

New setting `retakeInside` (Ammo for a retake from a position of the same strongpoint, e.g. Éliane 1 to Éliane 2; `retakeCost` stays the price from another strongpoint, e.g. Claudine to Huguette). The retake log line now names where the French came from, says "inside the strongpoint" and the Ammo, and gives the true track change (it showed the full value even when retakeWorth was lower). Event data carries `from` and `retake: 'inside'|'outside'`.

Guards + no fire on feints + track −9, 3000 battles, 60% player: retakes 1 Ammo everywhere 54.9 / 50.9; free inside a strongpoint 54.9 / 50.9 (no change). Without guards (retake 1 Ammo, free inside): 49.8 / 53.7.

Why it hardly matters: a lost position can be retaken only when the Viet Minh have no units at that front, and while part of a strongpoint is still French the Viet Minh attackers are standing at it. Inside retakes came to 0.005 a battle; nearly every retake comes from the next strongpoint over (Gabrielle from Huguette 6, Anne-Marie from Huguette 6).

## Holding ground and contesting it (2026-12-28 04:47–04:48, test only)

New TRACK settings, all 0 today: `whole` (one-time track for holding all of Huguette, Dominique or Éliane, handed back if the French retake any of it), `holdTurn` (track each End step per whole inner strongpoint held), `set` (one-time for a whole set in SETS: the northern outposts Gabrielle + Anne-Marie + Béatrice, the eastern hills Dominique + Éliane), `contest` (track to the French each End step for every front the Viet Minh took but left without a unit, with French units next door). `RULES.aiLeaveOne` can now be 'smart': the computer keeps a guard only where the French are next door. Each bonus is logged and carries `ground` or `contest` in its event data.

3000 battles, 60% player, with fire off on feints and retakes 1 Ammo (free inside):

| Rules | French | Viet Minh |
|---|---|---|
| Guards required, track −9 (last test) | 54.9 | 50.9 |
| + whole +2 | 48.6 | 56.2 |
| + whole +1 each turn | 45.5 | 58.6 |
| + sets +2 | 50.0 | 54.2 |
| + whole +2 and sets +2 | 45.2 | 59.7 |
| + whole +2, sets +2, no point per French unit killed | 78.4 | 25.9 |
| No guard rule, no contest points | 34.3 | 67.2 |
| No guard rule, contest 1, computer never guards | 53.0 | 48.6 |
| Smart guards, contest 1, track −9 | 52.0 | 51.0 |
| Smart guards, contest 1, whole +2, track −11 | 51.4 | 51.9 |
| Smart guards, contest 1, whole +2, sets +2, track −13 | 52.4 | 50.7 |

Smart guards + contest 1 + track −9: profiles 50/60/70 French 47.1/52.1/57.9, Viet Minh 47.0/51.3/54.6; fixed plans at most 54.0. With whole +2 and track −11: French 45.5/51.4/57.3, Viet Minh 47.6/52.4/55.5; Isabelle main assault 55.2 (watch).

What actually happens per battle (smart guards, contest 1): contest points 0.11, retakes 0.00, whole strongpoints won 1.1 and never handed back. The contest rule works as a threat: the computer keeps guards, so it rarely scores. The holding bonus cannot pull the French into retaking, because one guard makes a front impossible to retake. For retakes to matter, the French need a way to attack a guarded position.

## Contest, smart guards, track −9 are the rules (2026-12-28 08:21)

Now on: `TRACK.contest 1`, `TRACK.start −9`, `retakeCost 1`, `retakeInside 0`, `fireOnFeint false`, computer `aiLeaveOne 'smart'` and `aiRetake true`. Guards are not a rule for players: a Viet Minh player chooses, and the panel at a taken position says what a guard does. Rules text, the track tooltip and the action panels were updated.

3000 battles: 60% player French 52.0, Viet Minh 51.0; profiles 50/60/70 French 46.9/52.0/58.3, Viet Minh 46.6/51.0/54.8; both at 60% Viet Minh 49.2; no fixed plan over 54.0 (Isabelle main assault). Opening outpost: median fall turn 7, never 11%.

## Computer French counter-attacks with today's cards (2026-12-28 09:05, test only)

No rule change: napalm, B-26 and 105mm fire can already hit a guard at a taken front. New setting `RULES.aiCounter` (off): the computer French play one of those on a guard when it kills the guard outright and a French neighbour can then march in. `'bold'` also lets a lone unit next door go and keeps back less Ammo (and applies to ordinary retakes).

Why it rarely fires: about 1 guarded taken front a turn (1.1 units, 1.9 hit points); only 39% of them have a French neighbour with 2 or more units, and the French hold a usable card for 26%.

| Computer French | Retakes a battle | Contest points a battle | 60% French player | 60% Viet Minh player |
|---|---|---|---|---|
| Today | 0.00 | 0.11 | 52.0 | 51.0 |
| aiCounter true | 0.01 | 0.17 | 52.4 | 52.2 |
| aiCounter 'bold' | 0.09 | 1.54 | 53.6 | 51.0 |

Bold, profiles 50/60/70: French 47.9/53.6/58.7, Viet Minh 45.6/51.0/53.5; both at 60% Viet Minh 49.0. Shifts are within about 1.5 points; differences under about 1.3 are noise at 3000 battles. Most of what bold gains is contest points: a guard shot off leaves the front open until the Viet Minh send another unit.

## Without contest points (2026-12-28 09:12, test only)

3000 battles, 60% player: today 52.0 / 51.0; no contest 51.8 / 51.3; no contest + cautious counter-attacks 52.3 / 52.4; no contest + bold 49.8 / 54.9; no contest and the computer never guards 34.3 / 67.2. With contest 1 and no guards: 53.0 / 48.6 (04:48).

The numbers barely move because the computer keeps smart guards either way. Contest points matter for a human Viet Minh player: without them, never guarding is far stronger (67%); with them it is not (48.6%). Bold counter-attacks hurt the French without contest points: cards and Ammo spent and lone units marched out, for 0.09 retakes a battle.

## Contest only by a unit that spends its turn (2026-12-28 09:15, test only)

New settings: `RULES.contestBy` ('near' today, or 'unit') and `contestCost` (Ammo). With 'unit', a French unit next to an unguarded taken position spends its turn contesting it (it cannot march that turn); the front scores TRACK.contest at the End step if still unguarded. Engine: `canContest`/`contest`, logged as "… at X contest Y". The computer French contest with any unit that has not moved, after retakes. No button for players yet.

3000 battles, 60% player (French / Viet Minh):

| Contest rule | Smart guards | Computer never guards |
|---|---|---|
| Near, +1 (today) | 52.0 / 51.0 | 53.0 / 48.6 |
| A unit spends its turn, +1 | 51.9 / 51.1 | 47.7 / 54.0 |
| A unit spends its turn and 1 Ammo, +1 | 51.7 / 51.4 | 35.2 / 66.4 |
| A unit spends its turn, +2 | 52.1 / 51.1 | 55.1 / 46.2 |

Per battle with no guards: near 8.0 contest points; unit 5.4 contest orders and 5.4 points. With smart guards contests almost never happen (0.06). The "never guard" column is the test of a Viet Minh player who strips guards: the unit rule at +1 lets that player reach 54%; at +2 it stays below the guard plan. With 1 Ammo the French cannot afford it and stripping guards wins 66%.

## Contesting is an action (2026-12-28 09:29)

Now on: `RULES.contestBy 'unit'`, `contestCost 0`, `TRACK.contest 2`, computer smart guards. A French unit next to an unguarded taken position can contest it from the position's panel ("⚑ Contest it from …"): it stays put that turn, and the track moves 2 towards the French at the End step if the front is still unguarded. The panel then says the front is contested. Rules text, track tooltip and both sides' panel notes updated.

3000 battles: 60% player French 52.1, Viet Minh 51.1; profiles 50/60/70 French 46.8/52.1/58.3, Viet Minh 46.5/51.1/54.9; both at 60% Viet Minh 49.2; no fixed plan over 54.0. A Viet Minh side that never guards: 55.1 / 46.2, so guarding stays the better plan.

## Position points per turn held (2026-12-28 17:03, test only)

New TRACK settings: `fallOnce` (share of a position's value moved when it falls and back when retaken; 1 today) and `perTurn` (each End step the track moves towards the Viet Minh by this times the value of every position they hold, fractions carried in `s.bank`; 0 today). Logged as "The Viet Minh hold N positions worth X".

Value held at each End step averages 0.2 on turn 1, 2.7 on turn 5, 6.7 on turn 8, 13.2 on turn 11; about 64 over a battle (one-time points come to about 13–18).

3000 battles, 60% player, smart guards, no contest points (French / Viet Minh):

| Scoring | Smart guards | Computer never guards |
|---|---|---|
| Today's one-time points, no contest | 51.8 / 51.5 | 34.3 / 67.2 |
| Per turn only, 0.25 a value point, track −10 | 51.6 / 51.3 | 35.6 / 66.4 |
| Half at once + 0.1 a turn, track −9 | 52.1 / 50.9 | not run |
| Per turn only 0.25, track −10, with the contest action +2 | 51.9 / 51.0 | 55.7 / 46.5 |

Other runs: 0.22 a turn at −9 gives 54.9 / 48.2; one-time points kept in full plus 0.1 a turn gives 37.4 / 66.3.

Per-turn scoring balances, but it does not stop the stripped-guard plan: with no guards the Viet Minh win by Claudine (29–31% of battles against 18%), and retakes stay rare (0.17 a battle with no guards, 0.28 with bold computer counter-attacks) because the French seldom have a spare unit next door. Only the contest action taxes stripped guards.

## Guards only beside a quiet French position (2026-12-28 17:28–17:30, test only)

Smart guards stand at 99% of taken fronts next to a French position and at none otherwise (the 27% elsewhere are units with nowhere to march). New computer setting `aiLeaveOne: 'quiet'`: keep a guard only beside a French position that is not itself under assault. New rule setting `contestBusy` (true today): false stops a position under assault from contesting, since defending units stay put anyway and could contest for free.

3000 battles, 60% player (French / Viet Minh):

| Rules | Smart guards | Quiet guards | Never guard |
|---|---|---|---|
| Contest action +2 (today) | 52.1 / 51.1 | 51.4 / 50.1 | 55.1 / 46.2 |
| Contest action +2, not from a position under assault | 52.1 / 51.1 | 49.7 / 52.1 | 51.3 / 49.9 |
| Per turn 0.25, track −10, no contest | 51.6 / 51.3 | 46.6 / 56.6 | 35.6 / 66.4 |

Quiet guards under today's rules: 0.79 guards beside the French a turn (smart 1.14), 1.34 contests scored a battle (smart 0.06), 0.07 retakes, Claudine 21% against 18%. With contest blocked from positions under assault, the three Viet Minh guard plans come out within 2.2 points of each other, so none is dominant.

## Automatic contest, "open ground" (2026-12-28 17:45, test only)

`RULES.contestBy: 'quiet'`: no action or button. At the End step the French gain TRACK.contest for each front the Viet Minh have fully taken and left without a unit, if a French position with units next to it was not attacked this turn.

3000 battles, 60% player (French / Viet Minh): +1 smart 52.0 / 51.2, quiet 48.4 / 53.6, never 45.8 / 56.1; +2 smart 52.2 / 51.0, quiet 50.3 / 51.5, never 52.2 / 48.7. At +2 the three guard plans fall within 2.8 points.

## Counter-attacks and why retakes rarely pay (2026-12-28 17:50, test only)

New settings: `RULES.counter` (off) and `counterBonus`. French units move up from neighbouring positions in the Plan step (1 Ammo, free inside the strongpoint; they leave their position, which then defends without them) and fight the guard of a wholly taken front in the Combat step, after the Viet Minh assaults: their Attack + counterBonus against the guard's Attack, no Works, and the guard's fire on them. Guard wiped out: the position is French again (Works 0), the track moves its value back. Otherwise survivors go home. Engine `canCounter`/`counter`/`counterFight`; the computer French counter-attack only when units from quiet neighbours, each keeping one at home, can wipe out the guard and outlast its fire. No button yet.

Retakes already matter on the map: fronts open only while the Viet Minh hold a position next to them, and Claudine only while they hold Huguette 1, Dominique 3 or Éliane 4, so a retake can close a front or Claudine again.

3000 battles, 60% player, contest off (French / Viet Minh): no counter-attacks 51.8 / 51.3; counter-attacks 50.7 / 53.8 (0.11 a battle, all won); +2 bonus 50.1 / 54.2. With the computer never guarding: 36.0 / 67.4 (counter-attacks need a guard, so nothing changes); retakes worth double 36.5 / 67.1; free retakes and bold computer retakes 29.5 / 73.7 with 0.73 retakes a battle.

Finding: retaking with spare units makes the French weaker. A retaken position starts at Works 0 with one or two units, the Viet Minh take it back, and each French unit lost moves the track 1. The opportunity is there, but the retaken ground is not worth holding.

## Retaken Works, Bigeard's card, ground worth taking back (2026-12-28 17:59, test only)

New settings, all off: `retakeWorks` (a number, or 'keep' for the Works a position had when it fell; it is stored as `worksLost`), `bigeard` (puts card Bigeard's counter-attack in the French deck: 2 Ammo, pick a lost position next to one you hold; a fresh paratroop battalion wins it back at once if unguarded, otherwise attacks the guard in the Combat step with Attack +2, other units may join; it stays there if it wins, else goes to Claudine; art bigeard.jpg), `aiSeal` (the computer French retake and counter-attack only for ground worth 2+ or whose retake closes a front; a lone unit may retake if it closes one), `aiLeaveOne: 'access'` (the computer Viet Minh guard only where a retake would close a front or Claudine, or the position is worth 2+). Engine `seals(s, id)` lists the open fronts a retake would close; `retaken()` is shared by marches, counter-attacks and the card.

3000 battles, 60% player (French / Viet Minh), contest off, counter-attacks on:
A counter-attacks 50.7 / 53.8; B + keep Works 51.1 / 53.7; C + Works 2 51.4 / 53.4; D + Bigeard 50.9 / 53.3; E keep Works + Bigeard 50.9 / 53.4; F E + aiSeal 50.9 / 53.4; G F + access guards 47.0 / 56.9; F with the computer never guarding 33.8 / 69.4.
With today's contest action (+2) and F: smart guards 51.2 / 53.2; access guards 50.2 / 52.4; never guard 52.5 / 48.7.

Per battle under F: counter-attacks 0.25 (all won), retakes of empty ground 0.01 (0.33 with no guards), Bigeard played about once (often for its Or line). Retaken Works and the card make winning ground back possible a few times a battle but do not change the balance or stop the stripped-guard plan; only contesting does that.

## Road to Claudine, arrivals at open inner fronts (2026-12-28 18:16, test only)

New engine helpers: `claudineSteps(s)` (French positions left before Claudine opens, along the quickest gate, +1 if that front is not open; 3 at the start, 2 once Gabrielle falls) and `delays(s, id)` (how much longer that road gets if the French win the position back). Setting `aiRoad` (off) adds it to what the computer French retake or counter-attack for (value + 2 per step, and Bigeard's card) and to the computer Viet Minh access guards. Settings `arriveOpen` (false, 'inner' or 'all') and `arriveDeep` (extra supply, or card cost, for a unit that arrives only through arriveOpen; the recruit button shows the real price via `recruitCost`).

3000 battles unless noted, 60% player (French / Viet Minh), today's rules: today 52.1 / 51.1; arrivals at open inner fronts 21.0 / 82.5 (Claudine 33%); inner and Claudine 18.4 / 85.3. With the extra cost (2000 battles): +2 47.3 / 55.9, +3 58.0 / 45.6, +4 66.8 / 36.6 (the computer pays the extra instead of using cheap outer arrivals); +2 with supply 10: 78.8 / 26.2. +2 and track −10: 49.7 / 52.8 (Claudine 24%); +2 and Claudine Works 4: 50.6 / 53.7.
Counter package (counter-attacks, retaken Works kept, Bigeard, aiSeal) 51.2 / 53.2; + aiRoad 51.3 / 52.9; + access guards 50.3 / 52.2. Everything together (arrivals +2, track −10, package, aiRoad): 48.1 / 55.4; access guards 47.8 / 56.6; never guard 49.1 / 52.9.

## Everything together (2026-12-28 18:24, test only)

arriveOpen 'inner', arriveDeep 2, worksClaudine 4, counter, retakeWorks 'keep', bigeard, aiSeal, aiRoad, on top of today's rules (contest action +2, smart guards). 3000 battles, 60% player (French / Viet Minh): track −9 47.4 / 54.7; access guards 48.0 / 55.5; never guard 51.6 / 50.2. Track −10: 50.5 / 52.4; never guard 53.5 / 48.3; profiles 50/60/70 French 46.1/50.5/55.2, Viet Minh 47.6/52.4/58.4; both at 60% Viet Minh 51.6; no fixed plan over 54.8 (Béatrice main assault).
Per battle at −10: 4.0 deep arrivals at inner fronts, 0.21 counter-attacks (all won), 0.02 retakes, Bigeard played for its effect 0.15, contests 0.04. Claudine ends 19% of battles.

## Contest points scrapped (2026-12-28 18:32)

TRACK.contest 0 and contestBy 'near': no Contest button, no contest scoring; the code stays for tests. Rules text, track tooltip and panel notes no longer mention contesting. Smart guards stay for the computer.

Inner arrivals (arriveOpen 'inner', still a test setting) only reach inner fronts that are open, and an inner front opens only once the Viet Minh hold a position on a neighbouring front; Claudine is not included.

3000 battles, 60% player (French / Viet Minh): today 51.8 / 51.3; profiles 50/60/70 French 46.6/51.8/58.0, Viet Minh 46.8/51.3/55.0; both at 60% Viet Minh 49.4; no fixed plan over 54.2. Computer never guards: 34.3 / 67.2. Everything together without contest (inner arrivals +2, Claudine Works 4, counter package, aiRoad): track −10 50.4 / 52.6, −11 53.2 / 50.2; never guard at −10 38.2 / 65.6; access guards 48.9 / 55.0.
Open issue: with no contest points, a Viet Minh side that strips its guards beside French positions wins about two thirds of the time against the computer French.

## Computer French looking harder for retakes (2026-12-28 18:38, test only)

`aiRetake: 'hard'`: every empty lost position ranked by value (track value, +3 per front it closes, +2 per step it adds to the road to Claudine); a neighbour not under attack this turn sends its spare unit, or its only unit if the value is 2+, or first brings a unit forward from a quiet position behind it; up to all but 1 Ammo for value 2+. `aiRetakeOuter: false` skips the outer line.

400 battles, computer Viet Minh never guarding: today 0.17 retakes a battle, 0.15 lost again; hard 0.98, 0.82 lost again; hard inner only 0.18, 0.13 lost again. With smart guards hard finds 0.01.
3000 battles, 60% player (French / Viet Minh): never guard today 34.3 / 67.2; hard 26.5 / 75.5; hard + Works kept 26.4 / 74.8; hard inner only 35.8 / 66.2; hard with smart guards 51.6 / 51.5.

Finding: almost every retake on offer is on the outer line, where new Viet Minh units arrive straight back; 84% are lost again, each costing the unit (+1) and the position's value again. The stripped-guard win comes from the push on Claudine (29–30% of battles), not from ground the French could take back.

## Retake lock, Dominique–Éliane links, cut-offs (2026-12-28 18:45, test only)

New settings, all off: `retakeLock` (after a retake no new Viet Minh units can arrive at that front until the end of their next turn; they must march in); `crossLinks` (every Dominique position joined to every Éliane position; strongpoints.js `LINKS.extra`/`CROSS`, set at newState; the map does not draw them yet); `retakeBehind` + `cutoff` (a lost position behind the attackers on their front can be retaken; the attackers are cut off, turn back to fight for it and take `cutoff` damage each; engine `behindAttack`). The computer French 'hard' retakes include cut-off chances, valued +1 per cut-off unit.

400 battles with hard retakes: lock + never guard 0.99 retakes a battle, 0.78 lost again (0.82 without the lock); cross links + cut-offs with smart guards 0.83 retakes, 0.67 lost again, 0.79 cut-offs (for example 6 units attacking Dominique 1 cut off by a retake of Dominique 2, 5 destroyed).
3000 battles, 60% player (French / Viet Minh), hard retakes: lock + never guard 28.7 / 72.4; lock + smart guards 51.4 / 51.5; cross links only 51.7 / 51.5; cross links + cut-off 1 damage 60.4 / 42.5 (track −8 57.5 / 45.3, −7 55.0 / 47.8, −8 never guard 32.4 / 70.2, −8 with lock 58.7 / 43.8); cross links + cut-off no damage 51.8 / 50.8; cut-off no damage without cross links 51.0 / 51.9.
The Viet Minh cannot leave a rear guard on a front they are still attacking (their units stand only at the position they attack), so they have no answer to a cut-off yet.

## Rear guards against cut-offs (2026-12-28 18:58, test only)

With `retakeBehind`, the Viet Minh can now leave a rear guard: engine `rearGuard(s, f, index, at)` moves an attacker to a lost position behind the attack on its front (it stops attacking); a rear-guarded position cannot be retaken (behindAttack needs it empty); `rejoin` sends it back; `exposed(s, f)` lists lost positions behind the attack that a French neighbour (not the one under attack) could retake. These are the only places Viet Minh units stand away from their front's camp. Setting `aiRear` (off): 'risk' brings rear guards back each turn, then leaves the weakest attacker at each exposed position while at least two go on; 'path' also scores fronts −1.5 per exposed position, preferring a road that leaves no French behind. No buttons for players yet; the map does not draw the Dominique–Éliane links.

400 battles (hard French retakes, cross links, cut-offs 1 damage): no rear guards 0.79 cut-offs a battle; rear guards 0.07 (about 3 rear guards placed a battle); with the safer road 0.08.
3000 battles, 60% player (French / Viet Minh): no rear guards 60.4 / 42.5; rear guards 55.2 / 48.1; with safer road 55.6 / 47.5; rear guards without cross links 53.7 / 49.3; rear guards and track −8 52.7 / 50.5 (profiles 50/60/70 French 47.5/52.7/59.5, Viet Minh 44.3/50.5/55.0; both at 60% Viet Minh 48.6; no fixed plan over 52.7); same with no rear guards 57.5 / 45.3; same with taken fronts never guarded 28.2 / 75.4.

## Counter-attacks on rear guards, rush or grind (2026-12-28 19:22, test only)

New settings: `counterRear` (French units next door can counter-attack a rear guard, with retakeBehind; engine `rearGuarded`; the fight is the counter-attack fight against the rear guard; win = retake and the attack in front is cut off) and `aiRear: 'mixed'` with `aiRushChance` (each battle the computer Viet Minh start as a rush, no rear guards and the shortest road, or a grind, rear guards and the safer road; on turn 8+ behind on the track they rush, 6+ ahead they grind). Rear guards are now sized: the computer adds attackers until the French spare units next door (all but one per position) cannot wipe them out or cannot outlast their fire, and leaves none where that would leave fewer than two attackers. The computer French counter-attack a rear guard only when they can wipe it out and survive.

400 battles (hard retakes, cross links, cut-offs, rear counter-attacks, track −8): rear guards 4.7 placed a battle, 0.10 cut-offs, 0.02 rear counter-attacks (all won); with the safer road the same; rush or grind 1.1 rear guards, 0.63 cut-offs.
3000 battles, 60% player (French / Viet Minh): track −8: grind 56.6 / 48.1, grind + safer road 56.7 / 48.3, rush or grind 59.1 / 45.8, always rush 58.7 / 45.2, grind unless late and behind 58.6 / 46.7. Track −7: grind 53.6 / 51.3; grind unless late and behind 55.5 / 49.6. Track −6: grind 50.6 / 54.5; rush or grind 52.4 / 51.7 (profiles 50/60/70 French 45.6/52.4/59.9, Viet Minh 45.4/51.7/55.8; both at 60% Viet Minh 50.2); always rush 53.6 / 50.7; grind unless late and behind 52.0 / 52.2.
Grinding is the stronger plan for the computer by 3–4 points; rushing when late and behind did worse than grinding throughout.

## Adaptive rush or grind (2026-12-28 19:53, test only)

`aiRear: 'adaptive'`: weighed each turn (`s.aiTemperNow`). Rush points: Claudine one step away (+2), turn 9+ and the track against them (+2), the French have cut nobody off yet, turn 4+ and at most 1 spare French unit behind the attacks (+1). Grind points: French spare units behind the attacks (+1, or +2 for 3+), a cut-off already suffered (+1, `s.cuts`), the track at +4 or better (+1). Grind wins ties.

Set tested: hard French retakes, cross links, cut-offs, rear-guard counter-attacks, inner arrivals +2 supply, Bigeard's card, aiSeal and aiRoad. 3000 battles, 60% player (French / Viet Minh):
track −6: grind 44.8 / 58.9, rush or grind 50.1 / 54.8, adaptive 49.0 / 56.3; track −7: grind 46.9 / 56.6, rush or grind 52.6 / 52.0, adaptive 51.2 / 54.2; track −8: grind 50.0 / 53.5, rush or grind 55.3 / 49.4, adaptive 54.0 / 51.3 (profiles 50/60/70 French 45.7/54.0/59.9, Viet Minh 45.5/51.3/56.8; both at 60% Viet Minh 48.8; taken fronts never guarded 37.6 / 65.7).
Adaptive at −8 grinds on turns 1–2, then rushes 87–99% of turns (it grinds where the French have spare units behind an attack); about 1.6 changes of plan a battle. With inner arrivals the grind is again the strongest plan.

## Retake and fall back (2026-12-28 20:02, test only)

Retake-then-fall-back is legal: a retaken position records `retakenTurn`; on a later turn the French see the Assault cards before they plan, and a fall back is free. The Viet Minh then walk in ("abandoned", full value with abandonWorth 1), so it trades the track back and forth without losing the unit. New setting `aiRetreat` (off): the computer French give up a position won back in the last two turns when an Assault card or a stronger attack faces it.

On the full set (adaptive, track −8), 3000 battles, 60% player (French / Viet Minh): 54.0 / 51.3; + retaken Works kept 55.5 / 49.4; + Claudine Works 4 55.3 / 49.0 (Claudine 14% of battles against 17%); + retreat 53.4 / 50.6; all three 57.0 / 47.5; all three at track −7 54.1 / 50.1.
400 battles at −7: retakes 0.95–0.98 a battle, lost again 0.79–0.83; with retreat 0.12 are given up before the fight (0.03 without) and French units lost in retaken positions fall from 0.87 to 0.81. Most retaken positions are lost the same turn: a retake behind an attack turns the cut-off attackers, who still have their Assault card, onto it at once.

## Bigeard's raid (2026-12-28 20:10, test only)

`bigeardRaid` (off): when Bigeard's counter-attack wins, the position is French again (track back, Works kept) but everyone pulls out at once (paratroops to Claudine, joiners home), leaving it empty. On the final set at track −7, 3000 battles, 60% player: holding 54.1 / 50.1; raiding 53.6 / 50.1. 600 battles: the card goes in 0.12 times a battle and always wins (the computer plays it only when the paratroops can wipe out the guard and outlast its fire), no paratroops lost either way.

## Computer temperaments (2026-12-28 20:14, test only)

Owner: Bigeard's paratroops stay after winning (bigeardRaid stays off). Design aim (owner): the computer should not always play the best move, so its choices stay human and readable ("donkeyspace").

`aiMoods` (off): each battle each computer commander gets a temperament from −1 to 1 (`s.aiMood`). Viet Minh: bold leans rush, patient leans grind (rush score +1.5 × mood); at the skill rate it misreads the board (±2 random); it keeps last turn's plan unless the case to change is clear by 1 or more. French: a careful commander passes over retakes worth little (value + 1.5 × mood under 1.5); a stubborn one holds a won-back position unless the attack is clearly stronger (danger 2 + 2 × mood); half of the unskilled turns skip a retake.

Final set at track −7, 3000 battles, 60% player (French / Viet Minh): without moods 54.1 / 50.1; with moods 52.6 / 51.1; profiles 50/60/70 French 44.4/52.6/61.7, Viet Minh 46.0/51.1/54.2; both at 60% Viet Minh 48.4; best fixed plan Gabrielle main assault 54.8; taken fronts never guarded 39.7 / 65.4.
400 battles: share of turns rushed per battle, spread 0.13 without moods and 0.25 with (battles mostly grinding 26 against 8); plan changes a battle 1.6 → 0.7; French retakes 0.98 ± 1.07 → 0.85 ± 0.99; rear guards 1.0 ± 2.7 → 0.7 ± 1.9.

## Applied: taking ground back (2026-12-28 20:29)

On in rules.js: crossLinks, retakeBehind + cutoff 1, counterRear, retakeWorks 'keep', bigeard (paratroops stay), arriveOpen 'inner' + arriveDeep 2, worksClaudine 4, TRACK.start −7; computer aiLeaveOne 'smart', aiRear 'adaptive', aiMoods, aiRetake 'hard', aiSeal, aiRoad, aiRetreat. Left off: counter (guards of wholly taken fronts), retakeLock, aiCounter, bigeardRaid. VERSION in rules.js names the rule set and goes into every log.

Moves through the usual clicks: main.js calls engine `moveF` (march, or else a counter-attack on a rear guard) and `moveV` (rear guard, rejoin, or march to another front); board.js lights the target with what the click will do ("⚑ Retake it and cut off the attack", "⚔ Attack the rear guard", "⛨ Stay here as a rear guard", "↩ Rejoin the attack"). Rear guards show on their position with a "⛨ rear guard" tag; the panel of a lost position explains retakes, cut-offs and rear guards for each side. Rear guards rejoin their front at the End step once it is wholly taken. Cross lines are dotted, without chevrons (links.js). The battle report shows positions won back, attacks cut off and rear guards left.

Debug logs (data.debug, skipped by the playback): "Rules in play" at setup with RULES, TRACK, VERSION, skill, browser and screen; "Viet Minh computer: rush/grind …" each turn with temperament, scores, French spare units behind the attacks, road to Claudine and cut-offs suffered; rear guard sizing; "French computer, retakes on offer …" with values, temperament and Ammo; rear-guard attack decisions; Bigeard targets; give-ups; "Turn N summary" (track, positions and units per side, rear guards, Ammo, supply, siege, road, open fronts, losses, plan, running counts); "Battle summary" with winner, kills, s.stats counts (retakes, retakesBehind, cutOffs, unitsCutOff, rearGuards, rejoins, counterAttacks/Won, bigeardPlayed/Fights/Won, deepArrivals, falls_force/abandoned/empty, retreats, turnsRush/turnsGrind), temperaments and cards played.

Checks: 3000 battles, 60% player French 52.1, Viet Minh 51.3; profiles 50/60/70 French 44.9/52.1/61.4, Viet Minh 46.3/51.3/54.5; both at 60% Viet Minh 48.3; best fixed plan Gabrielle main assault 54.9; never guarding a wholly taken front 39.9 / 64.9 (open issue). Browser: retake behind from Éliane 1 into Dominique 2 cut off 2 attackers (1 destroyed); a Viet Minh rear guard left and sent back by clicks; a rear guard attacked and won back in the Combat step; full games on both sides with no script errors.

## Extra lines corrected (2026-12-28 20:48)

The owner meant two lines, not nine: Dominique 2 to Dominique 3 and Éliane 1 to Éliane 4 (`crossLinks: 'ring'`, strongpoints.js RING; 'all' keeps the nine for tests). 3000 battles, 60% player (French / Viet Minh), track −7: ring 53.7 / 49.6, all nine 52.1 / 51.3, no extra lines 47.6 / 55.0. Per battle (400): cut-offs ring 0.79 (Dominique 2 0.37, Éliane 1 0.22, Huguette 6 0.13), all nine 0.73, none 0.43; rear guards ring 0.55, all nine 0.78.
Track set to −6: 50.9 / 53.0; profiles 50/60/70 French 43.0/50.9/60.9, Viet Minh 47.5/53.0/55.4; both at 60% Viet Minh 48.6; Gabrielle as the fixed main assault 56.2 (watch; 53.2 at −7, where both at 60% gives 45.8); never guarding a wholly taken front 39.1 / 65.0.

## Huguette–Dominique lines (2026-12-28 21:01, test only)

`moreLinks` ('' today; 'h6d2' Huguette 6–Dominique 2, 'h1d3' Huguette 1–Dominique 3, 'both'; strongpoints.js MORE). They carry marches, retakes and cut-offs only: which fronts open still follows the original lines (FRONT_LINKS), and distances to Claudine (DIST) are unchanged.
3000 battles at track −6, 60% player (French / Viet Minh): today 50.9 / 53.0; h6d2 54.1 / 50.8 (profiles 50/70 French 44.7/62.7, Viet Minh 45.7/51.6; both at 60% Viet Minh 46.8; best fixed plan Gabrielle 53.2); h1d3 50.9 / 52.7; both 53.8 / 50.7.
Per battle (400): cut-offs today 0.77, h6d2 0.95 (at Huguette 6 0.31 against 0.13), h1d3 0.78, both 0.95; moves along Huguette 6–Dominique 2 about 0.3 a battle; nothing ever used Huguette 1–Dominique 3 (both are the last positions of their fronts, so nothing is behind them to cut off).

## Fronts joined along the new lines (2026-12-28 21:13, test only)

`linksOpen` (off): the extra lines between strongpoints (moreLinks) also join their fronts. FRONT_LINKS is rebuilt from its base for each battle (engine `joinFronts`), so Dominique opens once the Viet Minh hold a Huguette position and the reverse, and Viet Minh units can march between the two fronts.
3000 battles, 60% player (French / Viet Minh), track −6: Huguette 6–Dominique 2 55.7 / 49.1 (Claudine 10% of battles against 15%); Huguette 1–Dominique 3 53.1 / 51.5; both 55.9 / 49.0. Track −5: Huguette 6–Dominique 2 52.3 / 52.7 (profiles 50/70 French 43.4/61.4, Viet Minh 46.8/52.2; both at 60% Viet Minh 47.8); both 52.4 / 52.7.
Dominique opens on turn 6.6 on average instead of 7.4; Huguette 5.3 instead of 5.5. The computer Viet Minh spread over more open fronts, so fewer battles end at Claudine; the French gain about 5 points until the track moves to −5.

## Playtest analysis: today against Huguette 6–Dominique 2 joined, track −5 (2026-12-28 21:21)

1000 computer battles each (French skill 0.6, Viet Minh 0.56). Today = track −6, no Huguette–Dominique line; proposal = moreLinks 'h6d2', linksOpen, track −5.

| | Today | Proposal |
|---|---|---|
| French wins | 52.6% | 53.0% |
| Viet Minh win at Claudine / by the track / after turn 12 | 14.2 / 10.7 / 22.5% | 9.2 / 13.0 / 24.8% |
| Dominique opens on turn (avg) | 7.2 | 6.5 |
| Claudine opens on turn (avg, 13 = never) | 10.6 | 11.0 |
| Huguette 1 / Claudine 5 / Claudine 1 lost at the end | 64 / 34 / 14% | 59 / 27 / 9% |
| Main assaults at Huguette / Dominique / Claudine per battle | 2.19 / 1.75 / 0.49 | 2.39 / 1.87 / 0.31 |
| Cut-offs / units cut off / rear guards / retakes per battle | 0.79 / 4.2 / 0.66 / 0.94 | 0.98 / 5.1 / 1.04 / 1.13 |
| French positions held at the end | 7.3 | 7.6 |
| Close finishes (track within 2 after turn 12) | 16.2% | 17.0% |

Unchanged: length 11.8 turns, 26 fights, 14 French and 37–38 Viet Minh units destroyed, 0.56 lead changes a battle, about 11 deep arrivals a battle.

Pacing (both): the track averages −9 after turn 2, bottoms out near −12 on turn 6, then climbs to about −4 by turn 12. Outer positions first fall on turns 5.5 (Anne-Marie) to 8.4 (Béatrice); inner positions on turns 9.5–11. The Viet Minh almost always come from behind: a French comeback after the track was +4 Viet Minh happened in 0.2–0.5% of battles.

What each piece is worth (3000 battles, proposal, 60% player French / Viet Minh): as is 52.3 / 52.7; computer French never retake 41.2 / 62.3 (retakes and cut-offs are worth about 10 points to the French); computer Viet Minh never leave rear guards 53.6 / 50.7 (about 2 points); no temperaments 56.9 / 47.9 (temperaments cost the computer French about 4–5 points); French temperament scaled ×0.5 52.2 / 52.4, ×0.3 51.8 / 52.8 (new setting `aiMoodF`, left at 1).

Correlations over 2000 proposal battles (French win rate): opening at Anne-Marie 50.7%, at Béatrice or Gabrielle 53.8%; Bigeard used 53.1%, not 52.7%; Viet Minh temperament makes no difference (52.1–53.6%). Battles with cut-offs or rear guards, and the French temperament buckets, mostly reflect how far the Viet Minh got (the French temperament is only drawn when a retake is first on offer), so they are not causes.

## French temperaments, deep arrivals +3, livelier opening (2026-12-28 21:30, test only)

Baseline: the proposal (Huguette 6–Dominique 2 joined, fronts open along it, track −5). Temperaments are now drawn at each side's first plan, so every battle has one (before, the French one was drawn only when a retake was first on offer, which biased the earlier breakdown).

`aiMoodWide` (off): the French temperament also sets Ammo kept back (±1.5) and how soon a hopeless garrison falls back (danger 5 ± 2.5, HP limit 2 ∓ 1). 1500 battles by temperament (French win; fall-backs, retakes, French units lost a battle): as before careful 55.2% (3.3, 1.15, 14.3), middle 51.5% (3.3, 1.16, 14.2), stubborn 58.3% (3.0, 1.21, 14.1) — the temperament barely changed behaviour; wider careful 50.1% (5.4, 1.42, 13.8), middle 52.1% (3.2, 1.17, 14.2), stubborn 53.7% (2.7, 1.24, 14.6). 3000 battles: 50.9 / 52.3.

Deep arrivals +3 (on the wide baseline): 61.7 / 41.6 at −5; 55.4 / 48.1 at −3, and Claudine endings fall to 6%. Left at +2.

Livelier opening, 3000 battles (French / Viet Minh) and 800-battle pacing (first position falls on turn; positions lost by the end of turn 4; track after turn 4):
- today's proposal at −5: 50.9 / 52.3; turn 4.0; 1.24; −10.4.
- quiet turns score only from turn 3 (`quietFrom`): 41.3 / 62.5 at −5, 54.3 / 49.5 at −9; pacing unchanged (turn 4.0, 1.24), only the track moves.
- outposts start at Works 1 (`outpostWorks`): 44.7 / 58.9 at −5, 50.9 / 53.2 at −7; turn 3.8; 1.35; Claudine endings 12%.
- 3 more supply on turns 1–3 (`earlySupply`): 37.2 / 66.7 at −5, 49.1 / 54.3 at −9; turn 3.6; 1.66; Claudine endings 16%.
- forcing the pace as a Viet Minh choice (`earlyLoan`: +3 supply on turns 1–3, −2 on turns 4–8; the computer does it when bolder than 0.3): 51.3 / 51.1 at −5; always forcing it 51.5 / 51.1, turn 3.7, 1.62, track −8.7 after turn 4. Balance-neutral, so it is a real choice rather than a free boost.
Live rules after this change (temperaments now drawn at the first plan, which also changes the random stream): 3000 battles, 60% player French 52.2, Viet Minh 53.5 (was 50.9 / 53.0).

## Wider French temperaments on; Force the pace as a card (2026-12-28 21:48)

On: `aiMoodWide` (owner). Rules stay at the Dominique 2–3 and Éliane 1–4 lines, track −6, inner arrivals +2; the Huguette–Dominique proposal is dropped (settings stay off). 3000 battles, 60% player: French 51.2, Viet Minh 54.3.

Force the pace (`earlyLoan`; test, off): +3 supply on turns 1–3, −2 on turns 4–8 (`loanBack` 5). As a rule the computer takes when bolder than 0.3: 8000 battles Viet Minh player 53.7% (always 54.1%, baseline 53.8%), so balance-neutral. As a card (`earlyLoan: 'card'`, card `forcepace`, count 0, dealt into the Viet Minh opening hand, playable on turn 1 only, removed afterwards and never reshuffled): never played 51.4%, bold computers 51.4%, always played 52.0% (8000 battles for the first two) — about 2.4 points below the rule version even when unplayed, cause not found (hand-size checks for Supply column, the draw room and the card clean-up were made to ignore it, with no change). Paying back over 4 turns instead of 5 with the card always played: 49.9 / 53.7.

## Mobile reserve (2026-12-28 21:55)

The Mobile reserve (1 Ammo, once a turn, not at Claudine) sends the strongest unit at Claudine (Legion Attack 3, Paratroops 3, Chaffee 4) to fight at one front and brings it back. It adds its Attack to the Defence, absorbs damage and adds 1 defensive fire: far more than a 1 card for the same price. The computer French place it 6.3 times a battle (number cards 1: 4.7, 2: 5.1, 3: 4.7), on the most dangerous front. At 2 Ammo: 39.9 / 64.3; at 3 Ammo: 30.3 / 73.3 — the French defence leans on it heavily. Assault cards: at most one per front (setAssault), the French see which fronts have one, not its value (by design; 0 feints and Dummy positions are the bluffs).

## Mobile reserve without defensive fire (2026-12-28 22:02)

Owner: the Mobile reserve unit adds its Attack but no defensive fire (`RULES.mobileFire` false). Alone it costs the French about 15 points (36.5 / 65.2 at track −6); the track now starts at −11. 3000 battles, 60% player: French 51.1, Viet Minh 51.4; profiles 50/60/70 French 46.2/51.1/57.8, Viet Minh 46.1/51.4/56.6; both at 60% Viet Minh 49.7; Claudine endings rise to about 21% (from 14%). Best fixed plan Béatrice main assault 55.3% (2000 battles, watch). VERSION updated.

The reveal animation shows every front's card at once, one card per front; its title and labels now say so ("Dominique front: 2").

Last game (game-2026-12-29T05-13-41, French player against Regular, seed 608586819): no refused moves or script errors; every track move matches a logged event; supply for deep arrivals and the Mass levy (+2) charged correctly; French win by 15 after the computer Viet Minh (temperament 0.50) rushed every turn. One fix: the "New game" and "Rules in play" notes were logged after the computer's opening moves; they now go first and entries are renumbered.

## Cards turn over front by front (2026-12-28 22:11)

Owner asked for the Assault and Reserve card animation point by point. The reveal is now one log entry per front (`data.reveal: {front, assault, reserve, dummy, main}`, with `point` so the map moves there), each just before that front's fight; a front with only a Reserve card or a dummy gets one too. The old all-fronts "Cards turned over" entry is kept as a debug note for log analysis (t41 still reads it) and is skipped in playback.

Last game read (French player, won by 15 from track −6, old rules with Mobile fire): the Viet Minh computer lost 13 of 27 fights and drew 6; four were lost by 4 or more, two of them main assaults on Béatrice (6 v 15, 4 v 12). Against 400–500 simulated battles at the same rules this is ordinary Regular play (it loses 41–43% of its fights, 20% by 4+, 16% of main assaults by 4+). The result itself is rare: a 60% French player ends at −15 or lower in 9% of battles (70%: 18%, 80%: 22%). Read: a strong French game, not a balance tilt; the computer's hopeless attacks are a standing weakness (one in five fights), a candidate fix that would need the track re-tuned. Tool: /home/claude/t/t42.mjs (start, mobileFire, games, French skill).

## Computer assaults: attack, feint or hold (2026-12-28 22:19)

Owner asked for feints, holding and a better main-assault choice, by temperament. `RULES.aiAssault: 'smart'` (ai.js `commitSmart`; false = the old commitV). Per front the edge as read = Attack − (Defence + Works + Hold) − 1 for an expected Reserve card, plus a misreading of ±3·(1 − skill). Attack where edge ≥ −1.5 − temperament (−1 more late: turn 9+ and behind); card 3, or 2 where the edge is already 2+ and the commander is not bold (every point over the defence is damage). Feint (0) at most twice, where edge ≥ attack line − 1 + 0.5·temperament, with chance 0.45 + 0.3·temperament. Otherwise hold (no card). If nothing attacks, a bold or desperate commander still goes in at its best front. Main assault: biggest edge + card, a bold commander adds the ground's value (Claudine 3, inner 1), +0.5 for the planned focus; a hunch (random among real attacks) with chance (1 − skill)/2. One debug note a turn lists every front's choice and edge. The attack line itself hardly matters (−1.5, −3, −4.5 all ≈ 67% French); card size was what mattered: "just enough" cards made it passive (French 68%), full cards made it strong.

Effect (400–500 battles, French 60%, track −11): Viet Minh fights a battle 26.6 → 22.6; lost 40% → 25%; lost by 4+ 19% → 7%; French win 47% → 34%; Viet Minh 60% player 67%. Owner chose supply 11 + turn with track −12 (other option: track −17 alone, 50.0/51.2, Claudine 28%). Result, 1500 battles: profiles 50/60/70 French 45.3/51.3/57.0, Viet Minh 47.5/52.3/53.8; both at 60% Viet Minh 51.5; Claudine endings ~18–20%. Fixed plans (800): none over 55 (Béatrice 54.5, Anne-Marie 53.6); orders always wave 27.5, bombard 42.6, infil 37.9; French always stand 40.1, cover 31.3, counter 33.3. The Viet Minh skill curve is flatter now (47.5 → 53.8): good assault choices are made at any skill. Tools: /home/claude/t/t42.mjs (fight quality), t43.mjs (quick side win, --set style args).

## Computer bluffs its main assault (2026-12-28 22:30)

Owner: bluff the main assault on a feint about 1 turn in 4 (by temperament), and only rarely two turns running. In `commitSmart`, after the main assault is chosen: if a real attack has edge 1+, the main assault may go on a feint instead (an existing 0 card, or a 0 added on a held front whose edge is at most `RULES.aiBluffReach` 3 below the feint line). Chance where possible 0.3 + 0.25·temperament (boldest ≈ 0.55, most patient ≈ 0.05), a quarter of that the turn after a bluff. `RULES.aiBluff`, `aiBluffLate` (bluffs also late and behind; without it the boldest bluffed 1 turn in 6.8), stat `bluffs`, note "a bluff: a feint at X, the real blow at Y". Measured (600 battles): 1.8 bluffs a battle; boldest third 1 turn in 4.5, most patient 1 in 15.5. First reach 1 and chance 0.15 + 0.1·t gave only 1 in 20: most turns have no feint front safe enough.

Bluffs make the computer stronger (French 60% 51.3 → 48.7 at −12), so the track starts at −13. 1500 battles: French 45.6/52.1/58.2, Viet Minh 46.8/50.4/52.7; both at 60% Viet Minh 47.1. Fixed main assault (800): Béatrice 54.9, Isabelle 53.0, Gabrielle 51.1, Anne-Marie 50.0. Béatrice is at the edge of the 55% line: watch.

## Two-attack setups (2026-12-28 22:38)

Owner's cases, in `commitSmart` main-assault choice (plan names are stats `plan_*`):
1. `equal`: the two best real attacks within 1.5 edge: main by a toss, a bold commander leaning to the more valuable ground.
2. `honest`: the strong attack is the main assault, the weaker ones split the Reserve cards (default; also every turn with one attack).
3. `bluffWeak`: the weaker real attack (edge −1 or better, 1.5+ below the best) is the main assault while the strong one (edge 1+) goes in unmarked.
4. `bluffFeint`: the 22:30 feint bluff.
Bluff chance where possible 0.3 + 0.25·temperament (a quarter the turn after a bluff); with both bluff kinds open, a toss between them. `hunch` and `fixed` as before. Share of Viet Minh computer turns (400 battles): honest 60.2, hunch 12.9, equal 9.6, bluff on a feint 10.8, bluff on the weaker attack 5.2 (bluffs 16%).
Balance unchanged at −13 (1500): French 45.5/52.7/59.3, Viet Minh 47.3/51.7/53.9, both at 60% Viet Minh 47.9. Fixed main assault (800): Béatrice 54.5, Isabelle 54.4, Anne-Marie 53.6, Gabrielle 51.3.

## Drains, three fronts, patterns, all-ins, dummies, learning (2026-12-28 22:50)

Owner asked for all the missing cases; for "dummy positions for both sides" chose a new French card.
- **Ammo drain** (`aiDrain`): no front with edge 1+, French Ammo ≥ 5 (`aiDrainAmmo`), not late: feints only on up to 3 fronts (edge ≥ feint line − 1), main on the best, plus the Dummy positions card on a held front if in hand. Chance 0.45 − 0.2·temperament (patient more). 2.6% of turns.
- **Three fronts**: two cards with a real attack among them: a third front gets a feint, chance 0.3 + 0.2·temperament. 2.2% of turns (most turns already have three or more marks).
- **Patterns** (`aiPatterns`, history in `s.aiMains`): double bluff (last turn's fake main front has a real attack at edge ≥ −0.5: real main there, 0.35 + 0.2·t) 1.5% of turns; steady (last turn's honest main still within 1.5 of the best: stays, 0.5 − 0.2·t) 9.6%; each steady turn raises the bluff chance by 30% (up to 3), and the note says when a bluff breaks a streak.
- **All-in** (`aiAllIn`, planV): late with the track within 5 (`aiAllInReach`) or Claudine one step away, chance 0.35 + 0.3·t; or a bold commander (t > 0.4) 6% a turn from turn 4. Only if it pays: units come only from neighbouring fronts that would not win anyway, and the combined push reaches edge 3 (`aiAllInEdge`). No decoys or bluffs; easy attacks (edge 1+) elsewhere still go in with up to 2. 7.4% of turns. The first version (everything to one front, everything else holds, any late turn) cost the Viet Minh about 9 points (French 60% 64%).
- **Dummy positions** (Viet Minh): kept for the commit (smart mode), played in drains and in half the bluffs.
- **Dummy garrison** (new French card `decoy`, 1 Ammo, art `hollow`, count 1): at a position held, through the next Viet Minh turn they see one more unit (shown to a Viet Minh player as Colonial infantry; the French player sees a 🎭 mark). Found out when attacked (log, `learnV.fakes`, stat `decoysFound`); dropped at the end of the turn after. French computer plays it (70%) on the most threatened thinnest target. Played 2.8% of turns, found out almost every time: it rarely deters, since it goes where the attack was coming anyway.
- **Learning** (`aiLearn`): French `learnF.mains/marks` {n, fake}: a main assault was a bluff if its card was 0 or it failed while another front's fight won; a mark was empty if no card or a 0. Trust = 1 − min(0.8, 1.5·fake/(n + 3)); the main-assault (+2) and mark (+1.5) danger bonuses scale by it. Viet Minh: a French unit at a front with a dummy reads as +3 less doubt, doubt = min(2, 4·found/max(4, turn)).
Balance at −12 (1500): French 45.0/52.7/58.3, Viet Minh 45.0/50.6/55.3; both at 60% Viet Minh 48.3. Fixed (800): main assault Gabrielle 54.1, Isabelle 54.0, Béatrice 52.8, Anne-Marie 50.4; orders wave 30.1, bombard 40.4, infil 36.4; French stand 41.6, cover 30.8, counter 35.8. Small comparisons (600 battles, decoy removed) moved by ±3 from deck desync alone: trust only the 1500 runs.
Turn shares (Viet Minh computer, 400 battles): honest 41.8, hunch 10.9, steady 9.6, all-in 7.4, equal 5.9, drain 2.6, double bluff 1.5; bluffs 19.0 (feint 13.0, weaker attack 6.0); three fronts 2.2.

## Feints at most 2, drains at any Ammo, dummies French only, Dummy garrison soaks (2026-12-28 23:03 / 23:04)

- `RULES.feintMax` 2: at most two 0 Assault cards a turn, for the player too (canAssault refuses a third; panel text says so). The computer's drains (were up to 3), third-front feint and bluff feints all respect it.
- `aiDrainAmmo` 0: the computer may drain whatever the French Ammo. Drains rose from 2.6% to 6.1% of its turns.
- Read "viet has feints but no dummy garrison" as: the Viet Minh fake with feints only. The Viet Minh Dummy positions card is out of the deck (count 0, kept in cards.js; 0 played in 200 battles). Rules text updated.
- Dummy garrison now soaks up `RULES.decoyHp` 2 damage before the real defenders when found out by an attack (no Defence, no defensive fire); log line says how much. About 1.2 damage soaked per dummy found.
Balance after both, at −12 (1500): French 45.1/50.7/56.5, Viet Minh 48.1/51.9/56.0; both at 60% Viet Minh 51.9. Fixed main assault (800): Isabelle 55.0 (on the line, watch), Anne-Marie 54.0, Béatrice 53.0, Gabrielle 52.3. Before the soak (feint and drain changes only): French 50.0, Viet Minh 52.7.

## Two Dummy garrison cards, smarter French dummies, deeper notes (2026-12-28 23:09 / 23:10)

- Dummy garrison count 1 → 2 (read "add 2 copies" as two in the deck). Played on ~5% of turns, found out almost every time.
- That made "Viet Minh main effort always Gabrielle" 56.3 (800) / 57.2 (1600): a fixed attacker ignores the dummy, so the French computer's 1 Ammo was wasted. Fixes: the French computer only places a dummy where the Viet Minh edge as they read it is −1 to 2.5 (one more unit could tip them to holding), never on this turn's main assault front, and learns: chance 0.7·(1 − min(0.9, found/(played + 1))). Not-attacked dummies are counted (`learnF.decoy.held`, stat `decoysHeld`, a note when taken down).
- Debug notes added: French dummy decision (place, their edge there, played/found/held so far, chance, played or kept); a per-turn learning note (main assaults and marks seen, bluffs and empties, trust values, dummies, Viet Minh doubt) with full data; the Viet Minh assault note now names the attack and feint lines and doubt, and its data has shape, drain/all-in flags, last 4 main assaults, supply left, French Ammo and the bluff chance.
- Balance at −12 (1500): French 48.3/55.2/58.0, Viet Minh 47.2/51.4/53.5; both at 60% Viet Minh 48.9. Fixed main assault (1600): Gabrielle 55.4, Béatrice 54.8, Isabelle 54.5, Anne-Marie 51.9. French 60% and fixed Gabrielle are both just over 55, within one standard error (~1.2): watch. If they hold there across more runs, the fix to try first is Gabrielle's opening (the siege opens there with Works 1).

## Lookahead, Viet Minh first (2026-12-29 14:00)

Owner asked for lookahead after hearing both computers decide one turn at a time by rules of thumb. Started with the Viet Minh main assault (`RULES.aiLook` 'V' or 'both'; 'both' reserved for a French one). In commitSmart, after the setup and main assault are chosen and with chance = skill: up to 4 candidates (the chosen main, then the marked fronts by edge); each is played out `aiLookN` 3 times on a structuredClone of the state inside `dryRun` (no log): set the main assault, choose the order, commit, French computer commitF at `aiLookSkill` 0.57, resolve. Score = track change toward the Viet Minh (±15 if the battle ends). It switches when a candidate beats the chosen one by `aiLookAt` 0.5. Not simulated: the French plan step (their cards, retakes, pull-backs), which it cannot see. French dummy garrisons are made real Colonial infantry in the copy, so it cannot see through them. Note text: "on a closer look …" with every candidate's score; data `look` {score, before, after}; stats `looks`, `lookChanged`.
Effect: lookahead on ~35% of the computer's turns, changing the main assault on ~16%. Cost small: 30 battles 0.2 s → 0.4 s. Balance at −12 (1500): French 44.8/50.2/55.1, Viet Minh 50.5/52.9/55.4; both at 60% Viet Minh 50.8 (before: French 60% 55.2, Viet Minh 51.4). Fixed (1600): main assault Gabrielle 55.8, Isabelle 55.5, Anne-Marie 53.9, Béatrice 53.9 (fixed plans skip the lookahead); orders wave 30.8, bombard 42.3, infil 40.1; French stand 39.9, cover 30.8, counter 35.3. Gabrielle has now been just over 55 in three runs: the next thing to look at.

## Assault cards a turn, French lookahead, Gabrielle (2026-12-29 14:11)

**Assault cards shown (1 or 2?)**: correct, not a display fault. Viet Minh computer, 200 battles: cards a turn 0: 1%, 1: 31%, 2: 43%, 3: 22%, 4: 3%; fronts it could use 2: 13%, 3: 40%, 4: 42%, 5: 4%. Average 1.3–1.4 on turns 1–3 rising to 2.6–2.7 on turns 10–12. Reasons: it holds where it cannot win (since 22:19), at most 2 feints (23:03), and real cards cost 2–3 supply each. The map shows one face-down mark per front with a card.

**Gabrielle**: its `def: 1` in strongpoints.js is not used by the engine (tried def 2: identical results). Real opening: 2 Colonial, Works 2 (1 when the opening outpost), one position, and taking it opens both Huguette and Dominique. `RULES.gabrielleWorks` 1 (engine newState): Works 3, or 2 as the opening outpost (history: the best-built position). Alone: fixed Gabrielle 55.8 → 52.6, every fixed main assault ≤ 52.6; French 60% 55.7, Viet Minh 47.1 (needs the track).

**French lookahead** (`aiLook` 'both'; `lookF`/`playOutF` in ai.js): with chance = skill, a retake (aiRetake hard) or a pull-back (aiRetreat) is tried on copies with and without it (`aiLookN` 3 each), played through this turn's commit and fights and the whole next turn (both computers, no lookahead inside the copy, `noLook`), scored as track spaces on the French side (±15 at the end). It drops a retake when leaving it scores 0.5 (`aiLookAt`) better; for a pull-back it can overturn the rule either way. Notes "a closer look at retaking / pulling back from …" with both scores; stats `looksF`, `lookChangedF`. 150 battles: 335 retake looks, 90 dropped (27%), retaking averaged +1.8 over leaving; 36 pull-back looks, 15 changed, pulling back averaged −0.8 against holding. About 2.3 looks a battle; 100 battles 1.7 s → 2.8 s. On its own it did not make the French measurably stronger (French 60% 49.7 vs 50.2, Viet Minh 53.4 vs 52.9: noise).
**Viet Minh lookahead** now skipped inside any copy (`noLook`).

Together at −11 (1500): French 45.7/50.0/56.7, Viet Minh 49.2/52.0/55.3; both at 60% Viet Minh 47.1. Fixed (1600): main assault Anne-Marie 53.9, Gabrielle 53.8, Isabelle 53.3, Béatrice 52.9; orders wave 30.6, bombard 38.4, infil 39.4; French stand 39.6, cover 31.4, counter 38.1. At −10: French 47.6, Viet Minh 54.5.

## Contested positions only fall back; feints shown clearly; header tidy (2026-12-29 14:24 / 14:28)

- `RULES.contestedHold` (engine `underAttack(s, id)`: the position is the target of a front with Viet Minh units). From such a position canMarch into Viet Minh ground and canCounter (counter-attacks and attacks on rear guards) are refused: "Units under attack cannot go forward: from here they can only fall back to a French position." Marching to French positions is unchanged. (The name `contested` was already taken by the old contest-points function.) Balance identical to the decimal (1500/1600 runs): the French computer already avoided it (`busy`); this only binds a human French player. Headless test t51: Dominique 2 under attack cannot retake Béatrice but can fall back; Éliane 1 can retake. The s19 browser test's first scenario used the Éliane 1–Dominique 2 line dropped on 12-28 20:48; now uses Dominique 3.
- Feints vs real: reveal log "a FEINT (Assault card 0)" / "a REAL assault (Assault card N)"; fight log the same after the front name; reveal spotlight title "🎭 a FEINT" / "⚔ a REAL assault (+N)" with a dashed grey FEINT card or a glowing REAL card; fight spotlight title adds "· 🎭 FEINT" / "· ⚔ real (+N)"; results window tags each fight; Viet Minh player's map marks "🎭 FEINT (card 0)" (hatched, dashed) / "⚔ REAL ASSAULT: card N"; main-assault picker labels "🎭 feint" / "⚔ real, card N".
- Header: one row of Turn · Ammo/Supply · Victory track · Siege (grid `auto auto minmax(240px,1fr) auto`; the long win rule and the track scoring are in the track's tooltip, "Next draw" in the Siege tooltip; short line "Viet Minh win at 12 · after turn 12, the marker's side wins"); one controls row: order · Replay ▾ · Playback on/off · ☰ Game ▾ (New game…, Log, Rules, smaller/bigger header) · zoom 🔍 − slider + % ⟲ · ✥ Move. The floating "Compact header" button is gone (now in the Game menu). 1400 px wide: 357 px tall → about 140. Checked at 1400, 900 and 500 px and in the smaller header.

## Siege into the header; side panels condensed (2026-12-29 14:38 / 14:39)

- The map's siege panel (`.forecast`, board.js) is built but hidden; the header's Siege box now shows "💣 Level n/5", three threshold tags (artillery +1 / air −1 / drop −1, lit when in force, each with a tooltip) and "Rises on turn n"; the box tooltip has the full siege text and the next draw. At ≤ 860 px the Siege box now stays (it was hidden), on its own row. `.forecast[hidden]` needs `display:none!important` (its own rule sets flex).
- Main assault window (orders.js): one note line, the face-up boosts as coloured tags, and the orders as a 4-column grid (your order ↓, theirs →), each cell "Atk +5", "Def +4", "Works −1", "both −1" or "even", green when it helps you, red when it hurts, full wording in the cell tooltip; click a row to choose (✓ and outline). 548 px → 236 px tall at 1400×900.
- Turn panel (actions.js `todo`): one line per job (title, a short status, the front chips), the explanations in each row's tooltip; Viet Minh chips show 🎭 or ⚔n per card, the feint count and supply left. 343 px → 229 px.

## Main assault merged into the turn panel (2026-12-29 14:48)

The left-hand main-assault window is gone: `ordersWindow` now builds a `section.effort-window.in-panel` and puts it where the turn panel's main-assault line was (`todo()` leaves a `.todo-main` placeholder when there is a main assault; without one, the old one-line row stays, e.g. a Viet Minh player who has not picked one). Its head: "⚑ Main assault: X" and the order chosen (or the default); "–" folds it to that one line, "+" opens it again (the header's order button also opens it). The panel widens to 320 px while the grid shows and may be taller (max-height 100% − 200 px, scrolls inside). French panel at 1400×900: 449 px open, 247 px folded (before: two panels, 236 + 229 px).

## Tooltips as hover cards (2026-12-29 14:50)

New src/ui/hovercards.js (imported by main.js): any element with a `title` shows it as a `.hovercard` in the #tip card look (card colour, gold border, numbers and "Label:" lead-ins emphasised with tooltip.js `emphasize`) after 280 ms, next to the pointer and kept on screen. On first hover the title moves to `data-hover`, so the browser's grey tooltip never shows; it works for anything built later. Width by text length: under 45 characters fits the text (max 220 px), under 140 240 px, under 320 300 px, longer 380 px. Blank lines in a title make separate paragraphs (the track card: win rule, then scoring; the siege card: rises, thresholds, next draw). Not used on touch, over #tip, or for SVG titles; hidden on press, scroll and blur. The card and position hovers (#tip) are unchanged.

## Turn panel on the left, movable (2026-12-29 14:54)

`.act-panel` now starts at the top left (left 12 px). A grip strip (⠿ ⠿ ⠿) on top and the "Turn n · plan, then commit" heading drag it anywhere over the map (pointer capture; clamped inside the map area; not on screens ≤ 760 px, where the panel is in the page flow). Its place is kept in `localStorage` 'panel-spot' (survives refreshes and reloads); two presses on the strip within 400 ms put it back (the browser's dblclick is lost to the drag's preventDefault). Tested: drag 600×150 px, refresh keeps it, chips inside still click, double press resets.

## Ammo and Supply hover cards (2026-12-29 14:58)

panel.js supplyBlock: the French Ammo box's hover card gives Ammo now and the cap (whatever would pass 12 is lost), the next drop and how it is made up (air drop, airstrip or its loss, Siege 5, shot down), what Ammo pays for (Reserve cards, Mobile reserve, digging in, retakes and counter-attacks, cards) and the Or line. Each status chip has its own card (air drop; airstrip held at Huguette 6 or lost and how to get it back; Siege 5 flak; Shoot down). The Viet Minh Supply box's card: refill rule (11 + turn, at most 22, next turn's figure, Supply dumps), unspent lost, what it pays for (Assault cards, new units with +2 at an inner front, marches, saps, cards) and the Or line. All built from RULES, so they follow later changes.

## Test: no points for a quiet turn (2026-12-29 15:03, not applied)

`TRACK.quiet` 0 (1500 battles a line, current rules otherwise), 60% player vs Regular:
| start | French | Viet Minh | track endings |
| −11 | 16.0 | 85.5 | 36–38% |
| −15 | 29.7 | 73.3 | 20–22% |
| −18 | 39.7 | 62.1 | 11–12% |
| −21 | 49.7 | 50.7 | 5–6% |
| −23 | 57.1 | 44.9 | 3–4% |
The quiet-turn −2 is worth about 10 track spaces over a battle (about 5 quiet turns). Without it, −21 balances; Claudine endings ~18%, 76% of battles go to the end. The header track bar starts at −14 and would need widening. The computer's holds, drains and feint turns would no longer cost the Viet Minh anything, and its logic was tuned with the −2 in place.

## Test: scoring reshaped with no quiet-turn points (2026-12-29 15:08, not applied)

New test lever `TRACK.frenchHold` (engine end(), default 0): each End step the French gain it for every inner strongpoint (Huguette, Dominique, Éliane) they still hold whole, logged. All with `TRACK.quiet` 0; quick scans 600 battles, then 1500.
- deep (inner 3, Claudine 5 worth 5): balances near −28 (−29: 53.3 / 46.8).
- hold (frenchHold 1): balances near +4 (+2: 57.3 / 41.0).
- deep + hold: balances at 0. 1500: start 0 French 51.2, Viet Minh 51.4 (Claudine 15%, track 16–18%, to the end 67–70%); start −1: 52.9 / 49.5. Fixed (1200): main assault Isabelle 54.8, Gabrielle 53.3, Anne-Marie 52.6, Béatrice 52.2; orders 31.3/38.8/40.4; French 41.7/32.5/38.9: no dominant plan.
- deep + hold + kills (every 2 Viet Minh units destroyed −1): balances near +4 (1500 at +4: 53.5 / 49.8).
Current rules for comparison (1500): 50.0 / 52.0, Claudine 17%, track 10–11%, to the end 72–74%.
Read: deep + hold at start 0 keeps balance, puts the marker in the middle, and makes reaching 12 on the track a bit more common (pushing in pays); Claudine endings dip slightly.

## Test: deep push + kills, no quiet-turn points (2026-12-29 15:23, not applied)

`TRACK.quiet` 0, inner 3, claudine5 5, vietUnits 2. Scan (600): −14 26.3/72.5, −18 36.3/64.5, −22 49.2/53.7, −26 58.3/42.8. 1500: start −22 French 50.2, Viet Minh 52.6 (Claudine 17%, track 11%, to the end 72%); −23 53.3 / 50.0. Fixed (1200, −23): main assault Isabelle 52.1, Béatrice 49.8, Gabrielle 49.5, Anne-Marie 49.5 (the flattest yet); orders 29.2/36.9/38.1; French 44.2/34.8/40.3. Endings much like today's rules; the start stays far over (−22) and the header bar (from −14) would need widening.

## Test: higher deep-push values, no hold-out, no quiet points (2026-12-29 15:31, not applied)

Scans (600): inner 4 / Claudine 5 worth 6: −28 35.8/65.3, −34 50.2/49.5, −40 63.5/37.8. Inner 5 / 8: −36 40.3/59.7, −44 56.3/43.3, −52 69.0/32.2 (balance ≈ −40). Outer 0 / inner 4 / 6: −24 29.0/70.2, −30 45.3/55.2, −36 60.0/40.7 (≈ −32). 1500 at inner 4 / 6, −34: French 52.1, Viet Minh 49.7 (Claudine 17%, track 11–13%, to the end 70–72%); fixed main assault (1200) Isabelle 52.8, Béatrice 51.3, Gabrielle 51.0, Anne-Marie 49.9. Higher Viet Minh values push the balancing start further to the French side (each +1 on inner positions ≈ 6 spaces); only a French reward (hold-out, kills, quiet turns) pulls it back toward the middle.

## Test: inner 4 / Claudine 6 with a bigger French kill reward (2026-12-29 15:38, not applied)

`TRACK.quiet` 0, inner 4, claudine5 6. Scans (600): every 2 Viet Minh destroyed −1: −20 30.2/70.7, −26 43.7/57.7, −32 57.3/44.3 (≈ −29). Every one −1 (vietUnits 1): 0 22.7/78.0, −8 39.0/63.5, −16 56.3/46.0 (≈ −13). 1500 at vietUnits 1: −13 French 50.9, Viet Minh 52.1 (Claudine 14.5%, track 17–19%, to the end 67–68%); −12 49.1 / 54.1. Fixed (1200, −13): main assault Isabelle 52.2, Anne-Marie 51.3, Béatrice 50.9, Gabrielle 50.3; orders 30.6/38.7/42.0; French 42.3/32.7/38.9: none dominant. The engine counts kills in whole units (`vKills % vietUnits`), so between 1 and 2 there is no step without a code change.

## Test: stronger French units on top of inner 4 / Claudine 6 / 1 a kill (2026-12-29 15:45, not applied)

All with quiet 0, inner 4, claudine5 6, vietUnits 1 (that set balances at −13, Claudine endings ~15%). Scans (600), French / Viet Minh / Claudine endings:
- every French unit HP +1: −8 63.5/40.2/6%, −3 49.3/50.0/5%, +2 36.0/65.7/3% (≈ −3).
- every French unit Attack +1: −8 86.5/15.0, −3 80.5/23.3, +2 68.3/32.2, Claudine 1–3% (balance well above 0).
- Colonial infantry HP 3 → 4: −10 56.8/43.0/11%, −5 45.2/54.5/7%, 0 31.8/66.0/4% (≈ −7).
- Colonial infantry Attack 2 → 3: −6 64.2/36.8/5%, −1 53.7/49.5/3%, +4 43.3/60.0/2% (≈ 0). 1500: start 0 French 49.9, Viet Minh 53.7; −1 52.8 / 50.9; Claudine endings 3–4%, track 23–29%, French losses a battle 15.6 → 12.5.
Read: any buff that brings the start to 0 makes the French so hard to break that Claudine endings almost vanish (15% → 3–5%) and the Viet Minh win mostly by creeping the track to 12, because from 0 they need only 12 spaces. The start is in effect how far the Viet Minh must push; a centred marker without losing the Claudine ending needs a wider track (e.g. Viet Minh win at a higher number) or a display that shows the start as the middle, not stronger French units.

## New scoring applied, start drawn as the middle (2026-12-29 15:50)

Owner picked option 1 after the unit-buff tests: keep the 15:38 set and centre the marker by display only. TRACK: start −13, inner 4, claudine5 6, vietUnits 1, quiet 0 (outer 1, frenchUnit 1 unchanged). The quiet-turn log line is skipped when quiet is 0. Header track bar (panel.js): spans start − (win − start) to win, so the start (−13) is the middle; blue/red meet at 0 (the end-of-battle line), a dotted tick marks the start; heading "French ahead by 13" / "Viet Minh ahead by n" / "Level (French hold the line)"; short line "Red: the Viet Minh lead · right end: they win at once"; hover card: the win rule from TRACK and the scoring from TRACK. Rules screen rewritten to match.
Balance (1500): French 43.9/50.9/56.1, Viet Minh 49.8/52.1/55.4; both at 60% Viet Minh 48.0; endings Claudine 13–15%, track 17–19%, to the end 67–68%. Fixed (1200): main assault Isabelle 52.2, Anne-Marie 51.3, Béatrice 50.9, Gabrielle 50.3; orders 30.6/38.7/42.0; French 42.3/32.7/38.9.

## Longer track shown (2026-12-29 15:59, not applied)

Test lever `TRACK.line` (engine: the Viet Minh win after turn 12 only if the track is past it; default 0). The header bar now splits blue/red at `TRACK.line` and counts "ahead by" from it, so it follows. (a) start 0, win 25, line 13 is today's game renumbered: 600 battles French 48.2, Viet Minh 53.3 against 49.0 / 52.8 at today's numbers (small gaps: computer checks such as "late and behind" still use 0). (b) start 0, win 25, line 0: French 22.8, Viet Minh 77.8 (any net gain wins at the end). Picture sent: today, (a) and (b), marker 6 spaces in.

## Test: other French unit buffs and damage cards (2026-12-29 16:17, not applied)

Current rules (start −13), 600 battles a side; "balances near" = −13 + (French − Viet Minh)/4.4 (≈2.2 points a space from earlier scans). New test lever `RULES.cardDmg` {napalm, b26, guns105, bearcat, feign}: extra damage per French damage card (engine `dmgUp`), off by default.
| buff | French | Viet Minh | Claudine (F/V lines) | balances near |
| none | 49.0 | 52.8 | 17/14 | −13.9 |
| Legion HP 4→5 | 58.0 | 45.2 | 11/11 | −10.1 |
| Legion Atk 3→4 | 67.8 | 39.2 | 9/12 | −6.5 |
| Para HP 3→4 | 53.0 | 48.7 | 15/11 | −12.0 |
| Para Atk 3→4 | 58.8 | 46.0 | 9/10 | −10.1 |
| Chaffee HP 4→5 | 51.8 | 48.7 | 14/12 | −12.3 |
| Chaffee Atk 4→5 | 56.3 | 41.7 | 11/12 | −9.7 |
| Thai HP 2→3 | 50.3 | 52.8 | 15/14 | −13.6 |
| Thai Atk 1→2 | 53.0 | 50.2 | 16/13 | −12.4 |
| Napalm +1 | 50.3 | 51.7 | 16/14 | −13.3 |
| B-26 +1 | 51.2 | 51.0 | 17/13 | −13.0 |
| 105mm +1 | 53.7 | 50.0 | 15/13 | −12.2 |
| Bearcat +1 | 49.5 | 51.0 | 17/15 | −13.3 |
| Feigned withdrawal +1 | 50.0 | 52.3 | 16/14 | −13.5 |
| all damage cards +1 | 58.0 | 44.7 | 14/11 | −10.0 |
| all damage cards +2 | 60.8 | 43.5 | 13/11 | −9.1 |
| Legion Atk + cards +1 | 71.0 | 33.3 | 10/10 | −4.4 |
| Legion+Para+Chaffee Atk | 74.5 | 24.7 | 4/4 | −1.7 |
| Legion HP + Para/Chaffee Atk + cards +1 | 76.8 | 26.5 | 6/5 | −1.6 |
| Legion+Para+Chaffee Atk + cards +1 | 78.7 | 20.8 | 4/4 | +0.2 |
Checked at their own balance: Legion Atk + cards +1 at −4: French 50.2, Viet Minh 52.3, Claudine 5–7%, track 22–28%; all three Atk + cards +1 at 0: 53.7 / 47.8, Claudine 2%, track 23–25%. Same lesson as the colonial test: the nearer the start to 0, the rarer the Claudine ending (≈15% at −13, ≈6% at −4, ≈2% at 0). Damage cards are single copies, so each alone is worth ≤ 1 space.

## French damage cards +1 applied; longer Viet Minh side tested (2026-12-29 16:29)

Applied: `RULES.cardDmg` all 1 (Napalm 3 to every attacker, B-26 4, 105mm 3, Bearcat 2, Feigned withdrawal 3 more); card texts updated; the computer's "will this card kill the lone guard" check (ai.js) uses the new numbers. Start −10 first: French 44.2/50.4/58.3, Viet Minh 48.3/52.7/55.9, both at 60% 50.4, Claudine ~11%, track 19–22%; but fixed main assault Béatrice 55.8 (Isabelle 52.9, Annemarie 51.0, Gabrielle 50.7). Start −11 chosen: French 60% 52.6, Viet Minh 60% 51.1; fixed Béatrice 53.9, Isabelle 51.2, Annemarie 48.7, Gabrielle 48.3.

Tested, not applied: the Viet Minh outright win at 23 instead of 12 (start −10). Quick (600): 50.8 / 51.2, i.e. no balance change; adding Claudine 5 worth 10 −10.7, inner 5 −15.4, kills every 2nd −26.2, Main-force Atk 3 −21.1, Colonial HP 2 −15.6, Regional HP 2 −27.9 (all tip it to the Viet Minh, none needed). 1500 at win 23, −10: French 44.1/50.5/58.3, Viet Minh 48.2/52.9/56.0, both at 60% 50.1; endings change instead: track 5–8% (was 19–22%), Claudine 15% (was 11%), to the end 80% (was 67–70%). Fixed (1200): Béatrice 55.9, Isabelle 52.8, Annemarie 50.9, Gabrielle 50.3. The deep Viet Minh pushes that used to cash in at 12 mostly win at the end anyway (the marker past the line), so moving the win line out costs them little; it makes outright track wins rare and Claudine the main early win.

## Start 0 with Viet Minh win 23; Minefield; speed (2026-12-29 16:45)

**Start 0, win 23** (current rules otherwise, 600 a side): French 27.3, Viet Minh 71.0 (track 18–20%, Claudine 10–12%). The deciding line stays at 0, so from 0 the Viet Minh need only a net gain; win 23 only removes early track wins. Balancing it needs about 10 spaces of French strength, which (16:17 tests) costs most Claudine endings.

**Minefield** (built, card count 0 = out of the deck until the owner decides). Card `mines` (French, 1 Ammo, tactics, art placeholder 'wire'): on a French position, with or without units; a fake unit to the Viet Minh (fakes entry `mine: true`, shown even on an empty position, kept until it goes off or the position falls; French see "💥 Minefield"). Goes off when the Viet Minh attack the position (start of fight, before Attack/Defence) or walk into it empty: `RULES.mineDmg` 2 damage to the front unit only (no carry-over), logged; counts as a found fake for Viet Minh doubt. `RULES.mineDelay` 0 = armed at once (laid after the Viet Minh commit; allows "mine it and leave"), 1 = armed next turn. New `E.leadWith(s, f, i)` picks a front's front unit (no player UI yet). French computer: lays it where danger is highest, empty positions first (or, armed next turn, where the attack should come next turn), 75%, with a note. Viet Minh computer: into a front that shows an extra unit, sometimes sends its weakest unit first (0.25 + 0.5·doubt).
Tests (t52, 1000 battles a side, armed at once): no card French 52.8 / Viet Minh 50.5; 1 card (2 dmg) 54.1 / 51.8; 1 card (3 dmg) 54.8 / 51.0; 2 cards 50.1 / 50.1 (deck changes reshuffle every deal: ±1.6 noise). Per copy per battle: laid 0.34, gone off 0.34, kills 0.28 (3 dmg: 0.34), damage 0.45. Armed next turn (300): laid 0.36, gone off only 0.08 (the Viet Minh read the extra unit as real and go elsewhere: mostly deterrence), weak unit sent first 0.01. Read: balance-neutral within noise; each copy is worth about a third of a track space a battle; the bait game only appears when it is armed next turn, and then the computer mostly avoids the front.

**Speed**: 4080 elements, 2633 in SVG (1355 paths), 52 images (7.8 MP), map about 1810×3220 px, 12 filtered elements. Headless: drag frames 16.7 ms (no GPU here); a zoom step 465 ms (CSS var relayout ~74 ms, hills/links/scars redraw on 'moved' ~174 ms, run twice with the ResizeObserver). Done: 'moved' and resize redraws coalesced to one per frame in hills, links and scars (zoom step 465 → ~400 ms); hover card delay 300 → 120 ms (tooltip.js), plain hover cards 280 → 150 ms. The rest of the zoom cost is relaying out the CSS-zoomed lanes.

## Minefield in the deck; GSAP and PixiJS; map zoom as one picture; ground drawn by PixiJS (2026-12-29 17:00)

**Track** start −11 kept.

**Minefield** now only on a French position that is not under attack (refused with "Not on a position under attack…"), with or without units, one per position. Uses: mine a held position to weaken the attacker, mine and leave to counter-attack, or simply deter. French computer: per open front with Viet Minh units, mines the position under threat, or if that one is already under attack the next one in line, 75%. Tests (t52, 1000 battles a side): no card French 52.8 / Viet Minh 50.5; 1 card 53.4 / 52.7 (laid 0.27, gone off 0.19, kills 0.16 a battle); 2 cards 50.6 / 51.1. Weak unit sent first 0.02–0.06 a battle. Balance-neutral: **put in the deck, 1 copy** (art is a placeholder).

**Libraries** (vendor/, loaded as plain scripts before main.js, no build step): PixiJS 8.9.2 (global PIXI), GSAP 3.12.7 (global gsap) and its PixiPlugin. Licences in vendor/.

**Zoom as one picture** (src/ui/view.js): the map is laid out at only four sizes, one per zoom band (compact below 80% at 14.3, 80–105% at 19.5 = 100% unscaled, 105–120% at 21.9, 120%+ at 24.4). Inside a band the whole ground is scaled with a CSS transform; a `.sizer` holds the scroll area at the scaled size (ResizeObserver keeps it right when the map grows). While the wheel turns only the scale changes; the layout for a new band happens once, 220 ms after the wheel stops. Dragging a strongpoint in Move mode divides by the scale. Headless: a wheel step went from ~400 ms to one frame; drag unchanged at a frame (16.7 ms).

**Ground drawn by PixiJS** (src/ui/pixi-map.js): hills, terrain, finer zoom detail (.lod), woods and drawn marks (svg.deco) — about 1,290 shapes — are copied with their looks into one SVG, drawn to canvas tiles (≤4096 px, about 1.25× screen sharpness) and shown as Pixi sprites on a canvas under the strongpoints (`.map.baked` hides the SVG; hill names stay live text). Copied again only when the ground changes: a shape changes (MutationObserver), the map changes size (the old picture is stretched until then) or the zoom band changes. Village labels, axes and notes stay live. The map changes height as cards come and go, so expect about two copies a turn (~0.6 s each headless without a GPU; much less with one). Debug: console `[map] ground picture: … because: …`; `stats` export. Narrow screens and no WebGL keep the SVG.

**Effects**: `burst(lane, kind, side)` draws sparks, smoke and a flash on a Pixi canvas over the map, moved by GSAP: shell, hit, fire, assault, capture (side colour). Called from fx.js beside the existing markup effects. Skipped with reduced motion.

## Hover cards (2026-12-29 17:21)
Strongpoint hover card smaller: the big copy is scaled up to 1.15× and 75% of the window height (was 1.4× and 90%), copy 270 px and details 290 px wide (were 300/320). A card in the hand now shows its hover card in the middle of the screen, just below the header if tall (tooltip.js showTip), not beside the pointer.

## Map drag smoothing; history pass (2026-12-29 17:23–17:25)
**Drag** (view.js draggable). Traced a drag (Chrome trace): each drag started and ended with a full restyle of ~2,900 elements (~60 ms each) because panning set `cursor`/`user-select` (inherited properties) through a class on <body>, and `.panning .ground{will-change:transform}` turned the whole map into a new layer to be drawn again. Now: no class change on the map at all; a see-through `.pan-cover` over the window shows the grabbing hand; text selection is stopped on mousedown. Motion is eased towards the pointer each frame (EASE 0.5), since the mouse reports unevenly (2–3 moves in one frame, then 1), and a quick flick glides on (FRICTION 0.9); a wheel or press stops the glide. Headless drag: style recalc 118 ms → ~1 ms, main-thread work 583 → 88 ms, worst frame 66.7 → 16.8 ms.

**History** (new src/data/history.js; no rule changes):
- POINT_STORIES: a story for every position (positions of one strongpoint used to share one), from the siege's record (Béatrice 13 March, Gabrielle 14–15 March, Anne-Marie 17 March, Dominique 30 March and Brunbrouck’s guns, Éliane 1 retaken 10 April, Huguette 6 break-out 18 April, Huguette 1 and the 2 BEP counter-attack 22–23 April, the Éliane 2 mine 6 May, Isabelle’s break-out 7–8 May). Used by the map hover cards (board.js, main.js hoverPoint).
- Units have historical formation names (unit `name`, show only): the first garrisons by position (GARRISON_NAMES: 5/7 RTA on Gabrielle, 3/13 DBLE on Béatrice, BT 3 on Anne-Marie, 3/3 RTA on Dominique, 1/4 RTM on Éliane, 1/13 DBLE on Claudine, 1 BEP and 3/1 RCC at the command post, 3/3 REI and 2/1 RTA at Isabelle…), later arrivals in order from ROSTER (6 BPC, 5 BPVN, 2 BEP, 2/1 RCP, 1 BPC; Viet Minh battalions of the 304/308/312/316 divisions…), then "relief draft 2". Shown on the unit hover card; a unit card in the hand says which formation arrives next.
- CARD_LINES: a line of history on every card in both decks (hand card and hover card), in place of the old generic lines (FLAVOUR stays as a fallback).

## Zoom to 20%; the far country; one PixiJS world layer (2026-12-29 21:15)
- **Zoom** goes down to 20% (was 67%). Below 80% the map stays laid out at the compact size and is only scaled. When the whole country is smaller than the window it sits in the middle.
- **Room round the camp**: the ground now has 1.32 map widths of room each side and half a map height above and below (view.js pad, set from the map's size), so at 20% the whole valley and its hills fit the window and at 100% you can drag out into the hills.
- **The far country** (new src/ui/far.js, data in per cent of the map, -130…230 across and -50…150 down): eastern heights and western hills drawn as contour rings, woods, the roads out (RP 41 north-east to Tuan Giao, the Pavie Track to Lai Chau, west to Laos over the Tay Trang pass, the track east towards Muong Phang), the Nam Youm south, Division 351’s 105mm gun pits on the eastern and northern slopes, flak, and the assembly areas of Divisions 308, 312, 316 and 304 (57th Rgt). Names are page text (.place.far, sized to read at 20%): Operation Pollux and Lai Chau, RP 41 about 80 km, Tay Trang about 35 km, Hanoi about 300 km by air (Gia Lam, Bach Mai, Cat Bi), the 28 March raid on the western flak, roads cut by bombers and repaired at night. Not repeated: names the near ring already has (Muong Phang, Porter columns from China, Trucks from Tuan Giao…).
- **One world layer** (pixi-map.js): the PixiJS canvas is now fixed to the map window, behind it (.mapwrap.world: the window is see-through), and the world is moved and scaled to the ground on every scroll and zoom change (sync; called in the same frame by the drag and the zoom so it never lags; drawn only when something moved). Three layers: far (drawn from far.js: Graphics and ~160 wood sprites from one picture), outer (the near ring copied at ≤0.85× sharpness, the camp cut out), inner (the camp copied at 1.25×). This fixes the 17:00 copy, which cut off everything outside the camp map's edges (the outer woods, gun pits and flak marks had gone). Map labels kept out of the spreading of labels (follow.js) when they are .far.
- Headless: baked view vs SVG at 100% differs on 291 pixels of 1.05 million (edges); drag median frame 16.7 ms (software WebGL: ~6 ms a draw; on a graphics card far less).

## Map pass, trenches, contours, title screen, holder tint (2026-12-29 21:27–21:31)
- **Trench weights**: the lines use non-scaling-stroke, which in the copied pictures is measured in canvas pixels, so the ring round the camp (drawn at 0.73×) had lines about 1.7× heavier than the camp (1.25×). pixi-map.js copy() now multiplies those widths by the picture's sharpness R: every line is the same width on the map.
- **Trenches dug as the battle goes**: the network out in the hills (decor.js OUTER_SIEGE) is there from the start; the fixed lines that ran into the camp map (SIEGE) are gone (they crossed positions and doubled the others). follow.js draws an approach trench to each position, outposts included, only as far as it is dug (board.js trenchProgress): 0.2 while its front is open, 0.45 once Viet Minh units are at its wire, +0.15 for each point of Works sapped or shelled away, +0.04 a turn and +0.03 a Siege level; the side branch (forming-up trench) once past 0.7; a fallen position keeps its trench, dug to the wire. Example game: 4 trenches on turn 1, 12 by turn 6.
- **Contours joined**: relief.js's one height field now covers the whole far country (−135…235 × −55…155, 494 × 280 points; the far.js ranges are hills in it, the eastern heights highest), so the lines run on unbroken from the camp out to the edge; the separate PixiJS hill rings are gone and the ring picture covers the far country. Working out the field takes ~430 ms headless the first time at each zoom band (it was about half).
- **Landmark positions** (follow.js ANCHOR, kept beside the positions they belong with): Muong Thanh village by Claudine and the river (it had drifted to Isabelle), the Bailey bridge across the Nam Youm between Claudine and Éliane (was by Isabelle), Phase II (30 March, the five hills) east of the river by Dominique (was on the west side), Phase III (1–7 May) by Éliane (was by Isabelle). The duplicate "Ban Kho Lai" outside the map removed. RP 41 note moved down so it is not cut off.
- **Title screen** (new src/ui/title.js): the page opens on it instead of starting a French game: the two sides with a line each, the computer level, Rules. Game ▸ New game opens it too (with Back to the game). app.newGame still works directly (tests).
- **Holder tint**: French-held strongpoints have a faint blue ground, red creeps in from the top while under attack, lost ones a faint red (styles.css .lane.closed/.threat/.fall).

## Labels and sap marks (2026-12-29 21:46)
- Phase I (13–17 March, the northern hills) kept beside Gabrielle (follow.js ANCHOR); it sat in the map's top-left corner.
- One "Eastern heights": the far-country copy removed (far.js); the near one stays.
- Muong Phang (Giap's headquarters) moved from beside Béatrice to the far east, at the end of the track, "about 15 km east →" (far.js; removed from decor.js).
- The other trench width: the battle-scar "sap" marks (scars.js), drawn when sap steps are dug, were 3 px wide at 0.8 opacity in a darker red, next to 1.5 px siege trenches. Now drawn like the trenches: 1.5 px, the same red, 0.6 opacity.

## Selecting and playing a card made faster; preloading (2026-12-29 21:51–21:54)
Traced (Chrome trace and CPU profile, headless) selecting a card and playing it on a position. Found:
- Every refresh sent 'moved', and the hills redrew everything: the whole contour sheet (now the size of the far country), the names, and a contour picture for every card (--contours data URIs), which restyled all cards and made the ground picture be copied again (~1 s with the far country). hills.js now redoes each part only when what it depends on changed: names when their spots move, the sheet only for new contours (the same lines stretch when the map only changed size), each card's piece only if that card moved 6 px or more, and only from the contours that lie on the map (not the far country).
- The ground picture is copied again only for a real change in the map's size (over 4%; smaller changes are stretched) and only in a quiet moment (requestIdleCallback, at most 2 s late), not in the middle of answering a click.
- Result (headless): selecting a card ~120 → ~50 ms of main-thread work; playing a card ~600–1,300 ms → ~100–250 ms (the rest is restyling the redrawn cards).
- Tried and dropped: holding the map's size (min-height/min-width) so cards growing would not change it; the map's own min-size rules depend on the ground's, so it grew without end.

**Preloading** (new src/ui/preload.js, title screen): while the title shows, the paintings (49) are fetched and decoded, the fonts loaded, and the valley's contour rings worked out (relief.js now keeps the rings, which depend only on where the hills are, apart from the paths, which depend on the map's size; hills.js warmHills). A progress bar shows it; the side buttons open when it is done (or after 6 s at most). Headless: ~0.5 s.

## Animations and the playback bar (2026-12-29 22:05)
- **Libraries**: GSAP updated to 3.13.0 (all plugins free since 2025) with MotionPathPlugin, CustomEase, CustomWiggle, Physics2DPlugin, Flip, PixiPlugin in vendor/ (index.html loads them; licence note vendor/LICENSE-gsap.txt).
- **New src/ui/anim.js**: one fixed layer (#fx-layer) over the page, everything driven by GSAP, so nothing on the map is laid out again; timelines run at the playback speed (setSpeed); with reduced motion: no shake, short fades.
  - Playing a card (main.js handShot/flyTo): the hand card is copied before the hand is redrawn, lifts, flies on a curve to the strongpoint it was played on (or to the Ammo box for logistics/"Or", the Victory track for the rest), turns and shrinks, then lands: a ring in the side's colour, the strongpoint card squashes and springs back, a PixiJS burst, "＋ unit" for units, a shake for air and artillery.
  - Selecting a card: every place it can go pulses (CSS, compositor only).
  - Playback (fx.js effects → anim.playEntry): shells arc in from the hills (Viet Minh) or from the command post's guns (French) and explode with flash and flying debris, then the screen shakes; tracers for defensive fire; the attackers' stack lunges and a wash of colour; fights show Attack and Defence counting up side by side, the winner grows, damage numbers fly off both stacks, a shake sized to the damage; a capture flips the strongpoint card, drops a flag, slams a CAPTURED/RETAKEN stamp and shakes; air drops send a transport across with parachutes swaying down; digging draws a sap zigzag with puffs of earth; marches sweep chevrons; heals float crosses. A card played in playback swings into the spotlight. The old markup effects remain only as the fallback without GSAP.
- **Playback bar** (panel.js renderBanner): one strip — the seven phases as small chips, ⏮ ▶/⏸ ⏭, a timeline of this turn's steps as dots coloured by what happened (fight, fall, dead, dig, air, shell, hidden) that jump to the step when clicked (app.jump), speed, Skip and Always skip — and under it one line saying what is happening, with "Turn n · step/steps".
- Headless checks: full games both sides, no errors; selecting a card ~50 ms, playing ~150–250 ms of main-thread work, the flight itself on the compositor.

## Performance pass 2; playback bar ending and folding (2026-12-29 22:18–22:20)
- **Only what changed is redrawn**: watching the page's changes on a plain refresh showed every strongpoint's class, the map's class and ~250 map paths and labels being written each time. Now: a strongpoint's class is set only if it changed (board.js paint); the map's classes are only added to — setting the whole class each refresh had been dropping 'baked', so the hidden SVG ground was drawn again under the ground picture after every click; follow.js skips the whole bend when no strongpoint moved or changed size and no trench was dug further; the cards' pieces of the contour sheet are cut in a quiet moment (hills.js soon). A plain refresh now writes almost nothing to the map; playing a card ~120–250 ms of main-thread work headless (was 600–1,300 before 21:51).
- **Contours in a worker** (new src/ui/relief-worker.js; relief.js ringsLater): the rings for new hill positions are worked out off the main thread; the old lines stay stretched until they arrive. Title-screen preloading uses it too.
- **WebP paintings**: src/art/*.webp (quality 78, same 512 px; 2.6 MB → 1.1 MB), used everywhere (art.js, board.js, anim.js, preload.js, the title background). The .jpg files are kept on disk.
- **Map-picture cache: tried and dropped.** Pictures were stored in IndexedDB keyed by a hash of the SVG they come from, but the SVG differs from game to game (each hand and opening gives the strongpoints different heights, so the whole ground is laid out differently), so a stored picture was almost never used again, and storing them doubled the first copy's time (1.8 → 3.3 s headless). Instead the far-country picture is drawn at half the pixels (12 MP budget; it is backdrop): the first copy went from ~1.8 to ~1.2 s headless.
- **First animations**: the effects canvas is made once and kept (moved into each map window), and made ahead on the title screen with one of each shape drawn off screen (warmPixi); GSAP runs one of each kind of tween off screen too (anim.js warmUp). The opening playback waits for the first ground picture (at most 3 s, pixi-map.js groundReady) instead of starting while it is being made.
- **Playback bar**: playback ends as soon as only bookkeeping is left (supply and draws of the new turn), instead of stepping through it; a ▾ button folds the bar to a small strip in the bottom-left corner that keeps playing (remembered).

## Playback chip; an animation for every step; fight text; trenches (2026-12-29 22:33–22:39)
- **Playback bar only when opened**: while a turn plays out by itself only a small chip shows in the bottom-left corner ("Turn n playing out…", ▴ Playback, Skip). The full bar shows for the Replay menu (app.playTurn) or when opened from the chip (app.openBar), and ▾ folds it back. app.barOpen; cleared when playback ends. (Replaces the 22:20 fold setting.)
- **Every step animated** (anim.js others): Viet Minh Assault cards fly face down to each front named, "⚑ Main" pops on the main assault; "hold back" gets a headline; French Reserve cards fly face down into the camp; drawn cards rise from the bottom and drop into the hand; a new Siege level slams a big headline with a shake and pulses the header's Siege box; anything else shows its first words as a headline. Checked: every step of a turn's playback, both sides, now draws something.
- **Fight text**: the spotlight's cost line was squeezed into a column on the right of the cards (the stage is a flex row); it now has its own centred line. Title shortened to "⚑ Main assault on Anne-Marie · ⚔ real +3"; Attack and Defence count up in the middle of the cards with "attack wins by 9" / "defence holds by 5" under them (no separate badge over the strongpoint); the last line is "French −3 HP (1 lost) · Viet Minh −2 HP (1 lost)" (Viet Minh losses include defensive fire).
- **Trenches**: 1 px (was 1.5; sap marks too). Up to three approach trenches to each position, fanned 26–28° apart, the second starting once the first is 30% dug and the third at 55%; once a position falls, trenches run on from it towards each neighbouring French position (a stub at once, dug further as that position comes under threat). board.js trenchProgress now returns { progress, fallen }.

## Playback minimized; text placement; sap marks (2026-12-29 22:48)
- Playback stays minimized (the 22:33 chip) unless opened; the chip now also has ▶/⏸.
- Fight spotlight: the attackers, a flight arrow, the defenders, then under them the sums counting up and "attack wins by n", then the cost line. Damage numbers pop above (attackers) and below (defenders) the strongpoint, never over it; "＋ unit" and other numbers above it; the fallback fight badge sits above the strongpoint.
- Sap marks (scars.js) drawn exactly like the siege trenches: the same red, 1 px, 0.4, a zigzag of ±12 px every 34 px.

## Playback in stages, captions, thinner siege lines; fall-back heal test (2026-12-29 22:53–22:57)
- **Feint (answer)**: a feint still fights. Attack is the units plus Assault card 0 plus modifiers, against the full Defence; damage is exchanged as normal and the main-assault order applies on the main front. Only the French defensive fire is skipped (RULES.fireOnFeint false). At most RULES.feintMax (2) a turn.
- **Fall-back heal (test lever, off)**: RULES.fallBackHeal (default 0). A French unit that falls back from a position under attack gets that many HP back, up to full (engine march, debug log line). About 5 such pull-outs a game, ~2 of them by hurt units. Same 400 seeds, 60% vs Regular: +1 HP makes French 55.5% → 58.3%, Viet Minh 52.0% → 50.3%. It pushes French over the 55% target, so not applied.
- **Captions**: every animated playback step (anim.js caption) also shows its first sentence (≤96 characters) just above its strongpoint, or at the top of the map, unless a spotlight already says it. A card named in the words shows its painting in the caption; a Plan step with no card of its own flies that card in too.
- **Thinner siege and sap lines**: .siege 0.6 px (was 1), the inner siege 1.6 px (was 2.6); the sap scar matches.
- **Playback in stages**: the playback is shown as the stages it goes through, in order: Your moves (your own commit/draw) → ⚔ Battle · turn n → Turn n+1 begins → the other side's moves → Your turn. panel.js stagesOf/stageName; app.from is where the playback started. The bar's chips are those stages (click to jump); its dot timeline shows only what this playback plays, with gaps between stages.
- **Bar hidden during playback**: no chip or bar while a turn plays out. A card at the top of the map names each new stage ("⚔ Battle · turn 1 — 2 of 4 · then your turn"), with the captions per step. The header's playback button reads "🎬 Playback ▾" during playback and opens the full bar (speed, step, skip, Always skip); Esc skips, Space pauses. The Replay menu still opens the bar.

## Feints without a fight; fall-back heal; take-at-once; dig-in display; steady map details (2026-12-29 23:04–23:21)
- **Feints bring no fight** (RULES.feintFight false): an Assault card 0 is turned over and nothing more happens: no Attack or Defence sums, no damage either way, no main-assault orders. It only draws out the French Reserve card there (spent for nothing). On its own this swung the game hard to the Viet Minh (60% vs Regular: French 53% → 30%, Viet Minh 52% → 71%), because the old feints cost the Viet Minh about 5 HP a game in lost fights.
- **Balance options tried** (600–2000 paired games, 60% vs Regular, French / Viet Minh): feint costs 1 supply 36/64; 2 supply 39/65; at most 1 feint a turn 33/67; supplyBase 9 54/51 (but a better Viet Minh player gained nothing: 70% Viet Minh only 51%); **feintFire 1** (the defenders fire once on the show at the wire, 1 per defender) 54/49; feintFire 1 with the track start at −10 51/52 (70%: 57.5/57.5; no fixed plan over 55%). Picked: RULES.feintFire 1.
- **+1 HP for falling back** (RULES.fallBackHeal 1, on): a French unit that falls back from a position under attack gets 1 HP back, up to full. About 5 such pull-outs a game, about 2 of them by hurt units. Worth only about +1 point for the French.
- **Taken at once** (RULES.takeNow true): when a Viet Minh card (barrage, Katyusha…) kills the last defenders of a position with Viet Minh units at its wire, the position falls there and then (mines still go off first), not at the Reveal; how 'shelled' (full track worth; results say "shelled out"). Example: Isabelle 5, turn 6 of the 07:05 game. This helped the French by about 3.5 points (the Viet Minh units move on to the next position, which then has to be fought; the French also no longer get a free walk-in check), so the track start went from −10 to **−9** (60%: French 56%, Viet Minh 52%; −8 gave 53/56). ai.js: the Viet Minh plan copes with a front's target changing or ending mid-plan.
- **Dug in this turn**: the position's Works bar marks the new segment in green with a tag "⛏ Dug in this turn", and its action panel says "✓ Dug in here this turn" in place of the button.
- **Trenches kept, thinner**: a taken position keeps all the approach trenches dug to it. Siege lines 0.45 px at 0.26 opacity (were 0.6 / 0.4); the inner siege line 1 px at 0.36; the sap scar the same.
- **Map details stay put when cards change**: the map's grid rows are sized once for the tallest a card gets (board.js lockRows, CARD_ROOM 2.3 card widths; measured again only when the card or map width changes), and cards sit centred in them, so a card's middle never moves. The ground bending, trenches and battle wear are placed from those middles (not card heights), so adding or losing a unit, or any card update, no longer re-bends the ground, redraws the trenches or moves the craters underneath.
- **Check with everything in** (2000 games a line): 60% vs Regular, French 53.1%, Viet Minh 52.2%; 50%: 44.9 / 47.2; 70% French 61.9%. Fixed plans (800): none over 55% (best: Viet Minh main effort always Isabelle 52.1%, Béatrice 51.9%).

## Start −8, napalm, a start-0 setup, the map put back, Game ▸ Replay (2026-12-30 08:41–08:53)
- **The map put back**: the fixed map rows of 2026-12-29 23:21 (board.js lockRows) made every row as tall as the tallest card could be, which spread the strongpoints apart and off their ground. Removed: the map's own CSS rows (.viewport .map grid-template-rows with --k) already keep strongpoints in place, and cards sit centred in them. Kept from that change: the ground, trenches and wear are placed from each card's middle (which does not move when a card grows), so card updates still do not redraw the map underneath. Trenches end at the top of a usual card (1.6 widths) round that middle; the wear ring uses 1.8 widths.
- **Game ▸ Replay**: the header's Replay and Playback buttons are gone. The Game menu has a Replay section: "Play each turn out" (off = always skip), the speed (½× 1× 2×), "Show playback controls" while a turn plays, and the turns to watch again. Esc skips, Space pauses.
- **How the player wins easily (from the logs 05:51–07:55, all as French)**: napalm. With the +1 damage of 2026-12-29 it did 3 damage to every attacker at a front and killed 4 to 6 of them a play (each Viet Minh unit destroyed moves the track 1 towards the French). The player kept it and played it on the biggest stack of weak units. The French computer barely did: 0.3 plays a game (it only napalmed the most threatened front and kept Ammo back). Taught to play it like the player (keep it in the offer, spend the Ammo for 4+ kills, burn the front with the most kills): 0.9 plays a game, 4.5 kills a play, and the French computer at 60% went from 52% to 64% (Viet Minh 49% → 41%). Also seen: the player answers nearly every main assault with Stand to (the Viet Minh computer answers with Bombard or Infiltrate, so not an exploit); feints were 1–3 Regional infantry and real assaults 4–6 units with heavier ones (a tell, which the French computer also reads).
- **Napalm fix**: RULES.napalmMax 2: 3 damage to each of the 2 front attackers (was every attacker). Tried: 3 front attackers 57/47; 2 damage to all 59/46; 3 front attackers at 2 damage 55/49; **2 front attackers 51/52** (picked). The French computer keeps the smart napalm play (RULES.aiNapalm), so the balance numbers now include a player who uses it well.
- **Start −8** (owner asked): with everything above, 1500 games a line: 60% French 50.9%, Viet Minh 51.9%; 50%: 46.7 / 47.1; 70%: 59.9 / 55.2. Fixed plans (800): none over 55% (best: main effort always Anne-Marie 53.5%).
- **A start at 0** (owner asked, not applied): the track starting level with stronger French defences. Start 0 alone: French 34%, Viet Minh 70%. With worksStart 3 (every position starts at Works 3, was 2): 51/56. With worksStart 3 and ammoStart 7 (was 6): **53.6 / 54.4** (800 games). Fixed plans with worksStart 3 (before the napalm fix): none over 55%. Extra starting units (one Colonial infantry at five positions) were far too strong (70/35). Fewer positions fall with Works 3 (6.3 a game against 7.7) and Claudine endings halve, so it plays slower and more defensive.
- **Hang fixed**: the Viet Minh and French computers turn surplus cards into supply in a loop; when a position taken at once ended the game mid-plan (Claudine), the card could no longer be played and the loop never ended (the browser would freeze). The loops now stop when a card is refused.

## Tests: start 0, the player's play against the computer's, napalm as it was (2026-12-30 09:43–09:44; nothing applied)
- **Start 0, Ammo 7, with the napalm fix** (800 paired games, 60% vs Regular, French / Viet Minh): Works 3 everywhere 53.6 / 54.4; Works 3 on the inner line and Isabelle only (outposts 2) 49.5 / 58.9; Works 3 on the outposts only 40.4 / 62.4.
- **The player's French play against the computer's** (player: 39 turns over 6 games 05:51–07:55; computer at 60%: 300 games): the player digs in 0.9 times a turn, the computer 0.13; the player puts down 0.38 Reserve cards a turn, the computer 1.45. The player plays cards the computer mostly turns into Ammo: Dummy garrison 0.15 a turn (computer 0.01, it uses it for Ammo), Reinforcement flight 0.13 (0.01), Minefield 0.13 (0.03), Hold at all costs 0.10 (0.03), Barbed wire 0.10 (0.03), B-26 0.10 (0.03), Foreign Legion 0.18 (0.07). Orders: the player Stand to nearly always; the computer mixes all three.
- **That play is a dominant plan**: test levers RULES.aiDigFirst (dig every threatened position while any Ammo is left) and RULES.aiReserveN (at most that many Reserve cards). The French computer at 60%: as now 51%; one Reserve card 60.3%; dig first 62.4%; both 63.4% (over the 55% line). With digging at 2 Ammo: dig first and one Reserve card 41.0%, the computer as now 49.4%; Works max 3: 63.9% (no help).
- **Napalm as it was (every attacker) with the track moved** (the computer playing napalm well): start −5 59.9 / 47.9; −4 57.3 / 50.1; **−3 54.1 / 52.3**.

## Works 3 inside, old napalm, start −3, French styles, digging under fire (2026-12-30 11:26)
- **Starting Works**: 3 on the inner line and Isabelle (worksStart 3), 2 at Gabrielle, Anne-Marie and Béatrice (outpostWorks 2).
- **Napalm as it was**: 3 damage to every attacker at one front (napalmMax 0). The French computer keeps the better napalm play (kept for it, Ammo spent on 4+ kills, the front where it kills most).
- **Track start −3.**
- **French styles** (RULES.aiStylesF { digger: 2, reserves: 1 }, drawn once a battle; ai.js styleF): 'digger' is the player's way (digs every threatened position first while Ammo lasts, at most one Reserve card); 'reserves' the older way (keeps Ammo back for Reserve cards, digs with what is spare). Temperaments (careful/stubborn) still apply on top. RULES.aiDigFirst / aiReserveN still force either for tests.
- **Digging free where no attack is coming** (tested, rejected): with all of the above, French 71.1% / Viet Minh 33.5% before; free quiet digging 88.1 / 14.0 (free Works everywhere).
- **Digging under fire costs more** (applied): Works +1 costs 2 Ammo at a position facing an Assault card (or Dummy marker) this turn, 1 elsewhere (RULES.digCost 2, digCostQuiet 1; engine digCostAt). 800 games: start −3 55.1 / 51.1, start −2 51.5 / 54.0, start +1 (no dig change) 62.6 / 44.0. Full check at −3 (1500 a line): 60% French 53.3%, Viet Minh 52.3%; 50%: 45.9 / 46.1; 70%: 61.9 / 53.5. Fixed plans (800): none over 55% (best: main effort always Isabelle 49.9%).
- **Open**: the French styles as fixed plans, at 60%: digger 52.3%, reserves **60.9%** (over the 55% line). With digging dearer under fire, holding Ammo for Reserve cards is now the stronger French plan. To test next: Reserve cards cost +1, or at most two a turn.
- **At most two Reserve cards a turn** (reserveMaxInner 2, was 3; tested, not applied): the French 'reserves' style at 60% 62.4% (was 60.9%, so no help); both styles mixed 54.6 / 50.8.
- **Card combos in the computer (read through ai.js, 11:48)**: order boosts are priced into both sides' order choice once face up, but the boost cards themselves are played at random (75%) and not matched to the order the computer means to pick. The Viet Minh plays its artillery in hand order, so Barrage can pick damage or Works before Mountain guns has stripped the Works; Flak and Hidden reserves are played at random, not against French air; nothing plans a shelling to clear the last defenders for a take-at-once. The French stack defence on the worst front (dig, wire, Hold at all costs, Bearcat), napalm where it kills most, and lay mines and dummy garrisons with reasons and learning.

## Card combos for both computers (2026-12-30 11:53; RULES.aiCombos true, false = the old play)
- **Order boosts**: both sides play the boost card that gains them most in the order game (ai.js gameValue/bestBoost: the equilibrium value with that boost against the other side's face-up boost), and only if it gains at least 0.5; the order they then pick already prices the boost in. Was: a random boost card three times in four.
- **Viet Minh artillery**: Mountain guns first (the Works come down), then Katyusha, then Barrage. A Barrage goes for the defenders when that kills the last of them with attackers at the wire (taken at once), else for the Works if 2 or more are left. Katyusha also on a lone defender at 1 HP.
- **Flak** when French air can hurt: the French have Ammo, air cards are still to come (not all in the discard), and a stack of 3 or more stands where it would land. **Hidden batteries** at Siege 2 or more while Counter-battery is unplayed. **Supply dumps** when 2 or more supply would be left after the Assault cards (it was never played).
- **French**: napalm counts on 1 less damage under Flak or high Siege; no Counter-battery into Hidden batteries; Hold at all costs where +2 tips the fight (their edge 0 to 2), else the worst front; Feigned withdrawal where the Defence should win (the main assault first); Barbed wire where it covers the most threatened positions of one strongpoint; Bearcat where the saps went deepest and attackers stand.
- **Retest** (800 games: 60% vs Regular): combos off 55.6 / 50.3, on 52.5 / 50.8 (the Viet Minh computer gains about 3 points, the French computer little). Full check (1500 a line): 60% French 51.9%, Viet Minh 50.7%; 50%: 43.8 / 48.6; 70%: 60.1 / 53.7. Fixed plans (800): none over 55% (best: main effort always Béatrice 52.1%).
- **Still open (left for now, owner)**: the French styles as fixed plans at 60%: 'reserves' 65.0% (was 60.9%; the combos for Hold and Feigned withdrawal help it), 'digger' 46.4%.

## Counter-battery (2026-12-30 12:01)
- **Before**: "the Siege level counts 1 lower this turn and next" for 1 Ammo. The Siege only matters at 2 (Viet Minh artillery +1), 3 (French air −1), 4 and 5 (smaller drops), so the card rarely did anything; the French computer played it 0.01 times a game and cashed it for its Or line (+1 Ammo) 1.02 times. Forcing the computer to fire it whenever it could cost the French 3.4 points (60% vs Regular: 51.7% → 48.3%): the card was worth less than its Or line.
- **Tried** (RULES.cbMode, 1000 games, French computer at 60%, played first while Ammo lasts): 'perm' (Siege −1 for good) 51.4%; same and free 52.2%; 'silence' (and no Viet Minh artillery cards on their next turn) 50.1%; 'both' 51.8%; 'supply' (−2 Viet Minh supply next turn) 52.1%, −3 51.3%; **'guns'** (and 3 damage to their Heavy weapons companies, one after another) 52.1%, 5 damage 52.9%. One copy in the deck, so a card is worth a point or two at most unless it kills many (napalm).
- **Picked 'guns', 3 damage** (cbDamage 3): the Siege effect stays and the fire finds their guns. The French computer (RULES.aiCB) fires it while it has Ammo when the Siege is 2 or more or a Heavy weapons company is on the field, never into Hidden batteries. Now played 0.48 times a game. Both sides at 60% vs Regular: French 53.4%, Viet Minh 51.9%.

## Stage card moved, tutorial, running out of cards (2026-12-30 12:07)
- **Stage card** (the "⚔ Battle · turn 1" card during playback) moved from the top middle, where the spotlights and captions are, to the bottom left of the screen; it slides in from the left.
- **Tutorial** (src/ui/tutorial.js): optional, from a tick box on the title screen ("Show me how to play first"), ticked until a first tutorial has been seen (localStorage voi-tutorial-seen). Six steps for the French, five for the Viet Minh, each glowing on the part of the screen it talks about (the Ammo or supply box, the victory bar, the header): what you hold, what happens first, spending, Reserve or Assault cards and orders, End turn and fights, how to win. Keys: → / Enter next, ← back, Esc skip. As the French, the map shows the battle as it starts and the computer's opening moves only play out once the tutorial is closed (the card offer waits too).
- **Running out of cards (answer)**: neither side runs dry. When a deck is empty the discard pile is shuffled into a new deck (engine draw); only Force the pace, a turn-1 card outside the deck, does not come back.
- **French unit cards played once** (RULES.unitsOnceF, test, off): the French deck is 27 cards (8 of them units) and goes through about once a game: the first reshuffle comes on turn 11 (10%) or 12 (78%), and 12% of games never reshuffle. So unit cards coming back barely happens, and keeping them out changes nothing to speak of (800 games, 60% vs Regular: French 53.4% → 54.4%, Viet Minh 51.9% → 51.3%, within noise). engine draw also records s.reshuffles and s.firstReshuffle for tests.
- **On (12:20)**: RULES.unitsOnceF true. The French Ammo box in the header shows "Unit cards left 8/8": unit cards in hand and deck out of all 8, red at 2 or fewer, with a hover card (how many in hand, and that a unit card played is gone for good). Balance as measured above: 54.4 / 51.3.

## To do (updated 2026-12-30 16:33)

**Active**
- Update card art.
- Performance, including the pause of about 1 s when a card is played (v0.10 goal 1).
- Smarter AI: combos, weaknesses, illogical moves (goal 4).
- Logging and player/developer docs, ongoing (goals 3 and 5).

**On hold (animation work, owner 2026-12-30 16:33)**
- Continue refining the painted animation scenes (preview source: tools/card-scenes/).
- Update the rest of the cards and actions with painted animations.
- With them: putting the scenes into the game, preparing their ground ahead of time, and other animation polish (goal 2).

## Win analysis and card-play pause (2026-12-30 17:02; proposals, not yet applied)
- Owner's French games: damage cards kill 10-18 Viet Minh a game; the computer French get about 6. Each destroyed Viet Minh unit is 1 track space whatever its size, and Regional infantry (1 supply, 1 HP) is the most often destroyed.
- Simulation, 60% French vs Regular (1000 battles): French win 50.7% with the computer's card aim, 59.7% when damage cards always go where they kill most.
- Fix tried: Viet Minh computer buys Main-force battalions only (no Regional recruits): good-aim French 50.2%, computer-aim French 44.9%, 60% Viet Minh player vs good-aim French 55.4%.
- Alternative (rules): napalm 2 damage instead of 3: good-aim French 54.0%, computer-aim French 45.5%, Viet Minh player 50.0%.
- Did not help: Viet Minh playing Flak eagerly (no change); keeping stacks to 4 (much worse for the Viet Minh).
- Card-play pause: hills.js moving the place names made pixi-map.js copy the whole ground picture again (longest task about 600 ms headless). Fix tested in a scratch copy: mark the names svg and ignore it in the observer; longest task about 200 ms. End turn and playback not measured.

### 2026-12-30 17:10, applied: Viet Minh computer buys Regionals only to take a position
- `RULES.aiRecruit 'tip'` (ai.js planV): up to `aiTipMax` 2 Regionals when, with an Assault card counted as `aiTipCard` 2, they take the position this turn; otherwise Main-force only. `'mixed'` gives the old buying.
- balance.mjs, 4000 games, 60% player vs Regular: French 44.7% (old 51.3%), Viet Minh 59.4% (old 53.3%). **Both outside the 50-55% target until the French computer aims better** (open; sim of greedy card aim: Viet Minh player 52.5%).

### 2026-12-30 17:18, Viet Minh side
- After a capture the Viet Minh player now chooses who stays as a rear guard (ui/garrison.js, `state.asked`; the engine still advances everyone first). Undo brings the box back.
- Owner's Viet Minh win (turn 9, track 13, log game-2026-12-31T00-59-52): 16 of the track came from four inner positions; attacked full stacks (6) and switched fronts (Gabrielle, Dominique, Huguette); shelled or sapped positions empty. The computer French spent **0 Ammo on cards** (21 on 12 digs, 10 on Reserve) and turned B-26, 105mm and Napalm into +1 Ammo. To fix: cap digging when a damage card is in hand; never cash a damage card while a big stack is in reach.

### 2026-12-31 09:56: French computer damage cards; closed-spot marker
- ai.js `strikes()` (`RULES.aiSharp`): damage cards fire first, at the front where they destroy most Attack (marked and main-assault fronts count more); kept, with their Ammo (`aiHoldAmmo`), when no target is worth it; never cashed for +1 Ammo while anything else can be. `aiDigMax` 1 dig a turn. Skill still applies (on a misjudged turn it plays the old way).
- balance.mjs 2000 games, 60% player vs Regular: **French 51.8%, Viet Minh 51.7%** (old computer on the same rules: 45.9 / 57.4). No fixed plan over 55% (600 games a line).
- Viet Minh player: a "No new units" marker on each French position that cannot take them, with the reason (ui/board.js `noUnits`).

### 2026-12-31 10:08-10:10: Dummy garrison wastes the assault; two roads to Claudine
- Dummy garrison (owner chose "wasted assault"): laid on an earlier turn, an attack on it finds its Assault card counts for nothing (`decoyWaste 'prior'`), plus the 2 soak as before. Laid the same turn it only soaks, because the French see the cards before they play.
- `RULES.aimable`: the attack on a front can swing to any French position joined to one the Viet Minh hold (Dominique 2 to 1 or 3, Éliane 1 to 2 or 4). engine.js `reach` / `aim`; button on the Viet Minh side; `claudineSteps` takes the shorter road. The computer Viet Minh picks the weaker road, leaning to Claudine gates; the computer French keep a unit on the other road, may mine it, and lay the dummy ahead.
- balance.mjs 2000 games, 60% player: French 52.4%, Viet Minh 51.0%. No fixed plan over 55% (600 games).
- Open: Bigeard rework. A (immediate riposte) is one option; more were asked for.

## Night counter-attack, one-shot French deck, AI slips, perimeter (2026-12-31 10:19-10:22)

- Bigeard (option D): playable on a position lost this turn or last (`p.lostTurn`), next to a French one, even while that front is attacked. Fights in Combat (`s.mods.counter[f].night`), others may join; meets only units left on the position. A win returns the whole track gain (`p.gain`). Won 196 of 197 in 2000 games: usually unopposed, because the attackers move on. A lever if too strong: make them meet the attackers.
- `RULES.reshuffleF: false`: French cards played or cashed never return; unkept offered cards go under the deck. The deck empties about turn 12 (88% of games).
- 2500 games, 60% player vs Regular: French 49.8, Viet Minh 53.3 (with reshuffling: 52.2 / 50.5). No fixed plan over 54.2.
- Logs: each computer writes one "skill slips this turn" debug line (`s.aiSlips`, data `slips`, `skill`, `mood`). A bad move with no slip and no temperament reason is a strategy gap; balance is judged over many games with tools/balance.mjs.
- Perimeter: the `--peek` / `.replaying` bottom padding rules gave two map heights. One rule now serves both (styles.css). Wire boxes are tighter and held unless a card moves 6px or more (follow.js).
- Card use, 2000 computer games (`s.orTally` counts Or lines). French cashed more than played: Bigeard (.72 of .97), Reinforcement flight (needs hand of 3 or less and 3 Ammo), Feigned withdrawal (needs a clear French win at the main front), Barbed wire, Minefield, Dummy garrison. Units often left in hand (Paratroops 1.08, Legion 1.09 a game). Viet Minh almost never cash; Hidden batteries (.93 left in hand), Reinforcement column (.84) and 37mm flak (.56) sit unused.

## Research: computer use of underplayed cards (2026-12-31 11:04, not applied)

Computer v computer, 60% (F 0.6, V 0.56), 5000 games a change; French win %, baseline 49.9 (50.1 on a second seed set).

- Recommended: deploy units before buying fire support, leaving 1 Ammo: 55.2 (Paratroops 0.67 to 1.25 a game, Legion 0.66 to 1.17).
- Recommended: when cashing for Ammo, take Bigeard last among non-strike cards (a unit goes first): 51.9 (Bigeard 0.09 to 0.17).
- Recommended: Viet Minh cash Hidden batteries once Counter-battery is gone: 46.1-46.2.
- All three, balance.mjs 4000 games: French player 53.0, Viet Minh player 49.4. Second seed set: French 53.4 (baseline 50.1).
- Rejected: playing Hold, Feign, Wire, Minefield, Dummy with any 2 Ammo: 44.1. Flight more often: 47.3. Never cashing Bigeard or units: 46.1.
- No clear effect: Feigned withdrawal at a closer edge 50.1; Column more often 50.9; flak on a stack of 2: 50.0; Bigeard-free cash order 50.9.
- Reading: the French tactic cards are weaker than the 1 Ammo they can be cashed for (playing also costs 1). That needs a card change, not AI.

## Counter-battery fix and strategy research (2026-12-31 11:31)

- Fixed (engine.js, cbMode 'guns'): hurt() was given a temporary list, so a destroyed Heavy weapons company stayed on the board at 0 HP, still adding Attack and fire and able to be counted as a kill again. The log now gives damage and number destroyed.
- Research, not applied. Computer v computer, 60%, 5000 games a test, on top of units,big2,vdead (French win 52.5; 52.1 on a second seed set):
  - French keep 1 Ammo back for Reserve cards, not 2-4: 59.9 / 61.1. Keep 2: 55.9. Keep 0: 64.1. Keep 4: 51.1.
  - Viet Minh Barrage kills defenders unless Works are 4+ (now 2+): 44.7 / 45.6. Unless 3+: 48.7. Always: 43.9.
  - Viet Minh focus one front, not two: 49.0. Three: 54.5.
  - Little or no effect (50.9-54.3): strike thresholds up or down, strikes only on assaulted fronts, Hold/Wire only there, Medevac later, units to assaulted fronts, Katyusha before Mountain guns, artillery held for the Siege, artillery before units, Hidden batteries earlier. Never playing Counter-battery: 51.2.
  - Package units,big2,vdead,res1,dmgArt, balance.mjs 3500 games: French player 52.3, Viet Minh player 50.0; no fixed plan over 48.4 (800 games).

## Running list: computer changes waiting to be applied (kept at the owner's request, 2026-12-31 11:53)

| # | Change | Side | Status |
|---|---|---|---|
| 1 | Deploy units before buying fire support, keeping 1 Ammo back | French | not applied |
| 2 | When cashing for Ammo, cash Bigeard only after other non-strike cards and units | French | not applied |
| 3 | Cash Hidden batteries once Counter-battery is gone | Viet Minh | not applied |
| 4 | Keep only 1 Ammo back for Reserve cards (now 2 to 4) | French | not applied |
| 5 | Barrage kills defenders unless Works are 4 or more (now digs from 2) | Viet Minh | not applied |

All five: French player 52.3, Viet Minh player 50.0 (3500 games); highest fixed plan 48.4 (800 games).

## Habit tests (2026-12-31 11:55)

`node tools/balance.mjs --habits` (`--only V.elite,F.digAll` for some). One habit is forced on the 60% player, against
Regular; hooks are `H(s, ..)` in ai.js and do nothing in play. Below: 1000 battles a line, about ±3 points. F rows are
French win %, V rows Viet Minh win %.

| Habit | Now | Five changes |
|---|---|---|
| F no habit | 49.7 | 51.9 |
| V no habit | 54.1 | 50.3 |
| F digs in everywhere it can | 46.7 | 51.3 |
| F never digs | 59.3 | 56.4 |
| F fires support as soon as it can | 48.8 | 51.3 |
| F saves fire support for big targets | 50.8 | 53.9 |
| F never uses fire support (cashes it) | 21 | 21 |
| F never fires Counter-battery | 49.1 | 49.9 |
| F deploys units before anything else | 55.2 | 51.9 |
| F never deploys new units | 36.4 | 30.6 |
| F never moves units between positions | 40.5 | 42.9 |
| F always looks to counter-attack and retake | 56.4 | 58.5 |
| F never counter-attacks or retakes | 35.9 | 39.7 |
| F never pulls back | 46.2 | 51.6 |
| F pulls back early | 45.5 | 48 |
| F never plays Reserve cards | 48.4 | 50.3 |
| F largest Reserve on every assault seen | 33.1 | 38.3 |
| F plays tactic cards whenever it can | 46.9 | 48.3 |
| F never plays tactic cards (cashes them) | 60.6 | 60.6 |
| F heals any wound at once | 49 | 51.5 |
| V buys and plays only Regional infantry | 1 | 0.4 |
| V never uses Regional infantry | 95.7 | 95.5 |
| V artillery before units | 48 | 37.2 |
| V never uses artillery | 77.5 | 65.5 |
| V Barrage always to kill | 63.2 | 51.5 |
| V Barrage always on the Works | 53.4 | 42.8 |
| V saps every open front first | 62.5 | 54.2 |
| V never saps | 63.6 | 59 |
| V builds up one front | 57.7 | 55.6 |
| V builds up three fronts | 57.8 | 53.4 |
| V always drives for Claudine | 57.5 | 56 |
| V always presses Isabelle | 63.4 | 64.1 |
| V all in on one front every turn from 4 | 58 | 53.4 |
| V biggest assault on every front it can | 37.4 | 33.4 |
| V only ever smallest assaults | 20.9 | 19 |
| V never feints | 59.4 | 57.3 |
| V feints on every other front | 32.8 | 30.3 |

**Finding: Regional infantry lose the Viet Minh the game.** A V player who cashes Regional cards and buys none wins 95.7%
(54.1% with no habit); a French player against that computer wins 6.8%. Cashing the cards alone does it (95.2%); dropping
only the computer's tip purchases does not (57.1%). With cashing worth 1 supply instead of 2 it is still 92.8%.
Likely cause (not tested): each destroyed 1 HP company moves the track towards the French. No fix applied.

## Habit combinations (2026-12-31 12:10)

`node tools/balance.mjs --combos`. 2000 battles a line, about ±2 points; same set-up as the habit tests.

| Combination | Now | Five changes |
|---|---|---|
| F.tacticNever+F.digNever | 70.8 | 71.2 |
| F.tacticNever+F.counterAlways | 67.9 | 69.5 |
| F.digNever+F.counterAlways | 67.3 | 64.2 |
| F.tacticNever+F.unitsFirst | 62.7 | 62.1 |
| F.counterAlways+F.unitsFirst | 60.3 | 59.6 |
| F.tacticNever+F.digNever+F.counterAlways | 77.3 | 78.7 |
| F.tacticNever+F.counterAlways+F.fireBig | 69.2 | 71.4 |
| F.tacticNever+F.digNever+F.counterAlways+F.unitsFirst | 77.2 | 78.7 |
| F.tacticNever+F.digNever+F.counterAlways+F.fireBig | 79 | 77.5 |
| F.digNever+F.counterAlways+F.unitsFirst+F.fireBig | 67.2 | 65 |
| V.artyNever+V.isabelle | 84.1 | 74.8 |
| V.artyNever+V.sapNever | 84.1 | 73.8 |
| V.artyNever+V.noFeint | 80.8 | 75.4 |
| V.artyNever+V.focus3 | 76.5 | 70.2 |
| V.artyNever+V.isabelle+V.sapNever | 84.3 | 74.2 |
| V.artyNever+V.isabelle+V.noFeint | 84.7 | 82.3 |
| V.isabelle+V.sapNever+V.noFeint | 70.5 | 71.5 |
| V.artyNever+V.isabelle+V.sapNever+V.noFeint | 84.9 | 77.6 |
| V.artyNever+V.isabelle+V.allIn | 85.2 | 79.5 |
| V.artyNever+V.claudine+V.sapNever | 81.8 | 73 |
| V.elite+V.artyNever+V.isabelle | 99.7 | 99.5 |

## Habits on both sides (2026-12-31 15:14)

`node tools/balance.mjs --habit A+B` gives each computer and the player these habits. 2000 battles a line, game as it is now.
Cells are French 60% player win % / Viet Minh 60% player win %, each against the Regular computer.

Owner: separate tactics that fit the theme from ones that are not expected or go against it. Proposed split:
in theme = counter-attack, units first, fire support saved for big targets (F); Isabelle, massed assault, sapping (V).
Against theme = never digging, cashing tactic cards (F); cashing Regionals, no artillery, never sapping (V).

| Habits | French / Viet Minh |
|---|---|
| none | 50.7 / 52.2 |
| French in-theme only | 61.1 / 39.2 |
| Viet Minh in-theme only | 30.1 / 72.2 |
| both in-theme | 37.7 / 64.8 |
| both, + F never digs | 44.6 / - |
| both, + F cashes tactic cards | 44.4 / - |
| both, + F both of those | 59.6 / - |
| both, + V cashes Regionals | - / 97.7 |
| both, + V no artillery | - / 82.4 |
| both, V never saps instead of always | - / 60.0 |

Reading: teach the computer the in-theme habits, then retune (the Viet Minh gain more). Rules need fixing for Regionals,
skipping artillery, and not digging + cashing tactic cards. Sapping is fine. Not applied.

## Fix options for Regionals, artillery, digging and tactic cards (2026-12-31 16:25, none tested or applied)

Cause in common: playing a card costs its price plus what cashing it would give (V 2 supply, F 1 Ammo).
- R Regionals: R1 no track for a dead Regional; R2 two deaths = 1 space; R3 HP 2; R4 free to play; R5 company of two per card; R6 screen (takes defensive fire first); R7 no cash value; R8 cheap sap/dig role; R9 strength in numbers; R10 ambush/harass ability; R11 holds taken ground and returns supply; R12 only from Mass levy; R13 recruit only, no card; R14 remove; R15 porters (not a fighter, adds supply).
- A Artillery: A1 cheaper (1/2/1); A2 more damage; A3 also denies French dig/Reserve; A4 free gun each turn from Siege level 2; A5 persistent gun units; A6 Works and damage together; A7 hits reserves/whole strongpoint; A8 bonus to same-turn assault; A9 destroys Ammo; A10 grows with Siege level; A11 no cash value; A12 fewer, bigger cards; A13 one bombardment action, no cards; A14 remove.
- T Digging and tactics: T1 dig costs 1; T2 dig +2; T3 Works soak damage; T4 one free dig a turn; T5 Works decay unless dug; T6 tactic cards free; T7 stronger effects; T8 draw a card when played; T9 no cash value; T10 cash only one a turn; T11 cashing gives nothing under attack; T12 set face down in advance; T13 merge into fewer cards; T14 turn into order boosts or abilities; T15 remove.
- Removing a trap card makes that side stronger, so rebalance with: supply base, track win value, French fire, Ammo drop, hand size.

## Fix variants tested (2026-12-31 16:33, scratch copy only, nothing applied)

1500 battles a line, 60% player v Regular. French / Viet Minh normal win %, then the exploit's win %.
Flags: ~/sim5 on the device (TAC env), not in the repo.

```
ammo1: V.artyNever=77.2  none=32.3/69.7
ammo2: V.artyNever=77.2  none=19.7/83.1
base: F.digNever+F.tacticNever=70.5  V.artyNever=77.2  V.elite=95.5  none=49.5/52.4
big1,ammo1: V.artyNever=77.2  none=27.7/75.8
big1: V.artyNever=77.2  none=42.5/61.7
big: V.artyNever=77.2  none=28.9/73.3
cash1: F.digNever+F.tacticNever=67.1  V.artyNever=75.7  V.elite=94.7  none=44.6/57.1
dig1,tfree: F.digNever+F.tacticNever=70.1  none=69.3/34.7
dig1: F.digNever+F.tacticNever=70.5  none=66.3/38.3
free,noscore: V.elite=98.6  none=2.8/98.1
free: V.elite=95.5  none=39.9/61.7
guns3: V.artyNever=77.2  none=1.7/98.9
guns: V.artyNever=77.2  none=1.2/99.1
gunsalt: V.artyNever=77.2  none=15.8/85.9
gunsw: V.artyNever=77.2  none=31.8/70.3
nocash: F.digNever+F.tacticNever=55.8  none=31.3/68.9
noscore,big1,ammo1,dig1,sup4,cash1: V.elite=65.7  none=50.7/51.9
noscore,big1,ammo1,dig1,sup4,free: V.elite=67.9  none=47.8/53.6
noscore,big1,ammo1,dig1,sup4,or1: V.elite=54.9  none=52.9/50.8
noscore,big1,ammo1,dig1,sup4,regnocash: F.counterAlways=54.6  F.counterAlways+F.unitsFirst+F.fireBig+V.isabelle+V.allIn+V.sapAlways=5.3  F.digNever+F.tacticNever=53.1  F.tacticNever+F.digNever+F.counterAlways=54.1  V.artyNever=43.8  V.artyNever+V.isabelle=74.5  V.elite=50.9  V.isabelle=91.7  V.isabelle+V.allIn+V.sapAlways+F.counterAlways+F.unitsFirst+F.fireBig=95.5  none=52.7/50.7
noscore,big1,ammo1,dig1,sup4: F.digNever+F.tacticNever=54.3  V.artyNever=43.7  V.elite=67.9  none=52.9/50.8
noscore,big1,ammo1,dig1,sup6: F.digNever+F.tacticNever=29  V.artyNever=65.5  V.elite=85.9  none=29.8/72.3
noscore,big1,ammo1,dig1,sup8: F.digNever+F.tacticNever=12.4  V.artyNever=83.2  V.elite=96.2  none=11.4/90.3
noscore: V.elite=98.6  none=3.7/97.1
nosingle,noscore: V.elite=98.2  none=2.5/98.3
nosingle: V.elite=94.1  none=29.6/72.6
pair,free: V.elite=95.5  none=42.3/60.4
pair,noscore: V.elite=98.6  none=2.1/98.1
pair: V.elite=95.5  none=50.3/52.6
strong: F.digNever+F.tacticNever=70.9  none=50.9/50.3
tfree: F.digNever+F.tacticNever=70.1  none=52.2/49.5
works1: F.digNever+F.tacticNever=80.7  none=62.5/37.7
works2: F.digNever+F.tacticNever=77.3  none=58.7/43.5
ws2,strong: F.digNever+F.tacticNever=59.1  none=37.7/64.5
ws2: F.digNever+F.tacticNever=59.1  none=36.5/65.9
```

Best package so far: dead Regionals score nothing, Regional card not cashable, barrage 3 dmg / Works -2, each artillery
card also -1 French Ammo, digging costs 1, Viet Minh supply base 4 (not 11). Closes the three exploits, but pressing
Isabelle then wins 91.7% and in-theme habits 95.5% (V side). Not ready. Cash once a turn: exploits barely move.

## Rules applied (owner, 2026-12-31 17:14)

Dead Regionals score nothing and the card cannot be cashed (`noScore`, `noCash`); barrage 3 damage or Works -2
(`barrageDmg`, `barrageWorks`); each artillery card destroys 1 French Ammo (`artyAmmo`); digging 1; Viet Minh supply base 4,
cap 15. Owner's goal: off-theme tactics removed or heavily punished; unbalanced in-theme tactics are the lesser problem.
Known after applying: pressing Isabelle wins 91.5%; the Viet Minh computer no longer reaches Claudine.

## Isabelle and persistent guns, tested (not applied)

Isabelle positions score 4 (`worth()` treats line 'cut' as inner; TRACK.cut 2 is unused). 1500 battles, 60% player;
French / Viet Minh. isaN = Isabelle position worth N; gunsw = mountain guns stay and fire every turn; gunsalt = all
artillery stays, fires every other turn; a French air raid or Counter-battery destroys one battery. Flags in ~/sim6.

```
base: F.digNever+F.tacticNever=53.8  V.artyNever=44.1  V.elite=50.9  V.isabelle=91.5  none=53.1/51
isa0: V.isabelle=16  none=76.2/27.1
isa1: V.isabelle=30.8  none=72.2/31.3
isa2: V.isabelle=50.3  none=66.9/37.9
isa3: V.isabelle=76.1  none=59.7/44.5
sup5: V.isabelle=95  none=40.6/59.6
sup6: V.isabelle=96.7  none=30/72.4
sup7: V.isabelle=97.2  none=18.7/81.6
isaw4: V.isabelle=90.3  none=58.5/46.5
guns: V.isabelle=98.3  none=14.9/86.5
gunsalt: V.isabelle=95.9  none=32.3/70.9
gunsw: V.isabelle=94.5  none=41.1/62.7
guns,quiet: V.isabelle=97.9  none=20.8/78.2
isa1,sup5: V.isabelle=44.5  none=58.9/41.1
isa1,sup6: F.counterAlways+F.unitsFirst+F.fireBig+V.isabelle+V.allIn+V.sapAlways=29.9  F.digNever+F.tacticNever=49.7  F.tacticNever+F.digNever+F.counterAlways=51.2  V.artyNever=49.7  V.elite=63.7  V.isabelle=58.1  V.isabelle+V.allIn+V.sapAlways+F.counterAlways+F.unitsFirst+F.fireBig=69.9  V.sapNever=59.6  none=47.2/58.5
isa2,sup5: F.counterAlways+F.unitsFirst+F.fireBig+V.isabelle+V.allIn+V.sapAlways=17.9  F.digNever+F.tacticNever=56.3  F.tacticNever+F.digNever+F.counterAlways=57.7  V.artyNever=39.6  V.elite=56.4  V.isabelle=64.1  V.isabelle+V.allIn+V.sapAlways+F.counterAlways+F.unitsFirst+F.fireBig=82.4  V.sapNever=48.3  none=52.1/48.5
isa1,gunsalt: V.isabelle=56.1  none=46.9/57.4
isa1,gunsw: V.isabelle=41.9  none=59.4/46.4
isa2,gunsw: F.counterAlways+F.unitsFirst+F.fireBig+V.isabelle+V.allIn+V.sapAlways=16.4  F.digNever+F.tacticNever=57.3  F.tacticNever+F.digNever+F.counterAlways=58.2  V.artyNever=29.9  V.elite=63  V.isabelle=61.2  V.isabelle+V.allIn+V.sapAlways+F.counterAlways+F.unitsFirst+F.fireBig=83.9  V.sapNever=52.2  none=52.9/52.4
isa2,gunsw,free: V.elite=63  V.isabelle=68.3  none=45.2/59.3
isa2,gunsw,pair: V.elite=63  V.isabelle=70.7  none=41.5/61.6
isa2,sup5,pair: V.elite=56.4  V.isabelle=72.6  none=41.7/62.6
```
Best: isa2,gunsw (normal 52.9 / 52.4). The guns are a computer-only prototype with no screen support.

## Isabelle worth 2 and persistent mountain guns (applied, owner 2026-12-31 17:38)
Isabelle positions score TRACK.cut (2). Mountain guns card `stays`; s.batteries; fires once a turn from the next turn;
French air card or successful Counter-battery destroys it; French AI (RULES.aiKillGuns) spends a card to do so. UI: button on the
position, summary row, "Mountain guns in place" under Siege. Measured (1,500): F 54.4 / V 49.6; V.elite V 55.2;
V.artyNever V 29.9; F.digNever+F.tacticNever F 58.8; V.isabelle V 58.7; guns fire about 2.0 times a battle, destroyed 0.7.

## Why Claudine is never reached (2026-12-31 17:55, corrected; nothing changed)
The earlier "inner lost in 14%" probe skipped Huguette 6 and Dominique 2; the real figure at the end is about 38%.
Claudine opens in 6% of battles, average turn 11. Sapping does not change that. Defence that matters most: defensive fire
(without it V 62 to 88, sapAlways + claudine), French air drop (94), fire support (78), starting Works (70 at 1).
Reserve cards and digging matter little (64, 66).

## Tested 2026-12-31 18:10 (K, applied 18:15): no fire at fully sapped positions, and scoring
"Fully sapped" = Works 0, from any cause. K (recommended, needs owner approval): no French defensive fire at Works 0;
sap cost 3; a French dig on a Works 0 position restores 2 (French computer fills those first); inner 6, Claudine 5 10.
| | French | Viet Minh |
|---|---|---|
| Today, normal play | 53 | 54 |
| Today, both sides in theme | 13 | 85 |
| K, normal play | 56 | 46 |
| K, both sides in theme | 55 | 44 |
K habits: V.sapAlways 24, V.sapNever 49, V.allIn 46, V.isabelle 53, V.artyNever 21, V.elite 51, French all in theme 63,
F.digNever+F.tacticNever 29. No fixed plan over 46. Open: never sapping does as well as the computer's sapping, and
Claudine still falls 0% under every variant.
Rejected: no defensive fire alone (V in theme 88); no kill points (swings 17-87 with the start, off-theme rewarded);
Viet Minh kills scoring 0 (V 98); Isabelle 3 with sap changes (V.isabelle 78); K with start +1 (51/51 but V.isabelle 66).

## Sapped-out positions, scoring and computer habits (applied 2026-12-31 18:15)
Rules: no French defensive fire at Works 0; a dig from 0 restores 2; sap costs 3; inner positions 6, Claudine 5 10.
Computers: see HANDOVER.md section 6. Numbers, open problems and the Claudine study:

### Numbers: Current numbers (rules 18:15)
1,500 games: French player wins 54%, V player 48%. Both sides playing the old "in theme" habits: 50 / 50 (was 13 / 85).
1,200 games by skill (French / V): 50% player 49.5 / 45.7; 60% 53.7 / 47.8; 70% 56.6 / 51.1. Both at 60%: V 47%.
Claudine falls 0%; track instant wins about 10%; no fixed "always do X" plan wins more than 47%.

Habits, 600 games each (the win rate of the side that has the habit):
- **V buys and plays only Regional infantry: 99-100%.** Broken. It began with "dead Regionals score nothing" (17:14): the
  French then have nothing to score with. The V computer does not do this.
- Over 55%: F saves fire support for big targets 61, V never uses Regionals 59, V Barrage always to kill 57,
  F deploys units first 57, F always counter-attacks 56, F never plays tactic cards 56, F never fires Counter-battery 56.
- Punished: V saps every front 21, V never uses artillery 25, F never uses fire support 27, F largest Reserve every time 34,
  F never digs 37. Never sapping is now as good as the computer's sapping (about 50).

### 9. Open problems (most important first)
1. **Regional-only Viet Minh (99%).** Tested fix, needs owner approval: every 3rd destroyed Regional scores 1 (Regional-only 49%).
   Every 2nd: 24%. Any score each: 3%. A buy limit of 1-2 a turn or price 2 does not fix it (99-100%).
2. **Claudine is never fought for** (about 1% of games), and no scoring change alters that. Owner's goal: at least 60% of games
   decided there with 3+ turns of fighting at Claudine. Tested, NOT applied (600-1,000 games):

| Change | Claudine fought at all | 3+ turns | F / V win |
|---|---|---|---|
| No instant track win | 1% | 0% | 54 / 50 |
| V must hold a Claudine position to win | 1% | 0% | 100 / 0 |
| Inner 2, Claudine 5 12 | 1% | 0% | 62 / 41 |
| Claudine opens turn 8 | 4% | 1% | 49 / 52 |
| ... and V may arrive there | 56% | 20% | 39 / 59 |
| 16 turns | 27% | 2% | 8 / 93 |
| Supply +4 | 1% | 0% | 17 / 86 |
| **Final assault from turn 9** | 100% | 94% | 50 / 51 |

   **Final assault, as tested:** at the start of turn 9 every unit outside Claudine moves there (French strongest first into the
   two positions, 3 each; V strongest into the front, 6; the rest leave the game); only Claudine is open; new V units arrive
   there at normal price; V get +3 supply a turn; Claudine Works set to 1; no instant track win; after turn 12 the track
   decides (Claudine 5 +10; both positions = V win). Claudine falls in 11%. The first 8 turns still count: V win 65% when ahead
   on the track at turn 9 and 47% when behind (ahead in only 22%).
   Its computers are untrained: in that variant F never deploying wins 69%, F never using Reserve 64%, V never Regionals 74%.
3. **Computer weaknesses** behind the habits over 55% above, plus the older list (NOT applied): deploy units before fire
   support keeping 1 Ammo; cash Bigeard only after other non-strike cards and units; V cash Hidden batteries once
   Counter-battery is gone; French keep only 1 Ammo back for Reserve; V Barrage kills unless Works are 4+.
4. Human play: the owner has repeatedly beaten the computer with tactics it does not answer, so computer-vs-computer numbers
   understate how exploitable the game is.

## Proposed, NOT applied (2026-12-31 19:15): card, dig/sap, one-infantry and fall-back set
Owner declined the final assault. Tested in scratch, awaiting approval:
1. Barbed wire: free, Works +1 across the strongpoint and 3 damage to attackers there.
2. Feigned withdrawal: free, 3 damage to attackers whatever the result (keeps +2 if Defence wins).
3. Dummy garrison: free.
4. Dig: Works +2, 1 Ammo; the position that dug has no defensive fire that turn.
5. Sap: takes effect at the fight (the French see it and may dig first); 1 supply, each further sap that turn +3 (1, 4, 7).
6. One Viet Minh infantry (Atk 2, HP 2; 2 supply from the hills, card 1, Mass levy brings two for 3; kills score 1).
7. Viet Minh cards can no longer be cashed for supply.
8. Foreign Legion HP 4 -> 3, Colonial HP 3 -> 2.
9. Fall back: if Attack beats Defence by 3+, surviving defenders retreat to a neighbouring inner position and it falls
   (not at Claudine). Inner positions score 5 (6 now).
Measured: French 48 / Viet Minh 55 (2,500 games; now 54 / 48); a Viet Minh inner position held at the end 82% (34% now);
Claudine open at the end about 50% (9%), fought about 10% (0%), 3+ turns 0%. No French habit over 54%.
V habits over 55%: artillery before units 65, discarding unit cards 63-65, three fronts 60, Barrage to kill 56 (computer
teaching still to do). V saps everything 30, never saps 45; F digs everything 37, never 45.
With inner 4 instead of 5: F 55 / V 48. Earlier findings: cashing any V card was worth far more than 2 supply's face value
(a Viet Minh computer that cashed its unit cards won up to 89% with one infantry type), hence item 7.

## Applied 2027-01-01 02:15: the nine-change set, and both computers taught
All nine changes in "Proposed" above are in the game. The proposed-set numbers (48 / 55) were wrong: the scratch copy
duplicated a Mobile reserve unit that fell back, worth about 5 points to the French (real: 43 / 56).
Viet Minh computer taught artillery first and three fronts (French player 43 -> 21%). Discarding unit cards left out: it
undid artillery first. French counters (bold retakes, bigger-stack fire support, Reserve only where it matters, outposts
left) brought it to 40%. Track start -3 then gave 50 / 51; supply base 3 did about the same but made never sapping equal
to choosing. TRACK.inner 4 with Isabelle 1 gave 49 / 52.

## Applied 2027-01-01 10:00: Feigned withdrawal and Dummy garrison reworked (option A for both)

- Feigned withdrawal: give ground. Tested at damage 0/1/2, costs 0-5, with and without free retake.
- Dummy garrison: strip a unit out (neighbour only; "anywhere" tested too strong), leave a dummy.
- Free, both made the French 75.5% at 60%. Settled on costs 3 and 2 and track start -1: French 53, Viet Minh 49-50.
- Watch: "Viet Minh never feints" 57%.

## Applied 2027-01-01 10:30: lit dugouts and Bigeard's sortie

- Dummy garrison: any position, empty too, two V turns, no defensive fire from it.
- Bigeard: sortie from a position under attack: Works full, 2 damage, no dig next turn. Both computers updated first.
- Costs tested 0/1/2: 1 and 1 give French 51 / Viet Minh 49. Empty-position stalls are rare (0.01 a battle).
- Untested: the rest of the card list, waiting on these two.

Then the old dummy effects (soak 2, wasted Assault card) were removed: French 50 / Viet Minh 50.

## Applied 2027-01-01 10:32: trade-offs for the rest of the cards (groups 1-3, Airlift unchanged)

See HANDOVER.md 4c. French 49.5 / Viet Minh 54 at 60%. Open: "Viet Minh never feints" 61%; unit card costs.

## Next release goals (set 2027-01-01 20:30, after tagging v0.92)

1. **Optimization and performance.** Keep measuring; fix the biggest cost first. Open: map opening, the supply-drop window.
2. **Animation work.** Back on (on hold since 2026-12-30): painted scenes (tools/card-scenes/), the rest of the cards and actions, fight and map effects. No new cost to goal 1.
3. **Card art.** Update the card pictures.

Carried over, not goals: balance sits at 55.7% French / 57.0% Viet Minh player (target 50-55); playtest of the Claudine push.

## v0.10 goals (set 2026-12-30, after tagging v0.9-beta)

1. **Performance, across the board.** Keep measuring with the headless main-thread timings (a plain refresh, playing a card, a full turn's playback) and the Playwright harness; fix the biggest cost first. Any new effect must not raise those numbers.
2. **Animations: more detailed, punchier.** (ON HOLD since 2026-12-30, see To do.) Combat and other actions get more detail (hits, kills, falls, digging, barrages, air strikes, takeovers) with flash, shake, impact and motion. Each one stays cheap: pooled objects, GSAP timelines, no layout work, skippable. Check every new effect against goal 1.
3. **Logging for fixes and balance.** More in-depth debug logs, plus balance-facing numbers (per-card play and win rates, reshuffles, Ammo and track by turn, why the computer chose each play) that tools/balance.mjs can total.
4. **AI: combos, weaknesses, illogical moves.** Keep searching for card combos the computer misses, fixed plans that beat the 55% target, and plays a person would call silly. Known open item: French 'reserves' style as a fixed plan wins 65% at 60% skill (candidate fix: Reserve cards cost +1 Ammo; untested).
5. **Docs, for players and developers.** Keep the rules doc (player-facing; it still owes the mines and the 2026-12-29/30 rule changes), CLAUDE.md and PROJECT_NOTES.md (developer-facing) current with every change, so a new chat or a new player can pick the game up without rereading everything.

Standing rules still apply: 60% player vs Regular wins 50–55% on either side, no fixed plan over 55%.

### 2026-12-30 new start: track 0, Works 3 everywhere, Ammo 7
Applied at the owner's request: `TRACK.start` 0 (was −3), `outpostWorks` 3 (was 2; so Works 3 at every position), `ammoStart` 7 (was 6). 800 paired games, 60% player vs Regular, French / Viet Minh: those three alone 51.3 / 47.1 (Viet Minh under target); track +1 49.1 / 50.3; Ammo 6 50.1 / 53.3; **`earlySupply` 1 (Viet Minh +1 supply on turns 1–3) 53.4 / 50.8, chosen, 1500 games 52.9 / 53.5**. Fixed plans (300 games a line, Viet Minh): always wave 32, bombard 47.3, infil 45, main assault Gabrielle 50.7, Anne-Marie 54, Béatrice 49.3, Isabelle 54; French always stand 40.3, cover 35.7, counter 40. None over 55%.
Feints for the Viet Minh cost 0 Ammo/supply (`feintCost` 0), limited to `feintMax` 2 a turn; a feint no longer fights (`feintFight` false) and the French get `feintFire` 1 defensive fire per defender.

### 2026-12-30 v0.10 goal 3, logging (first pass)
- engine.js keeps more balance counters in `s.stats`: `ammoCard`, `ammoReserve`, `ammoDig` (+ `digs`), `ammoMarch`, `ammoWasted` (Ammo lost at the cap). A per-turn curve `s.curve` (track, Ammo, supply, siege, French positions, units each side) goes into the battle summary note, with `reshuffles`, `firstReshuffle`, `skill` and `opening`.
- `node tools/balance.mjs --cards --games N` prints, for a 60% player on each side against Regular: plays a battle per card, how often it is played, win rate with and without it, where the Ammo went, and the average track / Ammo / supply / positions / units by turn.
- First reading (200 battles): the French spend about 19.7 Ammo a battle on Reserve cards and 14.8 on digs (7.9 digs); nothing is wasted at the cap (Ammo is fully used each turn, 0.5–1.2 left at a turn's start). Viet Minh cards played every battle at 100% except hidden 87%, dumps 24%, column 17%; the French chaffee is played in half of battles.

### 2026-12-30 v0.10 goal 2, animations (first pass)
All in src/ui/anim.js (+ `.fxp` styles in styles.css); no new files, same GSAP/Physics2D tools.
- **Budget:** `MAX_LIVE` 70 pieces on the fx layer. Extras (sparks, smoke, scorch, flames, debris) are cut back or skipped when the layer is crowded; numbers, cards and stamps are always drawn. Reduced-motion still skips the extras.
- **Impact:** `sparks()` (physics streaks), `smoke()`, `scorch()` (a dark mark that fades), `punch()` (one transform on the map window: a small zoom jolt), `flashLane()` (a flash over a strongpoint). Explosions now throw sparks and smoke; shells leave scorch marks and shake scales with the volley.
- **Fights:** `clash()` fires when the sums are known: a flash, sparks from the middle of the front (more for bigger damage, blue towards the French side, red towards the Viet Minh), and the hurt stack flinches. Damage numbers of 4 or more are drawn big (68 px) with a red glow, and the shake/punch scale with the damage.
- **Captures:** a second white ring, sparks in the taker's colour, dust, a colour flash and a punch after the stamp.
- **Per card (`flourish()`):** napalm (a row of rising flames and an orange flash), B-26 raid (a plane crosses with four bombs, each exploding) and Bearcat (a faster pass, two bombs), Katyusha (six rockets falling in a volley), Minefield (a burst with sparks), 37mm flak (tracers and sparks upward). Artillery barrage fires 5 shells, 105mm 4.
- **Checks (headless Chromium):** s10 both sides, s83, s96 (new: every animated entry in a mid-game log; at most 23 pieces at once against the 70 cap; the frame gaps are the same ~1 s of jump cost on entries with 4 pieces as on those with 23, so the effects are not adding to it). I could not view the sparks in a still screenshot (they last under a second); worth a look in the real browser.

### 2026-12-30 12:47 start settled on Ammo 6 (no early supply), and the detailed fight
- **Opening:** `ammoStart` 6, `earlySupply` 0 (the owner chose this over the Ammo 7 + early supply version). With the track at 0 and Works 3 everywhere: 1500 battles, 60% player vs Regular, French 50.7 / Viet Minh 53.1. (Earlier 800-game reading: 50.1 / 53.3.)
- **Fight data:** a fight entry's data now also carries `a` and `d` (the parts of each sum: units, Assault card, Works, Reserve, orders, boosts) and `hits` (every hit in order: unit type, HP before and after, side, and `fire: true` for defensive fire). The engine applies the sums' damage and the defensive fire as two calls (same result: win rates are identical to the combined call over 1500 battles).
- **Playback:** `fightScene()` in anim.js (+ `.spot-parts` chips from spotlight.js, `.hit-tag` in styles.css). Sub-steps: the stacks come in; the attackers advance; defensive fire (bolts from the defenders, hit attackers flinch, a damage tag, a destroyed unit crumbles); the sums build part by part with the totals counting up; the verdict; the clash (stacks slam together, ring and sparks); each hit unit in order (front first) with flash, shake, tag and crumble; the cost to each side. About 4.2 s at normal speed; a fight entry is held `FIGHT_MS` 4600 ms (main.js `holdOf`) against 1800 ms for other steps, scaled by the speed setting. Reduced motion skips it and shows the numbers. The CSS entrance animations on those cards are switched off so GSAP owns their transforms.
- **Checks:** s10 both sides, s83, s98 (new: screenshots through a fight at 0.6–4.1 s; fire, crumbling attackers, the parts and the verdict seen), no script errors.

### 2026-12-30 12:53 the map ground no longer shifts during play
- **Cause (measured, s99):** the map's height changed during a turn (2,930 to 3,085 px over one playback). The grid rows were `minmax(N, auto)`, so a row grew when its cards grew (the last row, with Isabelle, ranged 495–599 px), and `.replaying` also changed the map's bottom padding (268 → 420 px). The ground is placed in per cent of the map, so every road, label and contour moved against the cards, and follow.js bent it again from the new card centres.
- **Fix (styles.css):** all six rows are fixed heights (`calc(N * var(--k))`; the last two, which were implicit and auto, are 553 and 1480), cards are centred in their row and spill over it when they grow, and the bottom padding is the same in play and out of it. Measured afterwards (s99): the map height stays 2,972 px through a whole playback, no strongpoint's centre moves, and the only path that changes is the siege line (game state). The ground now changes only on zoom, when a strongpoint is moved with the layout tool, or when a trench is dug (follow.js keys).
- **Cost:** the map is about 100 px taller at the bottom (the Isabelle row is sized for the tallest card seen) and the ground sits a little differently on the first load than before (the old size was whatever the cards happened to need).
- **Move button:** now in Game ▸ "✥ Move strongpoints" (the menu fires an `arrange-toggle` event, handled in arrange.js). The map bar shows "✓ Done moving", Copy positions and Starting positions only while moving.

### v0.10 card-play strike panel
Playing a card now flies it to a top-centre panel (art, themed scene per card kind, name, effect, target) for about 2 s, then the effect lands on the map. Non-blocking: game state updates at once. Click or Esc rushes it. Falls back to the old card flight with reduced motion or when Game > Replay > "Animate my card plays" is off. Code: strikePlay in src/ui/anim.js; CSS `.fxp.strike` in styles.css.
Enemy card plays use the same strike panel (strikePlay with onHit); the step's effects run when the strike lands, and a rushed or interrupted panel still fires them.

## Length of fight in card scenes (decided 2026-12-30, not built in the engine yet)
Per position, count each turn on which both sides have units there. Scene level = turns // 2, capped at 5
(craters, bodies, fires, smoke build up with it).

- One way only (decided 2026-12-30): the level never drops. Lulls, one side leaving or a position being retaken do not reduce it. It has no damaged variant, unlike dig level with 'Was dug to'.

## Painted card scenes (src/ui/scenes/, 2026-12-30)
**On hold (owner, 2026-12-30): not used by the game.** Bearcat is back on the simple strike panel. To re-enable,
import the module in anim.js, add it to `SCENES` and call its `warm()` after load. New work stays in previews.
The owner approved the Bearcat scene's look and wants the other card scenes to match its style and realism.
- kit.js: noise sprites, valley backdrop, cut-earth ground (`surf`), small impacts. 400x122 box, LOOP 3000 ms.
- riflemen.js: Viet Minh riflemen (fire back, bolt action, dive, get up or fall). Takes impact list + aircraft position.
- bearcat-model.js: F8F as a lofted 3D model, painted per pixel; attitudes cached. bearcat.js: the pass.
- anim.js `SCENES` maps card id to a scene module (`mount(root)` returns `draw(ms)`, `warm()` prepares frames).
  A full scene plays 3 s, the card's effect lands at about 1.35 s into it.
- Next, one at a time with a mockup for approval: B-26, shell, rocket, parachute, digging.

## Card scene preview changes (2026-12-30, preview artifact only, not in the game)
- Tracers (aircraft and ground fire) are segments in space: they grow as they come nearer, speed up on screen and light the ground below.
- Bombs are drawn as solids along their true flight direction, so they foreshorten.
- Viet Minh figures: 6 per hit point (was 3), spread over the whole depth of the ground.
- Default French trench width narrowed slightly.
- Cost: frame time at fight level 5 rose in headless testing (95th percentile about 117 ms, was 100). Trim haze or figures first if it stutters.
- Riflemen on both sides now exchange tracer fire (French red-orange, Viet Minh green); Viet Minh still also fire at the aircraft.
- Hill redoubt: one hill shape at every dig level (only the works on it change), and its foot now reaches the middle of the scene. Attackers climb it.

## Position settings for card scenes (2026-12-30, preview only, first pass)
One look for each of the game's 15 positions: Gabrielle (long hill), Anne-Marie (low rise, stilt huts, bamboo palisade), Béatrice (three knolls, blockhouses), Huguette 6 (airstrip, wrecked Dakota), Huguette 1 (airstrip, parachutes, tank wreck), Dominique 2 (highest hill), Dominique 1 (saddle), Dominique 3 (river, mortars and 105s), Éliane 1 (shell-torn bare hill), Éliane 2 (Governor's house ruin, mine crater, tank), Éliane 4 (command dugout, radio mast), Claudine 5 (dense flat trenches), Claudine 1 (arched command bunker, hospital cross, tanks), Isabelle 5 (river, huts), Isabelle 1 (guns, reserve airstrip, river).
Sources used: history.js story texts, plus web checks on Béatrice's triangle, flat ground west of the airstrip, the Huguette tank wreck, Éliane 2's cellar, tank and crater.
Landmark shapes and layouts are artistic, not surveyed. Anne-Marie's four posts and Gabrielle stay one position each, as in the game.

## Isometric pixel art view (direction set 2027-01-01 21:33, mockup only)

- Units, combat and animations shown on an isometric pixel art strongpoint; actions are still played from cards.
- Each unit takes one tile (mockup uses square tiles; hex not ruled out).
- Late-game French options A-F (night sortie, Isabelle's guns, volunteer jumps, last stand, recovery parties, blow the bunkers): liked, on hold to iterate later.
- Each unit is a squad of soldiers on its tile, two per health point; figures fall as it takes damage (2027-01-01 21:51).
