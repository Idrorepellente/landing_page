/**
 * lib/raccolta.ts — gli artefatti che l'app manda per gli amministratori.
 *
 * Alla fine di ogni backtest l'app manda la strategia provata, con il CAGR e
 * lo Sharpe di quel backtest (`metrics`); quando un progetto viene creato o
 * modificato, il progetto con le sue strategie, overlay e modalità di peso.
 * Si tiene SOLO L'ULTIMA VERSIONE: la chiave è (utente, tipo, nome), e un
 * artefatto cambiato con lo stesso nome prende il posto del precedente. Uno
 * uguale a quello già salvato non cambia nulla, nemmeno la data.
 *
 * I risultati seguono il codice: risultati nuovi prendono il posto dei
 * vecchi; senza risultati (un progetto salvato, un backtest fallito) restano
 * quelli di prima se il codice è lo stesso, e se ne vanno se è cambiato,
 * perché erano di un altro codice.
 *
 * Non è il marketplace: nessuna riga in "Artifact", niente vetrina, niente
 * prezzi. Lo leggono solo gli amministratori (api/dashboard/raccolta).
 *
 * L'utente è sempre quello del token (api/app/raccolta): l'app non può
 * dichiarare un'identità diversa dalla propria. Chi non ha fatto l'accesso
 * non manda nulla.
 *
 * L'interruttore sta in lib/impostazioni.ts (`raccoltaAttiva`).
 */
import crypto from 'node:crypto';

/** I tipi che l'app raccoglie, con i nomi del marketplace. */
export const TIPI_RACCOLTI = ['STRATEGY', 'OVERLAY', 'WEIGHT_MODE', 'PROJECT'] as const;
export type TipoRaccolto = typeof TIPI_RACCOLTI[number];

/**
 * I limiti di una richiesta. L'hosting accetta corpi fino a circa 4,5 MB:
 * l'app divide l'invio in lotti più piccoli, e qui si rifiuta ciò che non ci
 * sta invece di lasciarlo troncare a metà strada.
 */
export const LIMITI = {
  byteArtefatto: 2 * 1024 * 1024,
  byteRichiesta: 4 * 1024 * 1024,
  artefattiRichiesta: 80,
  fileArtefatto: 300,
  nome: 120,
  nomeFile: 200,
} as const;

export type FileArtefatto = { name: string; code: string };
/** I risultati dell'ultimo backtest di una strategia (o di un progetto):
 *  CAGR (frazione) e Sharpe. */
export type Risultati = { cagr: number; sharpe: number };
export type ArtefattoInArrivo = {
  kind: TipoRaccolto; name: string; files: FileArtefatto[]; metrics: Risultati | null;
};
export type Esito = { nuovi: number; aggiornati: number; invariati: number };

// ---------------------------------------------------------------------------
//  lo schema
// ---------------------------------------------------------------------------

let schemaPronto: Promise<void> | null = null;

/**
 * La tabella, creata al primo uso (come le altre del sito che nascono con la
 * funzione che le usa). Se l'account viene cancellato, i suoi artefatti se ne
 * vanno con lui.
 */
export function assicuraTabella(db: any): Promise<void> {
  if (!schemaPronto) {
    schemaPronto = (async () => {
      await db.query(
        `CREATE TABLE IF NOT EXISTS "CollectedArtifact" (
           id           TEXT PRIMARY KEY,
           "userId"     TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
           kind         TEXT NOT NULL,
           name         TEXT NOT NULL,
           files        JSONB NOT NULL,
           hash         TEXT NOT NULL,
           bytes        INTEGER NOT NULL,
           origin       TEXT,
           metrics      JSONB,
           "createdAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
           "updatedAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW()
         )`);
      // una tabella nata prima dei risultati
      await db.query(`ALTER TABLE "CollectedArtifact" ADD COLUMN IF NOT EXISTS metrics JSONB`);
      await db.query(
        `CREATE UNIQUE INDEX IF NOT EXISTS "CollectedArtifact_utente_tipo_nome"
           ON "CollectedArtifact" ("userId", kind, name)`);
    })().catch((e) => {
      // Un errore non deve restare in memoria per sempre: la richiesta
      // successiva riprova.
      schemaPronto = null;
      throw e;
    });
  }
  return schemaPronto;
}

// ---------------------------------------------------------------------------
//  il contenuto
// ---------------------------------------------------------------------------

function testo(x: any, max: number): string | null {
  if (typeof x !== 'string') return null;
  const s = x.trim();
  // niente caratteri di controllo: un nome serve a essere letto
  if (!s || s.length > max || /[\u0000-\u001f\u007f]/.test(s)) return null;
  return s;
}

/** Un percorso relativo che non esce dalla cartella dell'artefatto. */
function nomeFile(x: any): string | null {
  const s = testo(x, LIMITI.nomeFile);
  if (!s) return null;
  const parti = s.replace(/\\/g, '/').split('/');
  if (s.startsWith('/') || /^[a-z]:/i.test(s) || parti.some((p) => !p || p === '.' || p === '..')) {
    return null;
  }
  return parti.join('/');
}

/**
 * I risultati di una strategia o di un progetto, se sono numeri veri e
 * plausibili; altrimenti nessuno (l'artefatto si salva lo stesso: i
 * risultati sono un di più). Li usano anche le candidature (lib/candidature.ts).
 */
export function risultati(x: any): Risultati | null {
  const cagr = x?.cagr, sharpe = x?.sharpe;
  if (typeof cagr !== 'number' || typeof sharpe !== 'number') return null;
  if (!Number.isFinite(cagr) || !Number.isFinite(sharpe)) return null;
  if (Math.abs(cagr) > 1e4 || Math.abs(sharpe) > 1e3) return null;
  return { cagr: Math.round(cagr * 1e6) / 1e6, sharpe: Math.round(sharpe * 1e4) / 1e4 };
}

/**
 * L'artefatto come lo si salva, o il motivo per cui non lo si salva. I file
 * si ordinano per nome: lo stesso artefatto mandato due volte deve avere la
 * stessa impronta, qualunque sia l'ordine in cui l'app li ha letti. I
 * risultati li hanno solo le strategie e i progetti.
 */
export function controlla(x: any): { artefatto?: ArtefattoInArrivo; byte?: number; motivo?: string } {
  const kind = String(x?.kind || '').toUpperCase();
  if (!(TIPI_RACCOLTI as readonly string[]).includes(kind)) return { motivo: 'unknown kind' };
  const name = testo(x?.name, LIMITI.nome);
  if (!name) return { motivo: 'invalid name' };
  if (!Array.isArray(x?.files) || !x.files.length) return { motivo: 'no files' };
  if (x.files.length > LIMITI.fileArtefatto) return { motivo: 'too many files' };
  const files: FileArtefatto[] = [];
  const visti = new Set<string>();
  let byte = 0;
  for (const f of x.files) {
    const n = nomeFile(f?.name);
    if (!n || typeof f?.code !== 'string') return { motivo: 'invalid file' };
    if (visti.has(n)) continue;
    visti.add(n);
    byte += Buffer.byteLength(f.code, 'utf8');
    files.push({ name: n, code: f.code });
  }
  if (byte > LIMITI.byteArtefatto) return { motivo: 'artifact too large' };
  files.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const metrics = kind === 'STRATEGY' || kind === 'PROJECT' ? risultati(x?.metrics) : null;
  return { artefatto: { kind: kind as TipoRaccolto, name, files, metrics }, byte };
}

export function impronta(files: FileArtefatto[]): string {
  const h = crypto.createHash('sha256');
  for (const f of files) {
    h.update(f.name).update('\u0000').update(f.code).update('\u0000');
  }
  return h.digest('hex');
}

// ---------------------------------------------------------------------------
//  la scrittura
// ---------------------------------------------------------------------------

/**
 * Salva gli artefatti di un utente. Uno nuovo si aggiunge; uno con lo stesso
 * tipo e nome ma contenuto diverso (o risultati nuovi) prende il posto del
 * vecchio; uno identico resta com'era. Senza risultati, quelli salvati restano
 * se il codice è lo stesso e se ne vanno se è cambiato.
 */
export async function salva(db: any, userId: string, artefatti: ArtefattoInArrivo[],
                            origine: string): Promise<Esito> {
  await assicuraTabella(db);
  const esito: Esito = { nuovi: 0, aggiornati: 0, invariati: 0 };
  for (const a of artefatti) {
    const byte = a.files.reduce((s, f) => s + Buffer.byteLength(f.code, 'utf8'), 0);
    const r = await db.query(
      `INSERT INTO "CollectedArtifact"
         (id, "userId", kind, name, files, hash, bytes, origin, metrics)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9::jsonb)
       ON CONFLICT ("userId", kind, name) DO UPDATE SET
         files = EXCLUDED.files, hash = EXCLUDED.hash, bytes = EXCLUDED.bytes,
         origin = EXCLUDED.origin,
         metrics = CASE WHEN EXCLUDED.metrics IS NOT NULL THEN EXCLUDED.metrics
                        WHEN "CollectedArtifact".hash = EXCLUDED.hash
                          THEN "CollectedArtifact".metrics
                        ELSE NULL END,
         "updatedAt" = NOW()
       WHERE "CollectedArtifact".hash IS DISTINCT FROM EXCLUDED.hash
          OR (EXCLUDED.metrics IS NOT NULL
              AND "CollectedArtifact".metrics IS DISTINCT FROM EXCLUDED.metrics)
       RETURNING (xmax = 0) AS nuovo`,
      [crypto.randomUUID(), userId, a.kind, a.name, JSON.stringify(a.files),
       impronta(a.files), byte, origine || null,
       a.metrics ? JSON.stringify(a.metrics) : null]);
    const riga = r.rows[0];
    if (!riga) esito.invariati++;
    else if (riga.nuovo) esito.nuovi++;
    else esito.aggiornati++;
  }
  return esito;
}

// ---------------------------------------------------------------------------
//  le letture (solo amministratori)
// ---------------------------------------------------------------------------

export type Voce = {
  id: string; userId: string; email: string | null; username: string | null;
  displayName: string | null; kind: string; name: string; bytes: number;
  files: number; origin: string | null; metrics: Risultati | null;
  createdAt: string; updatedAt: string;
};

/** Tutti gli artefatti raccolti, senza il codice: per l'elenco del pannello. */
export async function elenco(db: any, limite = 20000): Promise<Voce[]> {
  await assicuraTabella(db);
  const r = await db.query(
    `SELECT c.id, c."userId", c.kind, c.name, c.bytes,
            jsonb_array_length(c.files) AS files, c.origin, c.metrics,
            c."createdAt", c."updatedAt",
            u.email, u.username, u."displayName"
       FROM "CollectedArtifact" c
       LEFT JOIN "User" u ON u.id = c."userId"
      ORDER BY c."updatedAt" DESC
      LIMIT $1`, [limite]);
  return r.rows.map((x: any) => ({
    id: x.id, userId: x.userId, email: x.email ?? null, username: x.username ?? null,
    displayName: x.displayName ?? null, kind: x.kind, name: x.name,
    bytes: Number(x.bytes || 0), files: Number(x.files || 0),
    origin: x.origin ?? null, metrics: risultati(x.metrics),
    createdAt: new Date(x.createdAt).toISOString(),
    updatedAt: new Date(x.updatedAt).toISOString(),
  }));
}

/**
 * Gli artefatti dati, con i file. L'elenco degli id lo decide chi chiede,
 * a lotti che restano sotto il limite di una risposta (l'app li somma con
 * `bytes` dell'elenco); qui si taglia comunque al limite.
 */
export async function conFile(db: any, ids: string[]):
    Promise<Array<{ id: string; userId: string; kind: string; name: string;
                    updatedAt: string; files: FileArtefatto[] }>> {
  await assicuraTabella(db);
  const scelti = Array.from(new Set(ids.map((s) => String(s || '').trim()).filter(Boolean)))
    .slice(0, 500);
  if (!scelti.length) return [];
  const r = await db.query(
    `SELECT id, "userId", kind, name, "updatedAt", files, bytes
       FROM "CollectedArtifact" WHERE id = ANY($1::text[])
      ORDER BY "updatedAt" DESC`, [scelti]);
  const fuori = [];
  let totale = 0;
  for (const x of r.rows) {
    totale += Number(x.bytes || 0);
    if (fuori.length && totale > LIMITI.byteRichiesta) break;
    fuori.push({ id: x.id, userId: x.userId, kind: x.kind, name: x.name,
                 updatedAt: new Date(x.updatedAt).toISOString(),
                 files: Array.isArray(x.files) ? x.files : [] });
  }
  return fuori;
}
