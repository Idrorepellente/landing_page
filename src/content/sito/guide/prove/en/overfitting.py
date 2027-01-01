import numpy as np

rng = np.random.default_rng(7)
r = rng.normal(0, 0.01, (1000, 2520))            # 1000 strategies with no edge at all

def sharpe(x):
    return x.mean(axis=1) / x.std(axis=1) * 252 ** 0.5

before, after = sharpe(r[:, :1260]), sharpe(r[:, 1260:])
best = np.argsort(before)[-50:]               # the best 50 over the first 5 years
print(f"{before[best].mean():.2f}  {after[best].mean():.2f}")
