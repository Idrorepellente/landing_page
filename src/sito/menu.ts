/** L'intestazione e i menu a comparsa (`data-si-chiude`): si chiudono con Esc, con un clic fuori e quando se ne apre un altro. */
export function attivaMenu(signal: AbortSignal): void {
  const testata = document.querySelector<HTMLElement>('[data-testata]');
  const segna = () => testata?.classList.toggle('mossa', scrollY > 8);
  addEventListener('scroll', segna, { passive: true, signal });
  segna();

  const menu = [...document.querySelectorAll<HTMLDetailsElement>('details[data-si-chiude]')];
  const chiudiTranne = (resta?: Node | null) => { for (const m of menu) if (m.open && !(resta && m.contains(resta))) m.open = false; };
  document.addEventListener('pointerdown', (e) => chiudiTranne(e.target as Node), { signal });
  document.addEventListener('focusin', (e) => chiudiTranne(e.target as Node), { signal });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const aperto = menu.find((m) => m.open);
    if (!aperto) return;
    aperto.open = false;
    aperto.querySelector('summary')?.focus();
  }, { signal });

  // Dal menu del telefono, un link alla pagina in cui si è (#…) deve anche chiuderlo.
  const foglio = document.getElementById('menu');
  foglio?.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) foglio.hidePopover?.(); }, { signal });
}
