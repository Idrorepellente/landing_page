import numpy as np

rng = np.random.default_rng(7)
r = rng.normal(0, 0.01, (200, 2520))            # 200 titoli casuali, 10 anni
p = np.cumprod(1 + r, axis=1)
media = np.array([np.convolve(x, np.ones(5) / 5)[:2520] for x in p])
segnale = np.sign(p - media)                    # sopra la media a 5 giorni: compro
segnale[:, :5] = 0

def sharpe(x):
    return x.mean() / x.std() * 252 ** 0.5

stesso_giorno = [sharpe(s * x) for s, x in zip(segnale, r)]
giorno_dopo = [sharpe(s[:-1] * x[1:]) for s, x in zip(segnale, r)]
print(f"{np.mean(stesso_giorno):.1f}  {np.mean(giorno_dopo):.1f}")
print(f"{sharpe((segnale * r).mean(axis=0)):.0f}  {sharpe((segnale[:, :-1] * r[:, 1:]).mean(axis=0)):.1f}")
