import numpy as np

vol = np.array([0.16, 0.18, 0.06])               # azioni USA, azioni Europa, obbligazioni
corr = np.array([[1, 0.8, 0.1], [0.8, 1, 0.1], [0.1, 0.1, 1]])
S = np.outer(vol, vol) * corr
w = np.array([0.45, 0.15, 0.40])                 # pesi di mercato
delta, tau = 2.5, 0.05

pi = delta * S @ w                               # rendimenti impliciti nei pesi di mercato
P, Q = np.array([[-1.0, 1.0, 0.0]]), np.array([0.02])    # vista: Europa +2% sugli USA
omega = P @ (tau * S) @ P.T                      # incertezza della vista
mu = pi + tau * S @ P.T @ np.linalg.solve(P @ (tau * S) @ P.T + omega, Q - P @ pi)
print("Black-Litterman", np.linalg.solve(delta * S, mu).round(2))

secca = pi.copy()
secca[1] = pi[0] + 0.02                          # la stessa vista presa come certezza
print("Media-varianza ", np.linalg.solve(delta * S, secca).round(2))
