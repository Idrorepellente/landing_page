/**
 * Quanto puo' usare il sito ogni account: chiamate, spazio, email.
 *
 * Prima non c'era un tetto: con un account gratuito si riempiva il database di
 * righe da 4 MB e si tenevano occupati database e funzioni quanto si voleva,
 * a spese del sito.
 *
 * I numeri partono dall'uso vero, misurato sull'app: una pagina fa al piu'
 * quattro chiamate; la raffica piu' grande, un autore con cento prodotti che
 * apre «My products» la prima volta, circa duecento in pochi secondi. I tetti
 * stanno abbastanza sopra da non toccare nessuno che usi l'app.
 *
 * Chi li supera riceve un 429 con quanto aspettare. Le chiamate senza account
 * non passano di qui: le ferma il firewall della piattaforma.
 */
import { NextResponse } from 'next/server';
import { consuma, type EsitoLimite, type Limite } from '@/lib/limiti';

const MINUTO = 60;
const ORA = 3600;
const GIORNO = 86_400;
const KB = 1024;
const MB = 1024 * KB;

const CHIAMATE_AL_MINUTO = 600;
const CHIAMATE_AL_GIORNO = 40_000;
const SPAZIO_AL_GIORNO = 40 * MB;
const EMAIL_ALL_ORA = 10;

/**
 * Quanto pesa al massimo una scrittura e quante se ne fanno in un'ora, per
 * tabella. I pesi seguono i tagli dell'app (un commento 4.000 caratteri, un
 * messaggio dell'agente 60.000), contando quattro byte a carattere; i numeri
 * piu' bassi stanno dove a leggere sono gli altri.
 */
const SCRITTURE: Record<string, { byte: number; allOra: number }> = {
  Artifact: { byte: 5 * MB, allOra: 600 },            // la pubblicazione porta il codice
  ArtifactComment: { byte: 20 * KB, allOra: 30 },
  Message: { byte: 40 * KB, allOra: 240 },
  Feedback: { byte: 40 * KB, allOra: 20 },
  app_feedback: { byte: 40 * KB, allOra: 20 },
  app_agent_messages: { byte: 256 * KB, allOra: 600 },
};
const ALTRE_SCRITTURE = { byte: 20 * KB, allOra: 600 };

// Chi ha superato le chiamate, e fino a quando: finche' dura, questa istanza
// rifiuta senza interrogare il database, che e' cio' che il tetto protegge.
const fermi = new Map<string, number>();

function rifiuto(e: EsitoLimite, cosa: string): NextResponse {
  const attesa = e.riprovaTraSecondi || MINUTO;
  const quando = attesa < 120 ? `${attesa} seconds`
    : attesa < 2 * ORA ? `${Math.ceil(attesa / 60)} minutes` : `${Math.ceil(attesa / ORA)} hours`;
  return NextResponse.json({ error: `${cosa}: try again in ${quando}`, code: 'troppo' },
                           { status: 429, headers: { 'Retry-After': String(attesa) } });
}

/** Una chiamata di questo account: null se si puo' procedere, altrimenti la
 *  risposta da restituire. */
export async function oltreLeChiamate(uid: string): Promise<NextResponse | null> {
  const adesso = Date.now();
  const fino = fermi.get(uid);
  if (fino && fino > adesso) {
    return rifiuto({ ok: false, rimasti: 0, riprovaTraSecondi: Math.ceil((fino - adesso) / 1000) },
                   'too many requests');
  }
  if (fino) fermi.delete(uid);
  const e = await consuma([
    { chiave: 'chiamate:minuto:' + uid, massimo: CHIAMATE_AL_MINUTO, secondi: MINUTO },
    { chiave: 'chiamate:giorno:' + uid, massimo: CHIAMATE_AL_GIORNO, secondi: GIORNO },
  ]);
  if (e.ok) return null;
  fermi.set(uid, adesso + (e.riprovaTraSecondi || MINUTO) * 1000);
  return rifiuto(e, 'too many requests');
}

/** Da dove arriva cio' che si conserva: ognuno ha il suo spazio, cosi' la
 *  raccolta, che lavora da sola, non toglie posto a cio' che l'utente fa. */
export type Provenienza = 'canale' | 'raccolta' | 'candidature' | 'pubblicazioni';

/** Lo spazio che questo account riempie in un giorno, in byte. */
function spazio(uid: string, da: Provenienza, byte: number): Limite {
  return { chiave: `spazio:${da}:${uid}`, massimo: SPAZIO_AL_GIORNO, secondi: GIORNO, quantita: byte };
}

/** Un invio di `byte` da conservare, fuori dal canale generico. */
export async function oltreLoSpazio(uid: string, da: Provenienza,
                                    byte: number): Promise<NextResponse | null> {
  const e = await consuma([spazio(uid, da, byte)]);
  return e.ok ? null : rifiuto(e, 'too much data sent today');
}

/** Una scrittura dal canale generico: il peso, quante in un'ora sulla stessa
 *  tabella, lo spazio del giorno. Le letture passano. */
export async function oltreLeScritture(uid: string, sql: string,
                                       params: unknown[]): Promise<NextResponse | null> {
  const m = /^\s*(?:INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+"?(\w+)"?/i.exec(sql);
  if (!m) return null;
  const tetto = SCRITTURE[m[1]] || ALTRE_SCRITTURE;
  const byte = Buffer.byteLength(JSON.stringify(params), 'utf8');
  if (byte > tetto.byte) {
    return NextResponse.json({ error: 'too large to be saved', code: 'troppo' }, { status: 413 });
  }
  const e = await consuma([
    { chiave: `scritture:${m[1]}:${uid}`, massimo: tetto.allOra, secondi: ORA },
    spazio(uid, 'canale', byte),
  ]);
  return e.ok ? null : rifiuto(e, 'too many changes');
}

/** Un'email che parte perche' l'ha chiesta questo account (codici). */
export async function oltreLeEmail(uid: string): Promise<NextResponse | null> {
  const e = await consuma([{ chiave: 'email:' + uid, massimo: EMAIL_ALL_ORA, secondi: ORA }]);
  return e.ok ? null : rifiuto(e, 'too many emails requested');
}
