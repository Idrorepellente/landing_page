import numpy as np

rng = np.random.default_rng(7)
n = 2520                                         # 10 anni di borsa
r = np.empty((200, n))                           # 200 mercati simulati, con un po' di tendenza
r[:, 0] = 0
for t in range(1, n):
    r[:, t] = 0.0002 + 0.08 * r[:, t - 1] + rng.normal(0, 0.01, 200)
p = np.cumprod(1 + r, axis=1)

dentro = np.zeros_like(p)                        # dentro se il prezzo è sopra la media a 10 giorni
for t in range(9, n):
    dentro[:, t] = p[:, t] > p[:, t - 9:t + 1].mean(axis=1)
ieri = np.hstack([np.zeros((200, 1)), dentro[:, :-1]])   # si decide oggi, si guadagna da domani
scambi = np.abs(np.diff(ieri, axis=1, prepend=0))

print(f"operazioni all'anno: {scambi.sum(axis=1).mean() / 10:.0f}")
for costo in (0, 0.0005, 0.001, 0.002):
    netto = ieri * r - scambi * costo
    annuo = np.prod(1 + netto, axis=1) ** (1 / 10) - 1
    print(f"costo {costo:.2%}  rendimento annuo {np.median(annuo):.1%}")
