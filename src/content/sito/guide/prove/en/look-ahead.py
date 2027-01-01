import numpy as np

rng = np.random.default_rng(7)
r = rng.normal(0, 0.01, (200, 2520))            # 200 random stocks, 10 years
p = np.cumprod(1 + r, axis=1)
average = np.array([np.convolve(x, np.ones(5) / 5)[:2520] for x in p])
signal = np.sign(p - average)                    # above the 5-day average: buy
signal[:, :5] = 0

def sharpe(x):
    return x.mean() / x.std() * 252 ** 0.5

same_day = [sharpe(s * x) for s, x in zip(signal, r)]
next_day = [sharpe(s[:-1] * x[1:]) for s, x in zip(signal, r)]
print(f"{np.mean(same_day):.1f}  {np.mean(next_day):.1f}")
print(f"{sharpe((signal * r).mean(axis=0)):.0f}  {sharpe((signal[:, :-1] * r[:, 1:]).mean(axis=0)):.1f}")
