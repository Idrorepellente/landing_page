/**
 * L'elenco delle query che il sito esegue per l'app, con la regola di accesso
 * di ognuna (appQueries.json).
 *
 * Lo scrive l'app dal proprio codice (build/gen_query_manifest.py, le regole in
 * build/regole_query.py): l'app chiede una query per nome, mai mandando SQL, e
 * tutto cio' che non e' in elenco viene rifiutato.
 */
import manifest from '@/lib/appQueries.json';

/** La riga toccata ha un padrone che la query non nomina (lib/identitaQuery.ts),
 *  oppure il lavoro lo fa il sito (lib/acquistiGratuiti.ts). */
export type Regola = {
  nome: 'mia-chat' | 'mia-conversazione' | 'mio-prodotto' | 'mai-preso'
    | 'acquisto-gratuito' | 'conteggio-download';
  /** Il parametro con l'id della riga (la chat, la conversazione, il prodotto). */
  param: number;
};

export type OpDef = {
  sql: string;
  source?: string;
  /** Di una versione precedente dell'app, ancora installata da qualcuno. */
  legacy?: boolean;
  /** Il parametro che rappresenta chi chiede: lo scrive il sito, dal token. */
  userParam: number | null;
  emailParam?: number;
  regola?: Regola;
  /** Solo chi amministra: legge o cambia dati di altri account per mestiere. */
  admin?: boolean;
  /** Mette qualcosa in vetrina: lucchetto e abbonamento (lib/abbonamenti.ts). */
  pubblica?: boolean;
  /** La puo' usare ogni account: non mostra ne' cambia dati riservati. */
  aperta?: boolean;
};

const OPS = (manifest as any).ops as Record<string, OpDef>;

export const QUANTE = Object.keys(OPS).length;
export const VERSIONE: number | null = (manifest as any).version ?? null;

/** La query con quel nome, o null. Solo i nomi dell'elenco: «constructor» e
 *  simili esistono su ogni oggetto e non sono query. */
export function trovaQuery(nome: unknown): OpDef | null {
  const chiave = String(nome || '');
  return Object.prototype.hasOwnProperty.call(OPS, chiave) ? OPS[chiave] : null;
}

/**
 * Le tabelle dell'app, create al primo utilizzo: le sole istruzioni sulla
 * struttura che si eseguono. DROP, TRUNCATE e ALTER restano vietate anche se
 * finissero nell'elenco.
 */
export function creaTabella(sql: string): boolean {
  return /^\s*CREATE\s+(TABLE|INDEX)\s+IF\s+NOT\s+EXISTS/i.test(sql);
}

export function cambiaStruttura(sql: string): boolean {
  return /^\s*(CREATE|DROP|TRUNCATE|ALTER)\b/i.test(sql) && !creaTabella(sql);
}
