// Every entry keeps a copy of the board, so any past action can be replayed.
export const entries = [];
const newId = () => `game-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`;
let gameId = newId();
let sink = null; // set during previews, so they never touch the real log
let stage = 'setup'; // which part of the turn is being played
let saved = 0; // how many entries the server already has
let appends = true; // false if an older server.py is still running
let muted = false; // set by the balance tool: no log at all
export const mute = on => { muted = on; };
export const setStage = s => { if (!sink) stage = s; };
export const getStage = () => stage;
export const getGameId = () => gameId;
// Undo: drop everything logged since there were n entries.
export function rewind(n, s) { entries.length = n; stage = s; saved = Math.min(saved, n); }

export function resetLog() {
  entries.length = 0;
  stage = 'setup';
  gameId = newId();
  saved = 0;
}


export function log(state, phase, text, data = {}) {
  if (muted) return;
  if (sink) return sink.push(text);
  // The board shows the state after this action: the engine logs each action once it is done. (Copying it again when the
  // next entry starts, as the old rules needed, showed the next action one step early in the playback.)
  entries.push({
    n: entries.length, turn: state.turn, stage: phase, phase, text, data,
    board: structuredClone(state.points),
    camps: structuredClone(state.camps),
    resources: { ammo: state.ammo, supply: state.supply, track: state.track, siege: state.siege },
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

// Only the new lines are sent; the whole log goes when the server cannot add to what it has.
async function send() {
  if (muted) return { ok: true };
  const post = (path, body) => fetch(path, { method: 'POST', body: JSON.stringify(body) });
  const count = entries.length;
  // The last one sent is sent again, as its board is filled in when the next action starts.
  const from = Math.max(0, saved - 1);
  let reply = appends && from ? await post(`/log-append/${gameId}`, { from, entries: entries.slice(from) }) : null;
  if (reply && !reply.ok) appends = reply.status === 409;
  if (!reply?.ok) reply = await post(`/log/${gameId}`, entries);
  if (reply.ok) saved = count;
  return reply;
}

// server.py writes the files into src/logs.
export async function save() {
  const status = document.getElementById('save-status');
  try {
    const reply = await send();
    if (!reply.ok) throw new Error(reply.status);
    status.textContent = `Log saved: src/logs/${gameId}`;
  } catch {
    status.textContent = 'Log not saved. Logs only save when you play through start.bat.';
  }
}
