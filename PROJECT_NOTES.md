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
- French supply: stock caps at 12. Air drop 3 (turns 2-4), 2 (turns 5-8), 1 after; -1 if the Viet Minh hold 3+; -1 in monsoon.
  Each French unit beyond 5 costs 1 Ammo a turn. If stocks cannot cover it, French fight with -1 attack that turn.
- Viet Minh supply min(9, 4 + turn/2), draw 4 a turn. French draw 1.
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

## Files
- src/data: cards, strongpoints (rules, buffs, position numbers, stories), flavour (formations and one quote per card copy), doctrines
- src/game: state, turn, combat, effects, preview, matchup, ai, aiFrench, aiViet, logger
- src/ui: board (map), panel (top bar, docked hand, log), art, tooltip. BoardScene.js is unused.
- src/art: painted card art. Add `<card id>.jpg` and list the id in PAINTED in src/ui/art.js.

## Balance (checked 2026-12-24)
AI against AI: Viet Minh win about 46-49%. Not yet balance-checked by human play.
Tested 8 Viet Minh styles against 8 French styles: every style but one sits around 40-55% Viet Minh wins.
Watch:
- French who only reinforce the inner ring lose about 3 games in 4 (the outer line falls unopposed).
- The outer line almost always falls by the end (80-90%). Claudine decides most games (falls about half the time).
- About half of all games go the full 15 turns.
- Short sap tracks (3) give the whole +3 assault bonus at once.

## To do
- Card art for the cards other than Legion, Paratroopers and Tirailleurs.
