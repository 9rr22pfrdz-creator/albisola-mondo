#!/usr/bin/env python3
"""Ponti rifatti dal vero e terrapieni che il modello del terreno ha smussato (gt85).
    python3 tools/ponti.py [--togli]     si puo' rilanciare; i valori di prima stanno in tools/rilievo/quote_prima.json. Dopo: lontano.py, mappa3d.py, mappa3d_luoghi.mjs
RIALZI: spianate con la quota della carta regionale; attorno il terreno scende con la pendenza data. Dove c'e' un muro il terreno comincia a scendere prima del filo, e il
vuoto lo copre il piano calpestabile lungo il muro (un impalcato), se no la scarpata esce davanti al muro. PONTI: misure prese dalle foto e dalla carta (js/ponti.js li disegna)."""
import json, math, os, sys
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); PRIMA = os.path.join(ROOT, 'tools', 'rilievo', 'quote_prima.json')
f_ = lambda i, j: os.path.join(ROOT, 'data', 't', f'{i}_{j}.json')
# ---- passeggiata sul mare di Albisola Capo: la vecchia ferrovia, 6,3 m (carta regionale), fra il ponte e la spianata delle giostre, dove scende a 5,9
MURO = [(-309.5, 943.2), (-299.5, 943.2), (-286, 938.8), (-275, 935.2), (-263, 933), (-241, 930.2), (-207, 928), (-193, 927)]
def piano(x): return 6.3 if x < -236 else 6.3 - .4 * min(1, (x + 236) / 36)   # a levante continua il piazzale rialzato (tools/salti.py)
RIALZI = [
    dict(area=[(-309.5, 932), (-306, 930.5), (-299, 927.2), (-292, 923), (-282, 918.5), (-273, 917), (-258, 917), (-245, 915.5), (-236, 913), (-236, 930), *MURO[4::-1]], y=lambda x, z: piano(x), scarpa=.34,
         muri=[MURO, [(-309.5, 943.2), (-309.5, 932)]], fuori=[[(-340, 935), (-310, 931.8), (-305.5, 929.8), (-300.5, 924.5), (-297, 920.5), (-285, 912), (-285, 895), (-340, 895)]]),
    dict(area=[(-381, 965.7), (-383.4, 971.6), (-395, 976.4), (-408.5, 981.5), (-410.5, 976.7), (-397, 971.5)], y=lambda x, z: 6.4 - 3 * min(1, max(0, (-386 - x) / 22)), scarpa=.6, muri=[], fuori=[]),   # rampa verso il lungomare di Albissola
    # gt87: il piazzale della stazione arriva al muro di pietra della carta regionale; il terreno smussato si fermava 10-14 m prima, ai due lati del corso
    dict(area=[(-169.8, 354.6), (-184, 357.8), (-207.2, 363.1), (-208.4, 354.2), (-200, 347), (-184, 344), (-175.5, 340.4)], y=lambda x, z: 11.8, scarpa=.6, muri=[[(-175.5, 340.4), (-169.8, 354.6), (-184, 357.8), (-207.2, 363.1), (-208.4, 354.2)]], fuori=[]),
    dict(area=[(-149.45, 349.4), (-148.1, 348.9), (-141.6, 347), (-127.1, 342.9), (-124.8, 342.2), (-125.4, 333.7), (-140, 333), (-155.7, 333)], y=lambda x, z: 11.85, scarpa=.6, muri=[[(-155.7, 333), (-149.45, 349.4), (-148.1, 348.9), (-141.6, 347), (-127.1, 342.9), (-124.8, 342.2), (-125.4, 333.7)]], fuori=[]),
]
# ---- posti dove il terreno smussato fa un dosso che non c'e': dentro l'area si abbassa alla quota data (gt85: spiazzo sotto la spalla della ferrovia in via Casarino)
ABBASSA = [dict(area=[(-506.4, 402), (-528, 407), (-531, 421), (-528, 440), (-504, 440)], y=4.6),
           dict(area=[(34.8, 345.9), (64.9, 326.2), (89.2, 311.5), (100.4, 305.9), (114.3, 300.2), (131.4, 294.5), (153.4, 289.4), (151.7, 282.2), (129.5, 287.3), (111.7, 293.2), (97.4, 299.1), (85.6, 304.9), (60.9, 319.9), (30.7, 339.7)], y=5.7),   # gt86: ai piedi del muro ad archetti di via Papa Sisto Quarto, dove il terrapieno della ferrovia scivolava sulla strada
           # sottopasso di via San Sebastiano: fuori dai muri di cemento niente punte del terrapieno
           dict(area=[(191.8, 197.8), (193.5, 204.6), (208.4, 201.1), (206.8, 194.3)], y=8.45),
           dict(area=[(193.5, 204.6), (195.1, 211.4), (210.0, 207.9), (208.4, 201.1)], y=8.3),
           dict(area=[(195.1, 211.4), (196.7, 218.3), (211.7, 214.7), (210.0, 207.9)], y=8.1),
           dict(area=[(196.7, 218.3), (198.3, 225.1), (213.3, 221.5), (211.7, 214.7)], y=7.85),
           dict(area=[(198.3, 225.1), (199.9, 231.9), (214.9, 228.4), (213.3, 221.5)], y=7.55),
           dict(area=[(199.9, 231.9), (201.5, 238.7), (216.5, 235.2), (214.9, 228.4)], y=7.2),
           dict(area=[(201.5, 238.7), (203.1, 245.5), (218.1, 242.0), (216.5, 235.2)], y=6.9),
           dict(area=[(203.1, 245.5), (206.5, 260.1), (221.5, 256.6), (218.1, 242.0)], y=6.75)]
# ---- impalcati: id nel riquadro -> campi nuovi (w = larghezza guidabile, mano = lo disegna js/ponti.js, mr = cordoli dei marciapiedi rialzati a destra e a sinistra dell'asse e alzata)
P = lambda c: [round(v, 2) for x, y, z in c for v in (x, y, z)]
def asse(a, b, y, n=20):   # y(s) lungo un asse dritto
    L = math.hypot(b[0] - a[0], b[1] - a[1]); return P([(a[0] + (b[0] - a[0]) * k / n, y(L * k / n), a[1] + (b[1] - a[1]) * k / n) for k in range(n + 1)])
PONTI = {
    (32, 18, 62021659): dict(p=asse((-318.08, 917.51), (-395.58, 948.91), lambda s: 4.55 + .17 * math.sin(math.pi * min(1, s / 83.6)) - .12 * s / 83.6), w=12.4, mano=1, mr=[4.2, 4.2, .14], pl=[], pa=[]),
    (33, 15, 74395988): dict(pl=[], pa=[]), (33, 15, 377978891): dict(pl=[], pa=[]),   # gt87: sopra il corso c'e' un piano solo, niente parapetti in mezzo ai binari
    (32, 18, 66825022): dict(p=asse((-304.5, 937.72), (-384.2, 969.87), lambda s: 6.3 + .1 * s / 86), w=5.6, mano=1, pl=[], pa=[], cm=1),
}
NUOVI = {(32, 18): [dict(id=66825023, hw='cycleway', w=5.6, p=P([(x, piano(x), z) for x, z in LineString(MURO[1:]).parallel_offset(2.7, 'right').coords]), pl=[], pa=[], mano=1, cm=1, sl=.2)],
         (33, 15): [dict(id=74395989 + k, hw='footway', w=9.5, p=asse([-184.1 + 14.3 * f, 319 + 35.6 * f], [-162.7 + 13.25 * f, 314.4 + 35 * f], lambda q: 11.84, 4), pl=[], pa=[], mano=1, cm=1) for k, f in enumerate((.125, .375, .625, .875))]}   # piano sopra il corso (lo disegna js/luoghi_capo.js)
# ---- sottopassi pedonali: una galleria "ped" (js/pedonale.js) lungo la via della carta; q = (distanza, quota del pavimento). Il pavimento scende quanto basta a stare sotto
# gli avvallamenti; i muri che attraversano le due bocche si aprono per la larghezza del passaggio
PEDONALI = [dict(id=399964798, n='Sottopasso pedonale', a=(-46.75, 254.45), b=(-23.1, 361.35), w=.8, q=[(0, 5.7), (3.2, 5.66), (32, 3.4), (58, 2.4), (66, 2.4), (106, 3.72), (109.5, 3.72)])]
GALLERIE = {61985450: 4}   # portali: stile di js/autostrada.js (4 = pietra coi merli), la galleria verso Celle
VIA = [((32, 18), (-299.8, 925.3), 4.2)]
def centro(e): q = next((v for v in e if isinstance(v, list)), e); n = len(q) // 2 * 2; return sum(q[:n:2]) / (n / 2), sum(q[1:n:2]) / (n / 2)
def main():
    pr = json.load(open(PRIMA)) if os.path.exists(PRIMA) else dict(h={}, br={}, dec={}); D = {}
    def d(i, j):
        if (i, j) not in D: D[i, j] = json.load(open(f_(i, j)))
        return D[i, j]
    for k, v in pr['h'].items():
        i, j = map(int, k.split('_')); h = d(i, j)['h']
        for q, y in v.items(): h[int(q)] = y
    for k, v in pr['br'].items(): i, j = map(int, k.split('_')); d(i, j)['br'] = v
    for k, v in pr.get('dec', {}).items(): q, _, c = k.partition('.'); i, j = map(int, q.split('_')); t = d(i, j); t.pop(c, 0) if v is None else t.__setitem__(c or 'dec', v)
    pr = dict(h={}, br={}, dec={})
    if '--togli' not in sys.argv:
        n = 0
        for R in RIALZI:
            A = Polygon(R['area']).buffer(0); M = [LineString(m) for m in R['muri']]; F = [Polygon(p) for p in R['fuori']]; b = A.buffer(9).bounds
            for i in range(int((b[0] + 6800) // 200), int((b[2] + 6800) // 200) + 1):
                for j in range(int((b[1] + 2800) // 200), int((b[3] + 2800) // 200) + 1):
                    t = d(i, j); h = t['h']; K = [Polygon([(q[m], q[m + 1]) for m in range(0, len(q), 2)]).buffer(1) for q in (e['r'] for e in t['b']) if any(b[0] < q[m] < b[2] and b[1] < q[m + 1] < b[3] for m in range(0, len(q), 2))]; K = unary_union(K) if K else None
                    for r in range(81):
                        for c in range(81):
                            x, z = t['ox'] + c * 2.5, t['oz'] + r * 2.5
                            if not (b[0] < x < b[2] and b[1] < z < b[3]): continue
                            p = Point(x, z); g = A.distance(p)
                            if any(f.contains(p) for f in F) or any(m.distance(p) < 2.55 for m in M) or (K is not None and K.contains(p)): continue
                            if g > 0 and any(LineString([(x, z), A.exterior.interpolate(A.exterior.project(p)).coords[0]]).buffer(.05).intersects(m) for m in M): continue   # dall'altra parte del muro
                            y = R['y'](x, z) - R['scarpa'] * g; v = round(y * 20)
                            if v > h[r * 81 + c]: pr['h'].setdefault(f'{i}_{j}', {}).setdefault(str(r * 81 + c), h[r * 81 + c]); h[r * 81 + c] = v; n += 1
        for R in ABBASSA:
            A = Polygon(R['area']); b = A.bounds
            for i in range(int((b[0] + 6800) // 200), int((b[2] + 6800) // 200) + 1):
                for j in range(int((b[1] + 2800) // 200), int((b[3] + 2800) // 200) + 1):
                    t = d(i, j); h = t['h']
                    for q in range(6561):
                        v = round(R['y'] * 20)
                        if h[q] > v and A.contains(Point(t['ox'] + q % 81 * 2.5, t['oz'] + q // 81 * 2.5)): pr['h'].setdefault(f'{i}_{j}', {}).setdefault(str(q), h[q]); h[q] = v; n += 1
        for (i, j, k), v in PONTI.items():
            t = d(i, j); pr['br'].setdefault(f'{i}_{j}', json.loads(json.dumps(t['br']))); [b.update(v) for b in t['br'] if b['id'] == k]
        for (i, j, k), v in PONTI.items():   # righe a terra di prima lungo il ponte: le ridisegna js/ponti.js
            if 'p' not in v: continue
            t = d(i, j); q = v['p']; l = LineString([(q[0], q[2]), (q[-3], q[-1])]).buffer(v['w'] / 2, cap_style=2); K = [e for e in t['dec'] if not l.contains(LineString(list(zip(e[5][::2], e[5][1::2]))).centroid)]
            if len(K) < len(t['dec']): pr['dec'].setdefault(f'{i}_{j}', t['dec']); t['dec'] = K
        for (i, j), c, r in VIA:   # gradini dipinti dove ora c'e' la scalinata
            for k in ('dec', 'zeb'):
                t = d(i, j); K = [e for e in t[k] if math.dist(centro(e), c) > r]
                if len(K) < len(t[k]): pr['dec'].setdefault(f'{i}_{j}.{k}' if k == 'zeb' else f'{i}_{j}', t[k]); t[k] = K
        for (i, j), v in NUOVI.items(): t = d(i, j); pr['br'].setdefault(f'{i}_{j}', json.loads(json.dumps(t['br']))); t['br'] += v
        for g in PEDONALI:
            (ax, az), (bx, bz) = g['a'], g['b']; L = math.dist(g['a'], g['b']); ux, uz = (bx - ax) / L, (bz - az) / L; S = sorted({0, 3.2, L, *[k * 6 for k in range(1, int(L / 6) + 1)]}); S = [s for s in S if s in (0, 3.2, L) or 5 < s < L - 2]
            def alt(s):
                for (a, y), (b, w) in zip(g['q'], g['q'][1:]):
                    if s <= b: return y + (w - y) * (s - a) / (b - a)
                return g['q'][-1][1]
            p = [(ax + ux * s, alt(s), az + uz * s) for s in S]; N_ = len(p); G = dict(id=g['id'], w=g['w'], n=g['n'], wl='1' * N_, wr='1' * N_, cp=[0, 0], st=0, ped=1, vh=[2.5] * N_, p=P(p)); luce = LineString([g['a'], g['b']]); B = LineString([(ax - ux * 1.5, az - uz * 1.5), (bx + ux * 1.5, bz + uz * 1.5)]).buffer(g['w'] / 2 + 1.05, cap_style=2)
            for i, j in sorted({(int((x + 6800) // 200), int((z + 2800) // 200)) for x, _, z in p}):
                t = d(i, j); K = f'{i}_{j}'; pr['dec'].setdefault(K + '.tu', json.loads(json.dumps(t.get('tu')))); t.setdefault('tu', []).append(G); W = []; fatto = 0
                for w in t['wl']:
                    q = w[2]
                    if w[0] in (9, 10, 11, 12, 13) or len(q) < 4 or not LineString(list(zip(q[::2], q[1::2]))).intersects(B): W.append(w); continue
                    r = LineString(list(zip(q[::2], q[1::2]))).difference(B); fatto = 1
                    for e in getattr(r, 'geoms', [r]):
                        if e.length > .15: W.append([w[0], w[1], [round(v, 2) for c in e.coords for v in c], *w[3:]])
                if fatto: pr['dec'].setdefault(K + '.wl', t['wl']); t['wl'] = W
        print('punti del terreno rialzati', n, 'impalcati', len(PONTI) + 1)
    for q in sorted(os.listdir(os.path.dirname(f_(0, 0)))):
        if q.endswith('.json') and any(str(k) in open(os.path.join(os.path.dirname(f_(0, 0)), q)).read() for k in GALLERIE):
            for g in d(*map(int, q[:-5].split('_'))).get('tu', []):
                if g['id'] in GALLERIE: g['st'] = 0 if '--togli' in sys.argv else GALLERIE[g['id']]
    for (i, j), t in D.items(): json.dump(t, open(f_(i, j), 'w'), separators=(',', ':'), ensure_ascii=False)
    json.dump(pr, open(PRIMA, 'w'), separators=(',', ':'))
main()
