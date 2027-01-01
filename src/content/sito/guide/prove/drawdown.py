import numpy as np

rng = np.random.default_rng(7)
giorno = 0.10 / 252                              # rende il 10% l'anno, oscilla del 10%: Sharpe 1

def misura(anni):
    r = rng.normal(giorno, 0.10 / 252 ** 0.5, (2000, 252 * anni))
    e = np.cumprod(1 + r, axis=1)
    picco = np.maximum(np.maximum.accumulate(e, axis=1), 1)
    sotto = e < picco
    conta, lungo = np.zeros(2000), np.zeros(2000)
    for t in range(e.shape[1]):                  # giorni di fila sotto il massimo
        conta = (conta + 1) * sotto[:, t]
        lungo = np.maximum(lungo, conta)
    return (1 - e / picco).max(axis=1), lungo / 21

for anni in (1, 5, 10, 20):
    dd, mesi = misura(anni)
    print(f"{anni:2d} anni  drawdown {np.median(dd):.0%} / {np.percentile(dd, 95):.0%}  sotto il massimo {np.median(mesi):.0f} mesi")
