#!/usr/bin/env python3
"""Arredi della zona rilevata (chiamato da tools/pianta.py): quello che si vede nel rilievo comanda, quello che il gioco aveva gia' lo completa senza doppioni.
Dall'alto di un palo si vede solo il piede: qui si decide che cos'e' (lampione, passaggio pedonale, stop, precedenza, sosta) da quello che ha intorno.
Un lampione ogni 14-34 m, sul marciapiede; i cartelli guardano chi arriva dalla sua mano; un albero in ogni aiuola piccola; niente resta in mezzo alla strada.
Tutti gli arredi escono come [x, z, verso, tipo] (lo stesso ordine della chiave props), gli alberi come [x, z, specie, scala]."""
import math
import numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import nearest_points, unary_union
from shapely.prepared import prep
LUCI, CARTELLI, MANCINA = {0, 30, 60, 61, 62, 63, 64, 89}, {3, 4, 5, 6, 7, 8, 9, *range(32, 43)}, {66}
dist = lambda a, b: math.hypot(a[0] - b[0], a[1] - b[1])

def arreda(Q, K, SP, ALTI, props, trees, vie, alti, aiu, cavi=()):
    """Q la zona, props e trees quelli di prima (tutti i riquadri), vie gli assi; torna (arredi nuovi, alberi nuovi)"""
    PR, TR = [], []; interno = {}
    def dentro(m):
        if m not in interno: g = alti.buffer(-m); interno[m] = (g, prep(g))
        return interno[m]
    def appoggia(x, z, m=.4, entro=6):   # il posto piu' vicino sul marciapiede, a m metri dal cordolo
        g, p = dentro(m); a = Point(x, z)
        if p.contains(a): return x, z
        if g.is_empty: return None
        q = nearest_points(g, a)[0]; return (q.x, q.y) if q.distance(a) <= entro else None
    def strada(x, z):   # asse piu' vicino: piede, tangente
        a = Point(x, z); l = min(vie, key=lambda l: l.distance(a)); s = l.project(a); c = l.interpolate(s); p, q = l.interpolate(max(0, s - 1)), l.interpolate(min(l.length, s + 1)); L = math.hypot(q.x - p.x, q.y - p.y) or 1
        return c.x, c.y, (q.x - p.x) / L, (q.y - p.y) / L
    def verso_strada(x, z): c = strada(x, z); return math.atan2(c[0] - x, c[1] - z)
    def verso_chi_arriva(x, z):
        cx, cz, tx, tz = strada(x, z)
        if -tz * (x - cx) + tx * (z - cz) < 0: tx, tz = -tx, -tz   # la mano per cui questo lato e' la destra
        return math.atan2(-tx, -tz)
    libero = lambda x, z, r, tipi=None: not any(dist(o, (x, z)) < r for o in PR if tipi is None or o[3] in tipi)
    metti = lambda x, z, an, k: PR.append([round(float(x), 2), round(float(z), 2), round(float(an), 3), k])
    # 1. rilevati, tranne i pali; quelli doppi (visti da due riquadri) una volta sola
    pali = []
    for t, x, z, an, o in Q.og:
        if t in ('caditoia', 'tombino', 'chiusino'): continue
        if t == 'albero': n = SP.get(o.get('sp'), 9); TR.append([round(float(x), 2), round(float(z), 2), n, round(min(1.3, max(.35, o.get('h', 6) / ALTI[n])), 2)]); continue
        if t == 'palo': pali.append((float(x), float(z))); continue
        if t not in K: print('oggetto sconosciuto', t); continue
        k = K[t]
        if not libero(x, z, 6 if k in LUCI else .6, LUCI if k in LUCI else {k}): continue
        p = appoggia(x, z, .3, 2) if k in LUCI or k in CARTELLI else (x, z); x, z = p or (x, z)
        metti(x, z, an or (verso_strada(x, z) if k in LUCI else verso_chi_arriva(x, z) if k in CARTELLI or t == 'pannello' else 0), k)
    P = []
    for p in pali:   # pali a meno di 2,2 m = uno solo
        if not any(dist(p, q) < 2.2 for q in P): P.append(p)
    # 2. lampioni: rilevati, poi quelli di prima sul palo piu' vicino o sul marciapiede, poi i vuoti
    appesi = [((c[0] + c[3]) / 2, (c[1] + c[4]) / 2) for c in cavi if len(c) > 4]
    buio = lambda x, z, r: libero(x, z, r, LUCI) and not any(dist(a, (x, z)) < r for a in appesi)
    def lampione(x, z, k):
        q = min(P, key=lambda p: dist(p, (x, z)), default=None)
        if q and dist(q, (x, z)) < 7 and buio(*q, 12): P.remove(q); p = appoggia(*q, .3, 2) or q
        else: p = appoggia(x, z, .4, 7)
        if p and buio(*p, 12): metti(*p, verso_strada(*p), k); return True
    vecchi = [o for o in props if o[3] in LUCI]; tipo = lambda x, z: min(vecchi, key=lambda o: dist(o, (x, z)), default=[0, 0, 0, 60])[3]
    for o in vecchi: lampione(o[0], o[1], o[3])
    reg = prep(Q.reg)
    for l in vie:
        for s in np.arange(3, l.length, 4):
            c = l.interpolate(s)
            if reg.contains(c) and buio(c.x, c.y, 19): lampione(c.x, c.y, tipo(c.x, c.y))
    # 3. gli altri pali: cartelli, secondo quello che hanno accanto
    zeb = [Polygon(z[:4]).convex_hull for z in Q.zeb if len(z) > 3]; stop = [s[1:3] for s in Q.sg if s[0] == 'STOP']; denti = list(Q.denti); file = [Polygon(q).convex_hull for q in Q.file]
    vic = lambda L, x, z, r: any(g.distance(Point(x, z)) < r for g in L); vicp = lambda L, x, z, r: any(dist(p, (x, z)) < r for p in L)
    for x, z in P:
        k = 5 if vic(zeb, x, z, 3.5) and libero(x, z, 7, {5}) else 3 if vicp(stop, x, z, 7) and libero(x, z, 12, {3}) else 4 if vicp(denti, x, z, 6) and libero(x, z, 10, {4}) else 7 if vic(file, x, z, 3) and libero(x, z, 28, {7}) else 9 if libero(x, z, 22, {9, 6}) else None
        if k is None or not libero(x, z, .8): continue
        p = appoggia(x, z, .3, 2)
        if p: metti(*p, verso_chi_arriva(*p), k)
    for o in (o for o in props if o[3] in CARTELLI | MANCINA):   # quelli di prima restano solo dove la segnaletica rilevata li vuole
        x, z, k = o[0], o[1], o[3]; ok = vic(zeb, x, z, 7) and libero(x, z, 9, {5, 66}) if k in (5, 66) else vicp(stop, x, z, 9) and libero(x, z, 12, {3}) if k == 3 else vicp(denti, x, z, 9) and libero(x, z, 12, {4}) if k == 4 else libero(x, z, 30, CARTELLI)
        p = appoggia(x, z, .35, 4) if ok else None
        if p and k in (5, 66):   # accanto alle strisce, non dove capita
            g = min(zeb, key=lambda g: g.distance(Point(p))); q = nearest_points(g, Point(p))[0]; p = appoggia(q.x, q.y, .35, 3) or p
        if p and libero(*p, .8): metti(*p, verso_strada(*p) if k == 66 else verso_chi_arriva(*p), k)
    # 4. il resto dell'arredo di prima: resta sul marciapiede dove il rilievo non ha gia' lo stesso oggetto
    for o in props:
        x, z, an, k = o[:4]
        if k in LUCI or k in CARTELLI or k in MANCINA or k == 67: continue
        p = appoggia(x, z, .5, 2.5)
        if p and libero(*p, 9 if k in (1, 2, 68, 77, 27, 11, 59) else 1.1, {k}) and libero(*p, 1.1): metti(*p, an, k)
    # 5. alberi: nelle aiuole, o sul marciapiede largo
    fuori = lambda x, z, r=2.4: not any(dist(t, (x, z)) < r for t in TR); isole = [g for g in getattr(aiu, 'geoms', [aiu]) if g.area > .25]
    for t in trees:
        a = Point(t[:2]); g = min(isole, key=lambda g: g.distance(a), default=None); p = None
        if g is not None and g.distance(a) < 2.2: b = g.buffer(-.35); q = a if b.contains(a) else g.centroid if b.is_empty else nearest_points(b, a)[0]; p = (q.x, q.y)
        else: p = appoggia(*t[:2], .7, 1.2)
        if p and fuori(*p): TR.append([round(p[0], 2), round(p[1], 2), *t[2:]])
    M = list(trees) + TR
    for g in isole:
        c = g.centroid
        if g.area < 5 and fuori(c.x, c.y, 2.8) and M:
            t = min(M, key=lambda t: dist(t, (c.x, c.y)))
            if dist(t, (c.x, c.y)) < 60: TR.append([round(c.x, 2), round(c.y, 2), *t[2:]])
    return PR, TR
