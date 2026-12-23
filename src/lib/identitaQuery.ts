/**
 * Chi puo' usare una query dell'elenco, e su quali righe.
 *
 * L'app gira sul computer di chi la usa e il token e' suo: ogni controllo che
 * fa lei si salta con una chiamata scritta a mano. Prima 38 query su 94 non
 * dicevano chi le poteva usare, e con un account qualunque si leggevano le
 * conversazioni e gli indirizzi degli altri o si cambiava il loro nome.
 *
 * Ora ogni query ha una regola, e una senza regola non si esegue:
 *   - l'identita' (userParam, emailParam): il valore lo scrive il sito;
 *   - il padrone della riga (regola): si controlla prima di eseguirla;
 *   - la riserva al team (admin), la pubblicazione (pubblica), o la
 *     dichiarazione che la puo' usare ogni account (aperta).
 * Le regole nascono nell'app (build/regole_query.py), che senza non si
 * costruisce; qui si applicano.
 */
import { creaTabella, type OpDef } from '@/lib/elencoQuery';

export type ChiChiede = { uid: string; email: string };

/** Di chi e' la riga, quando la query non lo dice: $1 la riga, $2 chi chiede. */
const PADRONE: Record<string, string> = {
  'mia-chat': 'SELECT 1 FROM app_agent_chats WHERE id = $1 AND "userId" = $2',
  'mia-conversazione':
    'SELECT 1 FROM "ConversationParticipant" WHERE "conversationId" = $1 AND "userId" = $2',
  'mio-prodotto': 'SELECT 1 FROM "Artifact" WHERE id = $1 AND "ownerId" = $2',
  // Cancellare un prodotto toglie a chi l'ha comprato anche la richiesta di
  // rimborso: con degli acquisti si puo' solo ritirarlo, come fa l'app.
  'mai-preso':
    `SELECT 1 FROM "Artifact" a WHERE a.id = $1 AND a."ownerId" = $2
        AND NOT EXISTS (SELECT 1 FROM "Purchase" p
                         WHERE p."artifactId" = a.id AND p.status::text IN ('paid', 'free'))`,
};

/** Qualcuno ha detto chi la puo' usare? */
export function haUnaRegola(def: OpDef): boolean {
  return !!(def.admin || def.pubblica || def.aperta || def.regola
            || typeof def.userParam === 'number' || creaTabella(def.sql));
}

/** I parametri con l'identita' scritta dal sito: cio' che manda il chiamante
 *  in quelle posizioni non conta. */
export function conIdentita(def: OpDef, params: unknown[], chi: ChiChiede): unknown[] {
  const p = [...params];
  if (typeof def.userParam === 'number') p[def.userParam] = chi.uid;
  if (typeof def.emailParam === 'number') p[def.emailParam] = chi.email;
  return p;
}

/** La riga toccata e' di chi chiede? Vero anche quando la query non ha una
 *  regola di riga; falso per una regola che questo sito non conosce. */
export async function rigaSua(def: OpDef, params: unknown[], uid: string, db: any): Promise<boolean> {
  const regola = def.regola;
  if (!regola) return true;
  if (!PADRONE[regola.nome]) return false;
  const r = await db.query(PADRONE[regola.nome] + ' LIMIT 1', [params[regola.param], uid]);
  return r.rows.length > 0;
}
