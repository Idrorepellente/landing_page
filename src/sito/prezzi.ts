/** La tabella dei prezzi: mensile o annuale e, sul telefono, un piano per volta. */
export function attivaPrezzi(signal: AbortSignal): void {
  const tabella = document.querySelector<HTMLElement>('[data-prezzi]');
  if (!tabella) return;
  const scelta = (tasti: NodeListOf<HTMLElement>, usa: (valore: string) => void, chiave: string) => tasti.forEach((t) => t.addEventListener('click', () => {
    tasti.forEach((x) => x.setAttribute('aria-pressed', String(x === t)));
    usa(t.dataset[chiave]!);
  }, { signal }));
  scelta(tabella.querySelectorAll('[data-periodo]'), (periodo) => tabella.classList.toggle('annuale', periodo === 'anno'), 'periodo');
  scelta(tabella.querySelectorAll('[data-scegli-piano]'), (piano) => tabella.querySelectorAll<HTMLElement>('[data-piano]').forEach((c) => c.classList.toggle('in-vista', c.dataset.piano === piano)), 'scegliPiano');
}
