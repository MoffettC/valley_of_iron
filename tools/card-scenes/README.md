# Painted card scenes: preview source (on hold since 2026-12-30)

`built/` is the preview as last shown (artifact "Air strike scenes"). Open `built/index.html` through a local web server.
It is not part of the game.

The other files are the working scripts that build those pages, saved as they were so the work can be picked up again.
They were written to run from a temporary cloud folder, so paths (`cmp/both/`, the game's `src/ui/scenes/`) need
adjusting before a rebuild. `python3 mksq.py` is the entry point.
`ground3d.js` already contains the position settings from `sites.js` (added by `sitecode.py`): do not run `sitecode.py` on it again.
