import numpy as np

rng = np.random.default_rng(7)
mu, sigma = 0.08, 0.16                           # rendimento sopra la liquidità e volatilità, annui
kelly = mu / sigma ** 2                          # 3,125: leva di Kelly
r = rng.normal(mu / 252, sigma / 252 ** 0.5, (2000, 5040))   # 2000 storie di 20 anni

for quota in (0.25, 0.5, 1, 2):
    e = np.cumprod(1 + quota * kelly * r, axis=1)
    picco = np.maximum(np.maximum.accumulate(e, axis=1), 1)
    crescita = np.median(e[:, -1]) ** (1 / 20) - 1
    perdita = np.median((1 - e / picco).max(axis=1))
    print(f"{quota:>4}  leva {quota * kelly:.2f}  crescita {crescita:.1%}  drawdown {perdita:.0%}")
