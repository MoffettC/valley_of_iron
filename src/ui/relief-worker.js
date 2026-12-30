// Works out the valley's contour rings off the page's main thread (relief.js ringsLater; 2026-12-29 22:18).
import { ringsFor } from './relief.js';
onmessage = e => postMessage({ key: e.data.key, levels: ringsFor(e.data.extra) });
