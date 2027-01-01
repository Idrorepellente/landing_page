import numpy as np

rng = np.random.default_rng(7)
daily = 0.10 / 252                              # 10% return a year, 10% volatility: Sharpe 1

def measure(years):
    r = rng.normal(daily, 0.10 / 252 ** 0.5, (2000, 252 * years))
    e = np.cumprod(1 + r, axis=1)
    peak = np.maximum(np.maximum.accumulate(e, axis=1), 1)
    below = e < peak
    run, longest = np.zeros(2000), np.zeros(2000)
    for t in range(e.shape[1]):                  # days in a row below the peak
        run = (run + 1) * below[:, t]
        longest = np.maximum(longest, run)
    return (1 - e / peak).max(axis=1), longest / 21

for years in (1, 5, 10, 20):
    dd, months = measure(years)
    print(f"{years:2d} years  drawdown {np.median(dd):.0%} / {np.percentile(dd, 95):.0%}  below the peak {np.median(months):.0f} months")
