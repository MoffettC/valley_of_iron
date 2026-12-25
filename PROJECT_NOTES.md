# Valley of Iron: project notes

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
- Play either side. 15 turns. Viet Minh win by holding Claudine plus 4 other strongpoints; otherwise French win.
- 8 strongpoints on a map. Outer: Gabrielle, Anne-Marie, Béatrice, Isabelle. Inner: Huguette, Dominique, Éliane. Then Claudine.
- At most 3 units per side per strongpoint.
- Viet Minh choose per strongpoint to assault the Defenders or the Trenches. Defences block first and are used up.
  - Trenches: 1 broken per 3 damage (at least 1, at most 2). Defenders are not hit; French fire back with 1 less.
  - Defenders: front unit first. With no trenches left, the assault gets +1.
- French trench buffs: 2+ Cover (-1 damage to defenders), 4+ Fire steps (+1 French fire), 5 Dugouts (heal 1 a turn).
- Saps: at 3 the assault gets +1 (Bo Doi +1 more, Mine usable); at full track +2 more. Trenches and saps never reset on capture.
- 3 attackers are bunched: French fire +1.
- Capture: no French units and Viet Minh infantry present for a full turn. Guns cannot capture. French retake the same way.
- French supply: stock caps at 12. Air drop 3 (turns 2-4), 2 after; -1 if the Viet Minh hold 3+; -1 in monsoon.
  Night drop: a turn never starts with less than 1 Ammo.
  Each French unit beyond 5 costs 1 Ammo a turn. If stocks cannot cover it, French fight with -1 attack that turn.
- Viet Minh supply min(11, 5 + turn/2), draw 4 a turn. French draw 1, then are topped up to 5 cards ("Reinforcement drop").
  When the French deck runs out it refills from RESUPPLY (src/data/cards.js).
- French support cards: Volunteer Jumpers (0 Ammo, 1 attack, 3 HP), Night Patrol (0, saps back 1),
  Salvage Party (1, +1 Defences and draw 1), Fighter-Bomber Strafe (1, 1 damage to every Viet Minh unit there; not in monsoon).
- Regional Infantry 3 HP, Bo Doi 4 HP.
- Dig in: once a turn, 1 Ammo for +1 Defences at a French-held strongpoint with French units.
- Falling back (src/game/retreat.js): trenches 1 or less, Viet Minh infantry on the point and a wounded French unit there.
  One unit a turn, 3 a game, inward only (FALLBACK in strongpoints.js; Isabelle is cut off). Costs 1 Ammo and 2 HP;
  the unit cannot fire that turn. The computer French use it too.
- Trench levels: Gabrielle 4, Anne-Marie 2, Béatrice 2, Huguette 3, Dominique 3, Claudine 4, Éliane 5, Isabelle 4.
- Weather, card counters (src/data/doctrines.js), strongpoint perks (PERKS). No morale, no Last Stand.

## What the screen shows
- Docked hand: hover a card to raise it. Cards grounded by weather (Napalm in monsoon) are greyed, marked, and cannot be picked up.
- With a card picked up, hovering a strongpoint shows what changes when played, at the end of the turn, and later.
- Trench bar: lists which buffs are on or lost; hover it for the full breakdown.
- Replay any turn: menu in the top bar, or ▶ Replay on a turn heading in the log.
- Ammo in the top bar shows the expected total next turn. Sap and trench effects show on each strongpoint (hover for detail).
- Turn replay: a stage tracker (your cards, French fire, enemy cards, assault, saps, new turn) highlights the current step.
- Action log and saved .txt logs: newest first by turn, stage and step. The .json log stays oldest first.
  Restart start.bat after updating so server.py writes the new order.

- Top bar: turn, Ammo with next turn and each reason for the change, what the Viet Minh still need, weather, End turn and Undo.
- Undo (button or Ctrl+Z) takes back moves in the current turn. A move that reveals something hidden or draws a card stands.
- Turn playback stops at every French fire step until Next is clicked (untick "Pause at French fire" to stop that).
  The hand is hidden during playback.
- Animations (src/ui/fx.js, prototypes): tracers, assault arrows, bursts, damage numbers, sap digging, flags, parachutes.
  Each log entry carries data.fx and data.point to drive them.
- Map background (src/ui/terrain.js): contours, woods, river, French perimeter, Viet Minh division arrows. Not to scale.
- Copy action log button above the log.
- Strongpoint history text shows only in the hover popup (not on the map cards).
- Header is one row on desktop. One New game button, which then asks French or Viet Minh.
- Lines between neighbouring strongpoints (src/ui/links.js): blue if both French, red dashed if one is taken. Hidden on narrow screens.
- Trenches and Defences each have their own bar. Cost, attack, HP and type icons sit in the bottom-left corner of card art.
- Battle report at game end (src/ui/report.js, src/game/history.js): dates per turn (13 March to 7 May 1954),
  strongpoints taken, units lost by type and formation, and a fictional history with invented officers. Copy report button.

## Files
- src/data: cards, strongpoints (rules, buffs, position numbers, stories), flavour (formations and one quote per card copy), doctrines
- src/game: state, turn, combat, retreat, effects, preview, matchup, ai, aiFrench, aiViet, logger, history
- src/ui: board (map), terrain, decor (background detail), fx, panel (top bar, docked hand, log), art, tooltip, links, report. BoardScene.js is unused.
- src/art: painted card art. Add `<card id>.jpg` and list the id in PAINTED in src/ui/art.js.

## Balance (checked 2026-12-25)
AI against AI: Viet Minh win about 47-50% (1000-3000 games). Not yet balance-checked by human play.
Against the default French AI: Viet Minh playing default wins 49%, only defenders 39%, only trenches 33% (2000 games each).
From turn 9, French turns with nothing to play: 28% before the support cards, about 10% after. Playable cards per
late turn went from 1.4 to 2.5, cards played from 0.9 to 1.4. Ammo was the main limit, more than cards in hand.
Watch:
- The outer line almost always falls by the end (80-95%, Isabelle about 67%). Claudine decides most games (falls about half the time).
- Short sap tracks (3) give the whole +3 assault bonus at once.
- The 8 by 8 style matrix has not been re-run since retreats, the night drop and the support cards were added.
Fixed 2026-12-25: from turn 9 the air drop (1) minus the shrinking drop zone (-1) left the French on 0 Ammo every turn.

## To do
- Card art for the remaining cards (11 have flat Art Deco poster art, listed in PAINTED in src/ui/art.js).
  Made with ComfyUI on the PC (Z-Image Turbo, 1024x640 scaled to 512x320, 8 steps, cfg 1).
  Style: flat gouache Art Deco war poster, sunburst sky, ochre/sienna/olive/teal/cream, no border or text.
