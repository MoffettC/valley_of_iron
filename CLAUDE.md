# Valley of Iron: start here

Read this first. It is enough to resume work. Open `PROJECT_NOTES.md` only for the part you are changing,
and search `PROMPT_LOG.md` (every request, verbatim) only if a past request is unclear. Last updated 2026-12-25.

## What it is
Asymmetric tactical card battler, Dien Bien Phu 1954 (French vs Viet Minh), plain HTML/CSS/ES modules, no build.
Run `start.bat` (Python) for http://localhost:8000.

## How to work (the owner's standing instructions)
- This folder is the only source of truth. Read the latest files from disk before changing them (they may have
  been edited outside Claude), edit on disk, then update the artifact with the same files. Never one without the other.
  Artifact: https://claude.ai/code/artifact/5baff5a7-a262-4be5-bc36-5145b50e63c9 (index.html, styles.css, src/**).
- Commit to git after each change. The owner pushes: `git push origin main` (Claude cannot).
- Log every request verbatim, with time and duration, in `PROMPT_LOG.md`. Keep this file and `PROJECT_NOTES.md` current.
- Keep the original layout and look. Do not bring back Morale. For playtesting, Viet Minh need Claudine plus 4 others.

## Done
- Full game for either side: 10 turns, 8 strongpoints, decks plus 3 detachments a side, weather, counters,
  marching, counter-attack order, supply and rations, gambles (4 a side), undo, turn replay, battle report with story.
- Zoomable map with compact view, painted card and strongpoint art, card animations in playback, battle wear on the ground.
- French units go only on strongpoints they hold. Isabelle, once lost, stays lost.

## To do, most useful first
1. Human playtest of 10-turn balance (computer results in PROJECT_NOTES.md).
2. Decide on French gambles: Hold fire and Massed barrage test slightly against the French; Viet Minh gambles pay off.
3. Decide on rations: free unit limit 4 -> 3 (`RULES.freeUnits`) makes rations matter. Tested, not applied.
4. Decide on counter-attack window: `RULES.freshTurns` 2 gives more chances to counter-attack. Tested, not applied.
5. Test playstyles again (last run before the counter-attack order and gambles).

## Where things are
| Change | File |
|---|---|
| Numbers: costs, supply, odds, strongpoints | src/data/strongpoints.js (`RULES`, `GAMBLE`) |
| Cards and detachments | src/data/cards.js |
| Combat / turn order | src/game/combat.js, turn.js |
| March, counter-attack / gambles | src/game/retreat.js / gamble.js |
| Computer opponent | src/game/ai.js, aiFrench.js, aiViet.js, aiGamble.js |
| Map and cards on it | src/ui/board.js, styles.css |
| Top bar, hand, log | src/ui/panel.js |
| Playback animations / battle wear | src/ui/fx.js, spotlight.js / scars.js |

## Checks before handing over
- `node --check --input-type=module < file.js` on changed files.
- Play a game on each side in a browser with no console errors.
- Balance changes: run computer-vs-computer games through `playAI` (src/game/ai.js), 500+ per pairing.
