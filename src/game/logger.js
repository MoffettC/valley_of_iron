// Every entry keeps a copy of the board, so any past action can be replayed.
export const entries = [];
const newId = () => `game-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`;
let gameId = newId();
let sink = null; // set during previews, so they never touch the real log
let stage = 'setup'; // which part of the turn is being played
export const setStage = s => { if (!sink) stage = s; };
export const getStage = () => stage;
// Undo: drop everything logged since there were n entries.
export function rewind(n, s) { entries.length = n; stage = s; }

export function resetLog() {
  entries.length = 0;
  stage = 'setup';
  gameId = newId();
}

// An entry's board shows the state after its action: it is sealed when the next one starts.
function seal(state) {
  const last = entries[entries.length - 1];
  if (last) last.board = structuredClone(state.points);
}

export function log(state, phase, text, data = {}) {
  if (sink) return sink.push(text);
  seal(state);
  entries.push({
    n: entries.length, turn: state.turn, stage, phase, text, data,
    board: structuredClone(state.points),
    resources: { ammo: state.ammo, supply: state.supply },
    hands: structuredClone(state.hands),
  });
}

// Runs fn and returns the text it would have logged.
export function dryRun(fn) {
  const lines = [];
  sink = lines;
  try { fn(); } finally { sink = null; }
  return lines;
}

// server.py writes the files into src/logs.
export async function save(state) {
  seal(state);
  const status = document.getElementById('save-status');
  try {
    const reply = await fetch(`/log/${gameId}`, { method: 'POST', body: JSON.stringify(entries) });
    if (!reply.ok) throw new Error(reply.status);
    status.textContent = `Log saved: src/logs/${gameId}`;
  } catch {
    status.textContent = 'Log not saved. Logs only save when you play through start.bat.';
  }
}
