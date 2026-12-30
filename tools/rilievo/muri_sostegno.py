#!/usr/bin/env python3
"""Muri di sostegno lungo le vie: carta regionale contro gioco (gt88). E' il controllo che avrebbe scoperto Piazzale Marinetti: per ogni muro di sostegno a meno di R metri da una via prende la quota
della cima (carta) e, a 2,5 m di qua e di la', il terreno del gioco: il lato alto deve arrivare quasi alla cima, il lato basso stare ai piedi. Segnala i muri dove il dislivello del gioco e' molto piu'
piccolo di quello vero (terreno smussato) e dice se li' il gioco disegna un muro. Uso: [N=righe] python3 tools/rilievo/muri_sostegno.py [x0 z0 x1 z1]"""
import sys, os, math, collections
from shapely.geometry import LineString, Point
from shapely import STRtree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import incongruenze as I
A = [float(v) for v in sys.argv[1:5]]; Z = A if len(A) == 4 else [-1700, -1900, 800, 1000]; R = 11
def muri_gioco():
    L = []
    for i in range(int((Z[0] + 6800) // 200), int((Z[2] + 6800) // 200) + 1):
        for j in range(int((Z[1] + 2800) // 200), int((Z[3] + 2800) // 200) + 1):
            t = I.riq(-6799 + i * 200, -2799 + j * 200) or {}
            for w in t.get('wl', []) + (t.get('pv') or {}).get('wl', []):
                p = next((q for q in w if isinstance(q, list)), []); st = 3 if 9 <= w[0] <= 13 else 2
                if len(p) >= 2 * st: L.append(LineString([(p[k], p[k + 1]) for k in range(0, len(p) - st + 1, st)]))
            for m in (t.get('tz') or {}).get('m', []): L.append(LineString([(m[3][k], m[3][k + 1]) for k in range(0, len(m[3]) - 3, 4)]))
    return L
def controlla():
    G = muri_gioco(); T = STRtree(G) if G else None; out = []
    for e in I.carta('sostegni'):
        if e['properties']['def_tipo'].startswith('Terr'): pass
        c = e['geometry']['coordinates']
        for r in I.anelli([c] if e['geometry']['type'] == 'LineString' else c):
            P = [(*I.mx(q[0], q[1]), q[2]) for q in r]
            if not any(Z[0] < p[0] < Z[2] and Z[1] < p[1] < Z[3] for p in P): continue
            for a, b in zip(P, P[1:]):
                l = math.dist(a[:2], b[:2]); n = max(1, round(l / 4))
                if l < .5: continue
                nx, nz = -(b[1] - a[1]) / l, (b[0] - a[0]) / l
                for k in range(n):
                    x, z, y = (a[i] + (b[i] - a[i]) * (k + .5) / n for i in range(3))
                    if not (Z[0] < x < Z[2] and Z[1] < z < Z[3]): continue
                    d, via = I.vicino_strada(x, z)
                    if d > R: continue
                    h = [I.alt(x + nx * o, z + nz * o) for o in (-5, -2.5, 2.5, 5)]
                    if None in h: continue
                    su, giu = max(h[1], h[2]), min(h[0], h[3]); vero = y - giu
                    if vero < 1.2 or vero > 14: continue
                    s = LineString([(x - nx * 2.5, z - nz * 2.5), (x + nx * 2.5, z + nz * 2.5)]); ha = bool(T and any(G[q].intersects(s) for q in T.query(s)))
                    out.append((x, z, y - su, vero, max(h) - giu, ha, via, d, l / n))
    return out
if __name__ == '__main__':
    O = controlla(); m = sum(o[8] for o in O); print('muri di sostegno a meno di', R, 'm dalle vie:', round(m), 'm | col muro disegnato', round(sum(o[8] for o in O if o[5])), 'm | dislivello del gioco sotto i 2/3 del vero', round(sum(o[8] for o in O if o[4] < .66 * o[3])), 'm | cima oltre 1,3 m sopra il terreno dietro', round(sum(o[8] for o in O if o[2] > 1.3)))
    V = [o for o in O if (o[2] > 1.3 or not o[5]) and o[3] > 1.6]; K = []
    for o in sorted(V, key=lambda o: -o[3]):
        for g in K:
            if any(math.hypot(o[0] - q[0], o[1] - q[1]) < 14 for q in g): g.append(o); break
        else: K.append([o])
    for g in sorted(K, key=lambda g: -sum(q[3] * q[8] for q in g))[:int(os.environ.get('N', 50))]:
        q = max(g, key=lambda q: q[3]); print(f"{sum(p[8] for p in g):4.0f} m  ({q[0]:.0f};{q[1]:.0f}) muro alto {q[3]:.1f}, nel gioco il terreno sale {q[4]:.1f}, cima {q[2]:+.1f} sul terreno dietro, muro disegnato {sum(p[5] for p in g) * 100 // len(g)}%  {q[6]} a {q[7]:.0f} m")
