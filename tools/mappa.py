#!/usr/bin/env python3
"""Farmacie e distributori per le mappe del gioco e il navigatore, presi dai riquadri (data/t): data/map/map.json.
Le immagini della mappa non ci sono più: dalla gt73 la mappa è in 3D (tools/mappa3d.py, js/mappa3d.js).
Uso: python3 tools/mappa.py
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'data')
meta = json.load(open(os.path.join(D, 'meta.json')))
POI = dict(farmacia=[], benzina=[])


def inside(r, x, z):
    c = False; n = len(r) // 2
    for i in range(n):
        xa, za, xb, zb = r[2 * i], r[2 * i + 1], r[2 * ((i + 1) % n)], r[2 * ((i + 1) % n) + 1]
        if (za > z) != (zb > z) and x < (xb - xa) * (z - za) / (zb - za) + xa: c = not c
    return c


def shops_of(b, kind):
    """le porte dei negozi di un tipo: sul lato del palazzo, 1,5 m fuori"""
    r = b['r']; n = len(r) // 2; out = []
    for q, e in enumerate(b.get('ed') or []):
        if len(e) <= 3 or not e[3] or q >= n: continue
        xa, za, xb, zb = r[2 * q], r[2 * q + 1], r[2 * ((q + 1) % n)], r[2 * ((q + 1) % n) + 1]
        L = max(1e-6, ((xb - xa) ** 2 + (zb - za) ** 2) ** 0.5); nx, nz = (zb - za) / L, -(xb - xa) / L
        for sh in e[3]:
            if str(sh[3]).replace('!', '') != kind: continue
            f = max(0.1, min(0.9, float(sh[1] or 0.5))); x, z = xa + (xb - xa) * f, za + (zb - za) * f
            if inside(r, x + nx * 0.5, z + nz * 0.5): nx, nz = -nx, -nz
            out.append((round(x + nx * 1.5, 1), round(z + nz * 1.5, 1)))
    return out


for ti, tj, _nb, _sea in meta['tiles']:
    fj = os.path.join(D, 't', f'{ti}_{tj}.json')
    if not os.path.exists(fj): continue
    d = json.load(open(fj))
    for b in d.get('b') or []:   # due vetrine vicine della stessa farmacia contano una volta
        for x, z in shops_of(b, 'pharmacy'):
            if all((x - q[0]) ** 2 + (z - q[1]) ** 2 > 40 ** 2 for q in POI['farmacia']): POI['farmacia'].append((x, z))
    for f in d.get('fu') or []:
        if all((f[0] - q[0]) ** 2 + (f[1] - q[1]) ** 2 > 40 ** 2 for q in POI['benzina']): POI['benzina'].append((round(f[0], 1), round(f[1], 1)))
os.makedirs(os.path.join(D, 'map'), exist_ok=True)
json.dump(dict(poi=POI), open(os.path.join(D, 'map', 'map.json'), 'w'), separators=(',', ':'))
print('farmacie', len(POI['farmacia']), 'distributori', len(POI['benzina']))
