import numpy as np

rng = np.random.default_rng(7)
n = 2520                                         # 10 years of trading days
r = np.empty((200, n))                           # 200 simulated markets, with a little trend
r[:, 0] = 0
for t in range(1, n):
    r[:, t] = 0.0002 + 0.08 * r[:, t - 1] + rng.normal(0, 0.01, 200)
p = np.cumprod(1 + r, axis=1)

inside = np.zeros_like(p)                        # in when the price is above its 10-day average
for t in range(9, n):
    inside[:, t] = p[:, t] > p[:, t - 9:t + 1].mean(axis=1)
held = np.hstack([np.zeros((200, 1)), inside[:, :-1]])   # decide today, earn from tomorrow
trades = np.abs(np.diff(held, axis=1, prepend=0))

print(f"trades per year: {trades.sum(axis=1).mean() / 10:.0f}")
for cost in (0, 0.0005, 0.001, 0.002):
    net = held * r - trades * cost
    annual = np.prod(1 + net, axis=1) ** (1 / 10) - 1
    print(f"cost {cost:.2%}  annual return {np.median(annual):.1%}")
