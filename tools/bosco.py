"""Il terreno sotto gli alberi (gt61), dalla classificazione dell'ortofoto (tools/orto_dati.py).

Prima ogni chioma misurata aveva sotto il prato chiaro: nei riquadri con l'ortofoto i boschi stavano sul verde chiaro, in quelli
senza sul sottobosco scuro, e dall'alto si vedevano chiazze coi bordi dritti dei riquadri. Regola: conta quanto è fitto attorno.
Alberi radi (giardini, viali, uliveti): prato. Bosco: sottobosco, cioè il colore di base. In mezzo sfuma.
"""
import numpy as np
from scipy import ndimage

SIG = 7.0      # metri: raggio in cui si guarda quanto sono fitte le chiome


def fitto(CLS, i, j, tile=200.0):
    """quanta chioma c'è attorno a ogni pixel del riquadro (0..1), guardando anche nei riquadri accanto"""
    C = CLS[(i, j)]; n = C.shape[0]; k = n / tile; m = int(round(SIG * k * 2.5)); q = max(1, int(round(k)))
    P = np.pad((C == 2).astype(np.float32), m, mode='reflect')
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            V = CLS.get((i + a, j + b)) if a or b else None
            if V is None: continue
            si = slice(0, m) if a < 0 else slice(m + n, None) if a > 0 else slice(m, m + n); sj = slice(0, m) if b < 0 else slice(m + n, None) if b > 0 else slice(m, m + n)
            ti = slice(n - m, n) if a < 0 else slice(0, m) if a > 0 else slice(None); tj = slice(n - m, n) if b < 0 else slice(0, m) if b > 0 else slice(None)
            P[sj, si] = V[tj, ti] == 2
    return ndimage.gaussian_filter(P, SIG * k, truncate=2.4)[m:m + n, m:m + n]


def bosco(d):
    """0 alberi radi, 1 bosco"""
    t = np.clip((d - 0.42) / 0.3, 0, 1); return t * t * (3 - 2 * t)
