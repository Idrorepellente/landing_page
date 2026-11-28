/**
 * src/lib/verificaCodice.ts — il codice che entra nel marketplace, controllato
 * dal sito.
 *
 * L'app controlla il codice di un artefatto prima di pubblicarlo
 * (core/analisi_codice: niente file, rete, programmi, eval, ne' l'interno di
 * Python). Ma l'app gira sulla macchina di chi pubblica: quel controllo si
 * puo' togliere, e una richiesta al sito si costruisce a mano. Qui il sito
 * rifa' LA STESSA analisi — lo stesso pacchetto Python, copiato con
 * scripts/copia-analisi.mjs — con Pyodide, prima che il codice entri nel
 * database.
 *
 * Il sito non ha numpy, pandas ne' il codice di Lyra: l'analisi li giudica
 * dalla mappa dei moduli (mappa_moduli.json), scritta dall'app con le
 * librerie vere. E' la stessa mappa che l'app consulta insieme agli oggetti
 * vivi, quindi cio' che il sito accetta l'app lo accetta.
 *
 * Se l'analisi non si puo' eseguire (Pyodide che non parte) la pubblicazione
 * si rifiuta: meglio un «riprova» che un controllo saltato.
 */
import path from 'node:path';
import { FILE_ANALISI, IMPRONTA_ANALISI } from './analisiCodice.generated';

export type FileArtefatto = { name: string; code: string };
export type Problema = { file: string; riga: number; regola: string; testo: string };
export type EsitoVerifica = { ok: boolean; problemi: Problema[]; riassunto: string };

const RADICE = '/lyra';
let pronto: Promise<any> | null = null;

function cartelle(py: any, file: string) {
  const parti = file.split('/').slice(0, -1);
  let corrente = '';
  for (const p of parti) {
    corrente += '/' + p;
    try { py.FS.mkdir(corrente); } catch { /* c'e' gia' */ }
  }
}

async function interprete(): Promise<any> {
  if (!pronto) {
    pronto = (async () => {
      const { loadPyodide } = await import('pyodide');
      const indexURL = path.join(process.cwd(), 'node_modules', 'pyodide') + path.sep;
      const py = await loadPyodide({ indexURL });
      for (const [rel, testo] of Object.entries(FILE_ANALISI)) {
        const dove = `${RADICE}/${rel}`;
        cartelle(py, dove);
        py.FS.writeFile(dove, testo);
      }
      py.runPython(`import sys\nsys.path.insert(0, ${JSON.stringify(RADICE)})\nimport core.analisi_codice`);
      return py;
    })().catch((e) => { pronto = null; throw e; });
  }
  return pronto;
}

const PROGRAMMA = `
import json as _json
from core.analisi_codice import analizza as _analizza
_dati = _json.loads(_lyra_ingresso)
_rap = _analizza(_dati["files"], _dati["kind"], _dati["nome"])
_json.dumps({"ok": _rap.ok,
             "problemi": [{"file": p.file, "riga": p.riga, "regola": p.regola, "testo": p.testo}
                          for p in _rap.problemi],
             "riassunto": "" if _rap.ok else _rap.riassunto()})
`;

/** L'analisi dei file di un artefatto (``kind``: STRATEGY, OVERLAY, ...;
 *  ``nome``: il suo nome, per gli import della sua cartella). */
export async function verificaCodice(files: FileArtefatto[], kind: string,
                                     nome: string): Promise<EsitoVerifica> {
  const py = await interprete();
  // set e runPython senza await in mezzo: nessuna altra richiesta li separa
  py.globals.set('_lyra_ingresso', JSON.stringify({
    files: files.map((f) => ({ name: String(f?.name || ''), code: String(f?.code ?? '') })),
    kind: String(kind || '').toUpperCase(),
    nome: String(nome || ''),
  }));
  try {
    return JSON.parse(String(py.runPython(PROGRAMMA)));
  } finally {
    py.globals.delete('_lyra_ingresso');
  }
}

/** I file di un artefatto come arrivano dall'app: l'elenco ``files`` (JSON o
 *  gia' oggetti) o, se manca, il codice principale da solo. */
export function fileDaPubblicazione(kind: string, nome: string, code: unknown,
                                    files: unknown): FileArtefatto[] {
  let elenco: any = files;
  if (typeof elenco === 'string') {
    try { elenco = JSON.parse(elenco); } catch { elenco = []; }
  }
  const fuori: FileArtefatto[] = Array.isArray(elenco)
    ? elenco.filter((f: any) => f && typeof f === 'object')
        .map((f: any) => ({ name: String(f.name || ''), code: String(f.code ?? '') }))
    : [];
  const principale = typeof code === 'string' ? code : '';
  if (!fuori.length && principale.trim()) {
    const k = String(kind || '').toUpperCase();
    fuori.push({ name: k === 'STRATEGY' ? 'strategy.py' : `${nome || 'artifact'}.py`,
                 code: principale });
  }
  return fuori;
}

/**
 * I valori che una INSERT su "Artifact" mette nelle colonne: le colonne
 * dell'elenco, ciascuna col suo %s (le costanti come NOW() non contano).
 * Serve a leggere tipo, nome e codice dell'artefatto qualunque sia l'ordine
 * dei parametri della query.
 */
export function colonneArtefatto(sql: string, params: any[]): Record<string, any> | null {
  const m = /INSERT\s+INTO\s+"Artifact"\s*\(([^)]*)\)\s*VALUES\s*\(([\s\S]*)\)\s*$/i.exec(sql.trim());
  if (!m) return null;
  const colonne = m[1].split(',').map((c) => c.trim().replace(/"/g, ''));
  const valori: string[] = [];
  let profondita = 0, pezzo = '';
  for (const ch of m[2]) {
    if (ch === '(') profondita++;
    if (ch === ')') profondita--;
    if (ch === ',' && profondita === 0) { valori.push(pezzo.trim()); pezzo = ''; continue; }
    pezzo += ch;
  }
  valori.push(pezzo.trim());
  if (valori.length !== colonne.length) return null;
  const fuori: Record<string, any> = {};
  let i = 0;
  colonne.forEach((c, k) => {
    if (valori[k].includes('%s')) fuori[c] = params[i++];
  });
  return fuori;
}

/** Il messaggio per l'app quando il codice non passa. */
export function rifiuto(esito: EsitoVerifica) {
  return {
    error: 'The code does things artifact code may not do (files, network, programs, '
      + 'eval/exec or the inside of Python): it cannot go on the marketplace. Fix these '
      + 'lines first:\n' + esito.riassunto,
    problems: esito.problemi.slice(0, 50),
    code: 'codice_non_ammesso',
  };
}

export const IMPRONTA = IMPRONTA_ANALISI;
