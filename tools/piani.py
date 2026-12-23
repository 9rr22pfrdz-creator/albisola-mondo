#!/usr/bin/env python3
"""Piani piccoli (tools/piani.json) stesi sul terreno dei riquadri già scritti: sagrati, rampe e vialetti che il rilievo a
maglie di 2,5 m arrotonda (una piazza piana davanti a una facciata diventa uno scivolo). Cambia solo le quote (d.h, in
ventesimi di metro) dei nodi della griglia che cadono nel poligono, anche sul bordo comune a due riquadri.
Ripetibile: il riquadro tiene in "pia" le quote di prima ([nodo, quota, …]); rilanciato, le rimette a posto e riparte.
Va dopo tools/spianate.py e prima di suoli, alberate e arredo.  Uso: python3 tools/piani.py   (meno di un secondo)"""
import json, math, os, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(ROOT, 'data')
META = json.load(open(os.path.join(D, 'meta.json'))); X0, Z0, T, GS = META['x0'], META['z0'], META['tile'], META['gs']; N = round(T / GS) + 1
CFG = json.load(open(os.path.join(ROOT, 'tools', 'piani.json')))['piani']


def dentro(r, x, z):
    d = False; n = len(r)
    for i in range(0, n, 2):
        j = (i - 2) % n
        if (r[i + 1] > z) != (r[j + 1] > z) and x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]: d = not d
    return d


def quota(q):
    if not isinstance(q, list): return lambda x, z: q
    (x0, z0, a), (x1, z1, b), (x2, z2, c) = q; e = (x1 - x0) * (z2 - z0) - (x2 - x0) * (z1 - z0)
    gx = ((b - a) * (z2 - z0) - (c - a) * (z1 - z0)) / e; gz = ((c - a) * (x1 - x0) - (b - a) * (x2 - x0)) / e
    return lambda x, z: a + gx * (x - x0) + gz * (z - z0)


W = {}
for p in CFG:
    r, f = p['r'], quota(p['q'])
    for i in range(math.floor((min(r[::2]) - X0) / GS), math.ceil((max(r[::2]) - X0) / GS) + 1):
        for j in range(math.floor((min(r[1::2]) - Z0) / GS), math.ceil((max(r[1::2]) - Z0) / GS) + 1):
            x, z = X0 + i * GS, Z0 + j * GS
            if dentro(r, x, z): W[i, j] = round(f(x, z), 2)
per = {}
for (i, j), y in W.items():
    for a in {i // (N - 1), (i - 1) // (N - 1)}:
        for b in {j // (N - 1), (j - 1) // (N - 1)}:
            u, v = i - a * (N - 1), j - b * (N - 1)
            if 0 <= u < N and 0 <= v < N: per.setdefault((a, b), {})[v * N + u] = y
fatti = 0
for f in glob.glob(os.path.join(D, 't', '*.json')):
    a, b = map(int, os.path.basename(f)[:-5].split('_')); s = open(f).read(); nuovi = per.get((a, b))
    if nuovi is None and '"pia":' not in s: continue
    d = json.loads(s); vecchi = d.pop('pia', []); h = d['h']
    for k in range(0, len(vecchi), 2): h[vecchi[k]] = vecchi[k + 1]
    if nuovi:
        pn = []
        for k, y in sorted(nuovi.items()): pn += [k, h[k]]; h[k] = round(y * 20, 1); h[k] = int(h[k]) if h[k] == int(h[k]) else h[k]
        sa = d.pop('sa', None); d['pia'] = pn
        if sa is not None: d['sa'] = sa          # il segno di spianate.py resta l'ultima chiave
        fatti += len(nuovi)
    open(f, 'w').write(json.dumps(d, separators=(',', ':'), ensure_ascii=False))
print(f'piani: {len(CFG)} piani, {fatti} nodi in {len(per)} riquadri')
