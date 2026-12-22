#!/usr/bin/env python3
"""Scalinate all'aperto (OSM highway=steps) -> data/scale.json, per riquadro: [larghezza, corrimano, [x, z, ...]].
Il gioco (js/scale.js) ci appoggia i gradini sopra il terreno. Fuori: scale in galleria, coperte, interne, su ponti e
passerelle, dentro i palazzi e sulla carreggiata. Si lancia dopo build_world.py (legge i riquadri già scritti)."""
import collections, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import geo, osmload
from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
M = json.load(open(os.path.join(ROOT, 'data/meta.json'))); T, X0, Z0 = M['tile'], M['x0'], M['z0']
HAVE = {(t[0], t[1]) for t in M['tiles']}
N, W, _ = osmload.load(os.path.join(ROOT, 'data-src'))
pezzi = lambda g: [] if g.is_empty else [g] if g.geom_type == 'LineString' else [q for q in getattr(g, 'geoms', []) if q.geom_type == 'LineString']
_c = {}
def ingombri(k):
    """palazzi (allargati di mezzo metro) e carreggiate del riquadro"""
    if k not in _c:
        d = json.load(open(os.path.join(ROOT, 'data/t', f'{k[0]}_{k[1]}.json'))); L = []
        for b in d.get('b', []):
            r = b['r']
            if len(r) >= 6: L.append(Polygon(list(zip(r[::2], r[1::2]))).buffer(0.3))
        for r in d.get('rd', []):
            p = r[4]
            if len(p) >= 4 and r[1] >= 4: L.append(LineString(list(zip(p[::2], p[1::2]))).buffer(r[2] + 0.2, cap_style='flat'))
        _c[k] = unary_union(L)
    return _c[k]
out = collections.defaultdict(list); tot = 0.0; n = 0
for w, (nd, tg) in W.items():
    if tg.get('highway') != 'steps' or tg.get('area') == 'yes' or tg.get('conveying'): continue
    if any(tg.get(k) not in (None, 'no') for k in ('tunnel', 'bridge', 'indoor', 'covered')) or tg.get('layer', '0') != '0': continue
    p = [geo.L(*N[q][:2]) for q in nd if q in N]
    if len(p) < 2: continue
    ln = LineString(p); lar = 2.0
    try: lar = min(6.0, max(1.2, float(tg.get('width', '2').split()[0].replace(',', '.'))))
    except ValueError: pass
    x0, z0, x1, z1 = ln.bounds; fatto = 0
    for i in range(int((x0 - X0) // T), int((x1 - X0) // T) + 1):
        for j in range(int((z0 - Z0) // T), int((z1 - Z0) // T) + 1):
            if (i, j) not in HAVE: continue
            for g in pezzi(ln.intersection(box(X0 + i * T, Z0 + j * T, X0 + (i + 1) * T, Z0 + (j + 1) * T)).difference(ingombri((i, j)))):
                if g.length < 0.8: continue
                out[f'{i}_{j}'].append([round(lar, 1), int(tg.get('handrail') == 'yes'), [round(v, 2) for q in g.coords for v in q]]); tot += g.length; fatto = 1
    n += fatto
json.dump(out, open(os.path.join(ROOT, 'data/scale.json'), 'w'), separators=(',', ':'))
print('scalinate', n, 'metri', round(tot), 'riquadri', len(out), 'byte', os.path.getsize(os.path.join(ROOT, 'data/scale.json')))
