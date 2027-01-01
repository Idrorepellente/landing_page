import numpy as np

vol = np.array([0.16, 0.18, 0.06])               # US stocks, European stocks, bonds
corr = np.array([[1, 0.8, 0.1], [0.8, 1, 0.1], [0.1, 0.1, 1]])
S = np.outer(vol, vol) * corr
w = np.array([0.45, 0.15, 0.40])                 # market weights
delta, tau = 2.5, 0.05

pi = delta * S @ w                               # returns implied by the market weights
P, Q = np.array([[-1.0, 1.0, 0.0]]), np.array([0.02])    # view: Europe +2% over the US
omega = P @ (tau * S) @ P.T                      # uncertainty of the view
mu = pi + tau * S @ P.T @ np.linalg.solve(P @ (tau * S) @ P.T + omega, Q - P @ pi)
print("Black-Litterman", np.linalg.solve(delta * S, mu).round(2))

certain = pi.copy()
certain[1] = pi[0] + 0.02                          # the same view taken as a certainty
print("Mean-variance  ", np.linalg.solve(delta * S, certain).round(2))
