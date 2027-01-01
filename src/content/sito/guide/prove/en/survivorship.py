import numpy as np

rng = np.random.default_rng(7)
market = rng.normal(0.0004, 0.01, 2520)
r = market + rng.normal(0, 0.015, (500, 2520))  # 500 stocks, same expected return
p = np.cumprod(1 + r, axis=1)
gone = p.min(axis=1) < 0.30                    # those that lose 70% leave the index

def annual(final):
    return final ** (1 / 10) - 1

print(gone.sum())
print(f"{annual(p[:, -1].mean()):.1%}  {annual(p[~gone, -1].mean()):.1%}")
