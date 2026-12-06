/**
 * Uno Stripe finto per le prove del sito. Le chiamate del sito a
 * https://api.stripe.com arrivano qui grazie a un modulo caricato con
 * NODE_OPTIONS nel processo di `next start`: il codice del sito resta quello
 * vero.
 *
 * Di suo risponde a ogni chiamata come a un rimborso riuscito e la tiene da
 * parte. Chi ha bisogno di altro passa `rispondi`, che vede ogni chiamata e
 * può dare la sua risposta (anche in ritardo, o con un errore); se non
 * risponde nulla vale la risposta di sempre.
 *
 *   const stripe = await avviaStripeFinto();            // o avviaStripeFinto(rispondi)
 *   const env = { ...process.env, ...stripe.env };       // per `next start`
 *   ...
 *   stripe.chiamate            // [{ metodo, percorso, corpo }]: corpo e' il modulo inviato
 *   stripe.chiudi();
 *
 *   rispondi({ metodo, percorso, corpo }) →
 *       undefined                              la risposta di sempre
 *     | { json, stato = 200, ritardoMs = 0 }   questa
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

export function avviaStripeFinto(rispondi) {
  const chiamate = [];
  const srv = http.createServer((req, res) => {
    let corpo = '';
    req.on('data', (d) => { corpo += d; });
    req.on('end', () => {
      const chiamata = { metodo: req.method, percorso: req.url,
                         corpo: Object.fromEntries(new URLSearchParams(corpo)) };
      chiamate.push(chiamata);
      const r = rispondi ? rispondi(chiamata) : undefined;
      const manda = () => {
        if (res.destroyed) return;
        res.writeHead(r?.stato || 200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(r ? r.json : { id: 're_finto_' + chiamate.length, status: 'succeeded' }));
      };
      if (r?.ritardoMs) setTimeout(manda, r.ritardoMs); else manda();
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
        chiudi: () => {
          srv.closeAllConnections?.();
          srv.close();
          fs.rmSync(devia, { force: true });
        },
      });
    });
  });
}
