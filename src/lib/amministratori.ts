/**
 * Chi amministra: l'elenco e il ruolo di un account, con UNA regola sola.
 *
 * Tre origini, in ordine di autorita':
 *   SUPER_ADMIN    variabile d'ambiente. Non si tocca dal pannello: e' la
 *                  chiave che regge tutto il resto. Se fosse un dato,
 *                  chiunque entrasse nel database potrebbe nominarsi tale.
 *   ADMIN_EMAILS   variabile d'ambiente, per compatibilita' con chi la usa.
 *   "AdminEmail"   tabella: chi e' stato aggiunto dal pannello, e le revoche.
 *
 * La REVOCA vince sulla variabile ADMIN_EMAILS ma non sul super
 * amministratore: altrimenti basterebbe una riga nel database per lasciare il
 * sistema senza nessuno al comando.
 *
 * Prima la regola era scritta due volte: per intero nell'elenco del pannello
 * e a meta' nel controllo delle rotte con il token, che le revoche non le
 * vedeva. Chi veniva revocato dal pannello spariva dall'elenco ma continuava
 * a passare dalle rotte riservate.
 *
 * ESSERE NELL'ELENCO NON BASTA PER AGIRE. Con il token, i poteri da
 * amministratore (rimborsi, cancellazioni, elenco degli amministratori,
 * lucchetto del marketplace...) valgono solo con la verifica in due passaggi
 * accesa sull'account: la password da sola non deve bastare a chi la ruba,
 * come gia' per collegare un conto di incasso (api/market/seller). Per
 * l'ammissione alla beta conta invece l'elenco (ruoloNominale): un
 * amministratore senza secondo fattore non deve restare chiuso fuori
 * dall'app, da cui lo attiva.
 */

export type Elenco = {
  admins: string[];
  super: string[];
  daEnv: string[];
  daTabella: string[];
  revocati: string[];
};

export type Nomina = { admin: boolean; super: boolean };

/** Il ruolo che conta per agire: `admin` e `super` solo con il secondo
 *  fattore; `nominato` dice se l'account e' nell'elenco, `serve2fa` che lo e'
 *  ma gli manca la verifica in due passaggi. */
export type Ruolo = Nomina & { nominato: boolean; serve2fa: boolean };

function normale(email: unknown): string {
  return String(email ?? '').trim().toLowerCase();
}

/** Gli indirizzi di una variabile d'ambiente (separati da virgole, punti e
 *  virgola o spazi). */
export function daEnv(nome: string): string[] {
  return (process.env[nome] || '')
    .split(/[,;\s]+/)
    .map(normale)
    .filter((e) => e.includes('@'));
}

/** Le righe della tabella, attive e revocate. La tabella puo' non esistere
 *  ancora: valgono allora le sole variabili. */
async function daTabella(pool: any): Promise<{ attivi: string[]; revocati: string[] }> {
  try {
    const r = await pool.query('SELECT email, revocato FROM "AdminEmail" ORDER BY "addedAt" DESC');
    return {
      attivi: r.rows.filter((x: any) => !x.revocato).map((x: any) => normale(x.email)),
      revocati: r.rows.filter((x: any) => x.revocato).map((x: any) => normale(x.email)),
    };
  } catch {
    return { attivi: [], revocati: [] };
  }
}

/** L'elenco completo, per il pannello. */
export async function elenco(pool: any): Promise<Elenco> {
  const super_ = daEnv('SUPER_ADMIN');
  const env = daEnv('ADMIN_EMAILS');
  const tab = await daTabella(pool);
  const revocati = new Set(tab.revocati.filter((e) => !super_.includes(e)));
  const admins = Array.from(new Set([...super_, ...env, ...tab.attivi])).filter((e) => !revocati.has(e));
  return {
    admins,
    super: super_,
    daEnv: env.filter((e) => !revocati.has(e)),
    daTabella: tab.attivi,
    revocati: Array.from(revocati),
  };
}

/** Se l'account e' nell'elenco: la stessa regola dell'elenco, per un
 *  indirizzo. */
export async function ruoloNominale(email: unknown, pool: any): Promise<Nomina> {
  const e = normale(email);
  if (!e.includes('@')) return { admin: false, super: false };
  if (daEnv('SUPER_ADMIN').includes(e)) return { admin: true, super: true };
  const daVariabile = daEnv('ADMIN_EMAILS').includes(e);
  try {
    const r = await pool.query('SELECT revocato FROM "AdminEmail" WHERE lower(email) = $1 LIMIT 1', [e]);
    const riga = r.rows[0];
    // una riga decide: attiva (aggiunto dal pannello) o revocata (tolto,
    // anche se la variabile lo nomina ancora); senza riga vale la variabile
    return { admin: riga ? !riga.revocato : daVariabile, super: false };
  } catch {
    return { admin: daVariabile, super: false };
  }
}

/** La verifica in due passaggi e' accesa? Un errore vale come no. */
async function conSecondoFattore(email: string, pool: any): Promise<boolean> {
  try {
    const r = await pool.query(
      `SELECT "twoFactorMode"::text AS m FROM "User" WHERE lower(email) = $1 LIMIT 1`, [email]);
    return String(r.rows[0]?.m || 'none') !== 'none';
  } catch {
    return false;
  }
}

/** Il ruolo che conta per agire con il token: quello dell'elenco, con la
 *  verifica in due passaggi accesa. */
export async function ruolo(email: unknown, pool: any): Promise<Ruolo> {
  const e = normale(email);
  const n = await ruoloNominale(e, pool);
  if (!n.admin) return { admin: false, super: false, nominato: false, serve2fa: false };
  if (await conSecondoFattore(e, pool)) return { ...n, nominato: true, serve2fa: false };
  return { admin: false, super: false, nominato: true, serve2fa: true };
}
