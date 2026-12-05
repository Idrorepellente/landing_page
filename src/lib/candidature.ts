/**
 * lib/candidature.ts — le strategie e i progetti che gli utenti propongono al
 * team di Lyra (le «candidature»).
 *
 * Due strade, sempre e solo da chi ha fatto l'accesso (l'utente è quello del
 * token):
 *
 *   - a mano, dalla pagina dello stream di una strategia o da quella di un
 *     progetto;
 *   - in automatico, se l'utente l'ha permesso dal Profilo: dopo un backtest o
 *     il salvataggio di un progetto.
 *
 * Tutte e due solo se CAGR e Sharpe superano le soglie che il team imposta
 * dal pannello. Le soglie non escono di qui: l'app chiede «passa?» con le
 * sole metriche (`passa`: api/app/candidature/requisiti a mano,
 * api/app/candidature/verifica per l'automatico, che vuole anche il
 * permesso) e manda il codice solo se la risposta è sì; alla candidatura il
 * confronto si rifà comunque.
 *
 * Si tiene l'ULTIMA VERSIONE candidata di ogni (utente, tipo, nome): una
 * candidatura nuova dello stesso artefatto prende il posto della vecchia. Un
 * progetto è un artefatto solo, con i file dei suoi componenti
 * (`strategies/<nome>/...`, `overlays/...`, `weights/...`) accanto a
 * `project.json`.
 *
 * Non è la raccolta (lib/raccolta.ts): non dipende dal suo interruttore,
 * perché è una scelta esplicita dell'utente. Il controllo dei file e dei
 * risultati è lo stesso (`controlla`).
 */
import crypto from 'node:crypto';
import { controlla, impronta, risultati, type ArtefattoInArrivo, type FileArtefatto,
         type Risultati } from '@/lib/raccolta';

/** Si candidano strategie e progetti: sono le cose che hanno dei risultati. */
export const TIPI_CANDIDABILI = ['STRATEGY', 'PROJECT'] as const;
export type Origine = 'manual' | 'auto';

export type Soglie = { sharpe: number; cagr: number };
/** Finché il team non le cambia: lo Sharpe della vecchia pubblicazione
 *  automatica (sopra 2,0) e un CAGR sopra il 10%. Il confronto è stretto. */
export const SOGLIE_INIZIALI: Soglie = { sharpe: 2.0, cagr: 0.10 };
const CHIAVE_SOGLIE = 'candidacy_thresholds';

// ---------------------------------------------------------------------------
//  lo schema
// ---------------------------------------------------------------------------

let schemaPronto: Promise<void> | null = null;

/** Le due tabelle, create al primo uso. Un account cancellato si porta via
 *  le sue candidature e il suo permesso. */
export function assicuraTabelle(db: any): Promise<void> {
  if (!schemaPronto) {
    schemaPronto = (async () => {
      await db.query(
        `CREATE TABLE IF NOT EXISTS "CandidateArtifact" (
           id           TEXT PRIMARY KEY,
           "userId"     TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
           kind         TEXT NOT NULL,
           name         TEXT NOT NULL,
           files        JSONB NOT NULL,
           hash         TEXT NOT NULL,
           bytes        INTEGER NOT NULL,
           metrics      JSONB NOT NULL,
           origin       TEXT NOT NULL,
           "createdAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
           "updatedAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW()
         )`);
      await db.query(
        `CREATE UNIQUE INDEX IF NOT EXISTS "CandidateArtifact_utente_tipo_nome"
           ON "CandidateArtifact" ("userId", kind, name)`);
      await db.query(
        `CREATE TABLE IF NOT EXISTS "CandidacyConsent" (
           "userId"     TEXT PRIMARY KEY REFERENCES "User"(id) ON DELETE CASCADE,
           active       BOOLEAN NOT NULL,
           "updatedAt"  TIMESTAMPTZ NOT NULL DEFAULT NOW()
         )`);
    })().catch((e) => {
      schemaPronto = null;          // la richiesta dopo riprova
      throw e;
    });
  }
  return schemaPronto;
}

// ---------------------------------------------------------------------------
//  le soglie (solo il team le vede e le cambia)
// ---------------------------------------------------------------------------

function sogliaValida(x: any, min: number, max: number): number | null {
  return typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max ? x : null;
}

/** Le soglie in vigore; `predefinite` se il team non le ha ancora scelte. */
export async function soglie(db: any): Promise<Soglie & { predefinite: boolean }> {
  try {
    const r = await db.query(`SELECT valore FROM "AppSetting" WHERE chiave = $1 LIMIT 1`,
                             [CHIAVE_SOGLIE]);
    const v = r.rows[0]?.valore;
    if (v) {
      const d = JSON.parse(String(v));
      const sharpe = sogliaValida(d?.sharpe, -100, 100);
      const cagr = sogliaValida(d?.cagr, -1, 100);
      if (sharpe !== null && cagr !== null) return { sharpe, cagr, predefinite: false };
    }
  } catch { /* riga illeggibile o tabella assente: le iniziali */ }
  return { ...SOGLIE_INIZIALI, predefinite: true };
}

/** Scrive le soglie. Null se i valori non sono numeri plausibili. */
export async function impostaSoglie(db: any, x: any, chi: string): Promise<Soglie | null> {
  const sharpe = sogliaValida(x?.sharpe, -100, 100);
  const cagr = sogliaValida(x?.cagr, -1, 100);
  if (sharpe === null || cagr === null) return null;
  await db.query(
    `INSERT INTO "AppSetting"(chiave, valore, "updatedBy") VALUES ($1, $2, $3)
     ON CONFLICT (chiave) DO UPDATE SET
       valore = EXCLUDED.valore, "updatedAt" = NOW(), "updatedBy" = EXCLUDED."updatedBy"`,
    [CHIAVE_SOGLIE, JSON.stringify({ sharpe, cagr }), chi]);
  return { sharpe, cagr };
}

/** I risultati superano le soglie? Confronto stretto, su entrambe. */
export function passa(m: Risultati | null, s: Soglie): boolean {
  return !!m && m.sharpe > s.sharpe && m.cagr > s.cagr;
}

/** Le metriche come le manda l'app, controllate come quelle della raccolta. */
export function metricheValide(x: any): Risultati | null {
  return risultati(x);
}

// ---------------------------------------------------------------------------
//  il permesso dell'automatico, per account
// ---------------------------------------------------------------------------

export async function consenso(db: any, userId: string): Promise<boolean> {
  await assicuraTabelle(db);
  const r = await db.query(`SELECT active FROM "CandidacyConsent" WHERE "userId" = $1`, [userId]);
  return r.rows[0]?.active === true;
}

export async function impostaConsenso(db: any, userId: string, attivo: boolean): Promise<boolean> {
  await assicuraTabelle(db);
  await db.query(
    `INSERT INTO "CandidacyConsent"("userId", active) VALUES ($1, $2)
     ON CONFLICT ("userId") DO UPDATE SET active = EXCLUDED.active, "updatedAt" = NOW()`,
    [userId, attivo]);
  return attivo;
}

// ---------------------------------------------------------------------------
//  le candidature
// ---------------------------------------------------------------------------

/** La candidatura come la si salva, o il motivo per cui non la si salva. */
export function controllaCandidatura(x: any):
    { artefatto?: ArtefattoInArrivo & { metrics: Risultati }; byte?: number; motivo?: string } {
  const kind = String(x?.kind || '').toUpperCase();
  if (!(TIPI_CANDIDABILI as readonly string[]).includes(kind)) {
    return { motivo: 'only strategies and projects can be submitted' };
  }
  const c = controlla(x);
  if (!c.artefatto) return { motivo: c.motivo };
  if (!c.artefatto.metrics) return { motivo: 'missing results (CAGR and Sharpe)' };
  return { artefatto: c.artefatto as ArtefattoInArrivo & { metrics: Risultati }, byte: c.byte };
}

export type EsitoCandidatura = 'nuova' | 'aggiornata' | 'invariata';

/**
 * Salva una candidatura. Una nuova si aggiunge; una dello stesso artefatto con
 * codice o risultati diversi prende il posto della vecchia; una identica resta
 * com'era. Un artefatto candidato a mano resta «a mano» se poi arriva uguale
 * dall'automatico; candidato a mano dopo l'automatico diventa «a mano».
 */
export async function salva(db: any, userId: string,
                            a: ArtefattoInArrivo & { metrics: Risultati },
                            origine: Origine): Promise<EsitoCandidatura> {
  await assicuraTabelle(db);
  const byte = a.files.reduce((s, f) => s + Buffer.byteLength(f.code, 'utf8'), 0);
  const r = await db.query(
    `INSERT INTO "CandidateArtifact"
       (id, "userId", kind, name, files, hash, bytes, metrics, origin)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8::jsonb, $9)
     ON CONFLICT ("userId", kind, name) DO UPDATE SET
       files = EXCLUDED.files, hash = EXCLUDED.hash, bytes = EXCLUDED.bytes,
       metrics = EXCLUDED.metrics,
       origin = CASE WHEN "CandidateArtifact".hash = EXCLUDED.hash
                      AND "CandidateArtifact".metrics = EXCLUDED.metrics
                      AND "CandidateArtifact".origin = 'manual'
                     THEN 'manual' ELSE EXCLUDED.origin END,
       "updatedAt" = NOW()
     WHERE "CandidateArtifact".hash IS DISTINCT FROM EXCLUDED.hash
        OR "CandidateArtifact".metrics IS DISTINCT FROM EXCLUDED.metrics
        OR ("CandidateArtifact".origin = 'auto' AND EXCLUDED.origin = 'manual')
     RETURNING (xmax = 0) AS nuovo`,
    [crypto.randomUUID(), userId, a.kind, a.name, JSON.stringify(a.files),
     impronta(a.files), byte, JSON.stringify(a.metrics), origine]);
  const riga = r.rows[0];
  return !riga ? 'invariata' : riga.nuovo ? 'nuova' : 'aggiornata';
}

/** Le candidature di un utente, senza codice (per l'app: la pagina dello
 *  stream e quella del progetto dicono se e quando è stato candidato). */
export async function dellUtente(db: any, userId: string): Promise<Array<{
    kind: string; name: string; origin: string; metrics: Risultati | null; updatedAt: string }>> {
  await assicuraTabelle(db);
  const r = await db.query(
    `SELECT kind, name, origin, metrics, "updatedAt" FROM "CandidateArtifact"
      WHERE "userId" = $1 ORDER BY "updatedAt" DESC`, [userId]);
  return r.rows.map((x: any) => ({
    kind: x.kind, name: x.name, origin: x.origin, metrics: risultati(x.metrics),
    updatedAt: new Date(x.updatedAt).toISOString(),
  }));
}

export type Voce = {
  id: string; userId: string; email: string | null; username: string | null;
  displayName: string | null; kind: string; name: string; bytes: number; files: number;
  origin: string; metrics: Risultati | null; createdAt: string; updatedAt: string;
};

/** Tutte le candidature, senza il codice: per il pannello. */
export async function elenco(db: any, limite = 20000): Promise<Voce[]> {
  await assicuraTabelle(db);
  const r = await db.query(
    `SELECT c.id, c."userId", c.kind, c.name, c.bytes, jsonb_array_length(c.files) AS files,
            c.origin, c.metrics, c."createdAt", c."updatedAt",
            u.email, u.username, u."displayName"
       FROM "CandidateArtifact" c
       LEFT JOIN "User" u ON u.id = c."userId"
      ORDER BY c."updatedAt" DESC
      LIMIT $1`, [limite]);
  return r.rows.map((x: any) => ({
    id: x.id, userId: x.userId, email: x.email ?? null, username: x.username ?? null,
    displayName: x.displayName ?? null, kind: x.kind, name: x.name,
    bytes: Number(x.bytes || 0), files: Number(x.files || 0), origin: x.origin,
    metrics: risultati(x.metrics),
    createdAt: new Date(x.createdAt).toISOString(),
    updatedAt: new Date(x.updatedAt).toISOString(),
  }));
}

/** Quanti account hanno acceso l'automatico. */
export async function quantiConsensi(db: any): Promise<number> {
  await assicuraTabelle(db);
  const r = await db.query(`SELECT COUNT(*)::int AS n FROM "CandidacyConsent" WHERE active`);
  return Number(r.rows[0]?.n || 0);
}

/** Le candidature date, con i file (a lotti, come lib/raccolta.ts). */
export async function conFile(db: any, ids: string[], limiteByte = 4 * 1024 * 1024):
    Promise<Array<{ id: string; userId: string; kind: string; name: string; updatedAt: string;
                    metrics: Risultati | null; files: FileArtefatto[] }>> {
  await assicuraTabelle(db);
  const scelti = Array.from(new Set(ids.map((s) => String(s || '').trim()).filter(Boolean)))
    .slice(0, 500);
  if (!scelti.length) return [];
  const r = await db.query(
    `SELECT id, "userId", kind, name, "updatedAt", files, bytes, metrics
       FROM "CandidateArtifact" WHERE id = ANY($1::text[])
      ORDER BY "updatedAt" DESC`, [scelti]);
  const fuori = [];
  let totale = 0;
  for (const x of r.rows) {
    totale += Number(x.bytes || 0);
    if (fuori.length && totale > limiteByte) break;
    fuori.push({ id: x.id, userId: x.userId, kind: x.kind, name: x.name,
                 updatedAt: new Date(x.updatedAt).toISOString(), metrics: risultati(x.metrics),
                 files: Array.isArray(x.files) ? x.files : [] });
  }
  return fuori;
}
