#!/usr/bin/env python3
"""Cucitura dei riquadri del suolo: dove la stessa linea attraversa il bordo in due punti un po' diversi, i due ricalchi si spostano a metà strada.
Uso: giunte.py [cartella]     elenca quel che si cuce da solo e quel che va sistemato a mano. tools/pianta.py chiama cuci() prima di passare ai metri del mondo.
Lo spostamento è massimo sul bordo e svanisce in 4 m, uguale per tutto quello che c'è lì vicino: niente si strappa."""
import glob, json, os, sys
import numpy as np
LM, HM, W, H = 36, 30, 1536, 1280; S = W / LM; VIC, ENTRO, SFUMA = 10, .45 * S, 4 * S

def punti(e):
    """le liste di punti di un oggetto (i punti veri, non le copie): così si spostano sul posto"""
    t = e[0]; L = lambda q: isinstance(q, list)
    if t in 'MAI': return [e[-1] if isinstance(e[-1][0], list) else e[-2]]
    if t in 'RFN': return [e[-1]]
    if t == 'S': return [e[4]]
    if t in 'ZE': return [e[1]]
    if t == 'C': return [e[3]]
    if t == 'H': return [e[3], e[4]]
    if t == 'T': return [[e[1], e[2]]]
    if t == 'D': return [[e[4]]]
    if t in 'WG': return [[e[2], e[3]]]
    if t == 'P': return [e[2]] + [q for q in e[3:] if L(q)]
    if t == 'O': return [[e[2]] + [q for q in e[3:4] if L(q)]]
    return []

def passaggi(d, lato):
    """dove le linee attraversano un lato: [(posizione lungo il lato, classe, oggetto)]"""
    a, v = {'sx': (0, 0), 'dx': (0, W), 'su': (1, 0), 'giu': (1, H)}[lato]; F = []
    for i, e in enumerate(d['o']):
        if e[0] not in 'MRAIFNSCE': continue
        c = punti(e)[0]; n = len(c); chiuso = e[0] in 'MRAIFN'; bordo = [abs(p[a] - v) < VIC for p in c]
        cl = (e[0], e[1]) if e[0] in 'MRAIFSC' else (e[0],)
        for j in range(n if chiuso else n - 1):
            p, q = c[j], c[(j + 1) % n]; bp, bq = bordo[j], bordo[(j + 1) % n]
            if bp != bq: F.append((float((p if bp else q)[1 - a]), cl, i))
            elif not bp and (p[a] - v) * (q[a] - v) < 0: u = (v - p[a]) / (q[a] - p[a]); F.append((p[1 - a] + (q[1 - a] - p[1 - a]) * u, cl, i))
    return [f for f in F if VIC < f[0] < (W if a else H) - VIC]

def abbina(A, B):
    """coppie dello stesso genere più vicine; prima lo stesso tipo e materiale, poi solo due contorni di superficie qualunque"""
    ST = 'MRAIFN'; C = sorted((abs(a[0] - b[0]) + (0 if a[1] == b[1] else 12), i, j) for i, a in enumerate(A) for j, b in enumerate(B)
                              if abs(a[0] - b[0]) < ENTRO and (a[1] == b[1] or a[1][0] in ST and b[1][0] in ST)); u, v, K = set(), set(), []
    for _, i, j in C:
        if i not in u and j not in v: u.add(i); v.add(j); K.append((A[i][0], B[j][0]))
    return sorted(K), [a for i, a in enumerate(A) if i not in u and not any(abs(a[0] - b[0]) < 8 for b in B)], [b for j, b in enumerate(B) if j not in v and not any(abs(b[0] - a[0]) < 8 for a in A)]

def cuci(D, sposta=True):
    """D: {(x0, z0): ricalco}, cambiati sul posto. Restituisce (cuciti, il salto più grande in cm, quelli che non trovano compagno)"""
    SP = {k: [] for k in D}; n, mx, soli = 0, 0, []
    for (x, z), d in D.items():
        for k2, l1, l2 in (((x + LM, z), 'dx', 'sx'), ((x, z + HM), 'giu', 'su')):
            if k2 not in D: continue
            K, a, b = abbina(passaggi(d, l1), passaggi(D[k2], l2)); n += len(K); mx = max([mx, *(abs(p - q) / S * 100 for p, q in K)])
            soli += [((x, z), l1, *f) for f in a] + [(k2, l2, *f) for f in b]; m = []
            for p, q in K:
                if not m or min(p - m[-1][0], q - m[-1][1]) > 4: m.append((p, q))   # sempre in ordine: due linee vicine non si scavalcano
            if m: P, Q = np.array(m).T; SP[x, z].append((l1, P, (Q - P) / 2)); SP[k2].append((l2, Q, (P - Q) / 2))
    if sposta:
        for k, L in SP.items():
            if not L: continue
            for e in D[k]['o']:
                for c in punti(e):
                    for p in c:
                        o = [0., 0.]
                        for lato, s, v in L:
                            a = 0 if lato in ('sx', 'dx') else 1; q = {'sx': p[0], 'dx': W - p[0], 'su': p[1], 'giu': H - p[1]}[lato]; f = max(0, 1 - max(0, q) / SFUMA); o[1 - a] += float(np.interp(p[1 - a], s, v)) * f * f * (3 - 2 * f)
                        p[0] += o[0]; p[1] += o[1]
    return n, round(mx), soli

if __name__ == '__main__':
    q = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'suolo'); D = {}
    for f in sorted(glob.glob(os.path.join(q, 'g_*.json'))): d = json.load(open(f)); D[d['x0'], d['z0']] = d
    n, mx, soli = cuci(D, False); print('riquadri', len(D), 'linee cucite', n, 'salto più grande cm', mx, 'senza compagno', len(soli))
    for (x, z), l, s, c, i in soli: print(f'  {x}_{z} lato {l} a {round(s)} px: {" ".join(map(str, c))} (oggetto {i})')
