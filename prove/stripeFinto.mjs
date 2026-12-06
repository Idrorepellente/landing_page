/**
 * Uno Stripe finto per le prove del sito: risponde a ogni chiamata come a un
 * rimborso riuscito e la tiene da parte. Le chiamate del sito a
 * https://api.stripe.com arrivano qui grazie a un modulo caricato con
 * NODE_OPTIONS nel processo di `next start`: il codice del sito resta quello
 * vero.
 *
 *   const stripe = await avviaStripeFinto();
 *   const env = { ...process.env, ...stripe.env };   // per `next start`
 *   ...
 *   stripe.chiamate            // [{ percorso, corpo }]: corpo e' il modulo inviato
 *   stripe.chiudi();
 */
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const DEVIA = `const vera = globalThis.fetch;
globalThis.fetch = function (url, opzioni) {
  const s = typeof url === 'string' ? url : (url && url.url) || String(url);
  if (s.startsWith('https://api.stripe.com/')) {
    return vera(s.replace('https://api.stripe.com', process.env.PROVA_STRIPE_FINTO), opzioni);
  }
  return vera(url, opzioni);
};
`;

export function avviaStripeFinto() {
  const chiamate = [];
  const srv = http.createServer((req, res) => {
    let corpo = '';
    req.on('data', (d) => { corpo += d; });
    req.on('end', () => {
      chiamate.push({ percorso: req.url, corpo: Object.fromEntries(new URLSearchParams(corpo)) });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ id: 're_finto_' + chiamate.length, status: 'succeeded' }));
    });
  });
  const devia = path.join(os.tmpdir(), `prova-stripe-finto-${process.pid}-${Date.now()}.cjs`);
  fs.writeFileSync(devia, DEVIA);
  return new Promise((pronto) => {
    srv.listen(0, '127.0.0.1', () => {
      const porta = srv.address().port;
      pronto({
        porta,
        chiamate,
        env: { STRIPE_SECRET_KEY: 'sk_test_finto', NODE_OPTIONS: `--require ${devia}`,
               PROVA_STRIPE_FINTO: `http://127.0.0.1:${porta}` },
        chiudi: () => { srv.close(); fs.rmSync(devia, { force: true }); },
      });
    });
  });
}
