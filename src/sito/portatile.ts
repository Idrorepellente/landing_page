/** Oltre questo tempo il filmato non si aspetta più: si mostra il portatile aperto. */
const PAZIENZA = 3500;

/** Chi arriva da un'altra pagina del sito il movimento l'ha già visto. */
const daUnaPaginaNostra = (): boolean => {
  try { return new URL(document.referrer).origin === location.origin; } catch { return false; }
};

function daAnimare(): boolean {
  const rete = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || rete?.saveData || /2g|3g/.test(rete?.effectiveType ?? '')) return false;
  const [ingresso] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  return ingresso?.type === 'reload' || (ingresso?.type !== 'back_forward' && !daUnaPaginaNostra());
}

/**
 * Il portatile della prima pagina: all'arrivo si vede il coperchio, poi il
 * computer gira, si apre e mostra l'app. Un filmato solo, una volta sola; alla
 * fine resta un'immagine ferma. Con «riduci movimento», con il risparmio dati
 * o se il filmato tarda, c'è subito l'immagine.
 */
export function attivaPortatile(signal: AbortSignal): void {
  const posto = document.querySelector<HTMLElement>('[data-portatile]');
  if (!posto || !daAnimare() || scrollY > innerHeight / 2) return;
  const tema = document.documentElement.dataset.tema === 'chiaro' ? 'chiaro' : 'scuro';
  const taglia = posto.clientWidth * Math.min(devicePixelRatio, 2) > 900 ? 1280 : 800;

  const film = document.createElement('video');
  Object.assign(film, { muted: true, playsInline: true, preload: 'auto' });
  film.setAttribute('aria-hidden', 'true');
  film.disablePictureInPicture = true;
  for (const [tipo, estensione] of [['video/mp4; codecs="av01.0.09M.10"', 'av1.mp4'], ['video/mp4; codecs="avc1.64002a"', 'mp4']]) {
    const sorgente = document.createElement('source');
    sorgente.src = `/sito/portatile/moto-${tema}-${taglia}.${estensione}`;
    sorgente.type = tipo;
    film.append(sorgente);
  }

  let finito = false;
  const fermo = () => {
    if (finito) return;
    finito = true;
    clearTimeout(attesa);
    delete posto.dataset.fase;
    setTimeout(() => film.remove(), 400);
  };
  const attesa = setTimeout(fermo, PAZIENZA);
  const parti = () => {
    if (finito) return;
    film.play().then(() => { clearTimeout(attesa); posto.dataset.fase = 'moto'; }, fermo);
  };
  posto.dataset.fase = 'attesa';
  film.addEventListener('canplaythrough', parti, { once: true, signal });
  film.addEventListener('ended', fermo, { once: true, signal });
  film.addEventListener('error', fermo, { once: true, signal });
  film.lastElementChild!.addEventListener('error', fermo, { once: true, signal });
  signal.addEventListener('abort', fermo);
  posto.append(film);
}
