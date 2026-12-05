/**
 * Le tabelle delle richieste di assistenza (lib/supporto.ts).
 *
 *   app_support_thread    la richiesta: di chi, l'argomento (TIPI), l'oggetto
 *                         e quando e' stata risolta (NULL: aperta)
 *   app_support_message   i messaggi: "isAdmin" dice se vengono dal team,
 *                         "readByUser" e "readByAdmin" chi li ha gia' letti;
 *                         "userId" e' sempre chi ha aperto la richiesta
 *
 * Una sola richiesta aperta per utente e argomento: lo impone un indice unico,
 * cosi' nemmeno due invii nello stesso istante la raddoppiano.
 *
 * Le tabelle sono nate il 5 dicembre dall'app, attraverso il canale delle
 * query, senza argomento e senza stato: la prima volta si aggiornano qui
 * (l'argomento si ricava dall'oggetto; se un utente ne avesse due aperte
 * sullo stesso argomento, resta aperta la piu' recente).
 *
 * IL TRAVASO (`travasa`). Prima di diventare discussioni, le richieste di
 * «Contact support» finivano fra i feedback (app_feedback), con la categoria
 * «Subscription · <argomento>»; quelle del 5 dicembre ci finivano anche, con
 * lo stesso id della discussione. Il travaso le porta qui e le toglie dai
 * feedback: una richiesta diventa una discussione aperta (o un messaggio di
 * quella gia' aperta sullo stesso argomento), un doppione si cancella. Le
 * versioni dell'app precedenti la scrivono ancora fra i feedback: per questo
 * il travaso si ripete quando un amministratore guarda le richieste.
 */

/** Gli argomenti, con l'oggetto della richiesta. Le etichette sono quelle di
 *  «Contact support» nell'app (static/js/v2-subscription.js, TOPICS): erano
 *  anche le categorie dei feedback di prima, che il travaso riconosce. */
export const TIPI: Record<string, string> = {
  billing: 'Subscription · Billing',
  plan: 'Subscription · Plan change',
  refund: 'Subscription · Refund',
  tech: 'Subscription · Technical',
};
const TIPO_DI: Record<string, string> = Object.fromEntries(
  Object.entries(TIPI).map(([tipo, oggetto]) => [oggetto, tipo]));
const CATEGORIE = Object.values(TIPI);

let pronte: Promise<void> | null = null;

/** Tabelle pronte e richieste vecchie travasate: una volta per istanza. */
export function assicuraTabelle(db: any): Promise<void> {
  if (!pronte) {
    pronte = (async () => {
      await crea(db);
      await travasa(db);
    })().catch((e) => {
      pronte = null;
      throw e;
    });
  }
  return pronte;
}

async function crea(db: any): Promise<void> {
  await db.query(
    `CREATE TABLE IF NOT EXISTS app_support_thread (
       id            TEXT PRIMARY KEY,
       "userId"      TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
       topic         TEXT NOT NULL,
       subject       TEXT NOT NULL,
       "resolvedAt"  TIMESTAMPTZ,
       "createdAt"   TIMESTAMPTZ NOT NULL DEFAULT now()
     )`);
  const nuove = await db.query(
    `SELECT 1 FROM information_schema.columns
      WHERE table_schema = current_schema() AND table_name = 'app_support_thread'
        AND column_name = 'topic'`);
  if (!nuove.rows.length) await aggiorna(db);
  await db.query(
    `CREATE UNIQUE INDEX IF NOT EXISTS app_support_thread_aperta
       ON app_support_thread ("userId", topic) WHERE "resolvedAt" IS NULL`);
  await db.query(
    `CREATE TABLE IF NOT EXISTS app_support_message (
       id             TEXT PRIMARY KEY,
       "threadId"     TEXT NOT NULL REFERENCES app_support_thread(id) ON DELETE CASCADE,
       "userId"       TEXT NOT NULL,
       "isAdmin"      BOOLEAN NOT NULL,
       body           TEXT NOT NULL,
       "readByUser"   BOOLEAN NOT NULL DEFAULT false,
       "readByAdmin"  BOOLEAN NOT NULL DEFAULT false,
       "createdAt"    TIMESTAMPTZ NOT NULL DEFAULT now()
     )`);
  await db.query(
    `CREATE INDEX IF NOT EXISTS app_support_message_thread
       ON app_support_message ("threadId", "createdAt")`);
}

/** Le tabelle del 5 dicembre: argomento dall'oggetto, una sola aperta per
 *  argomento (la piu' recente). */
async function aggiorna(db: any): Promise<void> {
  await inTransazione(db, 'app_support_schema', async (c) => {
    await c.query(
      `ALTER TABLE app_support_thread ADD COLUMN IF NOT EXISTS topic TEXT,
                                      ADD COLUMN IF NOT EXISTS "resolvedAt" TIMESTAMPTZ`);
    await c.query(
      `UPDATE app_support_thread
          SET topic = COALESCE((SELECT k FROM jsonb_each_text($1::jsonb) AS x(k, v) WHERE v = subject), 'tech')
        WHERE topic IS NULL`, [JSON.stringify(TIPI)]);
    await c.query(
      `UPDATE app_support_thread t SET "resolvedAt" = now()
        WHERE t."resolvedAt" IS NULL AND EXISTS (
          SELECT 1 FROM app_support_thread o
           WHERE o."userId" = t."userId" AND o.topic = t.topic AND o."resolvedAt" IS NULL
             AND (o."createdAt", o.id) > (t."createdAt", t.id))`);
    await c.query(`ALTER TABLE app_support_thread ALTER COLUMN topic SET NOT NULL`);
  });
}

/**
 * Le richieste rimaste fra i feedback passano nelle discussioni (vedi in
 * cima). Ritorna quante righe ha tolto dai feedback. Senza la tabella dei
 * feedback, o senza nulla da spostare, costa una lettura.
 */
export async function travasa(db: any): Promise<number> {
  let resta;
  try {
    resta = await db.query(
      `SELECT 1 FROM app_feedback f JOIN "User" u ON u.id = f."userId"
        WHERE f.category = ANY($1::text[])
       UNION ALL
       SELECT 1 FROM app_feedback f JOIN app_support_thread t ON t.id = f.id
       LIMIT 1`, [CATEGORIE]);
  } catch {
    return 0;                       // nessun feedback ancora: la tabella non c'e'
  }
  if (!resta.rows.length) return 0;
  let tolte = 0;
  await inTransazione(db, 'app_support_travaso', async (c) => {
    // i doppioni del 5 dicembre: la richiesta e' gia' una discussione con lo stesso id
    const doppioni = await c.query(
      `DELETE FROM app_feedback f WHERE EXISTS (SELECT 1 FROM app_support_thread t WHERE t.id = f.id)`);
    tolte += doppioni.rowCount || 0;
    const vecchie = await c.query(
      `SELECT f.id, f."userId", f.category, f.message, f."createdAt"
         FROM app_feedback f JOIN "User" u ON u.id = f."userId"
        WHERE f.category = ANY($1::text[])
        ORDER BY f."createdAt", f.id`, [CATEGORIE]);
    for (const v of vecchie.rows) {
      const tipo = TIPO_DI[v.category];
      const aperta = await c.query(
        `SELECT id FROM app_support_thread WHERE "userId" = $1 AND topic = $2 AND "resolvedAt" IS NULL`,
        [v.userId, tipo]);
      let id = aperta.rows[0]?.id;
      if (!id) {
        id = v.id;
        await c.query(
          `INSERT INTO app_support_thread (id, "userId", topic, subject, "createdAt")
           VALUES ($1, $2, $3, $4, $5)`, [id, v.userId, tipo, v.category, v.createdAt]);
      }
      await c.query(
        `INSERT INTO app_support_message
           (id, "threadId", "userId", "isAdmin", body, "readByUser", "readByAdmin", "createdAt")
         VALUES ($1, $2, $3, FALSE, $4, TRUE, FALSE, $5) ON CONFLICT (id) DO NOTHING`,
        [v.id, id, v.userId, v.message, v.createdAt]);
      await c.query(`DELETE FROM app_feedback WHERE id = $1`, [v.id]);
      tolte++;
    }
  });
  return tolte;
}

/** Un blocco di istruzioni tutte o nessuna, una sola istanza alla volta. */
async function inTransazione(db: any, chiave: string, fai: (c: any) => Promise<void>): Promise<void> {
  const c = await db.connect();
  try {
    await c.query('BEGIN');
    await c.query('SELECT pg_advisory_xact_lock(hashtext($1))', [chiave]);
    await fai(c);
    await c.query('COMMIT');
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
