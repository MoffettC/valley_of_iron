// Card and unit pictures, and the small icons used in playback.
export const ICON={fall:'M5 21V3h13l-3 4 3 4H7v10z',dead:'M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z',fight:'M3 3l7 2 11 14-2 2L5 10zM21 3l-7 2-3 4 3 3 5-4zM3 19l5-6 3 3-6 5z',dig:'M14 2l8 8-3 1-3-3-6 6 3 3-4 5-7-7 5-4 3 3 6-6-3-3z',trap:'M12 2l10 19H2zM11 9v6h2V9zm0 8v2h2v-2z',hid:'M12 2a10 10 0 100 20 10 10 0 000-20zm1 17h-2v-2h2zm-2-4c0-4 3-3 3-6 0-3-4-2-4 0H8c0-6 8-5 8 0 0 3-3 3-3 6z',hurt:'M12 2l2 7 8-3-5 6 5 6-8-2-2 7-2-7-8 2 5-6-5-6 8 3z',card:'M5 3h14v18H5zM8 7v2h8V7zm0 4v2h8v-2z',info:'M12 3l9 9-9 9-9-9z'};

// Pictures are the paintings in src/art, by art name (cards and units both carry one).
export function pic(art, side, label = '') {
  if (art) return `<img class="art" src="src/art/${art}.jpg" alt="${label}">`;
  return `<svg class="art" viewBox="0 0 64 40" role="img" aria-label="Face-down card" style="color:${side === 'F' ? '#27425f' : '#6e2a1b'}" fill="currentColor">`
    + '<path d="M0 34q16-6 32-2t32-3v11H0z" opacity=".25"/><text x="32" y="30" text-anchor="middle" font-size="28">?</text></svg>';
}

// The picture with its numbers gathered in one corner, so the painting stays clear.
// stats: { atk, hp } for a unit. kind: [symbol, label].
export function badged(art, side, stats, cost, kind = ['★', 'Card'], label = '') {
  const badge = (cls, text, title) => `<em class="ic ${cls}" title="${title}">${text}</em>`;
  return `<div class="pic">${pic(art, side, label)}<span class="corner">`
    + (cost === undefined ? '' : badge(`cost ${side}`, cost, 'Cost'))
    + (stats ? badge('atk', `⚔${stats.atk}`, 'Strength') + badge('hp', `♥${stats.hp}`, 'Hit points') : '')
    + badge('kind', kind[0], kind[1]) + '</span></div>';
}
