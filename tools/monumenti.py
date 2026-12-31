#!/usr/bin/env python3
# Chiese e torri illuminate di sera dal basso (gt91): dai riquadri (data/t) il rettangolo di ognuna, in data/monumenti.json.
#   python3 tools/monumenti.py
# Voce: x, z, coseno e seno del verso, mezzo lato lungo, mezzo lato corto, quota del piede, altezza, luce (0 bianca fredda, 1 calda)
import glob, json, math
ROCCA = {'229062_12408', '229062_12409', '229062_12410', '229062_12411'}   # fortezza del porto
FREDDE = {'osm91675869'}   # la torre bianca della darsena
fuori, visti = [], set()
for f in sorted(glob.glob('data/t/*.json')):
    for b in json.load(open(f))['b']:
        i = str(b.get('id')).split('_q')[0].split('_k')[0]
        if not (b.get('k') in ('chiesa', 'torre') or i in ROCCA) or i in visti: continue
        r = b['r']; P = list(zip(r[0::2], r[1::2])); h = b['y1'] - b['y0']
        if h < 12: continue
        m = None
        for (x0, z0), (x1, z1) in zip(P, P[1:] + P[:1]):   # il rettangolo più piccolo che la contiene, appoggiato a uno dei lati
            L = math.hypot(x1 - x0, z1 - z0)
            if L < 1: continue
            c, s = (x1 - x0) / L, (z1 - z0) / L; U = [x * c + z * s for x, z in P]; V = [-x * s + z * c for x, z in P]; A = (max(U) - min(U)) * (max(V) - min(V))
            if m is None or A < m[0]: m = (A, c, s, (max(U) + min(U)) / 2, (max(V) + min(V)) / 2, (max(U) - min(U)) / 2, (max(V) - min(V)) / 2)
        if not m or max(m[5], m[6]) > 48: continue
        _, c, s, u, v, a, q = m; visti.add(i)
        fuori.append([round(u * c - v * s, 1), round(u * s + v * c, 1), round(c, 4), round(s, 4), round(a, 1), round(q, 1), round(b['y0'], 1), round(h, 1), 0 if i in FREDDE else 1])
json.dump(fuori, open('data/monumenti.json', 'w'), separators=(',', ':')); print(len(fuori), 'monumenti')
