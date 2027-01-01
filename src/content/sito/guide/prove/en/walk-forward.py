import numpy as np

rng = np.random.default_rng(7)

def sharpe(x):
    return x.mean() / x.std() * 252 ** 0.5

def average(p, n):
    c = np.concatenate([[0], np.cumsum(p)])
    return np.concatenate([np.full(n - 1, np.nan), (c[n:] - c[:-n]) / n])

pairs = [(a, b) for a in (5, 10, 15, 20, 30, 40)
          for b in (20, 30, 40, 50, 75, 100, 150, 200) if a < b]
full, outside = [], []
for _ in range(60):                              # 60 random 10-year markets
    r = rng.normal(0, 0.01, 2720)
    p = np.cumprod(1 + r)
    s = np.array([np.sign(average(p, a) - average(p, b))[199:-1] * r[200:] for a, b in pairs])
    full.append(max(sharpe(x) for x in s))      # the best pair, chosen on the full history
    pieces = []
    for t in range(504, 2520, 126):              # chosen on 2 years, measured on the next 6 months
        k = np.argmax([sharpe(x[t - 504:t]) for x in s])
        pieces.append(s[k][t:t + 126])
    outside.append(sharpe(np.concatenate(pieces)))
print(len(pairs), f"{np.mean(full):.2f}  {np.mean(outside):.2f}")
