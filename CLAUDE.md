# Valley of Iron: start here

Read this first. It is enough to resume work. Open `PROJECT_NOTES.md` only for the part you are changing,
and search `PROMPT_LOG.md` (every request, verbatim) only if a past request is unclear. Last updated 2026-12-26 (late).

## What it is
Asymmetric tactical card battler, Dien Bien Phu 1954 (French vs Viet Minh), plain HTML/CSS/ES modules, no build.
Run `start.bat` (Python) for http://localhost:8000.

## How to work (the owner's standing instructions)
- This folder is the only source of truth. Read the latest files from disk before changing them (they may have
  been edited outside Claude), edit on disk, then update the artifact with the same files. Never one without the other.
  Artifact: https://claude.ai/code/artifact/5baff5a7-a262-4be5-bc36-5145b50e63c9 (index.html, styles.css, src/**).
- Commit to git after each change. The owner pushes: `git push origin main` (Claude cannot).
- Log every request verbatim, with time and duration, in `PROMPT_LOG.md`. Keep this file and `PROJECT_NOTES.md` current.
- Keep the original layout and look. Do not bring back Morale. Victory (owner's choice, 2026-12-26): the Viet Minh win at once if every Claudine position falls; otherwise victory points at turn 14, ties to the French.
- The French rework (2026-12-26) and the Viet Minh rework (2026-12-27) are in. Viet Minh theme: massed cheap infantry, no healing, no redeployment, guns that grow, flak by choice, decoys.

## Done
- Full game for either side: 14 turns, 15 positions (big strongpoints split; see PROJECT_NOTES "French rework"), decks plus 3 detachments a side, weather, a 13 March opening,
  marching, counter-attack order, air-drop supply, gambles (4 a side, chosen in a pop-up), undo, turn replay, battle report (dated losses and why the game was won or lost).
- Viet Minh Smoke Screen and Assembly Trenches cards.
- Computer opponent varies its approach and learns from finished games; war record screen (style.js, adapt.js, profile.js, record.js).
- Zoomable map with compact view, painted card and strongpoint art, card animations in playback, battle wear on the ground.
- Arrival abilities fire on first contact; log and rules are pop-ups; French card on the right in card-vs-card animations.
- French units go only on strongpoints they hold. Isabelle, once lost, stays lost.
- Strongpoints can be dragged into place (src/data/layout.json; reset when the positions were split) and the ground follows (src/ui/follow.js; the wire, airstrips and river are drawn from the positions in landmarks()). links.js draws strongpoint outlines, trenches, march routes and attack chevrons. Zoom: view.js BASE 19.5 is 100%, range 67-130%, compact below 80%; detail levels are set by true size; full cards sized by --full in styles.css. Default positions: arrange.js HOME. French Ammo: air drop 2 (+1 with Gabrielle), night-drop gamble 60% +2, main-effort reads pay stores; no French burn for Ammo. No decoy garrisons.
- French rework (2026-12-26): victory points, free retreats and resting heals, relief attacks from next door, covering fire, feigned withdrawal and decoy garrison orders, draw 3 keep 2, strategy tags with pair bonuses, air as the backbone with a flak track, gun fire orders, unit action cards, perks for every strongpoint. The computer French pick one of four strategies a battle and fall back out of lost fights.

## To do, most useful first
1. Viet Minh rework is in (PROJECT_NOTES "Viet Minh rework", 2026-12-27). Repaint the four stand-in card pictures (flaktrap, shootdrop, fakesap, probe).
2. Human playtest of the French rework. A player who plays 2 cards a turn and never marches now almost never wins (harness `like-you` 0.1%).
3. Claudine almost never falls (under 5%); the deep strategy for the Viet Minh is the weakest (48.5%).
4. Under discussion, do not implement until the owner agrees: secret per-strongpoint orders chosen by both sides at once (Sirlin's Yomi layers).

## Where things are
| Change | File |
|---|---|
| Numbers: costs, supply, odds, strongpoints | src/data/strongpoints.js (`RULES`, `GAMBLE`) |
| Cards and detachments | src/data/cards.js |
| Combat / turn order | src/game/combat.js, turn.js |
| March, counter-attack, relief, feint, decoy / gambles | src/game/retreat.js / gamble.js |
| French gun fire orders | src/game/guns.js |
| Victory points | src/game/score.js |
| General offensive | src/game/offensive.js |
| Draw and choose pop-up | src/ui/offer.js |
| Gamble pop-up | src/ui/gamblebox.js |
| Computer opponent | src/game/ai.js, aiFrench.js, aiViet.js, aiGamble.js |
| Its approach, learning, war record | src/game/style.js, adapt.js, profile.js, src/ui/record.js |
| Map and cards on it | src/ui/board.js, styles.css |
| Top bar, hand, log | src/ui/panel.js |
| Playback animations / battle wear | src/ui/fx.js, spotlight.js / scars.js |

## Checks before handing over
- Balance: `node tools/balance.mjs` (all cores, about 1,000 games a second; `--variant name:key=value` or `name:win=expr` compares
  rule changes on the same deals; `--profiles` compares kinds of players, including imperfect ones (skill-50/60/70); `--cross` pits them against each other; `--check` tests the harness). Target: a `skill-60` player wins 50-55% against the Regular computer on either side (`--profiles skill-60`); retune src/game/level.js after rule changes. It patches a temporary copy of logger.js and turn.js, and fails loudly if they change shape.
- `node --check --input-type=module < file.js` on changed files.
- Play a game on each side in a browser with no console errors.
- Balance changes: run computer-vs-computer games through `playAI` (src/game/ai.js), 500+ per pairing.
