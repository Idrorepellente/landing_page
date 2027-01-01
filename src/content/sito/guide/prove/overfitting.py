import numpy as np

rng = np.random.default_rng(7)
r = rng.normal(0, 0.01, (1000, 2520))            # 1000 strategie senza alcun vantaggio

def sharpe(x):
    return x.mean(axis=1) / x.std(axis=1) * 252 ** 0.5

prima, dopo = sharpe(r[:, :1260]), sharpe(r[:, 1260:])
migliori = np.argsort(prima)[-50:]               # le 50 migliori sui primi 5 anni
print(f"{prima[migliori].mean():.2f}  {dopo[migliori].mean():.2f}")
