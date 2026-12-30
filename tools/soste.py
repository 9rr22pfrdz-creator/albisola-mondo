#!/usr/bin/env python3
"""Nessuna auto in sosta in mezzo alla strada (gt84): toglie dai riquadri le auto ferme che stanno nelle corsie di marcia (la rete del traffico, data/net.json).
Nelle zone rilevate le file sono scritte a mano e non si toccano: le controlla tools/rilievo/controlla_sosta.py. Va dopo tools/corsie.py; si puo' rilanciare. --controlla: solo elenco."""
import glob, json, math, os, sys
from shapely.geometry import LineString, Point
from shapely.strtree import STRtree
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
net = json.load(open(os.path.join(ROOT, 'data', 'net.json'))); L, M = [], []
for e in net['edges']:
    q = list(zip(e[9][::3], e[9][1::3]))
    if len(q) > 1 and e[3] >= 4 and not e[7] & (2 | 8 | 64): L.append(LineString(q)); M.append((e[4], net['names'][e[2]]))   # niente gallerie, vie private e corsie dei parcheggi
T = STRtree(L)
def in_mezzo(c):
    p = Point(c[0], c[1]); k = int(T.query_nearest(p)[0]); D = L[k].distance(p); hw, nome = M[k]
    if D >= hw: return None
    s = L[k].project(p); a, b = L[k].interpolate(max(0, s - 1)), L[k].interpolate(s + 1); r = abs(math.sin(c[2] - math.atan2(b.x - a.x, b.y - a.y)))
    return nome if D - (.85 + 1.3 * r) < hw - 2.6 else None   # il fianco dell'auto e' oltre la fascia di sosta accanto al cordolo
via = 0
for f in sorted(glob.glob(os.path.join(ROOT, 'data', 't', '*.json'))):
    d = json.load(open(f)); n = 0
    for q in (d, d.get('su') or {}):
        if not q.get('cars'): continue
        B = [(c, in_mezzo(c)) for c in q['cars']]; S = [c for c, m in B if not m]
        for c, m in B:
            if m: print(os.path.basename(f), m, c[:2])
        n += len(B) - len(S)
        if len(S) < len(B): q['cars'] = S
    via += n
    if n and '--controlla' not in sys.argv: json.dump(d, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
print('auto ferme in mezzo alla strada:', via)
