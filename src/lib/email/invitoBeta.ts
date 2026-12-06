/**
 * L'invito alla beta (lib/betaAccount.ts lo spedisce), in inglese: l'app e'
 * in inglese, e chi viene aggiunto dal pannello puo' non parlare italiano.
 *
 * Con la password, chi e' stato creato dal sistema entra la prima volta con
 * quella e poi ne sceglie una sua; senza, chi aveva gia' un account entra con
 * la propria. L'anteprima per chi amministra porta «[Preview]» nell'oggetto.
 */
import { esc } from '@/lib/email/formati';

export function emailInvito(d: { email: string; password: string | null; link: string;
                                 anteprima?: boolean }): { oggetto: string; testo: string; html: string } {
  const pw = d.password;
  const oggetto = (d.anteprima ? '[Preview] ' : '') + 'Your access to the Lyra beta';
  const accesso = pw
    ? 'Open it and press “Sign in” with the email and password below. On your first '
      + 'sign-in the app asks you to choose your own password: this one only works the first time.'
    : 'Open it and press “Sign in” with this address and the password you already use. '
      + 'Forgot it? Choose “Forgotten your password?” in the app.';
  const perche = 'You received this email because your address was added to the Lyra beta. If this '
    + 'was not you, ignore it: the account will not be used.';

  const testo = [
    'The Lyra beta is open, and you are in.',
    '',
    `1. Download the app: ${d.link}`,
    `2. ${accesso}`,
    '',
    `   Email:    ${d.email}`,
    ...(pw ? [`   Password: ${pw}`] : []),
    '',
    'Questions, or something not working? Reply to this email.',
    '',
    perche,
  ].join('\n');

  const riga = (k: string, v: string, mono = false) =>
    `<tr><td style="padding:7px 14px 7px 0;color:#6b7280;font-size:13px;white-space:nowrap">${k}</td>`
    + `<td style="padding:7px 0;font-size:15px;${mono
      ? 'font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.04em;font-weight:600'
      : 'font-weight:600'}">${esc(v)}</td></tr>`;

  const html = `
<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;padding:8px 4px;color:#18181b;line-height:1.55">
  <p style="margin:0 0 6px;font-size:12px;color:#6b7280">Lyra beta</p>
  <h2 style="margin:0 0 18px;font-size:21px;line-height:1.3">The Lyra beta is open, and you are in.</h2>
  <p style="margin:0 0 10px;font-size:15px"><b>1.</b> Download the app.</p>
  <p style="margin:0 0 18px"><a href="${esc(d.link)}" style="display:inline-block;padding:11px 20px;background:#1800ac;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">Download Lyra</a></p>
  <p style="margin:0 0 10px;font-size:15px"><b>2.</b> ${esc(accesso)}</p>
  <table style="border-collapse:collapse;margin:4px 0 18px;padding:12px 16px;background:#f5f6f8;border-radius:8px;display:block">
    ${riga('Email', d.email)}
    ${pw ? riga('Password', pw, true) : ''}
  </table>
  <p style="margin:0 0 18px;font-size:13px;color:#6b7280">If the button does not open, copy this address into your browser:<br><span style="word-break:break-all">${esc(d.link)}</span></p>
  <p style="margin:0 0 22px;font-size:14px">Questions, or something not working? Reply to this email.</p>
  <p style="margin:22px 0 0;font-size:11px;color:#9aa1ab">${perche}</p>
</div>`;
  return { oggetto, testo, html };
}
