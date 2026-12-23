/**
 * Esegue sul database una query dell'elenco, quando i controlli sono passati.
 */
import { toPgPlaceholders } from '@/lib/dashApi';

export type Esito = { rows: any[]; rowCount: number | null; nota?: string };

/** Il nome del tipo enumerato di "Artifact".kind, o null. */
async function tipoDiKind(db: any): Promise<string | null> {
  const t = await db.query(
    `SELECT t.typname AS name FROM pg_type t
       JOIN pg_attribute a ON a.atttypid = t.oid
       JOIN pg_class c ON c.oid = a.attrelid
      WHERE c.relname = 'Artifact' AND a.attname = 'kind' LIMIT 1`);
  return t.rows[0]?.name || null;
}

export async function eseguiQuery(db: any, sqlApp: string, params: unknown[]): Promise<Esito> {
  const sql = toPgPlaceholders(sqlApp);
  try {
    const r = await db.query(sql, params);
    return { rows: r.rows, rowCount: r.rowCount };
  } catch (e: any) {
    // La colonna "kind" di Artifact e' un tipo enumerato. L'app invia il valore
    // come testo: di norma Postgres lo converte da se', ma quando il parametro
    // arriva gia' tipizzato come text la conversione non e' automatica e
    // l'inserimento viene rifiutato. In quel caso si riprova una volta sola,
    // dichiarando esplicitamente il tipo della colonna.
    const msg = String(e?.message || e);
    const perIlTipo = /enum|type .*kind|column "kind"/i.test(msg);
    if (!perIlTipo || !/INSERT INTO "Artifact"/i.test(sqlApp)) throw e;
    try {
      const tipo = await tipoDiKind(db);
      if (!tipo) throw e;
      // il terzo parametro e' "kind": $3 -> $3::"<tipo>"
      const r = await db.query(sql.replace(/\$3(?![0-9])/, `$3::"${tipo}"`), params);
      return { rows: r.rows, rowCount: r.rowCount, nota: 'tipo di kind dichiarato esplicitamente' };
    } catch (e2: any) {
      if (e2 === e) throw e;
      throw new Error(`${msg} | secondo tentativo: ${String(e2?.message || e2)}`);
    }
  }
}
