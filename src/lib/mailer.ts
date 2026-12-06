import nodemailer from 'nodemailer';

/**
 * Posta del sito: solo la spedizione. I testi delle email stanno in
 * lib/email/ (acquisti e rimborsi, invito alla beta), in inglese.
 *
 * Le credenziali sono le stesse gia' usate da /api/dashboard/email
 * (SMTP_USER, SMTP_PASS, SMTP_HOST, SMTP_PORT, EMAIL_FROM): qui pero' si
 * spedisce direttamente, senza passare per una chiamata HTTP al proprio sito.
 * Il webhook di Stripe deve rispondere in fretta e non puo' permettersi un
 * viaggio in piu' verso se stesso.
 */

const REGISTER_SMTP_HOST = 'authsmtp.securemail.pro';
const REGISTER_SMTP_PORT = 465;

export function postaConfigurata(): boolean {
  return !!(process.env.SMTP_USER && process.env.SMTP_PASS);
}

function trasporto() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) throw new Error('SMTP_USER / SMTP_PASS not configured');

  const host = process.env.SMTP_HOST || REGISTER_SMTP_HOST;
  const port = Number(process.env.SMTP_PORT)
    || (host === REGISTER_SMTP_HOST ? REGISTER_SMTP_PORT : 587);

  return nodemailer.createTransport({
    host, port,
    secure: port === 465,          // 465 = SSL implicito, 587 = STARTTLS
    auth: { user, pass },
  });
}

/**
 * Spedisce. Non solleva mai: un guasto della posta non deve far fallire il
 * webhook, altrimenti Stripe ritenta e si rischia di rielaborare un pagamento
 * gia' registrato. L'acquisto resta valido; la ricevuta e' un di piu'.
 */
export async function inviaEmail(
  a: string, oggetto: string, testo: string, html?: string,
): Promise<boolean> {
  if (!a || !postaConfigurata()) return false;
  try {
    const t = trasporto();
    await t.sendMail({
      from: process.env.EMAIL_FROM || `Lyra <${process.env.SMTP_USER}>`,
      to: a,
      subject: oggetto,
      text: testo,
      html,
    });
    return true;
  } catch (e) {
    console.error('[mail] sending failed:', e);
    return false;
  }
}

/**
 * Un trasporto da RIUSARE per più messaggi di fila (gli inviti della beta):
 * una connessione SMTP aperta una volta, invece di una stretta di mano TLS
 * per ogni destinatario. Chi lo crea lo chiude con `close()`.
 */
export function trasportoCondiviso() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) throw new Error('SMTP_USER / SMTP_PASS not configured');
  const host = process.env.SMTP_HOST || REGISTER_SMTP_HOST;
  const port = Number(process.env.SMTP_PORT)
    || (host === REGISTER_SMTP_HOST ? REGISTER_SMTP_PORT : 587);
  return nodemailer.createTransport({
    host, port,
    secure: port === 465,
    auth: { user, pass },
    pool: true,
    maxConnections: 1,       // un server di posta piccolo non ama le raffiche
    maxMessages: 100,
  });
}

/**
 * Come `inviaEmail`, ma dice PERCHÉ un messaggio non è partito.
 *
 * Gli inviti della beta si spediscono dal pannello di amministrazione, e lì
 * «non inviato» senza un motivo non porta a nessuna azione: il motivo vero —
 * casella inesistente, credenziali SMTP sbagliate, limite del provider — è
 * quello che dice cosa fare.
 */
export async function inviaEmailEsito(
  a: string, oggetto: string, testo: string, html?: string,
  trasporto?: ReturnType<typeof trasportoCondiviso>,
): Promise<{ ok: boolean; errore?: string }> {
  if (!a) return { ok: false, errore: 'no recipient' };
  if (!postaConfigurata()) {
    return { ok: false, errore: 'mail is not configured on the site (SMTP_USER / SMTP_PASS)' };
  }
  try {
    const t = trasporto || trasportoCondiviso();
    await t.sendMail({
      from: process.env.EMAIL_FROM || `Lyra <${process.env.SMTP_USER}>`,
      to: a,
      subject: oggetto,
      text: testo,
      html,
    });
    if (!trasporto) t.close();
    return { ok: true };
  } catch (e: any) {
    const testoErrore = String(e?.response || e?.message || e).replace(/\s+/g, ' ').trim();
    console.error('[mail] sending failed:', testoErrore);
    return { ok: false, errore: testoErrore.slice(0, 300) };
  }
}
