"""Terrazzamenti con muri verticali veri (gt87). Il terreno del gioco ha maglie di 2,5 m: un piazzale rialzato diventava una scarpata storta. Qui un'area prende la sua quota e lungo il
bordo il terreno si taglia di netto: le celle attraversate dal muro finiscono in d.tz con le quote dei due lati (js/salti.js le disegna e le fa calpestare).
    python3 tools/salti.py            alza (rilanciabile: riparte sempre dai dati di prima, tools/rilievo/salti_prima.json)
    python3 tools/salti.py --togli    rimette tutto com'era
Va prima di piante.py e muri.py. TERRAZZE: area; y(x, z) quota sopra; lo(x, z) quota ai piedi del muro; bassi = fasce ai piedi da non far sbordare sopra lo(); muri = [linea, stile, sopra,
altezza di sopra] coi tratti da disegnare; aperti = lati senza taglio (il terreno si raccorda); scale = (centro in cima al muro, larghezza, direzione verso il basso, quota in fondo)."""
import json, math, os, sys
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from fantasmi_osm import orecchie
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); PRIMA = os.path.join(ROOT, 'tools', 'rilievo', 'salti_prima.json')
f_ = lambda i, j: os.path.join(ROOT, 'data', 't', f'{i}_{j}.json')
def spezzata(P):   # quota a tratti lungo x
    def f(x):
        if x <= P[0][0]: return P[0][1]
        for (a, y), (b, w) in zip(P, P[1:]):
            if x <= b: return y + (w - y) * (x - a) / (b - a)
        return P[-1][1]
    return f
def lato(asse, o, s0, s1, n=8):   # parallela a un asse, a sinistra (o < 0) o a destra, fra le distanze s0 e s1
    L = [math.dist(a, b) for a, b in zip(asse, asse[1:])]; out = []
    for k in range(n + 1):
        s = s0 + (s1 - s0) * k / n; i = 0
        while i < len(L) - 1 and s > L[i]: s -= L[i]; i += 1
        (ax, az), (bx, bz) = asse[i], asse[i + 1]; ux, uz = (bx - ax) / L[i], (bz - az) / L[i]; out.append((ax + ux * s - uz * o, az + uz * s + ux * o))
    return out
def storto(asse, x, z):   # distanza col segno: positiva a destra dell'asse
    m = (1e9, 0)
    for (ax, az), (bx, bz) in zip(asse, asse[1:]):
        l = math.hypot(bx - ax, bz - az); t = max(0, min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l / l)); q = math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t)
        if q < m[0]: m = (q, (bx - ax) * (z - az) - (bz - az) * (x - ax))
    return math.copysign(m[0], m[1])
# ---- Piazzale Marinetti. Quote dalla carta regionale: 5,8-6 m il piazzale (al suolo accanto alla vecchia stazione e alla casetta), 6,3 la passeggiata a ponente, 2-3,4 il corso, 3 gli stabilimenti;
# a levante scende verso via Battisti (3,4), prima dalla parte dei palazzi e piu' avanti dalla parte del mare
FERR = [(-39.27, 804.99), (-139.64, 844.87), (-175.17, 858.35), (-205.73, 870.8), (-283.83, 904.42)]; PARK = [(-204, 885.8), (-122, 878.98), (-60, 876.5)]
CONTRO = [(-264.4, 906.5), (-232.2, 892.65), (-223, 889.3), (-213.5, 887.1), (-204, 886.2), (-185, 884.4)]
MURO = [(-236, 929.6), (-207, 928), (-193, 927)]; MARE = [(-193, 927), (-181, 925.9), (-161, 924), (-150, 922.9), (-146.5, 922.2), (-146.3, 920.4), (-81, 920.4), (-81, 908.7), (-68.3, 907.4), (-55, 905.4), (-44, 904)]
piano = spezzata([(-236, 6.3), (-200, 5.9)]); STRADA = spezzata([(-266, 3.4), (-250, 3.95), (-232, 4.6), (-213, 5.25), (-200, 5.65), (-190, 5.9)]); GIU = spezzata([(-96, 5.9), (-62, 3.7), (-50, 3.5), (-40, 3.4)])
CORSO = spezzata([(-264, 3.35), (-245, 3.0), (-230, 2.75), (-215, 2.5), (-200, 2.35), (-184, 2.2)]); SPIAGGIA = spezzata([(-236, 2.9), (-207, 3.0), (-193, 3.15), (-115, 3.15), (-81, 2.95), (-44, 2.5)])
SOTTO = lato(FERR, 5.95, 158, 246, 12); SIEPE = lato(PARK, -9.45, 27, 131, 12)
# lato() misura a destra dell'asse con o > 0: il corso va a ponente, il mare e' a sinistra
SOTTO = lato(FERR, -5.95, 158, 246, 12)
def yMar(x, z):
    if x > -172: return GIU(x - .6 * (z - 872))
    m = piano(x) - .05; o = storto(CONTRO, x, z); r = STRADA(x); k = max(0, min(1, (o - 4.6) / 8.5)); y = r + (m - r) * k * k * (3 - 2 * k)
    if o < -4.2: y = min(y, CORSO(x) + 1.9 + .55 * LineString(SOTTO).distance(Point(x, z)))
    return y
def loMar(x, z):
    if z > 898 and x > -240: return SPIAGGIA(x)
    if x < -184: return CORSO(x)
    return 2.5 if x > -140 else 2.4 + .11 * max(0, z - 862)
TERRAZZE = [dict(n='piazzale', y=yMar, lo=loMar,
    area=[*SOTTO, (-267, 904), (-272, 911), (-273, 917), (-258, 917), (-245, 915.5), (-236, 913), *MURO, *MARE[1:], (-36, 903), (-36, 868.5), (-48, 866), (-50, 864.5), (-68.5, 866.8), (-73, 867.4), *SIEPE[::-1], (-180, 873.4)],
    bordi=[SOTTO, [SOTTO[0], (-180, 873.4), *SIEPE], MURO, MARE, [SIEPE[-1], (-73, 867.4), (-68.5, 866.8), (-50, 864.5)]],
    bassi=[[(-184, 858), *SOTTO[:1], (-180, 873.4), *SIEPE, (-73, 858)], [*MARE, (-44, 914), (-68, 918), (-81, 929), (-146, 930), (-193, 936)]],
    muri=[(SOTTO, 'pietra', 'cordolo', .5), ([SOTTO[0], (-180, 873.4), *SIEPE], 'pietra', 'rete', 1.5), (MARE, 'cemento', 'tubi', 1.05)],
    scale=[((-238.4, 929.75), 2.4, (.055, 1), 2.8), ((-205.2, 927.9), 2.4, (.055, 1), 3.05), ((-166.5, 924.52), 2.4, (.09, 1), 3.15), ((-113.9, 920.4), 1.9, (0, 1), 3.15), ((-74.6, 908.05), 2.4, (.1, 1), 2.9)])]
PASSO_SCALA = (.165, .31)
def main():
    pr = json.load(open(PRIMA)) if os.path.exists(PRIMA) else {}; D = {}
    def d(i, j):
        if (i, j) not in D: D[i, j] = json.load(open(f_(i, j)))
        return D[i, j]
    for k, v in pr.items():
        t = d(*map(int, k.split('_')))
        for q, y in v['h'].items(): t['h'][int(q)] = y
        for b in t['b']:
            if b['id'] in v['b']: b.update(v['b'][b['id']])
        t.pop('tz', 0)
        if v.get('tz'): t['tz'] = v['tz']
    pr = {}; n = 0
    if '--togli' not in sys.argv:
        for T in TERRAZZE:
            A = Polygon(T['area']).buffer(0); assert A.geom_type == 'Polygon', A.geom_type
            R = []   # regioni: prima le scale, poi il piano; la quota di ognuna vale anche fuori dal suo contorno
            for (cx, cz), w, (vx, vz), giu in T['scale']:
                l = math.hypot(vx, vz); vx, vz = vx / l, vz / l; su = T['y'](cx - vx * .4, cz - vz * .4); L = (su - giu) / PASSO_SCALA[0] * PASSO_SCALA[1]; c = lambda s, o: (cx + vx * s - vz * o, cz + vz * s + vx * o)
                R.append((Polygon([c(-.25, -w / 2), c(L, -w / 2), c(L, w / 2), c(-.25, w / 2)]), lambda x, z, a=(cx, cz, vx, vz, su, giu, L): a[4] + (a[5] - a[4]) * ((x - a[0]) * a[2] + (z - a[1]) * a[3]) / a[6], dict(c=[cx, cz], v=[vx, vz], w=w, L=L, su=su, giu=giu)))
            R.append((A.difference(unary_union([r[0] for r in R])), T['y'], None)); assert R[-1][0].geom_type == 'Polygon'
            tagli = unary_union([LineString(b) for b in T['bordi']] + [r[0].exterior for r in R[:-1]]); bassi = [Polygon(b).buffer(0) for b in T['bassi']]; bb = unary_union([A, *[r[0] for r in R]]).bounds
            chi = lambda p: next((k for k, r in enumerate(R) if r[0].covers(p)), -1)
            for i in range(int((bb[0] + 6800) // 200), int((bb[2] + 6800) // 200) + 1):
                for j in range(int((bb[1] + 2800) // 200), int((bb[3] + 2800) // 200) + 1):
                    t = d(i, j); h = t['h']; v = pr.setdefault(f'{i}_{j}', dict(h={}, b={})); X, Z = (lambda c: t['ox'] + c * 2.5), (lambda r: t['oz'] + r * 2.5); dentro = {}
                    for r in range(81):
                        for c in range(81):
                            x, z, q = X(c), Z(r), r * 81 + c; p = Point(x, z); k = chi(p); y = None
                            if k >= 0: y = round(R[k][1](x, z) * 20); dentro[q] = k
                            elif any(b.contains(p) for b in bassi) and h[q] > T['lo'](x, z) * 20: y = round(T['lo'](x, z) * 20)
                            if y is not None and y != h[q]: v['h'].setdefault(str(q), h[q]); h[q] = y; n += 1
                    sa = t.setdefault('tz', dict(r=[], c={}, m=[], g=[])); base = len(sa['r'])
                    for g, _, s in R: sa['r'].append([round(e, 3) for p in g.exterior.coords[:-1] for e in p])
                    for r in range(80):
                        for c in range(80):
                            x, z = X(c), Z(r); C = Polygon([(x, z), (x + 2.5, z), (x + 2.5, z + 2.5), (x, z + 2.5)])
                            if not C.intersects(tagli): continue
                            pezzi = []; resto = C
                            for k in [*range(len(R)), -1]:
                                g = resto if k < 0 else resto.intersection(R[k][0])
                                if k >= 0: resto = resto.difference(R[k][0])
                                if g.area < 1e-4: continue
                                H = []
                                for q, px, pz in ((r * 81 + c, x, z), (r * 81 + c + 1, x + 2.5, z), (r * 81 + c + 81, x, z + 2.5), (r * 81 + c + 82, x + 2.5, z + 2.5)):
                                    e = dentro.get(q, -1); H.append(h[q] if e == k else round((R[k][1] if k >= 0 else T['lo'])(px, pz) * 20))
                                tri = []
                                for M in (Polygon([(x, z), (x, z + 2.5), (x + 2.5, z)]), Polygon([(x + 2.5, z), (x, z + 2.5), (x + 2.5, z + 2.5)])):   # la stessa diagonale della maglia
                                    m = g.intersection(M)
                                    for e in getattr(m, 'geoms', [m]):
                                        if e.geom_type != 'Polygon' or e.area < 1e-4: continue
                                        tri += [round((v - o) * 100) for q in orecchie([v for p in e.exterior.coords[:-1] for v in p]) for p in q for v, o in zip(p, (x, z))]
                                if tri: pezzi.append([k + base if k >= 0 else -1, *H, tri])
                            if len(pezzi) > 1: sa['c'][str(r * 80 + c)] = pezzi
                    casa = Polygon([(t['ox'], t['oz']), (t['ox'] + 200, t['oz']), (t['ox'] + 200, t['oz'] + 200), (t['ox'], t['oz'] + 200)])
                    # facce dei muri: tratti fino a 2,5 m con la quota di sopra e quella di sotto, aperti dove c'e' una scala
                    vie = unary_union([r[0].buffer(.02) for r in R[:-1]])
                    for l, st, su, hs in T['muri']:
                        g = LineString(l).difference(vie).intersection(casa)
                        for e in getattr(g, 'geoms', [g]):
                            if e.geom_type != 'LineString' or e.length < .1: continue
                            p = [];
                            for a, b in zip(e.coords, e.coords[1:]):
                                m = max(1, math.ceil(math.dist(a, b) / 2.5)); p += [(a[0] + (b[0] - a[0]) * u / m, a[1] + (b[1] - a[1]) * u / m) for u in range(m)]
                            p.append(e.coords[-1]); sa['m'].append([st, su, hs, [round(v, 2) for x, z in p for v in (x, z, T['y'](x, z), min(T['lo'](x, z), T['y'](x, z)))]])
                    for g, _, s in R[:-1]:
                        if casa.contains(Point(s['c'])): sa['g'].append({k: ([round(e, 3) for e in v] if isinstance(v, list) else round(v, 3)) for k, v in s.items()})
                    for b in t['b']:   # i palazzi che stanno sopra salgono col terreno
                        q = b['r']; c = Polygon(list(zip(q[::2], q[1::2]))).buffer(0)
                        if not A.contains(c.centroid) or c.intersection(A).area < .9 * c.area: continue
                        v['b'][b['id']] = dict(y0=b['y0'], y1=b['y1'], rv=list(b['rv'])); u = round(T['y'](c.centroid.x, c.centroid.y) - b['y0'], 2); b['y0'] = round(b['y0'] + u, 2); b['y1'] = round(b['y1'] + u, 2); b['rv'] = [round(e + u, 2) if q % 5 == 1 else e for q, e in enumerate(b['rv'])]
        print('terrazzamenti', len(TERRAZZE), 'punti', n, 'celle tagliate', sum(len(t.get('tz', {}).get('c', {})) for t in D.values()), 'palazzi alzati', sum(len(v['b']) for v in pr.values()))
    for (i, j), t in D.items(): json.dump(t, open(f_(i, j), 'w'), separators=(',', ':'), ensure_ascii=False)
    json.dump(pr, open(PRIMA, 'w'), separators=(',', ':'))
if __name__ == '__main__': main()
