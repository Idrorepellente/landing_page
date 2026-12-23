/**
 * lib/limiti.ts — quante volte si può provare, e in quanto tempo.
 *
 * **Perché serve.** Senza un limite, una password si prova all'infinito. Un
 * attacco automatico ne tenta migliaia al minuto, e contro una password
 * debole vince sempre — non per bravura, ma per numero. Lo stesso vale per i
 * codici a sei cifre del secondo fattore: un milione di combinazioni sembra
 * tanto, ma a mille tentativi al secondo sono venti minuti.
 *
 * **Perché nel database e non in memoria.** Il sito gira su funzioni che
 * nascono e muoiono a ogni richiesta, spesso su macchine diverse: un
 * contatore in memoria verrebbe azzerato di continuo, e sarebbe una
 * protezione solo apparente — peggio di nessuna, perché smette di far
 * cercare quella vera.
 *
 * **Cosa NON è.** Non ferma un attacco distribuito su migliaia di indirizzi.
 * Ferma il caso comune: qualcuno che martella un account solo.
 */
import { getPool } from '@/lib/pg';

export type EsitoLimite = {
  ok: boolean;
  rimasti: number;
  riprovaTraSecondi?: number;
};

/** Un contatore: al piu' `massimo` in `secondi`, a partire dalla prima volta.
 *  `quantita` e' quanto conta questa volta (1; per lo spazio, i byte). */
export type Limite = { chiave: string; massimo: number; secondi: number; quantita?: number };

// un intero di Postgres: oltre, il conteggio si ferma invece di fallire
const TETTO = 2_000_000_000;

function creaTabella(): Promise<unknown> {
  return getPool().query(
    `CREATE TABLE IF NOT EXISTS "RateLimit" (
       chiave TEXT PRIMARY KEY, tentativi INTEGER NOT NULL DEFAULT 1,
       "expiresAt" TIMESTAMPTZ NOT NULL)`);
}

/** Una riga per chiave, tutte in una chiamata. `expiresAt` chiude la finestra:
 *  passata quella, il contatore riparte. */
function conta(limiti: Limite[]): Promise<any> {
  return getPool().query(
    `INSERT INTO "RateLimit" (chiave, tentativi, "expiresAt")
     SELECT t.chiave, t.quantita, NOW() + make_interval(secs => t.secondi)
       FROM unnest($1::text[], $2::int[], $3::int[]) AS t(chiave, quantita, secondi)
     ON CONFLICT (chiave) DO UPDATE SET
       tentativi = CASE
         WHEN "RateLimit"."expiresAt" < NOW() THEN EXCLUDED.tentativi
         ELSE LEAST("RateLimit".tentativi::bigint + EXCLUDED.tentativi, ${TETTO})::int END,
       "expiresAt" = CASE
         WHEN "RateLimit"."expiresAt" < NOW() THEN EXCLUDED."expiresAt"
         ELSE "RateLimit"."expiresAt" END
     RETURNING chiave, tentativi, CEIL(EXTRACT(EPOCH FROM ("expiresAt" - NOW())))::int AS mancano`,
    [limiti.map((l) => l.chiave), limiti.map((l) => Math.min(l.quantita ?? 1, TETTO)),
     limiti.map((l) => l.secondi)]);
}

/** Le righe di chi ha provato una volta e non e' piu' tornato: si tolgono da
 *  qui, una chiamata ogni tanto, perche' la tabella non cresca per sempre. */
async function togliScaduti(): Promise<void> {
  if (Math.random() > 0.002) return;
  await getPool().query(`DELETE FROM "RateLimit" WHERE "expiresAt" < NOW() - INTERVAL '1 day'`)
    .catch(() => { /* la prossima volta */ });
}

/** Conta su piu' limiti insieme e dice se si puo' procedere: basta che uno
 *  solo sia superato per fermarsi. */
export async function consuma(limiti: Limite[]): Promise<EsitoLimite> {
  let righe: any[];
  try {
    try {
      righe = (await conta(limiti)).rows;
    } catch (e: any) {
      if (e?.code !== '42P01') throw e;        // la tabella non c'e' ancora
      await creaTabella();
      righe = (await conta(limiti)).rows;
    }
    await togliScaduti();
  } catch {
    // Si LASCIA PASSARE: un limite che non si puo' applicare non deve impedire
    // l'accesso a tutti. Il rischio e' minore del blocco totale.
    return { ok: true, rimasti: Math.min(...limiti.map((l) => l.massimo)) };
  }
  let rimasti = Infinity;
  let attesa = 0;
  for (const l of limiti) {
    const riga = righe.find((r) => r.chiave === l.chiave);
    const n = Number(riga?.tentativi || 0);
    if (n > l.massimo) attesa = Math.max(attesa, Number(riga?.mancano || 0), 1);
    rimasti = Math.min(rimasti, Math.max(l.massimo - n, 0));
  }
  return attesa ? { ok: false, rimasti: 0, riprovaTraSecondi: attesa } : { ok: true, rimasti };
}

/**
 * Registra un tentativo e dice se si puo' procedere.
 *
 * `chiave` identifica cosa si sta limitando: `login:mario@x.it`,
 * `2fa:<uid>`. Va scelta sul BERSAGLIO, non su chi chiede: limitare per
 * indirizzo IP protegge poco, perche' gli indirizzi si cambiano, e penalizza
 * chi condivide una connessione. I limiti d'uso di un account (chiamate,
 * spazio, email) stanno in lib/quote.ts.
 */
export async function consentito(
  chiave: string, massimo = 8, finestraSecondi = 900,
): Promise<EsitoLimite> {
  return consuma([{ chiave, massimo, secondi: finestraSecondi }]);
}

/** L'indirizzo di chi chiama, per le rotte senza account. Su Vercel lo scrive
 *  la piattaforma, e chi chiama non lo puo' cambiare. */
export function indirizzoDi(req: Request): string {
  return (req.headers.get('x-forwarded-for') || '').split(',')[0].trim()
    || req.headers.get('x-real-ip') || 'sconosciuto';
}

/** Azzera il contatore: si chiama dopo un tentativo RIUSCITO. */
export async function azzera(chiave: string): Promise<void> {
  try {
    await getPool().query('DELETE FROM "RateLimit" WHERE chiave = $1', [chiave]);
  } catch { /* niente: il contatore scade da solo */ }
}

/** Messaggio per chi ha esaurito i tentativi: lo mostra l'app, in inglese. */
export function messaggioLimite(e: EsitoLimite): string {
  const minuti = Math.ceil((e.riprovaTraSecondi || 0) / 60);
  return `Too many attempts. Try again in ${minuti > 1 ? `${minuti} minutes` : 'a minute'}.`;
}
