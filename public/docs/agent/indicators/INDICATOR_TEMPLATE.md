# Creating a custom INDICATOR

An indicator is NOT a normal Python module: it is a **script** run in a sandbox,
where series and functions are **already available**.
The file goes into `indicators/<name>.py` and is executed by the View page
(indicator editor) on the OHLCV of the selected symbol and timeframe.

## Non-negotiable rules (the runtime enforces them, they are not advice)

| Forbidden                          | Error you get                                        |
|------------------------------------|------------------------------------------------------|
| `import` of any kind               | `import not allowed (use the functions already available)` |
| `class`                            | `NameError: __build_class__ not found`                |
| names or attributes with `__`      | `name '__' not allowed`                               |
| `os`, `eval`, `exec`, `open`       | blocked by the sandbox                                |
| markdown or text outside the code  | `SyntaxError`                                         |

`pandas` and `numpy` **must not be imported**: they are already there as `pd`
and `np`. There is no `df` either: the series are used directly by name.

`def`, `for`, `while` and `if` work as in any script. On the bars use operations on
whole series: they are much faster. When a value needs the one of the bar before (a
trailing stop), loop over the numbers, `c = close.to_numpy()`: `c[i]` is ten times
faster than `close.iloc[i]`.

## What is already available

**Source series** (aligned to the OHLCV index):
`open`, `high`, `low`, `close`, `volume`, `hl2`, `hlc3`, `ohlc4`, `hlcc4`, `na`

**Functions**:
`sma(s, n)`, `ema(s, n)`, `rma(s, n)`, `wma(s, n)`, `stdev(s, n)` (alias `dev`),
`highest(s, n)`, `lowest(s, n)`, `change(s, n=1)`, `roc(s, n=1)`, `mom(s, n=1)`,
`shift(s, n)`, `cum(s)`, `nz(s, v=0)`, `sign(s)`, `abs_(s)`, `clip(s, lo, hi)`,
`correlation(a, b, n)`, `tr()`, `atr(n)`, `rsi(s, n)`, `macd(s, f, sl, sig)`,
`bbands(s, n, k)`, `crossover(a, b)`, `crossunder(a, b)`, `cross(a, b)`,
`vwap()`, `rolling_vwap(n)`, `volume_profile(bars=None, rows=48)` (the volume at
each price, to draw at a fixed place), plus `np` and `pd` for everything else.

**Data besides the candles**: the order flow (`fp`, `footprint(...)`), the
liquidity heatmap (`hm`, `heatmap(...)`) and the **data categories** of
Settings › Data (`data_series(...)`, `data_rows(...)`), each with its own
section below.

**Drawing along the time axis** — EXACT signatures (other parameters raise
`TypeError`):

| Function     | Full signature                                                                 |
|--------------|--------------------------------------------------------------------------------|
| `plot`       | `plot(series, title=None, color=None, width=1, pane="overlay", style="line")`   |
| `plot_hist`  | `plot_hist(series, title=None, color=None, pane="separate")`                    |
| `hline`      | `hline(value, title=None, color=None, pane="overlay")`                          |
| `print`      | `print(*args)`: a line in the log of the editor                                |

- `pane`: `"overlay"` (on the price chart) or `"separate"` (panel below).
- `style`: `"line"`, `"area"`, `"histogram"`, `"columns"`.
- `width`: integer 1–6. Maximum 12 plots per indicator.
- Tables, side profiles and bar charts stay **at a fixed place** instead of
  scrolling with the chart: `table`, `profile`, `bar_chart` (section "Drawing at
  a fixed place").
- **The matplotlib parameters do not exist**: `linestyle`, `ls`, `linewidth`,
  `lw`, `alpha`, `label`, `figsize`. Using them immediately gives
  `TypeError: _Ctx.hline() got an unexpected keyword argument 'linestyle'`.
- Reference lines must go in the **same panel** as the indicator: if you used
  `pane="separate"` in the `plot`, put it in the `hline` calls too, otherwise
  they end up on the price chart.

## Mandatory export: the values strategies read

The script **always** exports its main value:

```python
export(<main series>)          # the same as the older: PRIMITIVE = <main series>
```

It is the series that represents the indicator: a strategy reads it with
`indicator("<name>", symbol)` (`core.custom_indicators`, see
`strategies/GUIDE_STRATEGIE_CUSTOM.md`) and the genetic evolution uses it as a
primitive. More values, numbers or True/False, get a name:

```python
export(rsi_val > 70, "overbought")     # indicator("<name>", symbol, "overbought")
export(signal_line, "signal")          # indicator("<name>", symbol, "signal")
```

Names: letters, digits and `_`, starting with a letter, at most 40; at most 16
exports. A True/False export must have no NaN (a comparison never does). Each
export is also a primitive for the genetics (`<name>: overbought`).

## Parameters a strategy can change

```python
period = param("length", 14)     # 14 here and in the View; a strategy can ask for 28
```

`param(name, default)`: the type follows the default (whole number, decimal,
True/False, text). A strategy asks for other values with
`indicator("<name>", symbol, params={"length": 28})`; a name the indicator does
not have is an error that lists the ones it has.

## Causal: each bar uses only the bars up to it

A strategy reads the value of the decision bar. In a backtest the indicator is
computed once on the whole history and read bar by bar, so it must not look
ahead: no `shift(-n)`, no statistics of the whole history (`s.mean()`,
`s.max()`, `s / s.iloc[-1]`), no `bfill()`, no centred windows. The **Preview**
of the editor checks it (recomputing up to some bars of the history) and says
`Causal` or `Looks ahead`; an indicator that looks ahead still works in a
backtest, computed bar by bar (slower), and the agent's check refuses it.
`cum()` and `ema()` are causal: they depend on where the data starts, like on
TradingView.

## Order flow: the footprint of the asset

On an asset with footprint data (downloaded on the Data page: Dukascopy ticks,
the trades of dxFeed or those of a data feed added there; or an order-flow
file) `fp` gives the volumes at each price of each bar, split between the
sellers who hit the bid and the buyers who lifted the ask.
Elsewhere every value is NaN (and False) and the editor's log says why.

| Per bar (Series)                  | What it is |
|-----------------------------------|------------|
| `fp.buy`, `fp.sell`, `fp.volume`  | bought at the ask, sold at the bid, their sum |
| `fp.delta`, `fp.delta_pct`        | buy − sell, and as a % of the volume |
| `fp.cvd`, `fp.cum_delta(reset)`   | cumulative delta; `reset` "D" (every day, UTC), "W", "M", None, "auto" (the default of `cvd`: daily below D1, weekly on D1, monthly above) |
| `fp.delta_max`, `fp.delta_min`    | the highest and lowest delta reached inside the bar (from 0 at the open, minute by minute on the Dukascopy M1) |
| `fp.poc`, `fp.poc_volume`         | the price with the most volume, and its volume |
| `fp.vah`, `fp.val`                | the value area (`va_percent` of the volume around the POC) |
| `fp.buy_imbalances`, `fp.sell_imbalances` | how many rows have a diagonal imbalance (ask ≥ `imbalance` × the bid of the row below; bid ≥ `imbalance` × the ask of the row above) |
| `fp.stacked_buy`, `fp.stacked_sell` | the tallest stack of imbalances on consecutive rows |
| `fp.unfinished_high`, `fp.unfinished_low` | bought AND sold on the top / bottom row (an unfinished auction) |
| `fp.trades`, `fp.rows_count`, `fp.step`, `fp.available` | trades (from a time & sales file), rows in the bar, the height of a row, True where the bar has order flow |

| Methods                                   | What they give |
|-------------------------------------------|----------------|
| `fp.stacked_imbalances(count=3)`          | table: `buy`, `sell` (True/False) and the zone `buy_bottom`/`buy_top`, `sell_bottom`/`sell_top` |
| `fp.absorption(rows=2, share=0.2, ratio=2.0)` | +1 sellers absorbed at the low (and the bar closes in its upper half), −1 the mirror, 0 none |
| `fp.iceberg(bars=2, mult=3.0)`            | table: `buyer`/`seller` and their price: a level that absorbs at least `mult` times the average cell and holds for `bars` bars in a row |
| `fp.at(price)`                            | table: `buy`, `sell`, `volume`, `delta` at a price (a number or a Series, e.g. `fp.poc.shift(1)`) |
| `fp.rows`                                 | one row per bar and price: `bar`, `time`, `price`, `bottom`, `top`, `buy`, `sell`, `volume`, `delta`, `buy_imbalance`, `sell_imbalance`, `poc`, `value_area` |
| `fp.by_bar(values, how="sum")`            | a computation on `fp.rows` brought back to the bars (`sum`, `mean`, `max`, `min`, `count`, `first`, `last`) |

Other settings: `f = footprint(ticks_per_row=2, va_percent=70, imbalance=3.0,
min_cell=0.02)` gives the same object with rows of two price steps, another
value area or another imbalance ratio. The rules are those the View draws
(the POC is the row with the most volume, the lowest on a tie; a price inside
the bar without trades counts as zero; cells under 2% of the fullest one do not
count).

```python
# delta_divergence — the price makes a new high, the buyers do not.
d = fp.delta
new_high = high > highest(high, 20).shift(1)
weak = new_high & (d < 0)
plot(fp.cvd, "CVD", pane="separate")
plot(d, "delta", pane="separate", style="histogram")
export(d)
export(weak, "weak_high")
export(fp.stacked_imbalances(3).buy, "stacked_buy")
```

```python
# volume at the previous POC, from the rows
r = fp.rows
heavy = r.volume > 3 * r.groupby("bar").volume.transform("mean")
plot(fp.by_bar(heavy, "sum"), "heavy rows", pane="separate", style="histogram")
export(fp.at(fp.poc.shift(1)).volume, "at_prev_poc")
export(fp.by_bar(heavy, "sum"))
```

## Data categories: what Lyra knows besides the candles

The categories of Settings › Data › Data categories — the system ones (macro,
rates, earnings, fundamentals, news...) and those you created — are read by
name:

```python
vix   = data_series("macro/VIX", refresh="1h")            # a series on the bars
sue   = data_series("earnings", "sue")                    # the file of the asset on the chart
chain = data_rows("options", latest=True, refresh="5m")   # the rows themselves
```

| Function | What it gives |
|----------|---------------|
| `data_series(category, field=None, refresh=None)` | one column on the bars: at each bar the last value known **before the bar closes**, NaN until the first one |
| `data_rows(category, refresh=None, latest=False)` | a table: the rows known now, oldest first, with their time as the index |
| `data_rows(category, latest=True)` | only the rows of the last instant (the latest reading of an option chain), numbered from 0, with their time in the column `time` |

- **The name**: `"category"` reads the file of the asset on the chart
  (categories with one file per asset); `"category/FILE"` reads that file, and
  it is needed for the shared ones (`"macro/VIX"`, `"rates/EUR"`). There is no
  `file=` argument. If you publish the indicator, write the name in the call: from a
  variable or a `param(...)` Lyra does not find it, and who buys the indicator does
  not get the category.
- **`field`**: the column; without it, the main one (`value`, or the first with
  numbers). `earnings` also has `days_since`, `news` has `count_1d`, `count_5d`,
  `count_20d`.
- **What is "now"**: on the history, the close of the last bar; in the replay,
  the moment of the replay; on a real-time chart, this moment. The rows are the
  ones the category already has: running on the history or in the replay
  downloads nothing.
- **`refresh`**: how often the rows must be fresh **on a real-time chart**:
  `"30s"`, `"5m"`, `"1h"`, `"1d"`, a timeframe (`"M5"`) or seconds. When the time
  comes, Lyra asks the source of the category for the new rows of that file, in
  the background, adds them to the category (like «Update now» on the Data page)
  and draws the indicator again. Without `refresh` it follows the source
  (`EVERY_DAYS`); it never goes below the source's own limit (`FASTEST`) nor
  below 5 seconds. A runner whose strategy reads the indicator keeps the
  category fresh at the same pace, and a backtest prepares it before starting.
- **When something is missing** (no such category, no file for this asset, no
  such column) the values are NaN, or the table is empty: the log says what is
  missing and the legend shows it. Write `if len(chain):` around what needs rows.
- **When the market is closed** the last reading can have arrived after the last
  bar: on a real-time chart `data_rows(..., latest=True)` has it, the last value of
  `data_series` does not. Draw what is true now from the first, and check that there
  is a value before you compare it: a comparison with NaN is False, and «not above
  zero» would be drawn as «below zero».

At most 24 different reads per indicator.

`data_series` is causal by itself. A table from `data_rows` describes the last
bar: use it for what you draw at a fixed place. To give a strategy a value per
bar computed from the rows, go through their times:

```python
rows = data_rows("options")                              # every reading so far
net = pd.Series(na, index=close.index)                   # no rows yet: NaN, not an error
if len(rows):
    by_time = rows["gamma"].map(np.sum)                  # one value per reading, from its list
    net = by_time.reindex(close.index, method="ffill")   # the last one before the bar opens
export(net, "net_gamma")
```

## Drawing at a fixed place

These describe the situation **now** (at the last bar, at the moment of the
replay) and stay where they are while the chart scrolls. EXACT signatures:

| Function | Full signature |
|----------|----------------|
| `table` | `table(rows, title=None, columns=None, position="top_right", index=False, digits=None)` |
| `profile` | `profile(levels, values=None, title=None, side="right", width=0.25, color=None, negative=None, opacity=0.5)` |
| `bar_chart` | `bar_chart(labels, values=None, title=None, position="bottom_right", color=None, negative=None, width=260, height=120)` |

- **`table`**: `rows` is a dictionary (`{"Call wall": 5000}`), a list of rows, a
  Series or a DataFrame (`index=True` keeps its index). A cell can be
  `(value, "#26a69a")` to color it. `digits`: the decimals. At most 30 rows and
  8 columns.
- **`profile`**: horizontal bars against the side of the chart (`"right"` or
  `"left"`), each **at the height of its price**: a volume profile, the gamma by
  strike. `values` is one number per level, or `{"Calls": [...], "Puts":
  [...]}` for groups stacked on the same bar (up to 4, `color` can be a
  dictionary too); a Series with the prices as its index is enough by itself.
  `width` is the part of the chart the longest bar takes (0.05–0.6). Values
  below zero go to the other side of a zero line, in the color `negative`. Two
  profiles on the same side sit next to each other. The price scale does not
  change to make room for them. At most 400 levels (the nearest to the last
  price).
- **`bar_chart`**: vertical bars in a box, `labels` below them (at most 60);
  `width` and `height` in pixels; `color` one for all or one per bar.
- **`position`**: `top_left`, `top_center`, `top_right`, `middle_left`, `center`,
  `middle_right`, `bottom_left`, `bottom_center`, `bottom_right`. Drawings in the
  same place stack.
- At most 6 per indicator. Each has its entry in the legend of the indicator: a
  click hides it. An indicator can draw only these, with no `plot`.
- A strategy that reads the indicator does not see them: it reads the exports.

```python
# side_volume — the volume at each price of the last bars, on the right.
bars_back = param("bars", 200)
vp = volume_profile(bars_back, rows=80)      # a Series: price -> volume
profile(vp, title="Volume", side="right", width=0.2)
hline(vp.idxmax(), "POC", color="#ffa726")   # the price with the most volume

avg = sma(close, 20)
plot(avg, "SMA 20")
export(close / avg - 1)
```

```python
# gamma_by_strike — dealers' gamma from an option chain. "options" is a category
# of yours (one file per asset) with one row per reading: time, strikes, gamma (two
# lists, puts below zero): see "Real time" in DATA_SOURCE_TEMPLATE.md.
chain = data_rows("options", latest=True, refresh=param("every", "5m"))
spot = close.iloc[-1]                        # fine here: these drawings are about now

if len(chain):
    now = chain.iloc[0]
    gex = pd.Series(now["gamma"], index=now["strikes"]) * spot ** 2 * 0.01   # $ for a 1% move
    profile(gex, title="GEX by strike", side="right", width=0.3,
            color="#26a69a", negative="#ef5350")
    table({"Call wall": gex.idxmax(), "Put wall": gex.idxmin(), "Net GEX": gex.sum(),
           "Data of": now["time"]}, title="Gamma")
```

## Correct skeleton (copy this)

```python
# sma_deviation — distance of price from the moving average, normalised in ATR.
# Positive = price extended above the average; negative = below.

period = 20
avg = sma(close, period)
distance = close - avg

# normalisation in ATR units: makes the indicator comparable across symbols
# with different prices and volatility
distance_norm = distance / nz(atr(period), 1.0)

plot(distance_norm, "SMA deviation (ATR)", color="#42a5f5", pane="separate",
     style="line")
hline(0.0, color="#5f6b7a")

PRIMITIVE = distance_norm
```

No `import` and no `df`: `close` and `atr` are already there
(`export(distance_norm)` would be the same as the last line).
The warm-up (the first `period` bars at `NaN`) is handled by the functions.

## Second example: RSI with thresholds (separate panel)

```python
# rsi_thresholds — classic RSI with the overbought/oversold lines.

period = 14
rsi_val = rsi(close, period)

plot(rsi_val, "RSI (14)", color="#42a5f5", pane="separate", style="line")

# the thresholds go in the SAME panel as the RSI: pane="separate"
hline(70.0, "Overbought", color="#ff9800", pane="separate")
hline(50.0, "Median",     color="#9e9e9e", pane="separate")
hline(30.0, "Oversold",   color="#f44336", pane="separate")

PRIMITIVE = rsi_val
```

## Typical mistakes

| Symptom                                              | Cause                                            |
|------------------------------------------------------|--------------------------------------------------|
| `import not allowed`                                 | you wrote `import pandas as pd`: remove it, `pd` is already there |
| `SyntaxError` on the first line                      | you pasted markdown or the code-block fences      |
| `name 'df' is not defined`                           | `df` does not exist: use `close`, `high`, ... directly |
| the indicator is not visible                         | `plot(...)` is missing, or the series is all `NaN` |
| it does not appear among the primitives              | the `export(...)` (or `PRIMITIVE = ...`) line is missing |
| `export 'x' is defined twice`                        | two `export(..., "x")`, or `export(s)` and `PRIMITIVE = s` both meant as different values |
| `unknown param(s) ...`                               | a strategy asked for a param the indicator does not declare with `param(...)` |
| `Looks ahead` in the editor log                      | `shift(-n)`, `s.mean()`/`s.max()` of the whole series or `bfill()`: use rolling windows |
| `fp: no order flow for ...` in the log               | the asset has no footprint at this timeframe: on the Data page download its ticks or trades (Dukascopy, dxFeed, a data feed of yours) or load an order-flow file |
| huge values on some symbols                          | normalisation is missing (divide by `atr(...)` or use `roc`) |
| `unexpected keyword argument 'linestyle'`            | a matplotlib parameter that does not exist: `plot`/`hline` only accept title, color, width, pane, style |
| the thresholds appear on the price chart             | `hline` without `pane="separate"` while the indicator is in a separate panel |
| `too many plots (max 12)`                            | more than 12 between `plot` and `hline`             |
| `data: there is no category ...` in the log          | the category does not exist on this computer: create it on the Data page or in Studio › Data sources |
| `data: «macro» is shared between assets`             | say which file: `data_series("macro/VIX")` |
| "data missing" next to the indicator in the legend   | point at it: it says which category, file or key is missing |
| the table or the profile never changes in real time  | no `refresh`, and the source updates once a day (`EVERY_DAYS`) |
| `Looks ahead` with `data_rows(...).iloc[-1]`         | the last row belongs to the last bar only: draw it at a fixed place, do not export it for every bar |

## Check before considering it ready

1. No `import` and no `class` in the file.
2. It opens in the indicator editor of the View page and draws something.
3. The first bars are `NaN` (warm-up), not zeros.
4. It exports its main value: `export(<series>)` (or `PRIMITIVE = <series>`).
5. The Preview of the editor says `Causal`.
