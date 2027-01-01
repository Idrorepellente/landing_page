import sitemap from '@/app/sitemap';
import { SITO } from './datiStrutturati';

/**
 * IndexNow: dice a Bing e agli altri motori che aderiscono quali pagine
 * rileggere, senza aspettare che passino da soli. Google non lo usa.
 *
 * La chiave è pubblica per definizione: il file public/<chiave>.txt prova che
 * chi manda gli indirizzi gestisce il sito.
 */
const CHIAVE = 'cffbfc27ba8799869cd9b96d6049124d';
const SERVIZIO = 'https://api.indexnow.org/indexnow';

const ORA = 3_600_000;
/** Il cron passa una volta al giorno, con fino a un'ora di scarto. */
const FINESTRA = 25 * ORA;
/** Una modifica può restare ferma qualche settimana prima di essere pubblicata. */
const RECENTE = 30 * 24 * ORA;

/** Le pagine da segnalare: quelle modificate di recente, solo se il sito è stato appena pubblicato. */
export function daSegnalare(pubblicato: Date, adesso: Date): string[] {
  if (adesso.getTime() - pubblicato.getTime() > FINESTRA) return [];
  return sitemap()
    .filter((p) => pubblicato.getTime() - new Date(p.lastModified ?? pubblicato).getTime() < RECENTE)
    .map((p) => p.url);
}

/** Lo stato HTTP della risposta: 200 o 202 vuol dire ricevuto. */
export async function segnala(urlList: string[]): Promise<number> {
  const r = await fetch(SERVIZIO, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(SITO).host, key: CHIAVE, keyLocation: `${SITO}/${CHIAVE}.txt`, urlList }),
  });
  return r.status;
}
