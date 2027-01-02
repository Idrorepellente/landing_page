# Data source template (keeping a data category up to date)

A **data category** (Settings › Data › Data categories) is a folder under
`data/`: `data/earnings/`, `data/macro/`, `data/my_category/`. A strategy that
reads it declares it in its descriptor:

```python
required_external_data=["earnings"],
maintenance={"data_refresh_every_days": 1},
```

Candles, trades and order books are not a category: a site that gives them is
added in **Settings › Data › Your data feeds**, without code, and then
downloads like Yahoo or Dukascopy.

A **source** (also called the *port* of the category) is the code that fills
the folder and keeps it up to date. The system categories have one already
(`data/sources/`):

| category | source | key |
|---|---|---|
| `earnings` | Polygon, quarterly filings (EPS) | `POLYGON_API_KEY` |
| `fundamentals` | Polygon, quarterly financial statements | `POLYGON_API_KEY` |
| `news` | Polygon news, GDELT without a Polygon key | (optional) `POLYGON_API_KEY` |
| `news_volume` | GDELT, the articles counted every day | — |
| `rates` | FRED, central bank policy rates | `FRED_API_KEY` |
| `macro` | FRED and Yahoo, macro series | `FRED_API_KEY` |
| `mms` | computed by the app from the price bars | — |

The keys are set in **Settings › Brokers and data keys**: one row for every
key a source names in `REQUIRES`, system or yours. They stay on this computer
(`chiavi_dati.json` in the state folder), the page only ever sees the last
four characters, and code bought on the marketplace receives none of them. A
key in the environment (the `.env` of a development copy) still works; the
one set in Settings wins.

A category you create has no source until you write one: the file
`data/<category>/_source.py`. You write it in **Studio › Data sources**: the
Data page opens it with **Write source** (or **View source**, **Edit source**,
**Fix source** on the rows that have one), and **+** in the Studio creates a
new category with this template and its type, per asset (1:1) or shared (1:N).
A `_source.py` in a system category takes the place of the system source
(earnings from another provider, for instance): **Customize** puts a copy of
the system source in the editor, and the bin removes only `_source.py` (the
category and its files stay).

**Check** and **Save** test the syntax, the loading and the contract below
(function signatures, constants, `PARAMETERS`, `EVENTS`), and point each
problem to its line; Save refuses code with errors. A saved source counts
**at once, without restarting the app**: the next update of a runner, a
backtest or the Data page uses the new code, and a runner reads `EVERY_DAYS`
again. A source is your code on your computer: unlike the code of the
artifacts, it may use the network and read files.

A source written the **publishable** way (below: the network only through
`data.source_api`, towards the servers it declares) can also go on the
marketplace, alone or with the strategy or project that reads its category.
The agent follows the choice next to its model: **For the marketplace**, a source
you can publish; **For this computer**, a source without those rules.

## Creating a data category

A category is two things together: the **folder** `data/<category>/`, with its
**type**, and the **source** that fills it.

- **Name**: 2 to 31 characters, lowercase letters, digits and `_`, starting
  with a letter (`weather`, `cot_reports`). The system names (`earnings`,
  `news`, `macro`, ...) and `assets` are taken.
- **Type**: **per asset (1:1)**, one file per asset with the name of the asset
  in `data/assets` (`data/sentiment/AAPL.parquet` next to
  `data/assets/AAPL.parquet`); or **shared (1:N)**, files that several assets
  read (`data/cot_reports/EUR.parquet`, `data/weather/CHICAGO.parquet`). A
  shared source says its files with `files()`.
- **Asset names are the user's**: who downloads or imports an asset chooses its
  name, so the same market can be `NQ=F`, `US100` or `NASDAQ`. A per-asset
  source receives that name and turns it into the symbol of its provider. The
  agent of the app reads the names with `list_assets`; whoever writes the source
  outside the app asks the user for them, or says which ones it assumed.
- **Reading it**: a strategy declares it (`required_external_data=["weather"]`)
  and reads it with `core.node_data` (`data_series("weather", ...)`,
  `custom_series(...)`, `custom_rows(...)`): the same code in backtest and
  live. An indicator reads it with `data_series("weather")` (one file per asset)
  or `data_series("weather/CHICAGO")` (shared), and `data_rows(...)` for the rows
  themselves: `indicators/INDICATOR_TEMPLATE.md`. A strategy that uses that
  indicator does not have to declare the category: Lyra finds it.

Studio › Data sources creates both with **+**; the agent creates both with
`write_artifact` (kind `data_category`, the source in `{"_source.py": "..."}`,
`category_type` `"1:1"` or `"1:N"`). After writing, the agent's source is
tried for real: one download of one file over the last 30 days, nothing
written in the category. A source that breaks is rolled back; a missing key or
a provider that does not answer is reported, and the source stays.

## Sources you can publish

A source that goes on the marketplace runs on the computer of whoever buys it,
with the rules of the artifacts' code (profile *source*): it reaches the
network **only through `data.source_api`**, and only the servers it declares;
it never reads or writes files: it **returns rows** and Lyra writes them. Lyra
checks it when you publish; the agent checks it before writing, when the
choice next to its model is **For the marketplace**.

```python
import pandas as pd
from data.source_api import get, key

HOSTS = ["api.example.com"]        # the servers it connects to, and no other
REQUIRES = ["EXAMPLE_API_KEY"]     # the keys it uses
```

- `HOSTS` and `REQUIRES` are **literal lists**, read from the text of the file
  without running it: the product card shows them to the buyer, and Lyra lets
  the source reach only those servers and read only those keys. Host names
  are full names (`api.example.com`): no `https://`, port, path, IP address or
  `localhost`.
- `get(address, params=..., headers=..., timeout=30)` and
  `post(address, data=... or json=..., params=..., headers=...)`: **https**
  only, the address **positional**, redirects followed only towards `HOSTS`,
  answers up to 64 MB and two minutes. They return a `Response` with
  `status`, `ok`, `headers`, `content` (bytes), `text`, `json()` and
  `table(format="csv", sep=..., ...)` / `table(format="json",
  records="data.items")` for a DataFrame. A status that is not 2xx raises
  `ProviderError` (with `check=False` it returns and you read
  `response.status`). A request outside these rules (a host not in `HOSTS`,
  an address that is not https, a key not in `REQUIRES`) raises `RuleError`:
  an error of the code, not of the provider. A `Host` header is ignored: the
  request goes to the declared host.
- `key("EXAMPLE_API_KEY")`: the value of a key declared in `REQUIRES`, set in
  Settings › Brokers and data keys (a source bought on the marketplace gets
  only the keys saved there). The Polygon, FRED and Finnhub keys only go to a
  source whose `HOSTS` are only `api.polygon.io`, `api.stlouisfed.org` or
  `finnhub.io`. A source asks only for the key of its data provider, never
  for the credentials of a service or a broker (payments, mail, cloud, AI,
  code hosting, orders).
- Imports: the standard library for computing (`datetime`, `math`, `json`,
  `re`, `time`, ...), `numpy`, `pandas` and `data.source_api`. No `os`,
  `requests`, `urllib`, `io`, `open`, `pd.read_csv` (use `response.table()`),
  no other part of Lyra.
- `download()` and `after_update()` write files themselves: a publishable
  source does not use them.

## Sources for this computer only

A source that nobody will buy has only the contract to respect (below). It is
your code on your computer, and it can do what you can do:

- import any library that Lyra has: the common modules of Python, `numpy`,
  `pandas`, `requests`, `yfinance`, `websockets`, `pyarrow`, `scipy`, `sklearn`,
  `statsmodels`, `lightgbm`. The installed app has its own Python: a library
  installed with `pip` on the computer is not there;
- read and write files, and use the modules of Lyra. For instance the names of
  the downloaded assets: with this, **Update now** asks for every asset, and
  works on an empty folder too:

  ```python
  from data import categories

  def files(base_path, symbols, context):      # "manual" is Update now
      return sorted(categories.asset_symbols(base_path)) if context == "manual" else symbols
  ```

`data.source_api` works here too and is the simplest way to make an https
request: a source that needs nothing else can be published later as it is. This
one cannot, for `requests` and `os`:

```python
import os
import pandas as pd
import requests

DESCRIPTION = "Acme Data · daily sentiment"
REQUIRES = ["ACME_API_KEY"]
EVERY_DAYS = 1
KEY = "index"
AFTER_ONLY = True
HISTORY = "2015-01-01"

def fetch(name, since, until, *, base_path, log):
    start = "2015-01-01"
    if since is not None:
        start = (since + pd.Timedelta(days=1)).date().isoformat()
    r = requests.get("https://api.acme.example/v1/sentiment",       # both bounds
                     params={"symbol": name, "from": start, "to": until,
                             "key": os.environ["ACME_API_KEY"]}, timeout=30)
    r.raise_for_status()
    rows = r.json()["data"]                      # [{"date": "...", "score": ...}, ...]
    df = pd.DataFrame(rows)
    if df.empty:
        return df
    df["date"] = pd.to_datetime(df["date"])
    return df.set_index("date")[["score"]].sort_index()
```

## When it runs

- **Live**: the runner reads which categories its components use and how
  often (`maintenance`), and updates each one in the background when it is
  due. The cycles never wait for a download. If an update fails it is tried
  again after an hour.
- **Backtest**: at the start, each declared category is extended up to the
  end of the backtest period.
- **Data page, Download history**: asks for every downloaded asset, creates
  the files that are missing and downloads the past the provider has (below).
  **It is the first download of a new category**, also of one without a past:
  then it takes the first reading of every asset.
- **Data page, Update now**: extends the files already in the folder, or those
  that `files()` says. With no files there is nothing to extend: the card says
  so and turns the button off.
- **View, on a real-time chart**: when an indicator on the chart reads the
  category, Lyra asks for the new rows of the file it reads, as often as the
  indicator says (section "Real time").

When and how each update went is in `data/.aggiornamenti.json`, shared by all
the runners and kept across restarts. The Data page shows it on each card.
**Stop** on a job of the Data page stops it within a second, even in the middle
of a file; the rows already appended stay.

## Real time: an indicator that wants fresh rows

An indicator can ask for its data as often as it needs on a real-time chart:

```python
chain = data_rows("options", latest=True, refresh="5m")     # in the indicator
```

Every five minutes Lyra calls `fetch` for **that file only**, in the background,
and appends the rows to `data/options/<ASSET>.parquet`. What the source needs:

```python
import pandas as pd
from data.source_api import get, key

DESCRIPTION = "Option gamma by strike"
HOSTS = ["api.example.com"]
REQUIRES = ["EXAMPLE_API_KEY"]
EVERY_DAYS = 1                             # when nobody says how often
FASTEST = "1m"                             # never ask more often than this
KEY = ["time"]                             # one row per reading
DELAY = "15min"                            # how late the quotes of this provider are

def fetch(name, since, until, *, base_path, log):
    answer = get(f"https://api.example.com/v1/chains/{name}",
                 params={"apikey": key("EXAMPLE_API_KEY")}).json()
    chain = pd.DataFrame(answer["options"])          # strike, type, gamma, open_interest
    if chain.empty:
        return chain                                 # an asset without options: no file
    size = chain["gamma"] * chain["open_interest"] * 100
    by_strike = size.where(chain["type"] == "C", -size).groupby(chain["strike"]).sum()
    quoted = pd.to_datetime(answer["quoted_at"], unit="s")
    return pd.DataFrame([{"time": quoted + pd.Timedelta(DELAY),
                          "strikes": by_strike.index.tolist(), "gamma": by_strike.tolist()}])
```

- **`FASTEST`** (`"30s"`, `"1m"`, `"5m"`, `"1h"`...): the shortest interval that
  makes sense for the provider and its plan. An indicator that asks for less
  waits. Without it the limit is 5 seconds.
- **A snapshot** (a chain, an order book, a ranking) has no past: each call adds a
  reading, and the replay and the backtests see the ones collected so far, each at
  its `time`, the moment its values were **known**. It starts on the day you begin.
- **One row per reading**, with the table as lists in its cells (`strikes` and
  `gamma` here), and only what the indicators need. With a row per strike the file
  grows by hundreds of rows at every call: after a year of readings every five
  minutes, adding one takes 10 seconds or more, instead of 0.3.
- **The time comes from the provider**: the moment of its quotes, plus its delay.
  When the market is closed every call gives the same values: with the same `time`
  Lyra does not add them again, with the clock of the computer it would add them as
  if they were new. If the provider gives no time, use
  `pd.Timestamp.now("UTC").tz_localize(None)` and do not ask when the market is closed:

  ```python
  def due(name, since, info, now):         # since is None: the first reading, always
      ny = pd.Timestamp(now).tz_convert("America/New_York")
      return since is None or (ny.weekday() < 5 and 9.5 <= ny.hour + ny.minute / 60 < 16.5)
  ```

- **A series with times** (`KEY = "index"`): return the rows after `since`. `until`
  is a **day**: the rows of that day are welcome, whatever their hour. If you cut
  at `until`, cut at the end of the day:
  `df[df.index < pd.Timestamp(until) + pd.Timedelta(days=1)]`.
- When a call fails, the chart keeps the rows it has, the legend of the indicator
  says why, and Lyra tries again later: after half a minute, then waiting twice as
  long each time, up to half an hour.

A runner does the same for the strategies that read such an indicator, at its
`refresh`.

## Download history

**Download history** builds on what the source already says:

- **which files**: those `files(base_path, symbols, "download")` returns, with
  `symbols` all the assets of `data/assets`; without `files()`, one file per
  asset in a 1:1 category, the files already there in a 1:N one;
- **from when**: `HISTORY` (a date) or `history(params)`; without either, a
  missing file is created with all the history `fetch(since=None)` gives,
  and the others are updated;
- **how**: first the update of the files already there, then one year at a
  time for **all** the files, the most recent year first (a year goes from 1
  January to the next 1 January). A file already covered asks only for the
  days before it starts. How far each file goes is written in
  `.aggiornamenti.json`, so a download stopped and started again goes on from
  where it was without asking for anything twice. If a file fails, only that
  file stops; if the source stops (key refused, provider unreachable),
  everything stops.

The rows are appended with the same rules as the update (below), also
backwards for a series with `AFTER_ONLY`.

### A source that downloads by itself

A source that does not download file by file implements `download(...)` and
`download_info(...)` itself: MMS does, and its download is **Generate for
every asset**.

`download` works through its items and says where it is; `should_stop()` is
true when the user pressed **Stop**:

```python
from data.sources.tools import SourceStopped

def download(base_path, *, log, progress, should_stop):
    rows, errors = 0, []
    for name in progress.items(names_to_download(base_path), "download"):
        if should_stop():
            raise SourceStopped("stopped by the user")
        ...                                  # progress.part(0.5): halfway through this one
    return {"outcome": "partial" if errors else "ok", "rows": rows, "errors": errors}
```

`progress` also has `plan(["download", "compute"])` (the phases, in order),
`phase(name, total, note)` and `step(done, total, note)`. The result:
`outcome` (`"ok"`, `"partial"`, `"error"`, `"cancelled"`) and, when known,
`rows`, `files_checked`, `files_updated`, `files_created`, `errors` (a list of
texts).

`download_info` returns the texts of the button and of the job: `label`,
`help`, `question` (asked before starting; empty: it starts at once), `count`
(how many items are left: with 0 the button is off and says `nothing_to_do`),
`starting`, `started`, `running`, `status`, `done`, `finished`, `estimate`,
`since` and `job` (the name of the job). Only `label` is needed.

## Live: the new rows go to `data/live`

While a runner is live, the rows your source returns do not go into the files
of `data/` that the backtests read, but into `data/live/<category>/`, with the
same file names, and the runner reads the two together (`since` is the last
date of either). The user merges them into `data/` from Settings › Data ›
Live data, or deletes them; the live state of the updates is in
`data/live/.aggiornamenti.json`. Nothing changes in the source.

The merge checks the **empty periods** of a dated series (`KEY = "index"`,
`AFTER_ONLY = True`) between the end of the file in `data/` and the rows in
`data/live` — the days the app was off — and asks your source for them:
`fetch(name, since, until)` with `since` the day before the gap and `until`
its last day. So `fetch` must honour **both** bounds, not only `since`: what
it returns for the gap fills it; if it returns nothing, the user decides
whether to merge with the gap or keep the rows in `data/live`.

## The rule: files are extended, never rewritten

`fetch()` returns rows; the system **appends** the rows whose key the file
does not have yet (`data/estendi.py`). The rows already in the file stay as
they were: a backtest repeated tomorrow sees the same past as today, and a
value corrected later by the provider does not rewrite what was known on
that day. The file keeps its format: a CSV keeps its header, separator and
date style; a parquet keeps its index. Writes are atomic and locked per file,
so two runners updating together do not lose rows.

## Contract

```python
DESCRIPTION = "My provider"    # shown on the Data page and in the runner log
REQUIRES = ["MY_API_KEY"]      # keys, set in Settings › Brokers and data keys
EVERY_DAYS = 1                 # cadence when the strategy declares none
FASTEST = "1m"                 # optional: never ask more often than this (real time)
KEY = "index"                  # what identifies a row (see below)
AFTER_ONLY = True              # time series: only rows after the last date
FORMAT = "parquet"             # format of a new file: "parquet" or "csv"
HISTORY = "2015-01-01"         # optional: where Download history starts

def fetch(name, since, until, *, base_path, log, params=None) -> "pandas.DataFrame":
    ...
```

- `name`: the file to update, without extension (`AAPL`, `EUR`, `DGS10`). In a
  per-asset category it is the name the user gave to the asset.
- `since`: the last date the file already has, `None` if the file is new; in
  Download history with `HISTORY`, the first day of a year.
- `until`: today, `"YYYY-MM-DD"` (or the last day of an empty period, when the
  live data are merged; or the end of a year in Download history).
- `log(text)`: writes a line in the runner log.
- `params`: the values of `PARAMETERS` (a dict), only if the function asks
  for it.

It returns the new rows, or an **empty DataFrame** when there are none and when
the provider does not have that file (an asset without options): nothing is
written, and it is not an error. It raises only when the provider fails.

The source reads its keys with `key("MY_API_KEY")` (`data.source_api`; a
source on your computer only may use `os.environ["MY_API_KEY"]`); keys are
never written in the file.

**KEY**

- `"index"`: dated series. The DataFrame has a `DatetimeIndex`; with
  `AFTER_ONLY = True` only the dates after the last one of the file enter.
- a list of columns, e.g. `["filing_date", "period_end"]` or
  `["date", "headline"]`: events. A row enters when the file has no row with
  the same values in those columns, even with a past date (an event the
  provider published late was public on that date). `since` is the last
  value of the first column (or of `SINCE = "column"` if you set it).

**Optional functions**

```python
def files(base_path, symbols, context) -> list:
    """Which files to update. context: "live", "backtest", "manual" or
    "download" (Download history: symbols are all the assets)."""

def due(name, since, info, now) -> bool:
    """Whether to ask the provider now (e.g. quarterly data only when a new
    quarter is expected). info: "checked" (the last check, ISO time),
    "last_date" (of the file), "history_from" (how far back it goes)."""

def after_update(base_path, result, log):
    """Recompute what depends on the new rows. result: "outcome" ("ok",
    "partial", "error"), "rows" (how many arrived), "files_updated", ..."""

def history(params) -> str:
    """Like HISTORY, when it depends on a parameter (the news start from the
    year chosen in the Settings of their card)."""

def announce(names, *, since=None) -> str:
    """A line for the job log before it starts: where the data comes from,
    how long it will take at least (since: the start of a Download history)."""

def download(base_path, *, log, progress, should_stop) -> dict:
    """Download history done by the source itself; needs download_info
    (section "A source that downloads by itself")."""

def download_info(base_path) -> dict:
    """How the Data page presents that download."""
```

`after_update` writes what it recomputes with `append_rows(path, rows, key)`
of `data.storage` (only the rows the file lacks; live they go to `data/live` by
themselves) or, for a file rewritten whole, to `write_path(path)` of the same
module (live: its copy in `data/live`).

`SourceStopped(message)` of `data.sources.tools` ends the whole job (the
provider does not answer); `KeyRefused(message)`: the provider refuses the key.
Any other exception stops only its own file.

Without `files()`: in a per-asset (1:1) category the symbols of the
strategies that read it (all the files of the folder from **Update now**); in
a shared (1:N) category the files already in the folder.

A file name is a plain name (`CHICAGO`, `BRK.B`): no folders, not starting
with `.` or `_`. Lyra skips the others and says so in the job log.

## Parameters

A source can leave choices to whoever uses it. The Data page shows them in the
**Settings** menu of the card, and the functions receive their values in
`params` when they ask for it:

```python
PARAMETERS = [
    {"name": "region", "type": "choice", "choices": ["us", "eu"], "default": "us",
     "label": "Region", "help": "Which listing of the provider"},
    {"name": "days", "type": "int", "min": 1, "max": 3650, "default": 365},
]
```

Types: `"int"` and `"float"` (`min`, `max`, `step`), `"bool"`, `"choice"`
(`choices`: values, or `[value, label]`) and `"text"`. The values are the same
for the Data page, backtests, live runners and the View. `changes_data` (true
when missing) says that the value changes the rows: when it changes, the page
asks first, then every file is downloaded again into a separate folder and
replaces the old one only when all have arrived, so no file ever mixes rows
made with different values; the live copies made with the old values are
removed. Each update reads the values at its start and stops before writing
if they change.

## Events

Rows that are facts with a moment (a dividend, a meeting, a filing) can show as
badges on the time axis of the chart (View, ⚙, Events). Leave it out for series
with a value every day:

```python
EVENTS = {"name": "Dividends", "badge": "D", "color": "#2f7ab8",
          "time": "ex_date", "text": "{amount} per share"}
```

Every key is optional: `name` (the name of the category when missing),
`badge` (one or two characters), `color` (`"#rrggbb"`), `time` (the column with
the moment; the dates of the file when missing) and `text` (the columns in
braces) or `columns` (the columns to show). The **Events** button of the card
on the Data page turns a category on or off as events and changes these
values without touching the file (only what differs from the source is
saved). A category is shown as events only if it declares them, here or with
that button.

## Example: a daily series from a web service

```python
import pandas as pd
from data.source_api import get, key

DESCRIPTION = "Acme Data · daily sentiment"
HOSTS = ["api.acme.example"]
REQUIRES = ["ACME_API_KEY"]
EVERY_DAYS = 1
KEY = "index"
AFTER_ONLY = True
HISTORY = "2015-01-01"


def fetch(name, since, until, *, base_path, log):
    start = "2015-01-01"
    if since is not None:
        start = (since + pd.Timedelta(days=1)).date().isoformat()
    r = get("https://api.acme.example/v1/sentiment",          # both bounds
            params={"symbol": name, "from": start, "to": until,
                    "key": key("ACME_API_KEY")})
    rows = r.json()["data"]                      # [{"date": "...", "score": ...}, ...]
    df = pd.DataFrame(rows)
    if df.empty:
        return df
    df["date"] = pd.to_datetime(df["date"])
    return df.set_index("date")[["score"]].sort_index()
```

A CSV answer becomes a DataFrame with `r.table()` (`r.table(sep=";",
parse_dates=["date"], index_col="date")`).

## Rules of thumb

- If you may publish it one day, write it the publishable way from the start:
  `data.source_api` for the network, `HOSTS` and `REQUIRES` written out.
- Return only data that was **public** on its date. A value that becomes
  known later must carry the date it became known (the publication date),
  not the date it refers to: that is what keeps a backtest honest.
- A bar or a value that is still changing (today's price during the session)
  must not be returned: once appended it stays.
- Raise an exception when the provider fails: the error is recorded and
  shown, and the next attempt comes after an hour.
- The keys go in Settings › Brokers and data keys (`ACME_API_KEY` appears
  there as «Acme API key» once the source names it in `REQUIRES`), never in
  the file.
