#!/usr/bin/env python3
"""Incongruenze di quota fra gioco e carta regionale (gt87, corretto con la gt88). Il terreno del gioco viene da un modello smussato, le quote della carta sono misurate.
Tre misure, che non valgono allo stesso modo:
  via      bordi delle strade in 3D (aree_str, misto): valgono nel punto, precisi al decimetro;
  punto    quote al suolo isolate: valgono nel punto;
  palazzo  quote al suolo scritte su un vertice di una casa (5 su 6): sono la base della casa, spesso il punto basso, NON il terreno di quel vertice. Contano solo se cadono fuori
           da tutto il terreno attorno alla casa (altrimenti in pendenza sono falsi allarmi: provato sui bordi delle vie misurati).
Dove non concordano si guarda perche' (muro, terrapieno, piazza rialzata, scarpata, casa interrata) con carta, ortofoto e foto, e si corregge com'e' nella realta': tools/salti.py per i salti netti,
tools/ponti.py (RIALZI, ABBASSA) per il resto. Da lanciare in ogni zona nuova PRIMA di disegnare le vie e di nuovo prima di pubblicare.
Uso: [VIE=1 solo vicino alle vie] [N=righe] python3 tools/rilievo/incongruenze.py [x0 z0 x1 z1] [soglia in metri, 0,8]"""
import json, sys, os, math, collections
from shapely.geometry import Polygon, Point
from shapely import STRtree
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); D = os.path.join(R, 'data-src', 'dbt'); T = {}
mx = lambda lo, la: ((lo - 8.513) * 79738, (44.3375 - la) * 111118)
def riq(x, z):
    k = (int((x + 6800) // 200), int((z + 2800) // 200))
    if k not in T:
        p = os.path.join(R, 'data', 't', '%d_%d.json' % k); T[k] = json.load(open(p)) if os.path.exists(p) else None
    return T[k]
def dentro(x, z, r):
    k = False; n = len(r); j = n - 2
    for i in range(0, n, 2):
        if (r[i + 1] > z) != (r[j + 1] > z) and x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]: k = not k
        j = i
    return k
def alt(x, z):   # quota del terreno nel gioco; None fuori dalla mappa
    t = riq(x, z)
    if not t: return None
    u, v = (x - t['ox']) / 2.5, (z - t['oz']) / 2.5; i, j = min(79, int(u)), min(79, int(v)); f, g = u - i, v - j; h = t['h']; C = (t.get('tz') or {}).get('c', {}).get(str(j * 80 + i))
    if C:   # cella tagliata da un muro (js/salti.js): conta la zona in cui cade il punto
        for c in C:
            if c[0] < 0 or c is C[-1] or dentro(x, z, t['tz']['r'][c[0]]): return (c[1] + (c[2] - c[1]) * f + (c[3] - c[1]) * g if f + g <= 1 else c[4] + (c[3] - c[4]) * (1 - f) + (c[2] - c[4]) * (1 - g)) / 20
    H = lambda a, b: h[b * 81 + a] * .05
    return (H(i, j) * (1 - f) + H(i + 1, j) * f) * (1 - g) + (H(i, j + 1) * (1 - f) + H(i + 1, j + 1) * f) * g
def salto(x, z):
    t = riq(x, z); return bool(t and str(int((z - t['oz']) / 2.5) * 80 + int((x - t['ox']) / 2.5)) in (t.get('tz') or {}).get('c', {}))
def vicino_strada(x, z):
    t = riq(x, z); best = (99, '')
    for r in (t or {}).get('rd') or []:
        p = r[4] if len(r) > 4 else None
        if not p: continue
        for a in range(0, len(p) - 3, 2):
            dx, dz = p[a + 2] - p[a], p[a + 3] - p[a + 1]; L = dx * dx + dz * dz or 1; s = max(0, min(1, ((x - p[a]) * dx + (z - p[a + 1]) * dz) / L)); d = math.hypot(x - p[a] - dx * s, z - p[a + 1] - dz * s)
            if d < best[0]: best = (d, r[0] or '')
    return best
def carta(f): return json.load(open(os.path.join(D, f + '.json')))['features']
def anelli(c):
    if isinstance(c[0][0], (int, float)): yield c
    else:
        for q in c: yield from anelli(q)
def cerca(X0, Z0, X1, Z1, S=.8):
    dentro = lambda x, z: X0 < x < X1 and Z0 < z < Z1; B = []; O = []; n = collections.Counter()
    for i in range(int((X0 + 6800) // 200), int((X1 + 6800) // 200) + 1):
        for j in range(int((Z0 + 2800) // 200), int((Z1 + 2800) // 200) + 1):
            t = riq(-6799 + i * 200, -2799 + j * 200)
            for b in (t or {}).get('b', []):
                if len(b['r']) > 5: B.append((Polygon(list(zip(b['r'][::2], b['r'][1::2]))), b['id']))
    TB = STRtree([b[0] for b in B])
    for e in carta('quote'):
        df = (e['properties'].get('definizione') or '').lower()
        if not df.startswith(('al suolo', 'su strada')): continue
        x, z = mx(*e['geometry']['coordinates'][:2]); q = e['properties']['quota']; g = alt(x, z) if dentro(x, z) else None
        if g is None: continue
        c = min(((B[k][0].distance(Point(x, z)), k) for k in TB.query(Point(x, z).buffer(1))), default=(9, 0))
        if c[0] < .6:
            P, chi = B[c[1]]; m = max(12, int(P.exterior.length / 1.5)); A = P.buffer(1.2).exterior; h = [alt(*A.interpolate(k / m, normalized=True).coords[0]) for k in range(m)]; h = [v for v in h if v is not None] or [g]
            n['palazzo'] += 1; d = q - min(h) if q < min(h) else q - max(h) if q > max(h) else 0; tipo = 'palazzo ' + str(chi); g = q - d
        else: n['punto'] += 1; d = q - g; tipo = 'punto'
        if abs(d) >= S: O.append((x, z, d, q, g, tipo))
    for f in ('aree_str', 'misto'):
        for e in carta(f):
            s = (e['properties'].get('def_sede') or '').lower(); l = (e['properties'].get('def_livello') or '').lower()
            if 'ponte' in s or 'galler' in s or l.startswith('in '): continue
            for r in anelli(e['geometry']['coordinates']):
                P = [(*mx(c[0], c[1]), c[2]) for c in r]
                if not any(dentro(*p[:2]) for p in P): continue
                for a, b in zip(P, P[1:]):
                    m = max(1, int(math.dist(a[:2], b[:2]) // 5))
                    for k in range(m):
                        x, z, q = (a[i] + (b[i] - a[i]) * k / m for i in range(3)); g = alt(x, z) if dentro(x, z) else None
                        if g is None: continue
                        n['via'] += 1
                        if abs(q - g) >= S: O.append((x, z, q - g, q, g, 'via'))
    return O, n
def gruppi(O, r=20):   # punti vicini con lo stesso segno
    U = list(range(len(O))); T_ = STRtree([Point(o[0], o[1]) for o in O])
    def f(i):
        while U[i] != i: U[i] = U[U[i]]; i = U[i]
        return i
    for i, o in enumerate(O):
        for j in T_.query(Point(o[0], o[1]).buffer(r)):
            if j < i and O[j][2] * o[2] > 0: U[f(i)] = f(j)
    K = collections.defaultdict(list)
    for i in range(len(O)): K[f(i)].append(O[i])
    return list(K.values())
if __name__ == '__main__':
    A = [float(v) for v in sys.argv[1:]]; Z = A[:4] if len(A) > 3 else (-1700, -1900, 800, 1000); S = A[4] if len(A) > 4 else .8
    O, n = cerca(*Z, S); k = collections.Counter(o[5].split()[0] for o in O); print('controllati', dict(n), '| oltre', S, 'm', dict(k)); G = []
    for g in gruppi(O):
        m = max(g, key=lambda o: abs(o[2])); s = min((vicino_strada(o[0], o[1]) for o in g[:40]), key=lambda s: s[0]); G.append((sum(abs(o[2]) for o in g) * (1 if s[0] < 12 else .2), g, m, s))
    if os.environ.get('VIE'): G = [q for q in G if q[3][0] < 12]
    for _, g, m, s in sorted(G, key=lambda q: -q[0])[:int(os.environ.get('N', 45))]:
        c = collections.Counter(o[5].split()[0] for o in g); print(f"{' '.join(f'{v} {t}' for t, v in c.items()):28s} peggiore ({m[0]:.0f};{m[1]:.0f}) carta {m[3]:.1f} gioco {m[4]:.1f} ({m[2]:+.1f}) {m[5]}  strada a {s[0]:.0f} m {s[1]}" + ('  [salto]' if salto(m[0], m[1]) else ''))
