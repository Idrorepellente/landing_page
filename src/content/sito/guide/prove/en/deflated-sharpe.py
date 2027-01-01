from math import e, sqrt
from statistics import NormalDist

N = NormalDist()
EULER = 0.5772156649

def threshold(trials, spread):
    """The Sharpe that the best of `trials` attempts reaches by luck."""
    if trials == 1:
        return 0.0
    return spread * ((1 - EULER) * N.inv_cdf(1 - 1 / trials)
                     + EULER * N.inv_cdf(1 - 1 / (trials * e)))

def deflated(sharpe, trials, spread, days, skew, kurtosis):
    s, s0 = sharpe / sqrt(252), threshold(trials, spread) / sqrt(252)
    error = sqrt(1 - skew * s + (kurtosis - 1) / 4 * s ** 2)
    return N.cdf((s - s0) * sqrt(days - 1) / error)

for trials in (1, 10, 100, 1000):
    d = deflated(1.2, trials, 0.5, 1260, -0.5, 6)
    print(f"{trials:>5}  threshold {threshold(trials, 0.5):.2f}  DSR {d:.0%}")
