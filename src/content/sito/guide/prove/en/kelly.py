import numpy as np

rng = np.random.default_rng(7)
mu, sigma = 0.08, 0.16                           # return above cash and volatility, annual
kelly = mu / sigma ** 2                          # 3.125: the Kelly leverage
r = rng.normal(mu / 252, sigma / 252 ** 0.5, (2000, 5040))   # 2000 histories of 20 years

for fraction in (0.25, 0.5, 1, 2):
    e = np.cumprod(1 + fraction * kelly * r, axis=1)
    peak = np.maximum(np.maximum.accumulate(e, axis=1), 1)
    growth = np.median(e[:, -1]) ** (1 / 20) - 1
    loss = np.median((1 - e / peak).max(axis=1))
    print(f"{fraction:>4}  leverage {fraction * kelly:.2f}  growth {growth:.1%}  drawdown {loss:.0%}")
