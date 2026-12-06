/**
 * Un server di posta finto per le prove del sito: parla SMTP quanto basta a
 * nodemailer e tiene ogni messaggio ricevuto, decodificato.
 *
 *   const posta = await avviaPostaFinta();
 *   env.SMTP_HOST = '127.0.0.1'; env.SMTP_PORT = String(posta.porta);
 *   ...
 *   posta.messaggi            // [{ a: [destinatari], oggetto, testo, raw }]
 *   posta.ultimaPer('x@y.it') // l'ultimo messaggio per quell'indirizzo
 *   posta.chiudi();
 *
 * Un destinatario che contiene «+rifiuta» viene respinto con un 550, come
 * farebbe un server vero con una casella che non esiste.
 */
import net from 'node:net';

/** Il corpo leggibile di un messaggio MIME: le parti, decodificate. */
function decodificaMime(raw) {
  const parti = raw.split(/\r?\n--[^\r\n]+\r?\n/);
  const out = [];
  for (const p of parti) {
    const i = p.search(/\r?\n\r?\n/);
    if (i < 0) { out.push(p); continue; }
    const testa = p.slice(0, i).toLowerCase();
    let corpo = p.slice(i).replace(/^\r?\n\r?\n/, '');
    if (testa.includes('content-transfer-encoding: base64')) {
      corpo = Buffer.from(corpo.replace(/\s+/g, ''), 'base64').toString('utf8');
    } else if (testa.includes('content-transfer-encoding: quoted-printable')) {
      const b = Buffer.from(corpo.replace(/=\r?\n/g, '')
        .replace(/=([0-9A-F]{2})/gi, (_m, h) => String.fromCharCode(parseInt(h, 16))), 'latin1');
      corpo = b.toString('utf8');
    }
    out.push(corpo);
  }
  return out.join('\n');
}

/** I byte di una parola codificata (RFC 2047), base64 o «Q». */
function byteDi(k, t) {
  if (k.toLowerCase() === 'b') return Buffer.from(t, 'base64');
  return Buffer.from(t.replace(/_/g, ' ').replace(/=([0-9A-F]{2})/gi,
    (_m, h) => String.fromCharCode(parseInt(h, 16))), 'latin1');
}

/** L'oggetto, anche quando e' codificato (RFC 2047). Le parole codificate
 *  vicine si uniscono: lo spazio fra loro non conta, e un carattere puo'
 *  essere diviso fra due di esse, quindi si decodificano i byte insieme. */
function oggettoDi(raw) {
  const m = raw.match(/^Subject: (.*(?:\r?\n[ \t].*)*)/mi);
  if (!m) return '';
  const riga = m[1].replace(/\r?\n[ \t]/g, ' ');
  const parola = /=\?utf-8\?([bq])\?([^?]*)\?=/gi;
  let fuori = '';
  let byte = [];
  let ultimo = 0;
  for (let x = parola.exec(riga); x; x = parola.exec(riga)) {
    const fra = riga.slice(ultimo, x.index);
    if (byte.length && /^\s*$/.test(fra)) {
      byte.push(byteDi(x[1], x[2]));
    } else {
      fuori += Buffer.concat(byte).toString('utf8') + fra;
      byte = [byteDi(x[1], x[2])];
    }
    ultimo = parola.lastIndex;
  }
  return fuori + Buffer.concat(byte).toString('utf8') + riga.slice(ultimo);
}

export function avviaPostaFinta() {
  const messaggi = [];
  return new Promise((pronto) => {
    const srv = net.createServer((sock) => {
      sock.write('220 prova ESMTP\r\n');
      let buf = '';
      let dati = false;
      let msg = null;
      let login = 0;
      sock.on('data', (chunk) => {
        buf += chunk.toString('utf8');
        for (;;) {
          if (dati) {
            const i = buf.indexOf('\r\n.\r\n');
            if (i < 0) return;
            msg.raw = buf.slice(0, i);
            buf = buf.slice(i + 5);
            dati = false;
            msg.testo = decodificaMime(msg.raw);
            msg.oggetto = oggettoDi(msg.raw);
            messaggi.push(msg);
            sock.write('250 2.0.0 queued\r\n');
            continue;
          }
          const i = buf.indexOf('\r\n');
          if (i < 0) return;
          const riga = buf.slice(0, i);
          buf = buf.slice(i + 2);
          const cmd = riga.slice(0, 4).toUpperCase();
          if (login) { login = login === 1 ? 2 : 0; sock.write(login ? '334 UGFzc3dvcmQ6\r\n' : '235 2.7.0 ok\r\n'); continue; }
          if (cmd === 'EHLO') sock.write('250-prova\r\n250-AUTH PLAIN LOGIN\r\n250-8BITMIME\r\n250 SMTPUTF8\r\n');
          else if (cmd === 'HELO') sock.write('250 prova\r\n');
          else if (cmd === 'AUTH') {
            if (/^AUTH LOGIN/i.test(riga)) { login = 1; sock.write('334 VXNlcm5hbWU6\r\n'); }
            else sock.write('235 2.7.0 ok\r\n');
          } else if (cmd === 'MAIL') { msg = { a: [] }; sock.write('250 ok\r\n'); }
          else if (cmd === 'RCPT') {
            const a = (riga.match(/<([^>]*)>/) || [])[1] || '';
            if (a.includes('+rifiuta')) sock.write('550 5.1.1 <' + a + '>: no such user\r\n');
            else { msg.a.push(a.toLowerCase()); sock.write('250 ok\r\n'); }
          } else if (cmd === 'DATA') {
            if (!msg || !msg.a.length) sock.write('554 5.5.1 no valid recipients\r\n');
            else { dati = true; sock.write('354 go ahead\r\n'); }
          } else if (cmd === 'QUIT') { sock.write('221 bye\r\n'); sock.end(); }
          else sock.write('250 ok\r\n');
        }
      });
      sock.on('error', () => {});
    });
    srv.listen(0, '127.0.0.1', () => {
      const perChi = (a) => messaggi.filter((m) => m.a.includes(String(a).toLowerCase()));
      pronto({
        porta: srv.address().port,
        messaggi,
        perChi,
        ultimaPer: (a) => perChi(a).slice(-1)[0],
        chiudi: () => srv.close(),
      });
    });
  });
}
