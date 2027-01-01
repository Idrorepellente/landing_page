import numpy as np

rng = np.random.default_rng(7)

def sharpe(x):
    return x.mean() / x.std() * 252 ** 0.5

def media(p, n):
    c = np.concatenate([[0], np.cumsum(p)])
    return np.concatenate([np.full(n - 1, np.nan), (c[n:] - c[:-n]) / n])

coppie = [(a, b) for a in (5, 10, 15, 20, 30, 40)
          for b in (20, 30, 40, 50, 75, 100, 150, 200) if a < b]
tutto, fuori = [], []
for _ in range(60):                              # 60 mercati casuali di 10 anni
    r = rng.normal(0, 0.01, 2720)
    p = np.cumprod(1 + r)
    s = np.array([np.sign(media(p, a) - media(p, b))[199:-1] * r[200:] for a, b in coppie])
    tutto.append(max(sharpe(x) for x in s))      # la coppia migliore, scelta su tutta la storia
    pezzi = []
    for t in range(504, 2520, 126):              # scelta su 2 anni, misurata sui 6 mesi dopo
        k = np.argmax([sharpe(x[t - 504:t]) for x in s])
        pezzi.append(s[k][t:t + 126])
    fuori.append(sharpe(np.concatenate(pezzi)))
print(len(coppie), f"{np.mean(tutto):.2f}  {np.mean(fuori):.2f}")
