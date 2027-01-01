import numpy as np

rng = np.random.default_rng(7)
n = 1260
r, v = np.empty(n), 0.0001                       # 5 anni, volatilità a grappoli
for t in range(n):
    z = np.sqrt(v) * rng.standard_normal()
    r[t] = 0.0008 + z
    v = 0.000002 + 0.10 * z ** 2 + 0.88 * v

def sharpe(x):
    return x.mean() / x.std() * 252 ** 0.5

def drawdown(x):
    e = np.cumprod(1 + x)
    return (1 - e / np.maximum(np.maximum.accumulate(e), 1)).max()

def rimescola(x, blocco):
    da = rng.integers(0, n, n // blocco)
    return x[(da[:, None] + np.arange(blocco)).ravel() % n]

prove = [rimescola(r, 21) for _ in range(5000)]  # blocchi di un mese di borsa
dd = np.percentile([drawdown(x) for x in prove], [50, 95])
sh = np.percentile([sharpe(x) for x in prove], [5, 95])
print(f"storia     drawdown {drawdown(r):.0%}  Sharpe {sharpe(r):.2f}")
print(f"5000 prove drawdown {dd[0]:.0%} / {dd[1]:.0%}  Sharpe da {sh[0]:.2f} a {sh[1]:.2f}")
