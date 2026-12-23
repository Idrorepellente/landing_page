/**
 * Prendere un prodotto senza pagarlo: i gratuiti e, per chi amministra, anche
 * quelli a pagamento da esaminare.
 *
 * L'app lo registra con una INSERT su "Purchase" in cui scriveva lei stato,
 * importo e riferimento del pagamento: con una chiamata scritta a mano ci si
 * segnava «paid» l'acquisto di qualunque prodotto, e l'app lo installava. Ora
 * di cio' che arriva vale solo quale prodotto e'; il resto lo decide il sito.
 * Un acquisto pagato nasce solo dal checkout e diventa «paid» solo quando
 * Stripe conferma l'incasso (api/market/webhook).
 *
 * A marketplace chiuso i gratuiti si prendono lo stesso: e' cosi' che in beta
 * arrivano gli artefatti di partenza.
 */
import { randomUUID } from 'crypto';
import { A_PAGAMENTO, IN_VETRINA } from '@/lib/accessoArtefatto';

export type EsitoGratuito =
  | { ok: true; nuovo: boolean }
  | { ok: false; stato: number; error: string };

/**
 * Registra che l'account ha preso il prodotto e conta il download, una volta
 * sola per account. Riprenderlo non e' un errore e non conta due volte.
 */
export async function prendiGratuito(db: any, chi: { uid: string; admin: boolean },
                                     artifactId: string): Promise<EsitoGratuito> {
  const a = await db.query(
    `SELECT a."ownerId" AS autore, a.currency AS valuta,
            ${A_PAGAMENTO} AS "aPagamento", ${IN_VETRINA} AS "inVetrina"
       FROM "Artifact" a WHERE a.id = $1`, [artifactId]);
  const prodotto = a.rows[0];
  if (!prodotto || (!prodotto.inVetrina && !chi.admin)) {
    return { ok: false, stato: 404, error: 'this artifact is not on the marketplace' };
  }
  if (prodotto.aPagamento && !chi.admin) {
    return { ok: false, stato: 409, error: 'this artifact is paid: buy it from its page' };
  }
  // una sola istruzione: la riga e il conteggio nascono insieme, o nessuno
  const r = await db.query(
    `WITH nuova AS (
       INSERT INTO "Purchase" (id, "artifactId", "buyerId", "sellerId", "amountCents",
                               currency, status, provider, "paidAt")
       SELECT $1, $2, $3, $4, 0, $5, 'free', $6, NOW()
        WHERE NOT EXISTS (SELECT 1 FROM "Purchase"
                           WHERE "artifactId" = $2 AND "buyerId" = $3 AND status IN ('paid', 'free'))
       ON CONFLICT DO NOTHING
       RETURNING 1)
     UPDATE "Artifact" SET downloads = COALESCE(downloads, 0) + 1
      WHERE id = $2 AND EXISTS (SELECT 1 FROM nuova)`,
    [randomUUID(), artifactId, chi.uid, prodotto.autore, prodotto.valuta || 'EUR', chi.admin ? 'admin' : 'free']);
  return { ok: true, nuovo: r.rowCount > 0 };
}
