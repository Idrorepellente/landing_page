/**
 * Come le email del sito scrivono importi e date: in inglese, sempre allo
 * stesso modo.
 *
 *   importo(200, 'EUR')  → '€2.00'     (simbolo davanti, punto decimale,
 *   importo(123450)      → '€1,234.50'  virgola per le migliaia)
 *   dataOra(d)           → '5 December 2026 at 23:34 UTC'
 *
 * La data e' in UTC e lo dice: chi legge puo' stare ovunque, e l'ora del
 * server non e' la sua.
 */
const SIMBOLI: Record<string, string> = { EUR: '€', USD: '$', GBP: '£' };
const CIFRE = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function importo(cents: number, valuta = 'EUR'): string {
  const v = String(valuta || 'EUR').toUpperCase();
  const cifra = CIFRE.format(Number(cents || 0) / 100);
  return SIMBOLI[v] ? `${SIMBOLI[v]}${cifra}` : `${cifra} ${v}`;
}

export function dataOra(d: Date): string {
  return d.toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';
}

/** Testo sicuro dentro l'HTML di un'email: nomi e motivi li scrivono le persone. */
export function esc(t: unknown): string {
  return String(t ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}
