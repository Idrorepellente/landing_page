type Tema = 'chiaro' | 'scuro';
const CHIAVE = 'lyra-tema';

const inVista = (): Tema => (document.documentElement.dataset.tema === 'chiaro' ? 'chiaro' : 'scuro');

/** Il pulsante sole/luna. Il tema di partenza lo mette lo script in testa alla pagina, prima di disegnare. */
export function attivaTema(signal: AbortSignal): void {
  for (const tasto of document.querySelectorAll<HTMLElement>('[data-tema-cambia]')) {
    tasto.addEventListener('click', () => {
      const nuovo: Tema = inVista() === 'chiaro' ? 'scuro' : 'chiaro';
      document.documentElement.dataset.tema = nuovo;
      try { localStorage.setItem(CHIAVE, nuovo); } catch { /* memoria del browser spenta: vale per questa pagina */ }
    }, { signal });
  }
}
