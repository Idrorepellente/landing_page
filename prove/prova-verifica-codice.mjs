/**
 * prove/prova-verifica-codice.mjs — il sito controlla il codice che entra nel
 * marketplace (src/lib/verificaCodice.ts), con la stessa analisi dell'app.
 *
 *     node prove/prova-verifica-codice.mjs [cartella dell'app]
 *
 * Con la cartella dell'app (o APP=...) controlla anche che la copia
 * dell'analisi (src/lib/analisiCodice.generated.ts) sia quella dell'app.
 * Il modulo TypeScript si compila con il tsc del progetto in una cartella
 * temporanea, come in prova-documenti.mjs.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-prova-verifica-'));
const require = createRequire(import.meta.url);
process.chdir(RADICE);

let ok = 0;
const fallite = [];
function verifica(cond, testo, dettaglio = '') {
  if (cond) { ok++; console.log('  OK   ' + testo); }
  else { fallite.push(testo); console.log('  FAIL ' + testo + (dettaglio ? '  ' + String(dettaglio).slice(0, 300) : '')); }
}

// ---------------------------------------------------------------- compilazione
const conf = {
  compilerOptions: {
    target: 'ES2020', module: 'commonjs', moduleResolution: 'node', strict: false,
    esModuleInterop: true, skipLibCheck: true, outDir: OUT, rootDir: path.join(RADICE, 'src'),
    resolveJsonModule: true, types: ['node'], typeRoots: [path.join(RADICE, 'node_modules', '@types')],
  },
  files: [path.join(RADICE, 'src', 'lib', 'verificaCodice.ts')],
};
const confFile = path.join(OUT, 'tsconfig.json');
fs.writeFileSync(confFile, JSON.stringify(conf));
execFileSync(process.execPath, [path.join(RADICE, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', confFile],
             { stdio: 'inherit' });
// il modulo compilato sta fuori dal progetto: pyodide si cerca nel progetto
process.env.NODE_PATH = path.join(RADICE, 'node_modules');
Module._initPaths();
const vc = require(path.join(OUT, 'lib', 'verificaCodice.js'));

const APP = process.argv[2] || process.env.APP || '';
console.log('\nA. La copia dell\'analisi');
if (APP && fs.existsSync(path.join(APP, 'core', 'analisi_codice'))) {
  let aggiornata = true;
  try {
    execFileSync(process.execPath, [path.join(RADICE, 'scripts', 'copia-analisi.mjs'), APP, '--controlla'],
                 { stdio: 'pipe' });
  } catch { aggiornata = false; }
  verifica(aggiornata, 'src/lib/analisiCodice.generated.ts e\' l\'analisi dell\'app di oggi');
} else {
  console.log('  (cartella dell\'app non data: la copia non si confronta)');
}
verifica(/^[0-9a-f]{64}$/.test(vc.IMPRONTA), 'la copia porta la sua impronta');

console.log('\nB. Il codice che passa');
const STRATEGIA = `import numpy as np
import pandas as pd
from core.types import Signal, Side, StrategyStyle
from data.universe import AssetClass
from strategies.descriptor import StrategyDescriptor, StrategyCategory, StrategyTimeframe
from .regole import soglia


class Mia:
    @property
    def style(self):
        return StrategyStyle.TREND

    @property
    def allowed_asset_classes(self):
        return {AssetClass.EQUITY_STOCK}

    def reset(self):
        pass

    def generate_signals(self, t_decision, t_execution, indicators_by_symbol, portfolio):
        fuori = []
        for sym, ind in indicators_by_symbol.items():
            c = ind.close.loc[:t_decision]
            if len(c) > 20 and c.iloc[-1] > c.rolling(20).mean().iloc[-1] * soglia():
                fuori.append(Signal(symbol=sym, side=Side.LONG, timestamp=t_execution, strength=1.0,
                                    style=self.style))
        return fuori


DESCRIPTOR = StrategyDescriptor(name="mia", description="x", category=StrategyCategory.D1_LONG_ONLY,
                                timeframe=StrategyTimeframe.D1, factory=lambda p: Mia(), default_params={})
`;
const REGOLE = 'import math\n\ndef soglia():\n    return 1.0 + math.log(1.01)\n';
let e = await vc.verificaCodice([{ name: 'strategy.py', code: STRATEGIA }, { name: 'regole.py', code: REGOLE }],
                                'STRATEGY', 'mia');
verifica(e.ok, 'una strategia con numpy, pandas, l\'SDK e un file della sua cartella', JSON.stringify(e.problemi));
// i modelli locali (core.local_llm) e le righe di una categoria con i loro
// orari (core.node_data.custom_rows): nell'SDK, sul sito come nell'app
const LLM = `import json
from core.local_llm import ask, models
from core.node_data import custom_rows


def parere(titolo):
    if "llama3.1:8b" not in models():
        return None
    r = ask(f"Headline: {titolo}", model="llama3.1:8b", system="JSON", json_format=True)
    return None if r is None else json.loads(r)


def dxy():
    return custom_rows("live_test_dollar", "close", "DXY")
`;
e = await vc.verificaCodice([{ name: 'strategy.py', code: LLM }], 'STRATEGY', 'mia_llm');
verifica(e.ok, 'una strategia che interroga un modello locale e legge righe orarie: ammessa',
         JSON.stringify(e.problemi));
for (const [codice, cosa] of [['from core.local_llm import indirizzo\n', 'l\'indirizzo di Ollama'],
                              ['import core.local_llm as L\nL.urllib\n', 'la rete del servizio']]) {
  e = await vc.verificaCodice([{ name: 'strategy.py', code: codice }], 'STRATEGY', 'mia_llm');
  verifica(!e.ok, `ma non cio' che sta intorno: ${cosa}`, JSON.stringify(e.problemi));
}
const BLOCCHI = `import numpy as np
import pandas as pd

from core.blueprint import BlueprintStrategy
from core.node_data import data_series
from strategies.descriptor import StrategyCategory, StrategyDescriptor, StrategyTimeframe

TIMEFRAME = 'H1'
MARKETS = ('fx_spot',)
DATA = (('earnings', 'sue', ''),)
EXITS = ''


def graph(df):
    _n0 = df['close'].astype(float)
    _n1 = data_series('earnings', 'sue', df)
    _n2 = _n0.ewm(span=10, adjust=False).mean()
    _n3 = (_n0 > _n2)
    signals = pd.Series(0, index=df.index)
    signals[_n3.fillna(False).astype(bool)] = 1
    signals[(~_n3).fillna(False).astype(bool)] = -1
    return signals, None, None


DESCRIPTOR = StrategyDescriptor(
    name='blocchi', description='x', category=StrategyCategory.INTRADAY_TREND,
    timeframe=StrategyTimeframe.H1,
    factory=lambda params: BlueprintStrategy(graph, MARKETS, TIMEFRAME, DATA, EXITS, params),
    default_params={}, tags=['blueprint'], maintenance={}, exit_policy_type='signal_only',
)
`;
e = await vc.verificaCodice([{ name: 'strategy.py', code: BLOCCHI }], 'STRATEGY', 'blocchi');
verifica(e.ok, 'una strategia a blocchi compilata', JSON.stringify(e.problemi));
// un file di una categoria condivisa si nomina con file="...": un nome della
// categoria, non un percorso (regole versione 6). Il resto di file= e' vietato
const CONDIVISA = `import core.node_data as nd
from core.node_data import custom_rows, custom_series, data_series


def vix(df):
    return custom_series("macro", "value", df, file="VIX")


def tassi(df):
    return data_series("rates", "value", df, file="EUR") + nd.data_series("rates", "value", df, file="USD")


def righe():
    return custom_rows("macro", "value", file="DGS10")
`;
e = await vc.verificaCodice([{ name: 'strategy.py', code: CONDIVISA }], 'STRATEGY', 'mia_macro');
verifica(e.ok, 'una strategia che legge un file di una categoria condivisa (file="VIX")', JSON.stringify(e.problemi));
e = await vc.verificaCodice([{ name: 'strategy.py', code: 'import sys\ndef f(x):\n    print(x, file=sys.stderr)\n' }],
                            'STRATEGY', 'mia_macro');
verifica(!e.ok, 'e file= altrove resta vietato', JSON.stringify(e.problemi));
// un indicatore che legge le categorie e disegna a un posto fisso, da solo e
// insieme alla strategia che lo usa
const INDICATORE = `# gamma_by_strike
vix = data_series("macro/VIX", refresh="1h")
chain = data_rows("options", latest=True, refresh=param("every", "5m"))
spot = close.iloc[-1]

if len(chain):
    size = chain["gamma"] * chain["open_interest"] * 100 * spot ** 2 * 0.01
    gex = size.where(chain["type"] == "C", -size).groupby(chain["strike"]).sum()
    profile(gex, title="GEX by strike", side="right", width=0.3, color="#26a69a", negative="#ef5350")
    table({"Call wall": gex.idxmax(), "Net GEX": gex.sum()}, title="Gamma")
    bar_chart(gex.index, gex.values, title="GEX")
vp = volume_profile(200, rows=80)
profile(vp, title="Volume", side="left")
plot(vix, "VIX", pane="separate")
export(vix)
`;
e = await vc.verificaCodice([{ name: 'gamma_by_strike.py', code: INDICATORE }], 'INDICATOR', 'gamma_by_strike');
verifica(e.ok, 'un indicatore che legge le categorie e disegna profili, tabelle e istogrammi', JSON.stringify(e.problemi));
e = await vc.verificaCodice([{ name: 'strategy.py', code: 'X = 1\n' },
                             { name: 'indicators/gamma_by_strike.py', code: INDICATORE }], 'STRATEGY', 'mia');
verifica(e.ok, 'lo stesso indicatore dentro la strategia che lo legge', JSON.stringify(e.problemi));
e = await vc.verificaCodice([{ name: 'gamma_by_strike.py', code: INDICATORE + 'open("x")\n' }], 'INDICATOR', 'gamma_by_strike');
verifica(e.ok, '«open» in un indicatore e\' la serie delle aperture, non il file', JSON.stringify(e.problemi));
e = await vc.verificaCodice([{ name: 'gamma_by_strike.py', code: INDICATORE + 'pd.read_csv("x.csv")\n' }], 'INDICATOR', 'gamma_by_strike');
verifica(!e.ok, 'e un file resta fuori portata', JSON.stringify(e.problemi));
e = await vc.verificaCodice([{ name: 'strategy.py', code: STRATEGIA.replace('from .regole import soglia', 'soglia = lambda: 1.0') },
                             { name: 'run_backtest.py', code: 'import os\nos.system("x")\n' }], 'STRATEGY', 'mia');
verifica(e.ok, 'il lanciatore non si analizza: Lyra lo riscrive sempre', JSON.stringify(e.problemi));

console.log('\nC. Il codice che non passa');
const VIE = {
  'open()': 'x = open("/etc/passwd").read()\n',
  'import os': 'import os\nos.listdir(".")\n',
  'subprocess': 'import subprocess\nsubprocess.run(["ls"])\n',
  'rete': 'import urllib.request\nurllib.request.urlopen("http://x")\n',
  '__import__': 'm = __import__("o" + "s")\n',
  'eval': 'eval("1+1")\n',
  'exec': 'exec("x = 1")\n',
  'getattr calcolato': 'import pandas as pd\nf = getattr(pd, "read_" + "csv")\n',
  'pandas I/O': 'import pandas as pd\npd.read_csv("x.csv")\n',
  'numpy npyio': 'import numpy as np\nnp.lib.npyio.load("x")\n',
  'df.eval': 'import pandas as pd\npd.DataFrame().eval("a")\n',
  'introspezione': 'x = (1).__class__.__base__.__subclasses__()\n',
  'pickle': 'import pickle\npickle.loads(b"")\n',
  'ctypes': 'import ctypes\n',
  'un modulo di Lyra fuori dall\'SDK': 'from core.paths import PROJECT_ROOT\n',
  'import di se\' per nome': 'from strategies.mia.regole import soglia\n',
  'case che legge __globals__': 'def f(x):\n    match x:\n        case object(__globals__=g):\n            return g\n',
  'case per posizione su una classe propria': 'from dataclasses import dataclass\n@dataclass\nclass K:\n    a: int\ndef f(x):\n    match x:\n        case K(v):\n            return v\n',
  'abc register': 'import abc\nclass K(abc.ABC):\n    pass\nK.register(int)\n',
  'classe da un dizionario': 'K = type("K", (), {})\n',
  'formato costruito a runtime': 'def f(o, t):\n    return t.format(o)\n',
  'seed globale': 'import numpy as np\nnp.random.seed(1)\n',
  'stringa dunder': 'def f(g):\n    return g["__builtins__"]\n',
  // con un'altra codifica Python leggerebbe dal disco codice diverso da questo
  'codifica utf-7': '# -*- coding: utf-7 -*-\nx = 1 +AGE-\n',
};
for (const [nome, codice] of Object.entries(VIE)) {
  e = await vc.verificaCodice([{ name: 'strategy.py', code: codice }], 'STRATEGY', 'mia');
  verifica(!e.ok && e.problemi.length && e.riassunto.includes('strategy.py:'), `rifiutato: ${nome}`,
           JSON.stringify(e));
}
const PORTA = 'import urllib.request\nFOLDER = "data/x"\ndef fetch(base_path, **k):\n    urllib.request.urlopen("http://x")\n';
e = await vc.verificaCodice([{ name: 'strategy.py', code: 'X = 1\n' }, { name: 'data_port.py', code: PORTA }],
                            'STRATEGY', 'mia');
verifica(!e.ok, 'una porta sui dati non va nel marketplace (va in rete)', JSON.stringify(e.problemi));
const r = vc.rifiuto(e);
verifica(r.code === 'codice_non_ammesso' && r.error.includes('Fix these lines') && r.problems.length,
         'il rifiuto per l\'app: il motivo e le righe');

console.log('\nE. Le fonti delle categorie di dati');
const FONTE = `import pandas as pd
from data.source_api import get, key

DESCRIPTION = "Meteo"
HOSTS = ["api.meteo.example"]
REQUIRES = ["METEO_API_KEY"]
KEY = "index"


def fetch(name, since, until, *, base_path, log):
    r = get("https://api.meteo.example/v1", params={"city": name, "key": key("METEO_API_KEY")})
    df = pd.DataFrame(r.json()["data"])
    df["date"] = pd.to_datetime(df["date"])
    return df.set_index("date")
`;
e = await vc.verificaCodice([{ name: '_source.py', code: FONTE }, { name: 'category.json', code: '{}' }],
                            'DATA_CATEGORY', 'meteo');
verifica(e.ok, 'una categoria di dati con la sua fonte (data.source_api, HOSTS, REQUIRES)',
         JSON.stringify(e.problemi));
e = await vc.verificaCodice([{ name: 'strategy.py', code: 'X = 1\n' },
                             { name: 'data/meteo/_source.py', code: FONTE },
                             { name: 'data/meteo/category.json', code: '{}' }], 'STRATEGY', 'mia');
verifica(e.ok, 'una strategia con la categoria che legge, fonte compresa', JSON.stringify(e.problemi));
// quanto spesso puo' chiederla un indicatore in tempo reale (FASTEST)
e = await vc.verificaCodice([{ name: '_source.py', code: FONTE.replace('KEY = "index"', 'FASTEST = "1m"\nKEY = ["time", "strike"]') },
                             { name: 'category.json', code: '{}' }], 'DATA_CATEGORY', 'meteo');
verifica(e.ok, 'una fonte che dichiara FASTEST', JSON.stringify(e.problemi));
const FONTI_NO = {
  'requests': FONTE.replace('from data.source_api import get, key', 'import requests'),
  'senza HOSTS': FONTE.replace('HOSTS = ["api.meteo.example"]\n', ''),
  'HOSTS con un IP': FONTE.replace('"api.meteo.example"]', '"10.0.0.1"]'),
  'chiave dell\'app': FONTE.replace('"METEO_API_KEY"]', '"DASHBOARD_API_SECRET"]'),
  'chiave Polygon verso un altro host': FONTE.replace('"METEO_API_KEY"]', '"POLYGON_API_KEY"]'),
  'una parte di Lyra': FONTE.replace('import pandas as pd', 'import pandas as pd\nfrom data.loader import load_universe'),
};
for (const [nome, codice] of Object.entries(FONTI_NO)) {
  e = await vc.verificaCodice([{ name: '_source.py', code: codice }], 'DATA_CATEGORY', 'meteo');
  verifica(!e.ok && e.problemi.length, `fonte rifiutata: ${nome}`, JSON.stringify(e.problemi));
}
e = await vc.verificaCodice([{ name: 'strategy.py', code: 'from data.source_api import get\n' }], 'STRATEGY', 'mia');
verifica(!e.ok, 'una strategia non usa la rete delle fonti', JSON.stringify(e.problemi));
// fino al 22 dicembre 2026 questi moduli avevano nomi italiani: chi li ha gia'
// scritti (o venduti) pubblica e aggiorna come prima
const DI_PRIMA = {
  'core.llm_locale': [LLM.replace('core.local_llm', 'core.llm_locale'), 'strategy.py', 'STRATEGY'],
  'data.heatmap_serie, data.footprint_serie, serie_da_codice': [
    'from data.heatmap_serie import heatmap\nfrom data.footprint_serie import footprint\n'
    + 'from core.custom_indicators import serie_da_codice, valori_pit\n', 'strategy.py', 'STRATEGY'],
  'data.fonti.rete': [FONTE.replace('data.source_api', 'data.fonti.rete'), '_source.py', 'DATA_CATEGORY'],
};
for (const [nome, [codice, file, tipo]] of Object.entries(DI_PRIMA)) {
  e = await vc.verificaCodice([{ name: file, code: codice }], tipo, 'mia');
  verifica(e.ok, `i nomi di prima valgono ancora: ${nome}`, JSON.stringify(e.problemi));
}
e = await vc.verificaCodice([{ name: 'strategy.py', code: 'X = 1\n' },
                             { name: 'data/meteo/MILANO.parquet', code: 'x' }], 'STRATEGY', 'mia');
verifica(!e.ok, 'i file di dati di una categoria non entrano', JSON.stringify(e.problemi));

console.log('\nD. Cio\' che arriva dall\'app');
let f = vc.fileDaPubblicazione('STRATEGY', 'mia', 'X = 1\n', '[]');
verifica(f.length === 1 && f[0].name === 'strategy.py', 'solo il codice principale: strategy.py');
f = vc.fileDaPubblicazione('METRIC', 'calmar', 'X = 1\n', null);
verifica(f[0].name === 'calmar.py', 'una metrica: il suo file');
f = vc.fileDaPubblicazione('OVERLAY', 'o', '', JSON.stringify([{ name: 'overlay.py', code: 'X=1' }]));
verifica(f.length === 1 && f[0].name === 'overlay.py', 'l\'elenco dei file, anche come testo JSON');
const ops = JSON.parse(fs.readFileSync(path.join(RADICE, 'src', 'lib', 'appQueries.json'), 'utf8')).ops;
const inserimenti = Object.values(ops).filter((d) => /INSERT\s+INTO\s+"Artifact"/i.test(d.sql));
verifica(inserimenti.length >= 1 && inserimenti.every((d) => d.pubblica),
         'le INSERT su "Artifact" dell\'app sono tutte pubblicazioni');
verifica(inserimenti.every((d) => /\)\s*$/.test(d.sql.trim())), 'e tutte intere');
for (const d of inserimenti) {
  const n = (d.sql.match(/%s/g) || []).length;
  const params = Array.from({ length: n }, (_x, i) => `p${i}`);
  const v = vc.colonneArtefatto(d.sql, params);
  verifica(v && v.kind === 'p2' && v.name === 'p3' && v.code === 'p7' && v.files === 'p21',
           'dalla query dell\'app: tipo, nome, codice e file al loro posto', JSON.stringify(v));
}
// tagliata a meta' non entra nell'elenco; se arrivasse, il sito non indovina
// dove stia il codice
verifica(vc.colonneArtefatto('INSERT INTO "Artifact"(id, "ownerId", kind) VALUES (%s, %s, ', []) === null,
         'una INSERT tagliata: niente (la route la rifiuta)');
verifica(vc.colonneArtefatto('INSERT INTO "Artifact"(id) VALUES (NOW(), %s)', ['x']) === null,
         'una query che non torna con le colonne: niente');

const t0 = Date.now();
for (let i = 0; i < 20; i++) await vc.verificaCodice([{ name: 'strategy.py', code: STRATEGIA }], 'STRATEGY', 'mia');
verifica((Date.now() - t0) / 20 < 500, `una verifica a interprete caldo: ${((Date.now() - t0) / 20).toFixed(0)} ms`);

fs.rmSync(OUT, { recursive: true, force: true });
if (fallite.length) {
  console.log(`\nFALLITE ${fallite.length} (su ${ok + fallite.length})`);
  process.exit(1);
}
console.log(`\nTUTTO A POSTO (${ok} verifiche)`);
