#!/usr/bin/env python3
"""Incongruenze di quota fra gioco e carta regionale (gt87): il terreno del gioco viene da un modello smussato, le quote al suolo della carta
sono misurate. Dove non concordano si guarda perché (muro, terrapieno, piazza rialzata, scarpata) e si corregge com'è nella realtà: tools/salti.py
per i salti netti, tools/ponti.py (RIALZI, ABBASSA) per il resto. Da lanciare in ogni zona nuova PRIMA di disegnare le vie e di nuovo prima di pubblicare.
Uso: python3 tools/rilievo/incongruenze.py [x0 z0 x1 z1] [soglia in metri, 0,8]"""
import json, sys, os, math, collections
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); D = os.path.join(R, 'data-src', 'dbt'); A = [float(v) for v in sys.argv[1:]]
X0, Z0, X1, Z1 = A[:4] if len(A) > 3 else (-1700, -1900, 800, 1000); S = A[4] if len(A) > 4 else .8
mx = lambda lo, la: ((lo - 8.513) * 79738, (44.3375 - la) * 111118); T = {}
def riq(x, z):
    k = (int((x + 6800) // 200), int((z + 2800) // 200))
    if k not in T:
        p = os.path.join(R, 'data', 't', '%d_%d.json' % k); T[k] = json.load(open(p)) if os.path.exists(p) else None
    return T[k]
def alt(x, z):
    t = riq(x, z)
    if not t: return None
    u, v = (x - t['ox']) / 2.5, (z - t['oz']) / 2.5; i, j = min(79, int(u)), min(79, int(v)); f, g = u - i, v - j; h = t['h']; H = lambda a, b: h[b * 81 + a] * .05
    c = (t.get('tz') or {}).get('c', {}).get(str(j * 80 + i))
    q = [H(i, j), H(i + 1, j), H(i, j + 1), H(i + 1, j + 1)]
    return (q[0] * (1 - f) + q[1] * f) * (1 - g) + (q[2] * (1 - f) + q[3] * f) * g, max(q) - min(q), bool(c)
def vicino_strada(x, z):
    t = riq(x, z); best = (99, '')
    for r in t.get('rd') or []:
        p = r[4] if len(r) > 4 else None
        if not p: continue
        for a in range(0, len(p) - 3, 2):
            dx, dz = p[a + 2] - p[a], p[a + 3] - p[a + 1]; L = dx * dx + dz * dz or 1; s = max(0, min(1, ((x - p[a]) * dx + (z - p[a + 1]) * dz) / L)); d = math.hypot(x - p[a] - dx * s, z - p[a + 1] - dz * s)
            if d < best[0]: best = (d, r[0] or '')
    return best
F = json.load(open(os.path.join(D, 'quote.json')))['features']; G = collections.Counter(); O = []; n = 0
for e in F:
    df = (e['properties'].get('definizione') or '').lower()
    if 'suolo' not in df and 'su strada' not in df: G[df] += 1; continue
    lo, la = e['geometry']['coordinates'][:2]; x, z = mx(lo, la)
    if not (X0 < x < X1 and Z0 < z < Z1): continue
    a = alt(x, z)
    if a is None: continue
    n += 1; d = e['properties']['quota'] - a[0]
    if abs(d) >= S: O.append((x, z, d, e['properties']['quota'], a[0], a[1], a[2], *vicino_strada(x, z)))
print('quote al suolo controllate', n, 'oltre', S, 'm:', len(O), '| altre definizioni', dict(G.most_common(4)))
# gruppi di punti vicini (25 m) con lo stesso segno, dal piu' importante: prima quelli su strade e piazze
U = list(range(len(O)))
def r(i):
    while U[i] != i: i = U[i]
    return i
for i in range(len(O)):
    for j in range(i):
        if math.hypot(O[i][0] - O[j][0], O[i][1] - O[j][1]) < 25 and O[i][2] * O[j][2] > 0: U[r(i)] = r(j)
V = [o for o in O if o[7] < 9]; d = sorted(o[2] for o in O); print('sulle vie o a meno di 9 m:', len(V), '| gioco troppo alto', sum(v < 0 for v in d), 'troppo basso', sum(v > 0 for v in d), '| mediana', round(d[len(d) // 2], 1) if d else 0)
K = collections.defaultdict(list)
for i in range(len(O)): K[r(i)].append(O[i])
SV = os.environ.get('VIE')
L = sorted(K.values(), key=lambda g: -sum(abs(o[2]) * (2 if o[7] < 9 else .3) for o in g))
if SV: L = [g for g in L if min(o[7] for o in g) < 9]
for g in L[:int(os.environ.get('N', 45))]:
    m = max(g, key=lambda o: abs(o[2])); s = min(g, key=lambda o: o[7]); print(f"{len(g):3d} punti  peggiore ({m[0]:.0f};{m[1]:.0f}) carta {m[3]:.1f} gioco {m[4]:.1f} ({m[2]:+.1f})  strada a {s[7]:.0f} m {s[8]}" + ('  [salto]' if m[6] else ''))
