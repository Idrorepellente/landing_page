/**
 * Aprire una richiesta di rimborso (lib/rimborsi.ts per la conversazione).
 *
 * Le condizioni le controlla il sito, non l'app:
 *   - l'artefatto e' stato PAGATO da chi chiede: un acquisto riuscito (o una
 *     licenza attiva, che il webhook crea anche quando la riga di "Purchase"
 *     e' rimasta indietro) con un importo; sui prodotti gratuiti non c'e'
 *     niente da rimborsare;
 *   - entro la finestra di "RefundPolicy" (30 giorni se manca);
 *   - una richiesta aperta per acquisto: la seconda rimanda alla prima.
 *
 * Il confronto dei file e le metriche ottenute arrivano dall'app di chi
 * chiede, che li calcola sul suo computer: qui si registrano, insieme allo
 * scostamento dalle metriche dichiarate dall'autore.
 */
import { randomUUID } from 'crypto';
import { Rifiuto, type Chi } from '@/lib/rotteApp';

const NOTA_MIN = 30;
const NOTA_MAX = 4000;
const FINESTRA_PREDEFINITA = 30;

export type Apertura = {
  artifactId?: unknown;
  testo?: unknown;          // il primo messaggio: cosa non va, con le parole di chi chiede
  nota?: unknown;           // la nota agli atti (il testo con gli strumenti provati)
  osservate?: unknown;      // le metriche ottenute da chi chiede
  integrita?: unknown;      // il confronto dei file installati con quelli venduti
};

function oggetto(v: unknown): Record<string, any> | null {
  return v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, any> : null;
}

/** Quanto le metriche ottenute si discostano da quelle dichiarate. Il
 *  rapporto dice piu' della differenza: uno Sharpe da 2 a 1 e uno da 0,4 a
 *  0,2 sono lo stesso dimezzamento. */
export function scostamento(dichiarate: Record<string, any>, osservate: Record<string, any>): Record<string, object> {
  const fuori: Record<string, object> = {};
  for (const chiave of ['sharpe', 'cagr', 'max_drawdown', 'sortino', 'calmar']) {
    const d = Number(dichiarate?.[chiave]);
    const o = Number(osservate?.[chiave]);
    if (dichiarate?.[chiave] == null || osservate?.[chiave] == null || !isFinite(d) || !isFinite(o)) continue;
    fuori[chiave] = {
      dichiarato: d, osservato: o, differenza: Math.round((o - d) * 10000) / 10000,
      ...(d ? { rapporto: Math.round((o / d) * 1000) / 1000 } : {}),
    };
  }
  return fuori;
}

async function finestraGiorni(db: any): Promise<number> {
  try {
    const r = await db.query(`SELECT "windowDays" FROM "RefundPolicy" ORDER BY "validFrom" DESC LIMIT 1`);
    return Number(r.rows[0]?.windowDays) || FINESTRA_PREDEFINITA;
  } catch {
    return FINESTRA_PREDEFINITA;     // tabella assente: vale la finestra predefinita
  }
}

/** Perche' non c'e' un acquisto valido: lo si dice con la causa vera, che
 *  porta a cose diverse da fare. */
async function senzaAcquisto(db: any, chi: Chi, artifactId: string): Promise<never> {
  const r = await db.query(
    `SELECT status, COALESCE("amountCents", 0)::int AS cents FROM "Purchase"
      WHERE "artifactId" = $1 AND "buyerId" = $2`, [artifactId, chi.uid]);
  const righe = r.rows as { status: string; cents: number }[];
  if (righe.some((x) => x.cents <= 0 && (x.status === 'free' || x.status === 'paid'))) {
    throw new Rifiuto(403, 'This artifact was free: a refund request is only for what you paid for.');
  }
  if (righe.some((x) => x.status === 'refunded' || x.status === 'partial_refund')) {
    throw new Rifiuto(409, 'This purchase has already been refunded.');
  }
  if (righe.length) {
    throw new Rifiuto(403, `Your purchase of this artifact is '${[...new Set(righe.map((x) => x.status))].join(', ')}': `
      + 'a refund request can only be opened on a completed payment.');
  }
  throw new Rifiuto(403, 'This artifact is not among your purchases: you can only ask for a refund '
    + 'on what you bought from the marketplace.');
}

/** Apre la richiesta con il primo messaggio: { id, deviation, declared, observed }.
 *  409 con { aperta } se l'acquisto ne ha gia' una aperta. */
export async function apri(db: any, chi: Chi, dati: Apertura): Promise<object> {
  const artifactId = String(dati.artifactId ?? '').trim();
  if (!artifactId) throw new Rifiuto(400, 'Missing artifact.');
  const testo = String(dati.testo ?? '').trim();
  if (testo.length < NOTA_MIN) {
    throw new Rifiuto(400, 'Describe what went wrong: at least one sentence is needed.');
  }
  const nota = (String(dati.nota ?? '').trim() || testo).slice(0, NOTA_MAX);
  const osservate = oggetto(dati.osservate) || {};
  const integrita = oggetto(dati.integrita);

  const a = await db.query(
    `SELECT p.id, p."paidAt", p."createdAt", to_jsonb(art) -> 'declaredMetrics' AS dichiarate
       FROM "Purchase" p JOIN "Artifact" art ON art.id = p."artifactId"
      WHERE p."artifactId" = $1 AND p."buyerId" = $2 AND COALESCE(p."amountCents", 0) > 0
        AND (p.status = 'paid' OR EXISTS (
              SELECT 1 FROM "License" l WHERE l."artifactId" = p."artifactId"
                 AND l."userId" = p."buyerId" AND l.status::text = 'active'))
      ORDER BY (p.status = 'paid') DESC, p."paidAt" DESC NULLS LAST LIMIT 1`, [artifactId, chi.uid]);
  const acq = a.rows[0];
  if (!acq) await senzaAcquisto(db, chi, artifactId);

  const giorni = await finestraGiorni(db);
  const da = acq.paidAt || acq.createdAt;
  if (da && Date.now() - new Date(da).getTime() > giorni * 86_400_000) {
    throw new Rifiuto(409, `The window to ask for a refund is ${giorni} days, and it has passed.`);
  }

  const dichiarate = oggetto(acq.dichiarate) || {};
  const dev = scostamento(dichiarate, osservate);
  const id = randomUUID();
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    // una alla volta per acquisto, anche con due invii nello stesso istante
    await c.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['rimborso:' + acq.id]);
    const gia = await c.query(
      `SELECT id FROM "PerformanceClaim" WHERE "purchaseId" = $1 AND status IN ('open', 'reviewing') LIMIT 1`,
      [acq.id]);
    if (gia.rows.length) {
      await c.query('ROLLBACK');
      throw new Rifiuto(409, 'You already have an open refund request on this artifact: follow it in '
        + 'Messages. You can open another one once it is closed.', { aperta: gia.rows[0].id });
    }
    await c.query(
      `INSERT INTO "PerformanceClaim" (id, "artifactId", "purchaseId", "buyerId", "declaredMetrics",
                                       "observedMetrics", deviation, "buyerNote")
       VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7::jsonb, $8)`,
      [id, artifactId, acq.id, chi.uid, JSON.stringify(dichiarate), JSON.stringify(osservate),
       JSON.stringify(dev), nota]);
    await c.query(
      `INSERT INTO "ClaimMessage" ("claimId", "userId", "isAdmin", body, "readByUser", "readByAdmin")
       VALUES ($1, $2, FALSE, $3, TRUE, FALSE)`, [id, chi.uid, testo.slice(0, NOTA_MAX)]);
    await c.query('COMMIT');
  } catch (e) {
    if (!(e instanceof Rifiuto)) await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
  if (integrita) {
    // colonne di marketplace_rimborsi.sql: se mancano, la richiesta resta aperta lo stesso
    await db.query(
      `UPDATE "PerformanceClaim" SET "integrityReport" = $2::jsonb, "artifactChecked" = $3 WHERE id = $1`,
      [id, JSON.stringify(integrita), !!integrita.identico]).catch(() => {});
  }
  return { id, deviation: dev, declared: dichiarate, observed: osservate };
}
