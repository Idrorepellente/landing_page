import type { Ultimi } from '@/lib/scarica/rilasci';
import { inInglese } from './lingua';

/** Il sistema di chi guarda, se Lyra ci gira. */
function suoSistema(): 'windows' | 'linux' | null {
  const ua = navigator.userAgent;
  if (/windows/i.test(ua)) return 'windows';
  return /linux/i.test(ua) && !/android/i.test(ua) ? 'linux' : null;
}

/**
 * Accanto ai due sistemi, la versione e il peso dell'ultimo file pubblicato; in
 * cima, il sistema di chi guarda. I dati si chiedono alla prima apertura: se
 * non arrivano resta scritto il tipo di file e il download funziona lo stesso.
 */
export function attivaScarica(signal: AbortSignal): void {
  const scelte = document.querySelectorAll<HTMLDetailsElement>('details[data-scarica]');
  const suo = suoSistema();
  for (const s of scelte) if (suo) s.querySelector(`[data-sistema="${suo}"]`)?.parentElement?.classList.add('suo');

  let chiesti = false;
  const chiedi = async () => {
    if (chiesti) return;
    chiesti = true;
    const ultimi: Ultimi | null = await fetch('/api/download', { signal }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (!ultimi) { chiesti = false; return; }
    const mega = new Intl.NumberFormat(inInglese() ? 'en' : 'it', { maximumFractionDigits: 0 });
    for (const voce of document.querySelectorAll<HTMLElement>('[data-sistema]')) {
      const file = ultimi[voce.dataset.sistema as keyof Ultimi];
      if (file) voce.querySelector('small')!.textContent = file.versione + (file.byte ? ` · ${mega.format(file.byte / 1048576)} MB` : '');
    }
  };
  for (const s of scelte) s.addEventListener('toggle', () => { if (s.open) void chiedi(); }, { signal });
}
