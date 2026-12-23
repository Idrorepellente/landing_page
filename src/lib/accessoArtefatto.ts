/**
 * Chi puo' avere il codice di un artefatto del marketplace.
 *
 *   - il suo autore;
 *   - chi ha una licenza attiva (l'acquisto, quando Stripe lo conferma);
 *   - chiunque, se e' gratuito e in vetrina;
 *   - chi l'ha preso quando era gratuito, anche se poi l'autore gli ha dato un
 *     prezzo o l'ha ritirato (lib/acquistiGratuiti.ts);
 *   - chi amministra, per esaminarlo.
 *
 * Prima il codice di un prodotto a pagamento usciva con la sua scheda verso
 * ogni account, ed era l'app a non mostrarlo: con una chiamata scritta a mano
 * lo si leggeva senza comprarlo. Ora agli altri il sito manda la scheda con i
 * soli nomi dei file, che e' cio' che la pagina mostra a chi non l'ha preso.
 */
import { amministratoreAttivo } from '@/lib/appToken';
import type { ChiChiede } from '@/lib/identitaQuery';

/** Sull'artefatto `a`: in vendita e con un prezzo (la regola del checkout). */
export const A_PAGAMENTO = '(COALESCE(a."isForSale", FALSE) AND COALESCE(a."priceCents", 0) > 0)';
/** Sull'artefatto `a`: pubblicato e pubblico. Chi modera spegne "isPublic". */
export const IN_VETRINA = '(COALESCE(a."isPublic", TRUE) AND a."publishedAt" IS NOT NULL)';

/** Fra gli artefatti dati, quelli di cui l'account puo' avere il codice (senza
 *  contare i poteri di chi amministra). */
export async function conCodice(db: any, uid: string, ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const r = await db.query(
    `SELECT a.id FROM "Artifact" a
      WHERE a.id = ANY($1::text[])
        AND (a."ownerId" = $2
             OR EXISTS (SELECT 1 FROM "License" l
                         WHERE l."artifactId" = a.id AND l."userId" = $2 AND l.status::text = 'active'
                           AND (l."expiresAt" IS NULL OR l."expiresAt" > NOW()))
             OR (NOT ${A_PAGAMENTO} AND ${IN_VETRINA})
             OR EXISTS (SELECT 1 FROM "Purchase" p
                         WHERE p."artifactId" = a.id AND p."buyerId" = $2 AND p.status::text = 'free'))`,
    [ids, uid]);
  return new Set(r.rows.map((x: any) => String(x.id)));
}

/** Una riga porta il codice? Vale per ogni query, di oggi o di una versione
 *  precedente: conta cio' che restituisce, non come si chiama. */
function portaCodice(riga: any): boolean {
  return !!riga && typeof riga === 'object' && ('code' in riga || 'files' in riga);
}

function soloNomi(riga: any): any {
  const fuori = { ...riga };
  if ('code' in riga) fuori.code = null;
  if ('files' in riga) {
    fuori.files = (Array.isArray(riga.files) ? riga.files : [])
      .map((f: any) => ({ name: f?.name ?? null, locked: true }));
  }
  return fuori;
}

/** Le righe come le puo' vedere chi chiede: senza il codice degli artefatti di
 *  cui non puo' averlo. */
export async function senzaCodiceAltrui(righe: any[], chi: ChiChiede, db: any): Promise<any[]> {
  const conIlCodice = righe.filter(portaCodice);
  if (!conIlCodice.length) return righe;
  const suoi = await conCodice(db, chi.uid, conIlCodice.map((r) => String(r.id ?? '')));
  const daTogliere = (r: any) => portaCodice(r) && !suoi.has(String(r.id ?? ''));
  if (!righe.some(daTogliere) || await amministratoreAttivo(chi.email, db)) return righe;
  return righe.map((r) => (daTogliere(r) ? soloNomi(r) : r));
}
