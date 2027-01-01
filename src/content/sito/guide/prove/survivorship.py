import numpy as np

rng = np.random.default_rng(7)
mercato = rng.normal(0.0004, 0.01, 2520)
r = mercato + rng.normal(0, 0.015, (500, 2520))  # 500 titoli, stesso rendimento atteso
p = np.cumprod(1 + r, axis=1)
usciti = p.min(axis=1) < 0.30                    # chi perde il 70% esce dall'indice

def annuo(finale):
    return finale ** (1 / 10) - 1

print(usciti.sum())
print(f"{annuo(p[:, -1].mean()):.1%}  {annuo(p[~usciti, -1].mean()):.1%}")
