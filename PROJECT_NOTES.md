# Valley of Iron: project notes

Asymmetric card battler, Dien Bien Phu 1954. HTML/CSS board, ES modules, no build.

## Run
Double-click `start.bat` (needs Python). It runs `server.py`, which serves the game on localhost:8000
and saves logs. Other web servers can run the game but will not save logs.

## Workflow
Playtest (Claude desktop or browser), report back, and Claude updates these files.
This folder is becoming the golden copy to play from.
Logs: `src/logs/game-<time>.json` (full board per action) and `.txt` (readable copy).

## Files
- index.html, styles.css
- src/main.js: app object and game actions
- src/data/cards.js: cards and deck lists
- src/data/strongpoints.js: map, outer/inner unlocks, rule constants
- src/game/state.js: new game, decks, income
- src/game/turn.js: playing French cards, turn order, victory
- src/game/combat.js: assaults, counter-attacks, Defences, saps, capture
- src/game/effects.js: what each card does and when it may be played
- src/game/preview.js: what-would-happen previews, run on a copy of the game
- src/game/matchup.js: who fights whom and active modifiers, for hovers
- src/game/ai.js: Viet Minh plan and card play, with logged reasons
- src/game/logger.js: log, board snapshots, saving to a folder
- src/ui/board.js: strongpoint map
- src/ui/art.js: card and unit illustrations
- src/ui/BoardScene.js: old Phaser board, unused
- src/ui/panel.js: top bar, hand, log
- src/ui/tooltip.js: hover details

## Controls
- Click a card, then a strongpoint.
- End turn: French counter-attacks, Viet Minh cards, Viet Minh assaults, sapping.
- After End turn the turn plays back step by step, with Pause, Back, Next and Return.
- Click any log line to step through from there.
- Hover a strongpoint for its outcome preview (with the selected card, if any). Hover a unit for matchups.
- Logs save by themselves after every card and turn.

## Current features (starter; player is French only)
- 8 strongpoints. Outer: Gabrielle, Anne-Marie, Béatrice, Isabelle. Inner: Huguette, Dominique, Éliane; Claudine behind them.
- Blue trenches = strongpoint HP. Red = Viet Minh saps (only advance where Viet Minh units are).
- Defences (wire, mines) absorb damage and are used up.
- A strongpoint with no French unit falls to any attacking Viet Minh unit. Empty points keep their owner.
- Deploy to a captured point to counter-attack and recapture it.
- Viet Minh win: hold Claudine plus 4 others. French win: hold Claudine after turn 15.
- No Morale.

This folder is the repo and the main version of the game from now on. `logs/` is git-ignored.

## Merged from the old single-file version
New ruleset kept (blue trenches, Defences, outer/inner lines, no Morale). Old cards added: French and
Viet Minh rosters, face-down decoys and traps, Human Wave, Mine, Napalm, Sortie and more.
Old Morale effects became card discards or were dropped. None of this has been run or balance tested.

## Still to port from the old version (claude.ai artifact "Valley of Iron")
- [ ] Card counters (Assault, Deception, Artillery, Fortify), weather, Last Stand
- [ ] Card art, flavor text, playing as the Viet Minh, AI-vs-AI balance testing
- [ ] Cards left out: AA Flak, Feint Attack, False Tunnel, Forward Observers, Phantom Sortie, Galard

## To do
- [ ] Run and balance test this ruleset
- [ ] Front-unit reordering
- [ ] Deeper AI: react to the cards the player plays, explain each card choice
- [ ] Log card effects on unit cards (Wire, Triage) with before and after values
- [ ] Hugging Face card art (needs image files placed in this folder, e.g. assets/)

## Sync rule
This folder is the only source of truth. For every change: read the latest files from disk first, edit them, then publish the same files to https://claude.ai/code/artifact/5baff5a7-a262-4be5-bc36-5145b50e63c9 (index.html, styles.css, src/**). Never update one without the other. The published page cannot save logs.

## UI
The screen uses the original HTML layout and look (src/ui/board.js, src/ui/art.js, styles.css). Phaser is no longer loaded; src/ui/BoardScene.js is unused, kept in case we go back.

## Rules added 2026-12-24 (these replace older lines above)
- Viet Minh win: hold Claudine plus 4 other strongpoints (checked every turn and at turn 15). Otherwise French win.
- Viet supply min(9, 4 + turn/2), draws 3 (4 after turn 6). Spare units on captured points advance.
- Card counters (src/data/doctrines.js), weather, pinned units, front-unit reorder.
- Play either side; src/game/ai.js runs the other (aiFrench.js, aiViet.js). No morale.
- AI vs AI, 400 games: about 50/50.
- Card art: put src/art/<card id>.jpg and add the id to PAINTED in src/ui/art.js. Painted so far: legion, para, tirail.
- Not done: card art for the other cards.

## Fixes 2026-12-24
- Foreign Legion now takes 1 less while a trench stands. Bigeard keeps Viet bonuses. Recoilless and mortars log properly.
- End-of-turn "Enemy reasoning" log entry; both AIs react to the player's face-up cards; all gains logged.

## Changes 2026-12-24, later (override anything above)
- Last Stand removed for now.
- Rows: outer (Gabrielle, Anne-Marie, Béatrice, Isabelle), inner (Huguette, Dominique, Éliane), Claudine alone. Claudine opens when any inner point falls.
- Strongpoint effects while French-held: PERKS in src/data/strongpoints.js.
- Card unit designations: UNITS in src/data/flavour.js. Sap progress is a small bar with no text.
- Sap display is back to the full bar plus "Saps n/3". Formations are one per physical card (state.names runs parallel to state.hands).
## Changes: map and saps (override anything above)
- The board is a map, north at top, with river and airstrip (positions in styles.css by data-point). No more rows.
- Capture no longer resets saps or trenches.
- Saps run to 5. At 3: assaults +1, Bo Doi +1 more, Underground Mine usable. At 5: assaults +2.
## Changes: strongpoint sizes and looks (override anything above)
- Each strongpoint has its own trenches (hp) and sap length (sap) in src/data/strongpoints.js; story text is STORIES there.
- Assaults get +1 at 3 saps and +1 more when the track is complete.
- Map shows weather (rain, fog, sun) and open / closed / Viet-held tags. Hand wraps into rows.
## Changes: captures and map distances (override anything above)
- A strongpoint changes hands only after a full turn with no enemy unit on it (p.claim in combat.js).
- Map offsets roughly follow real distances; km labels are approximate.
- Unit tiles show ability and quote. The status header is sticky.
- Balance after the capture delay: 15 turns (was 14) and the Viet Minh draw 4 every turn.
