/**
 * Le email sugli acquisti del marketplace, in inglese:
 *   - la ricevuta, dopo il pagamento (api/market/webhook);
 *   - il rimborso fatto da Admin › Payments, senza una richiesta (api/market/refund);
 *   - l'esito di una richiesta di rimborso: rimborsata (api/market/refund),
 *     respinta, ritirata o chiusa (api/market/claim-esito).
 * Un rimborso nato da una richiesta manda solo l'esito: una email per evento.
 *
 * Il testo semplice accompagna sempre l'HTML: alcuni client mostrano solo
 * quello. Nomi e motivi li scrivono le persone, quindi nell'HTML si
 * proteggono (esc).
 */
import { inviaEmail } from '@/lib/mailer';
import { dataOra, esc, importo } from '@/lib/email/formati';

const STILE = 'font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:540px;'
  + 'margin:0 auto;padding:8px 4px;color:#18181b;line-height:1.55';
const GRIGIO = '#6b7280';
const FILETTO = 'border-top:1px solid #e5e7eb';
const CHIEDI = 'If something does not add up, reply to this email.';

function riga(etichetta: string, valore: string, mono = false, prima = false): string {
  const bordo = prima ? '' : FILETTO + ';';
  return `<tr><td style="padding:8px 0;color:${GRIGIO};${bordo}">${etichetta}</td>`
    + `<td style="padding:8px 0;text-align:right;${bordo}${mono
      ? 'font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px'
      : 'font-weight:600'}">${valore}</td></tr>`;
}

// ─────────────────────────────── ricevuta ───────────────────────────────

export type DatiRicevuta = {
  email: string;
  artefatto: string;
  importoCents: number;
  valuta: string;
  consegna: string;          // 'local' | 'streamed'
  purchaseId: string;
  data: Date;
};

export async function inviaRicevuta(d: DatiRicevuta): Promise<boolean> {
  const cifra = importo(d.importoCents, d.valuta);
  const quando = dataOra(d.data);
  const comeSiUsa = d.consegna === 'streamed'
    ? 'This artifact runs without installation: nothing is saved on your computer, and it loads '
      + 'when you use it. It needs an internet connection.'
    : 'Install it from the Marketplace page of the app: its files are written to your project folder.';

  const testo = [
    'Thank you for your purchase.',
    '',
    `Artifact:  ${d.artefatto}`,
    `Amount:    ${cifra}`,
    `Date:      ${quando}`,
    `Reference: ${d.purchaseId}`,
    '',
    comeSiUsa,
    '',
    'If you did not make this purchase, reply to this email.',
  ].join('\n');

  const html = `<div style="${STILE}">
  <h2 style="margin:0 0 4px;font-size:20px">Purchase confirmed</h2>
  <p style="margin:0 0 20px;color:${GRIGIO};font-size:14px">Your payment went through.</p>
  <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:20px">
    ${riga('Artifact', esc(d.artefatto), false, true)}
    ${riga('Amount', esc(cifra))}
    ${riga('Date', esc(quando))}
    ${riga('Reference', esc(d.purchaseId), true)}
  </table>
  <p style="margin:0 0 20px;font-size:14px">${esc(comeSiUsa)}</p>
  <p style="margin:0;font-size:12px;color:${GRIGIO};${FILETTO};padding-top:14px">
    If you did not make this purchase, reply to this email.</p>
</div>`;

  return inviaEmail(d.email, `Purchase confirmed — ${d.artefatto}`, testo, html);
}

// ──────────────────── rimborso senza una richiesta ────────────────────

export type DatiRimborso = {
  email: string;
  artefatto: string;
  importoCents: number;      // rimborsato
  totaleCents: number;       // pagato
  valuta: string;
  motivo?: string;
  purchaseId: string;
};

export async function inviaRimborso(d: DatiRimborso): Promise<boolean> {
  const cifra = importo(d.importoCents, d.valuta);
  const parziale = d.importoCents < d.totaleCents;
  const apertura = parziale
    ? `We have refunded ${cifra} of the ${importo(d.totaleCents, d.valuta)} you paid for "${d.artefatto}".`
    : `We have refunded ${cifra} for your purchase of "${d.artefatto}".`;
  const banca = 'The amount goes back to the payment method you used. Your bank may take a few '
    + 'working days to show it.';

  const testo = [
    apertura,
    ...(d.motivo ? [`Reason: ${d.motivo}`] : []),
    '',
    banca,
    '',
    `Reference: ${d.purchaseId}`,
    CHIEDI,
  ].join('\n');

  const html = `<div style="${STILE}">
  <h2 style="margin:0 0 16px;font-size:20px">Refund issued</h2>
  <p style="margin:0 0 14px;font-size:14px">${esc(apertura)}</p>
  <p style="margin:0 0 14px;font-size:20px"><b>${esc(cifra)}</b></p>
  ${d.motivo ? motivoHtml(d.motivo) : ''}
  <p style="margin:0 0 14px;font-size:14px">${banca}</p>
  <p style="margin:14px 0 0;font-size:13px;color:${GRIGIO}">${CHIEDI}</p>
  <p style="margin:18px 0 0;font-size:11px;color:#9aa1ab">Reference: ${esc(d.purchaseId)}</p>
</div>`;

  return inviaEmail(d.email, `Refund issued — ${d.artefatto}`, testo, html);
}

// ─────────────────── esito di una richiesta di rimborso ───────────────────
//
// Una richiesta si chiude in quattro modi, e ognuno merita parole diverse:
// chi si sente dire «chiusa» senza sapere se ha avuto ragione deve chiedere.
// L'email parte anche quando l'esito e' negativo: il silenzio dopo una
// lamentela e' cio' che costa piu' fiducia.

export type EsitoRimborso = 'rimborsato' | 'respinto' | 'ritirato' | 'chiuso';

export type DatiEsitoRimborso = {
  email: string;
  artefatto: string;
  esito: EsitoRimborso;
  motivo?: string;
  importoCents?: number;    // solo se rimborsato
  valuta?: string;
  claimId: string;
  daAmministratore: boolean;
};

/** Oggetto, titolo e spiegazione per ciascun esito. La spiegazione riceve il
 *  nome gia' pronto: in grassetto e protetto per l'HTML, cosi' com'e' per il
 *  testo semplice. */
function testiEsito(esito: EsitoRimborso) {
  switch (esito) {
    case 'rimborsato':
      return {
        oggetto: 'Refund approved',
        titolo: 'Your refund request was accepted',
        corpo: (n: string) => `We reviewed your request about ${n} and accepted it. The amount goes `
          + 'back to the payment method you used: your bank normally shows it within 5 to 10 working days.',
      };
    case 'respinto':
      return {
        oggetto: 'Refund request declined',
        titolo: 'Your refund request was declined',
        corpo: (n: string) => `We reviewed your request about ${n}. Our checks found no discrepancy `
          + 'with what the author declared, so the purchase stands: the artifact remains yours and you '
          + 'can keep using it.',
      };
    case 'ritirato':
      return {
        oggetto: 'Refund request withdrawn',
        titolo: 'You withdrew your refund request',
        corpo: (n: string) => `Your request about ${n} was closed at your request. No refund was issued `
          + 'and the purchase stands. If the problem comes back, you can open a new request.',
      };
    default:
      return {
        oggetto: 'Refund request closed',
        titolo: 'Your refund request was closed',
        corpo: (n: string) => `Your request about ${n} was closed without a refund.`,
      };
  }
}

function motivoHtml(motivo: string): string {
  // il motivo si riporta testualmente: riassumerlo cambierebbe cio' che e'
  // stato deciso, e questa email e' il documento che resta
  return `<p style="margin:0 0 6px;font-size:12px;color:${GRIGIO}">Reason</p>`
    + `<p style="margin:0 0 14px;padding:10px 12px;background:#f6f7f9;border-radius:6px;font-size:14px">`
    + `${esc(motivo)}</p>`;
}

export async function inviaEsitoRimborso(d: DatiEsitoRimborso): Promise<boolean> {
  const nome = d.artefatto || 'the artifact';
  const t = testiEsito(d.esito);
  const cifra = (d.esito === 'rimborsato' && d.importoCents)
    ? importo(d.importoCents, d.valuta || 'EUR') : null;
  const dove = 'The conversation stays available in the app, in Community › Messages.';

  const html = `<div style="${STILE}">
  <h2 style="margin:0 0 16px;font-size:20px">${t.titolo}</h2>
  <p style="margin:0 0 14px;font-size:14px">${t.corpo(`<b>${esc(nome)}</b>`)}</p>
  ${cifra ? `<p style="margin:0 0 14px;font-size:20px"><b>${esc(cifra)}</b></p>` : ''}
  ${d.motivo ? motivoHtml(d.motivo) : ''}
  <p style="margin:14px 0 0;font-size:13px;color:${GRIGIO}">${dove} ${CHIEDI}</p>
  <p style="margin:18px 0 0;font-size:11px;color:#9aa1ab">Request reference: ${esc(d.claimId)}</p>
</div>`;

  const testo = [
    t.titolo,
    '',
    t.corpo(`"${nome}"`),
    ...(cifra ? [`Amount: ${cifra}`] : []),
    ...(d.motivo ? [`Reason: ${d.motivo}`] : []),
    '',
    `${dove} ${CHIEDI}`,
    `Request reference: ${d.claimId}`,
  ].join('\n');

  return inviaEmail(d.email, `${t.oggetto} — ${nome}`, testo, html);
}
