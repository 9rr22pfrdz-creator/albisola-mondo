# misurare una via SENZA incollare foto: uno scatto alla volta, visto dall'alto e girato lungo l'asse, col righello di traverso (metri dallo scatto)
#   sezione.py NOME x0,z0 x1,z1 [x2,z2 ...] [passo]     -> s3/sez_NOME_K.jpg  (4 scatti a foglio: suolo a sinistra, via vista in avanti e i due lati a destra)
# A sinistra nell'immagine sta la sinistra di chi va dal primo punto all'ultimo. Il righello parte dallo scatto: contano le DISTANZE fra bordo, riga e muro, non la posizione.
import sys, numpy as np, cv2
from pannello3 import *
import viste
nome = sys.argv[1]; P = np.array([list(map(float, a.split(','))) for a in sys.argv[2:] if ',' in a]); passo = next((float(a) for a in sys.argv[2:] if ',' not in a), 8.)
PPM, LA, LU = 40, 11.5, 5.0
Q = np.array(E['Q'])[:, [0, 2]]; seg = np.diff(P, axis=0); L = np.hypot(*seg.T); cum = np.r_[0, np.cumsum(L)]; S = []
for i, q in enumerate(Q):
    if not BU[i]: continue
    b = min(((np.hypot(*(q - (P[k] + seg[k] * t))), cum[k] + L[k] * t, k) for k in range(len(seg)) for t in [np.clip((q - P[k]) @ seg[k] / L[k] ** 2, 0, 1)]), key=lambda v: v[0])
    if b[0] < 5.5: S.append((b[1], AF.get(E['K'][i], 12), i, b[2], b[0]))
S.sort(); T = []; u0 = -99
for s, a, i, k, d in S:   # il piu' affidabile in ogni passo
    if T and s - T[-1][0] < passo:
        if a < T[-1][1] and s - (T[-2][0] if len(T) > 1 else -99) > passo * .6: T[-1] = (s, a, i, k, d)
        continue
    T.append((s, a, i, k, d))
print(nome, 'lunga', round(cum[-1], 1), 'scatti', len(S), 'scelti', len(T)); fogli = []
for s, a, i, k, d in T:
    n, f = E['K'][i]; u = seg[k] / L[k]; r = np.array([-u[1], u[0]]); w, h = int(LA * 2 * PPM), int(LU * 2 * PPM); x, y = np.meshgrid((np.arange(w) - w / 2) / PPM, (h / 2 - np.arange(h)) / PPM)
    p = fondo(i); X = u[0] * y + r[0] * x; Z = u[1] * y + r[1] * x; o = colori(i, X, p[0] + p[1] * X + p[2] * Z, Z); t = TI['%s_%d' % (n, f)]; o = np.clip(o * np.array(t[:3]), 0, 255).astype(np.uint8)
    for m in range(-11, 12):
        c = int((m + LA) * PPM); cv2.line(o, (c, 0), (c, 12 if m % 5 else 26), (0, 0, 255), 2); cv2.line(o, (c, h), (c, h - (12 if m % 5 else 26)), (0, 0, 255), 2); cv2.putText(o, str(m), (c - 8, 42), 0, .5, (0, 0, 255), 1, 16)
    cv2.putText(o, '%s_%d  s=%.1f  q=(%.1f, %.1f)  asse %.1f' % (n[-6:], f, s, *Q[i], d), (8, h - 34), 0, .55, (0, 0, 255), 2, 16)
    def guarda(az, fov, W, H, su):
        F = W / 2 / np.tan(np.radians(fov / 2)); a_, b_ = np.meshgrid((np.arange(W) - W / 2) / F, (np.arange(H) - H / 2) / F - su); av = np.array([np.sin(az), -np.cos(az)]); de = np.array([np.cos(az), np.sin(az)])
        g = colori(i, av[0] + a_ * de[0], -b_, av[1] + a_ * de[1]); return np.clip(g * np.array(t[:3]), 0, 255).astype(np.uint8)
    az = np.arctan2(u[0], -u[1]); fogli.append(np.hstack([o, guarda(az, 100, 520, h, -.1), guarda(az - np.pi / 2, 95, 340, h, -.15), guarda(az + np.pi / 2, 95, 340, h, -.15)]))
for k in range(0, len(fogli), 4): cv2.imwrite('s3/sez_%s_%d.jpg' % (nome, k // 4), np.vstack(fogli[k:k + 4]), [1, 86])
