#!/usr/bin/env node
/**
 * scripts/copia-analisi.mjs — l'analisi del codice degli artefatti dell'app,
 * portata nel sito.
 *
 * Il codice che va nel marketplace si controlla anche QUI, prima di entrare
 * nel database (src/lib/verificaCodice.ts): l'app gira sulla macchina di chi
 * pubblica, e il suo controllo si puo' togliere. Il sito usa lo stesso
 * programma dell'app — il pacchetto Python core/analisi_codice e la mappa dei
 * moduli che lo accompagna — eseguito con Pyodide. Questo script lo copia in
 * src/lib/analisiCodice.generated.ts, testo per testo, con l'impronta.
 *
 *   node scripts/copia-analisi.mjs <cartella dell'app>             scrive il file
 *   node scripts/copia-analisi.mjs <cartella dell'app> --controlla esce con 1 se e' vecchio
 *
 * Va rifatto quando cambiano le regole o la mappa dell'app (lo dice la
 * prova prove/prova-verifica-codice.mjs, che confronta le impronte).
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const QUI = path.dirname(fileURLToPath(import.meta.url));
const USCITA = path.join(QUI, '..', 'src', 'lib', 'analisiCodice.generated.ts');

export function leggiPacchetto(app) {
  const cartella = path.join(app, 'core', 'analisi_codice');
  if (!existsSync(path.join(cartella, '__init__.py'))) {
    throw new Error(`${cartella} non e' il pacchetto dell'analisi (manca __init__.py)`);
  }
  const file = { 'core/__init__.py': '' };
  for (const nome of readdirSync(cartella).sort()) {
    if (nome.endsWith('.py') || nome === 'mappa_moduli.json') {
      file[`core/analisi_codice/${nome}`] = readFileSync(path.join(cartella, nome), 'utf8');
    }
  }
  if (!file['core/analisi_codice/mappa_moduli.json']) {
    throw new Error('manca mappa_moduli.json: rigeneralo nell\'app (scripts/genera_mappa_moduli.py)');
  }
  return file;
}

export function impronta(file) {
  const h = createHash('sha256');
  for (const k of Object.keys(file).sort()) {
    h.update(k);
    h.update('\0');
    h.update(file[k]);
    h.update('\0');
  }
  return h.digest('hex');
}

export function sorgente(file) {
  return '// GENERATO da scripts/copia-analisi.mjs: non modificare a mano.\n'
    + '// L\'analisi del codice degli artefatti dell\'app (core/analisi_codice), eseguita\n'
    + '// dal sito con Pyodide prima che il codice entri nel marketplace.\n'
    + `export const IMPRONTA_ANALISI = ${JSON.stringify(impronta(file))};\n`
    + 'export const FILE_ANALISI: Record<string, string> = '
    + JSON.stringify(file, null, 1) + ';\n';
}

function main() {
  const args = process.argv.slice(2);
  const app = args.find((a) => !a.startsWith('--'));
  if (!app) {
    console.error('uso: node scripts/copia-analisi.mjs <cartella dell\'app> [--controlla]');
    process.exit(2);
  }
  const nuovo = sorgente(leggiPacchetto(path.resolve(app)));
  if (args.includes('--controlla')) {
    const vecchio = existsSync(USCITA) ? readFileSync(USCITA, 'utf8') : '';
    if (vecchio !== nuovo) {
      console.error('src/lib/analisiCodice.generated.ts e\' vecchio: node scripts/copia-analisi.mjs <app>');
      process.exit(1);
    }
    console.log('src/lib/analisiCodice.generated.ts e\' aggiornato');
    return;
  }
  writeFileSync(USCITA, nuovo, 'utf8');
  console.log(`src/lib/analisiCodice.generated.ts: ${Object.keys(leggiPacchetto(path.resolve(app))).length} file`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
