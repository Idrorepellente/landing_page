from math import e, sqrt
from statistics import NormalDist

N = NormalDist()
EULERO = 0.5772156649

def soglia(prove, dispersione):
    """Lo Sharpe che il migliore di `prove` tentativi raggiunge per caso."""
    if prove == 1:
        return 0.0
    return dispersione * ((1 - EULERO) * N.inv_cdf(1 - 1 / prove)
                          + EULERO * N.inv_cdf(1 - 1 / (prove * e)))

def deflazionato(sharpe, prove, dispersione, giorni, asimmetria, curtosi):
    s, s0 = sharpe / sqrt(252), soglia(prove, dispersione) / sqrt(252)
    errore = sqrt(1 - asimmetria * s + (curtosi - 1) / 4 * s ** 2)
    return N.cdf((s - s0) * sqrt(giorni - 1) / errore)

for prove in (1, 10, 100, 1000):
    d = deflazionato(1.2, prove, 0.5, 1260, -0.5, 6)
    print(f"{prove:>5}  soglia {soglia(prove, 0.5):.2f}  DSR {d:.0%}")
