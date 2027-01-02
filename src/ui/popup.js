// A small explaining window over the map (owner, 2027-01-01 16:14): a title, a few lines, and one or two buttons.
export function popup(title, lines, buttons = [{ label: 'Got it' }]) {
  document.querySelectorAll('dialog.explain').forEach(d => d.remove());
  const d = Object.assign(document.createElement('dialog'), { className: 'gamblebox explain' });
  d.setAttribute('aria-label', title);
  d.innerHTML = `<h3>${title}</h3><ul>${lines.map(l => `<li>${l}</li>`).join('')}</ul><div class="row">`
    + buttons.map((b, i) => `<button type="button" data-i="${i}"${b.plain ? ' class="plain"' : ''}>${b.label}</button>`).join('') + '</div>';
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-i]');
    if (!b) return;
    d.close();
    buttons[Number(b.dataset.i)].run?.();
  });
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}
