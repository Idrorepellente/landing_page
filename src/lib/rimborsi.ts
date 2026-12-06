/**
 * Le richieste di rimborso («Not working as declared?»): conversazioni fra
 * chi ha comprato un artefatto e il team, nella pagina Messages dell'app
 * (dashboard/rimborsi/; rotte in api/app/rimborsi/). Le tabelle sono quelle
 * del marketplace: "PerformanceClaim" (marketplace_garanzia.sql) e
 * "ClaimMessage" (marketplace_rimborsi.sql).
 *
 * Le regole stanno qui, non nell'app, che gira sul computer di chi la usa:
 *   - chi ha comprato vede le proprie richieste, chi amministra tutte;
 *   - chi ha aperto la richiesta scrive di nuovo solo dopo la prima risposta
 *     del team; poi quanto vuole;
 *   - chi l'ha aperta la puo' ritirare; chi amministra la respinge oppure
 *     rimborsa (api/market/refund: muove il denaro e la chiude);
 *   - chiusa, nessuno scrive piu';
 *   - il team la puo' cancellare per sempre, con la conversazione.
 * L'apertura (solo un acquisto pagato, entro la finestra, una per acquisto)
 * sta in lib/rimborsiApertura.ts.
 *
 * Le colonne aggiunte da marketplace_rimborsi.sql (controlli, chi ha chiuso)
 * si leggono con to_jsonb: se su un database mancano, l'elenco e le
 * conversazioni restano leggibili.
 */
import { Rifiuto, type Chi } from '@/lib/rotteApp';
import { inviaEsitoRimborso } from '@/lib/email/acquisti';

const TESTO_MAX = 4000;
/** Stati in cui la conversazione e' finita. */
export const CHIUSI = ['accepted', 'rejected', 'withdrawn', 'cancelled'];
const NON_TROVATA = 'Refund request not found.';
const ATTESA = 'Your request has been recorded: you can write here again once the Lyra team has replied.';
const CHIUSA = 'This refund request is closed: nobody can write here any more.';

function testoValido(testo: unknown): string {
  const t = String(testo ?? '').trim();
  if (!t) throw new Rifiuto(400, 'Empty message.');
  return t.slice(0, TESTO_MAX);
}

/** La richiesta con cio' che serve al riepilogo, se chi chiede la puo' vedere:
 *  la propria, o qualunque per chi amministra. */
async function richiesta(db: any, chi: Chi, id: unknown): Promise<any | null> {
  const r = await db.query(
    `SELECT c.id, c."artifactId", c."purchaseId", c."buyerId", c.status::text AS stato,
            c."createdAt", c."resolvedAt", c."declaredMetrics", c."observedMetrics", c.deviation,
            c."refundCents", c."adminNote",
            to_jsonb(c) -> 'integrityReport' AS "integrityReport",
            to_jsonb(c) -> 'verifyReport' AS "verifyReport",
            to_jsonb(c) ->> 'closedBy' AS "closedBy",
            a.name AS "artifactName", a.kind::text AS "artifactKind",
            p."amountCents", p.currency, p.status AS "purchaseStatus",
            u.email AS "buyerEmail", u.username AS "buyerName"
       FROM "PerformanceClaim" c
       LEFT JOIN "Artifact" a ON a.id = c."artifactId"
       LEFT JOIN "Purchase" p ON p.id = c."purchaseId"
       LEFT JOIN "User" u ON u.id = c."buyerId"
      WHERE c.id = $1 AND ($2::boolean OR c."buyerId" = $3)`,
    [String(id ?? ''), chi.admin, chi.uid]);
  return r.rows[0] || null;
}

/** Il riepilogo per l'intestazione della conversazione. Chi ha comprato non
 *  vede le note interne del team ne' il proprio indirizzo ripetuto. */
function riepilogo(c: any, admin: boolean): object {
  return {
    id: c.id, artifactId: c.artifactId, artifactName: c.artifactName || null,
    artifactKind: c.artifactKind || null, status: c.stato, createdAt: c.createdAt,
    resolvedAt: c.resolvedAt, amountCents: Number(c.amountCents || 0), currency: c.currency || 'EUR',
    refundCents: Number(c.refundCents || 0), declaredMetrics: c.declaredMetrics || {},
    observedMetrics: c.observedMetrics || {}, deviation: c.deviation || {},
    integrityReport: c.integrityReport || null, verifyReport: c.verifyReport || null,
    ...(admin ? { buyer: c.buyerEmail || c.buyerName || c.buyerId, adminNote: c.adminNote || null,
                  closedBy: c.closedBy || null } : {}),
  };
}

/** L'elenco per Messages, per il pannello Admin e per My account: le proprie
 *  richieste o, per chi amministra, tutte, con chi le ha aperte. */
export async function elenco(db: any, chi: Chi): Promise<{ admin: boolean; richieste: object[] }> {
  // l'ultimo messaggio di ogni richiesta: l'anteprima nell'elenco e l'ordine
  const colonne = `c.id, c."artifactId", c.status::text AS status, c."createdAt", c."resolvedAt",
    c."refundCents", c.deviation, to_jsonb(c) -> 'integrityReport' AS "integrityReport",
    to_jsonb(c) -> 'verifyReport' AS "verifyReport", a.name AS "artifactName",
    p."amountCents", p.currency, ultimo.body AS "lastBody", ultimo."createdAt" AS "lastAt"`;
  const da = `FROM "PerformanceClaim" c
     LEFT JOIN "Artifact" a ON a.id = c."artifactId"
     LEFT JOIN "Purchase" p ON p.id = c."purchaseId"
     LEFT JOIN LATERAL (SELECT m.body, m."createdAt" FROM "ClaimMessage" m
                         WHERE m."claimId" = c.id
                         ORDER BY m."createdAt" DESC, m.id DESC LIMIT 1) ultimo ON TRUE`;
  const ordine = 'ORDER BY COALESCE(ultimo."createdAt", c."createdAt") DESC';
  const r = chi.admin
    ? await db.query(
      `SELECT ${colonne}, c."buyerId", u.email AS "buyerEmail", u.username, u."displayName",
         (SELECT COUNT(*)::int FROM "ClaimMessage" m
           WHERE m."claimId" = c.id AND NOT m."isAdmin" AND NOT m."readByAdmin") AS unread
         ${da} LEFT JOIN "User" u ON u.id = c."buyerId"
        ${ordine} LIMIT 300`)
    : await db.query(
      `SELECT ${colonne},
         (SELECT COUNT(*)::int FROM "ClaimMessage" m
           WHERE m."claimId" = c.id AND m."isAdmin" AND NOT m."readByUser") AS unread
         ${da} WHERE c."buyerId" = $1
        ${ordine} LIMIT 100`, [chi.uid]);
  return {
    admin: chi.admin,
    richieste: r.rows.map((x: any) => ({
      id: x.id, artifactId: x.artifactId, artifactName: x.artifactName || null, status: x.status,
      createdAt: x.createdAt, resolvedAt: x.resolvedAt, lastAt: x.lastAt || x.createdAt,
      lastBody: x.lastBody || '', unread: x.unread || 0, refundCents: Number(x.refundCents || 0),
      amountCents: Number(x.amountCents || 0), currency: x.currency || 'EUR',
      deviation: x.deviation || {}, integrityReport: x.integrityReport || null,
      verifyReport: x.verifyReport || null,
      ...(chi.admin ? { buyerId: x.buyerId, buyerEmail: x.buyerEmail || x.username || x.displayName || null } : {}),
    })),
  };
}

/** La richiesta ancora aperta di chi chiede su un artefatto, se c'e'. */
export async function aperta(db: any, chi: Chi, artifactId: unknown): Promise<string | null> {
  const r = await db.query(
    `SELECT id FROM "PerformanceClaim"
      WHERE "buyerId" = $1 AND "artifactId" = $2 AND status IN ('open', 'reviewing')
      ORDER BY "createdAt" DESC LIMIT 1`, [chi.uid, String(artifactId ?? '')]);
  return r.rows[0]?.id || null;
}

/** I messaggi, il riepilogo e cio' che chi guarda puo' fare; segna letti i
 *  messaggi dell'altra parte. */
export async function leggi(db: any, chi: Chi, id: unknown): Promise<object> {
  const c = await richiesta(db, chi, id);
  if (!c) throw new Rifiuto(404, NON_TROVATA);
  const m = await db.query(
    `SELECT id, "userId", "isAdmin", body, attachment, "createdAt", "readByUser", "readByAdmin"
       FROM "ClaimMessage" WHERE "claimId" = $1 ORDER BY "createdAt", id`, [c.id]);
  const daSegnare = m.rows.some((x: any) => x.isAdmin !== chi.admin
    && !(chi.admin ? x.readByAdmin : x.readByUser));
  if (daSegnare) {
    await db.query(chi.admin
      ? `UPDATE "ClaimMessage" SET "readByAdmin" = TRUE
          WHERE "claimId" = $1 AND NOT "isAdmin" AND NOT "readByAdmin"`
      : `UPDATE "ClaimMessage" SET "readByUser" = TRUE
          WHERE "claimId" = $1 AND "isAdmin" AND NOT "readByUser"`, [c.id]);
  }
  const chiusa = CHIUSI.includes(c.stato);
  const risposta = m.rows.some((x: any) => x.isAdmin);
  return {
    admin: chi.admin,
    richiesta: riepilogo(c, chi.admin),
    chiusa,
    inAttesa: !chiusa && !chi.admin && !risposta,
    puoiScrivere: !chiusa && (chi.admin || risposta),
    puoiRitirare: !chiusa && !chi.admin,
    puoiRespingere: !chiusa && chi.admin,
    // il rimborso lo esegue api/market/refund, che rifa' i suoi controlli
    puoiRimborsare: !chiusa && chi.admin && c.purchaseStatus === 'paid' && Number(c.amountCents || 0) > 0,
    messaggi: m.rows.map((x: any) => ({
      id: String(x.id), body: x.body, createdAt: x.createdAt, dalTeam: !!x.isAdmin,
      sistema: !x.userId, allegato: x.attachment || null,
    })),
  };
}

/** Una risposta. Chi ha aperto la richiesta scrive solo dopo la prima
 *  risposta del team; nessuno scrive in una richiesta chiusa. */
export async function scrivi(db: any, chi: Chi, id: unknown, testo: unknown): Promise<object> {
  const corpo = testoValido(testo);
  const c = await richiesta(db, chi, id);
  if (!c) throw new Rifiuto(404, NON_TROVATA);
  if (CHIUSI.includes(c.stato)) throw new Rifiuto(409, CHIUSA, { motivo: 'chiusa' });
  // le stesse condizioni dentro l'inserimento: valgono anche per due invii insieme
  const r = await db.query(
    `INSERT INTO "ClaimMessage" ("claimId", "userId", "isAdmin", body, "readByUser", "readByAdmin")
     SELECT c.id, $2, $3::boolean, $4, NOT $3::boolean, $3::boolean
       FROM "PerformanceClaim" c
      WHERE c.id = $1 AND c.status IN ('open', 'reviewing')
        AND ($3::boolean OR (c."buyerId" = $2 AND EXISTS (
              SELECT 1 FROM "ClaimMessage" a WHERE a."claimId" = c.id AND a."isAdmin")))
     RETURNING id, "createdAt"`, [c.id, chi.uid, chi.admin, corpo]);
  if (!r.rows.length) {
    if (chi.admin) throw new Rifiuto(409, CHIUSA, { motivo: 'chiusa' });
    throw new Rifiuto(409, ATTESA, { motivo: 'attesa' });
  }
  // la prima risposta del team porta la richiesta «in esame»
  if (chi.admin) {
    await db.query(
      `UPDATE "PerformanceClaim" SET status = 'reviewing'::claim_status WHERE id = $1 AND status = 'open'`,
      [c.id]);
  }
  return { id: String(r.rows[0].id), body: corpo, createdAt: r.rows[0].createdAt, dalTeam: chi.admin };
}

/** Chi l'ha aperta la ritira; chi amministra la respinge, con il motivo che
 *  resta agli atti e compare nella conversazione. Il rimborso non passa da
 *  qui: lo esegue api/market/refund. */
export async function chiudi(db: any, chi: Chi, id: unknown,
                             nota: unknown): Promise<{ status: string; avvisato: boolean }> {
  const c = await richiesta(db, chi, id);
  if (!c) throw new Rifiuto(404, NON_TROVATA);
  const esito = chi.admin ? 'rejected' : 'withdrawn';
  const motivo = chi.admin ? String(nota ?? '').trim().slice(0, 2000) : '';
  const r = await db.query(
    `UPDATE "PerformanceClaim" SET status = $2::claim_status, "resolvedAt" = NOW(),
            "adminNote" = CASE WHEN $4 <> '' THEN $4 ELSE "adminNote" END
      WHERE id = $1 AND status IN ('open', 'reviewing') AND ($3::boolean OR "buyerId" = $5)
      RETURNING id`, [c.id, esito, chi.admin, motivo, chi.uid]);
  if (!r.rows.length) {
    throw new Rifiuto(409, 'This refund request is already closed.', { motivo: 'chiusa' });
  }
  // la colonna viene da marketplace_rimborsi.sql: se manca, la chiusura vale lo stesso
  await db.query(`UPDATE "PerformanceClaim" SET "closedBy" = $2 WHERE id = $1`,
                 [c.id, chi.admin ? 'admin' : 'buyer']).catch(() => {});
  const riga = chi.admin
    ? 'The request was rejected.' + (motivo ? ' Reason: ' + motivo.slice(0, 500) : '')
    : 'The request was withdrawn.';
  await db.query(
    `INSERT INTO "ClaimMessage" ("claimId", "userId", "isAdmin", body, "readByUser", "readByAdmin")
     VALUES ($1, NULL, $2::boolean, $3, NOT $2::boolean, $2::boolean)`, [c.id, chi.admin, riga]);
  return { status: esito, avvisato: await avvisaChiusura(c, esito, motivo) };
}

/** L'email a chi ha aperto la richiesta, come per il rimborso
 *  (api/market/refund). Prima la chiedeva l'app con il segreto della
 *  dashboard, e dall'app installata, che il segreto non lo ha, non partiva
 *  mai. Se la posta non parte, la richiesta e' chiusa lo stesso. */
async function avvisaChiusura(c: any, esito: string, motivo: string): Promise<boolean> {
  if (!c.buyerEmail) return false;
  try {
    return await inviaEsitoRimborso({
      email: String(c.buyerEmail),
      artefatto: String(c.artifactName || 'the artifact'),
      esito: esito === 'rejected' ? 'respinto' : 'ritirato',
      motivo: motivo ? motivo.slice(0, 500) : undefined,
      valuta: String(c.currency || 'EUR'),
      claimId: String(c.id),
      daAmministratore: esito === 'rejected',
    });
  } catch {
    return false;
  }
}

/** Una richiesta cancellata per sempre, con la sua conversazione. Solo il
 *  team. Acquisto, licenza e movimenti restano come sono: la richiesta e'
 *  la conversazione su di essi, non il loro registro. I messaggi si tolgono
 *  per primi, nella stessa transazione, senza contare sul CASCADE. */
export async function elimina(db: any, chi: Chi, id: unknown): Promise<void> {
  if (!chi.admin) throw new Rifiuto(403, 'administrators only');
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    await c.query('DELETE FROM "ClaimMessage" WHERE "claimId" = $1', [String(id ?? '')]);
    const r = await c.query('DELETE FROM "PerformanceClaim" WHERE id = $1 RETURNING id', [String(id ?? '')]);
    if (!r.rows.length) {
      await c.query('ROLLBACK');
      throw new Rifiuto(404, NON_TROVATA);
    }
    await c.query('COMMIT');
  } catch (e) {
    if (!(e instanceof Rifiuto)) await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

/** Gli esiti dei controlli del team: il confronto dei file e la verifica
 *  sui dati del sistema. La verifica entra anche nella conversazione, perche'
 *  chi ha chiesto il rimborso deve vedere su cosa si basera' la decisione. */
export async function salvaControlli(db: any, chi: Chi, id: unknown,
                                     controlli: { integrita?: unknown; verifica?: unknown }): Promise<object> {
  if (!chi.admin) throw new Rifiuto(403, 'administrators only');
  const c = await richiesta(db, chi, id);
  if (!c) throw new Rifiuto(404, NON_TROVATA);
  const oggetto = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? v as any : null);
  const integrita = oggetto(controlli.integrita);
  const verifica = oggetto(controlli.verifica);
  if (!integrita && !verifica) throw new Rifiuto(400, 'Nothing to record.');
  if (integrita) {
    await db.query(
      `UPDATE "PerformanceClaim" SET "integrityReport" = $2::jsonb, "artifactChecked" = $3 WHERE id = $1`,
      [c.id, JSON.stringify(integrita), !!integrita.identico]);
  }
  if (verifica) {
    await db.query(`UPDATE "PerformanceClaim" SET "verifyReport" = $2::jsonb WHERE id = $1`,
                   [c.id, JSON.stringify(verifica)]);
    await db.query(
      `INSERT INTO "ClaimMessage" ("claimId", "userId", "isAdmin", body, attachment, "readByUser", "readByAdmin")
       VALUES ($1, $2, TRUE, $3, $4::jsonb, FALSE, TRUE)`,
      [c.id, chi.uid, ('Check run on the system data.\n' + String(verifica.conclusione || '')).trim(),
       JSON.stringify({ tipo: 'verifica', ...verifica })]);
  }
  return { integrita: !!integrita, verifica: !!verifica };
}

/** Quanti messaggi aspettano chi chiede: le risposte del team per chi ha
 *  comprato; per chi amministra i messaggi degli utenti, comprese le
 *  richieste nuove (il loro primo messaggio). */
export async function daLeggere(db: any, chi: Chi): Promise<number> {
  const r = chi.admin
    ? await db.query(`SELECT COUNT(*)::int AS n FROM "ClaimMessage" WHERE NOT "isAdmin" AND NOT "readByAdmin"`)
    : await db.query(
      `SELECT COUNT(*)::int AS n FROM "ClaimMessage" m JOIN "PerformanceClaim" c ON c.id = m."claimId"
        WHERE c."buyerId" = $1 AND m."isAdmin" AND NOT m."readByUser"`, [chi.uid]);
  return r.rows[0]?.n || 0;
}
