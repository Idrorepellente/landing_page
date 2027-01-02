/** I passi della prima pagina: la voce scelta apre il suo testo e cambia la pagina dell'app a fianco. */
export function attivaPassi(signal: AbortSignal): void {
  for (const scheda of document.querySelectorAll<HTMLElement>('[data-passi]')) {
    const voci = [...scheda.querySelectorAll<HTMLButtonElement>('.scelta > button')], quadri = [...scheda.querySelectorAll('.quadri > span')];
    const scegli = (i: number) => {
      voci.forEach((v, k) => v.setAttribute('aria-expanded', String(k === i)));
      quadri.forEach((q, k) => q.classList.toggle('scelto', k === i));
    };
    voci.forEach((v, i) => v.addEventListener('click', () => scegli(i), { signal }));
  }
}
