#!/usr/bin/env python3
"""Le vie della zona che nessun video ha percorso (chiamato da tools/pianta.py): si completano nello stile delle vicine, senza inventare misure dove ai capi ci sono.
Per ogni tratto senza rilievo: strada e marciapiedi larghi come dove il rilievo finisce (dai due capi, sfumando); dove un capo non c'e', secondo lo spazio fra i palazzi.
Il marciapiede ha il materiale di quello rilevato piu' vicino e arriva al muro se manca meno di 3,6 m; se dietro c'e' un giardino, muretto e siepe con un varco ogni tanto.
Piano urbanistico: strisce e scivoli agli incroci, alberi in buca dove il marciapiede e' largo, panchina e cestino, vasi. Le auto ferme restano quelle che c'erano."""
import math
import numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely.prepared import prep
from shapely.strtree import STRtree
PASSO, MURO = 2.0, 12.0

def completa(Q, zona, strade, case, auto, caso):
    """strade [(nome, classe, mezza larghezza, LineString)], case [Polygon], auto [[x, z, verso, colore, tipo]] di prima; aggiunge a Q e torna i metri completati"""
    viste, V = set(), []
    for n, c, w, l in strade:
        k = tuple(sorted((tuple(np.round(l.coords[0]).astype(int)), tuple(np.round(l.coords[-1]).astype(int))))) + (round(l.length),)
        if k not in viste and l.intersects(zona): viste.add(k); V.append((n, c, w, l.intersection(zona)))
    alti = unary_union([g for k, v in Q.p.items() if k[0] in 'MRAI' for g in v]); M = [(k[1], g) for k, v in Q.p.items() if k[0] == 'M' for g in v if g.area > 2]; reg0 = Q.reg; pr = prep(reg0); A = STRtree(case)
    def lancia(p, n, dove, cap=MURO):   # distanza dal punto lungo n fino al primo muro (o rialzo)
        s = LineString([p, (p[0] + n[0] * cap, p[1] + n[1] * cap)]); g = [case[i] for i in A.query(s)] if dove is None else [dove]
        d = [Point(p).distance(q) for q in (s.intersection(c) for c in g) if not q.is_empty]; return min(d) if d else cap
    linee = lambda g: [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'LineString']
    T = [(n, c, w, q) for n, c, w, l in V for m in linee(l) for q in linee(m.difference(reg0)) if q.length > 6]; strada, lati, fatti = [], [], 0; O = []
    assi = [l for _, _, w, m in V if w > 1.7 for l in linee(m)]
    for n, c, w, l in T:
        N = max(2, int(l.length / PASSO) + 1); s = np.linspace(0, l.length, N); P = np.array([l.interpolate(v).coords[0] for v in s]); t = np.gradient(P, axis=0); t /= np.hypot(*t.T)[:, None] + 1e-9; nn = np.c_[-t[:, 1], t[:, 0]]
        if w < 1.7:   # vialetto: solo la pavimentazione, a filo
            g = l.buffer(w, cap_style='flat').difference(reg0); mat = min(M, key=lambda m: m[1].distance(l))[0] if M else 16; Q.p.setdefault(('F', 16 if mat in (2, 11) else mat, 0), []).append(g); O.append((l, None)); fatti += l.length; continue
        R = {}
        for lato in (1, -1):
            muro = np.array([lancia(p, lato * a, None) for p, a in zip(P, nn)]); capi = []
            for e, i in ((0, 0), (1, N - 1)):   # quanto misura il rilievo appena di la' dal capo
                q = P[i] + t[i] * (1.5 if e else -1.5)
                if not pr.contains(Point(q)): capi.append(None); continue
                d = lancia(q, lato * nn[i], alti, 7); u = q + lato * nn[i] * (d + .3)
                fine = next((v for v in np.arange(d + .3, d + 4, .2) if not alti.contains(Point(q + lato * nn[i] * v))), d + 4) - d; capi.append((d, fine) if 1.3 < d < 6.5 else None)
            base = min(w, max(1.5, np.median(muro) - 1.5)); giro = 2.4 if np.median(muro) > base + 3 else 1.6
            a, b = capi[0] or capi[1] or (base, giro), capi[1] or capi[0] or (base, giro); f = s / max(1e-6, l.length); car = a[0] + (b[0] - a[0]) * f; lar = np.clip(a[1] + (b[1] - a[1]) * f, 1.2, 3.5)
            car = np.minimum(car, np.where(muro > 2.7, muro - 1.1, muro)); fuori = np.where(muro - car - lar < 3.6, muro + .4, car + lar); k = np.ones(3) / 3
            if N > 4: car[1:-1] = np.convolve(car, k, 'valid')
            R[lato] = (car, fuori, muro)
            lati.append((l, P, nn * lato, t, car, fuori, muro, s))
        strada.append(Polygon([*(P + nn * R[1][0][:, None]), *(P - nn * R[-1][0][:, None])[::-1]]).buffer(0)); O.append((l, R)); fatti += l.length
    if not T: return 0
    via0 = reg0.difference(alti); via = unary_union(strada + [via0.intersection(unary_union(strada).buffer(9))]); via = via.buffer(2.2).buffer(-2.2) if strada else via   # angoli tondi agli incroci
    casa = unary_union(case); nuovo = [via.intersection(unary_union(strada).buffer(6)).difference(reg0)] if strada else []; mp = {}
    for l, P, n, t, car, fuori, muro, s in lati:
        g = Polygon([*(P + n * car[:, None]), *(P + n * fuori[:, None])[::-1]]).buffer(0).difference(via).difference(reg0); g = unary_union([q for q in getattr(g, 'geoms', [g]) if q.area > .6])
        if g.is_empty: continue
        mat = min(M, key=lambda m: m[1].distance(l))[0] if M else 3; mat = 11 if mat == 2 else mat; mp.setdefault(mat, []).append(g); nuovo.append(g)
    for m, v in mp.items(): Q.p.setdefault(('M', m, 12), []).append(unary_union(v))
    mar = unary_union([g for v in mp.values() for g in v]) if mp else Polygon(); vz = [Point(np.mean(z[:4], axis=0)) for z in Q.zeb if len(z) > 3]
    # strisce agli incroci: 1,5 m dentro la bocca della via, con gli scivoli
    for l, R in O:
        if not R or l.length < 16: continue
        for i, v in ((0, 1), (-1, -1)):
            e = Point(l.coords[i])
            if pr.contains(e.buffer(.1)) or e.distance(reg0) > 1: altri = [a for a in assi if a.distance(e) < .6 and a.intersection(l).length < 1]
            else: altri = [a for a in assi if a.distance(e) < 7 and a.intersection(l).length < 1]
            if not altri: continue
            q = l.interpolate(6.5 if i == 0 else l.length - 6.5)
            if any(z.distance(q) < 14 for z in vz): continue
            j = int(np.argmin([math.hypot(p[0] - q.x, p[1] - q.y) for p in lati[0][1]])) if False else None; x = [r for r in lati if r[0] is l]; k = int(np.argmin(np.hypot(*(x[0][1] - (q.x, q.y)).T))); p, n, t = x[0][1][k], x[0][2][k], x[0][3][k]; a, b = x[0][4][k], x[1][4][k]
            if a + b < 3: continue
            Q.zeb.append((p + n * a - t * 1.25, p - n * b - t * 1.25, p - n * b + t * 1.25, p + n * a + t * 1.25, 0)); vz.append(q)
            for m, d in ((n, a), (-n, b)):
                g = Polygon([p + m * (d - .3) - t * 1.3, p + m * (d + 1.3) - t * 1.3, p + m * (d + 1.3) + t * 1.3, p + m * (d - .3) + t * 1.3]).intersection(mar)
                if g.area > .5: Q.p.setdefault(('R', next((k_ for k_, v_ in mp.items() if any(y.intersects(g) for y in v_)), 11), 0), []).append(g)
    # arredo: alberi in buca sui marciapiedi larghi, panchine e cestini, vasi; siepe dove dietro c'e' un giardino
    occ = [Point(z.x, z.y) for z in vz]; lib = lambda p, r: all(o.distance(Point(p)) > r for o in occ); boc = [Point(l.coords[i]) for l, _ in O for i in (0, -1)]
    for n_, (l, P, n, t, car, fuori, muro, s) in enumerate(lati):
        L = l.length; largo = np.minimum(fuori, muro) - car
        for d in np.arange(7, L - 5, 9.0):
            i = min(len(P) - 1, int(round(d / L * (len(P) - 1)))); p = P[i] + n[i] * (car[i] + .75)
            if largo[i] < 2.2 or not lib(p, 4.5) or any(b.distance(Point(p)) < 6 for b in boc) or not mar.contains(Point(p).buffer(.6)): continue
            h = caso('via', round(float(p[0])), round(float(p[1])))
            if h < .72: q = [p + n[i] * a + t[i] * b for a, b in ((-.45, -.45), (-.45, .45), (.45, .45), (.45, -.45))]; Q.p.setdefault(('A', 12, 12), []).append(Polygon(q)); Q.og.append(['albero', *p, 0, {'h': 5 + 2 * h, 'sp': 'pero'}])
            elif h < .84 and largo[i] > 2.6: Q.og.append(['panchina', *(P[i] + n[i] * (min(fuori[i], muro[i]) - .5)), math.atan2(*(-n[i])), {}]); Q.og.append(['cestino', *(P[i] + n[i] * (min(fuori[i], muro[i]) - .5) + t[i] * 1.5), math.atan2(*(-n[i])), {}])
            else: Q.og.append(['vaso', *(P[i] + n[i] * (min(fuori[i], muro[i]) - .45)), 0, {}])
            occ.append(Point(p))
        dietro = [i for i in range(len(P)) if muro[i] - fuori[i] > 1.5 and caso('varco', round(L), i // 7) > .12]
        for g in np.split(dietro, np.where(np.diff(dietro) > 1)[0] + 1) if dietro else []:
            if len(g) < 3: continue
            q = LineString([P[int(i)] + n[int(i)] * (fuori[int(i)] - .12) for i in g]).intersection(mar)
            for y in linee(q):
                if y.length > 3: Q.muri.append((4, 1.3, y))
    Q.reg = unary_union([reg0, *(g.difference(reg0) for g in nuovo), *(l.buffer(w, cap_style='flat').difference(reg0) for _, _, w, l in T if w < 1.7)]); nz = prep(Q.reg.difference(reg0))
    Q.auto += [[a[0], a[1], a[2], a[3], a[4] if len(a) > 4 else 0] for a in auto if nz.contains(Point(a[:2])) and not mar.contains(Point(a[:2]))]
    return fatti

def cortili(Q, zona, strade, case, duro, occupati, caso):
    """I cortili fra i palazzi, che dalla strada non si vedono: dove il suolo e' tutto cemento, alberi in aiuola, fioriere e qualche panchina, lontani dai muri, dai passaggi e dalle auto ferme.
    duro(x, z): il suolo di prima e' asfalto o cemento; occupati [(x, z)] alberi, arredi e auto che ci sono gia'. Torna quanti ne ha messi"""
    casa = unary_union(case); V = zona.difference(Q.reg).difference(casa).buffer(-2.5); fuori = prep(V); assi = unary_union([l for _, _, _, l in strade]); vic = lambda x, z, L, r: any(abs(a - x) < r and abs(b - z) < r and math.hypot(a - x, b - z) < r for a, b in L); messi, nuovo = [], []
    x0, z0, x1, z1 = zona.bounds; muri = unary_union([c.boundary for c in case])
    for x in np.arange(x0, x1, 1.7):
        for z in np.arange(z0, z1, 1.7):
            p = Point(x, z)
            if not fuori.contains(p) or not duro(x, z) or vic(x, z, messi, 8.5) or vic(x, z, occupati, 3.6) or p.distance(assi) < 4.6: continue
            d = p.distance(muri)
            if d > 16: continue   # piazzali grandi: non sono cortili
            messi.append((x, z)); h = caso('cortile', round(x), round(z)); c = min(case, key=lambda c: c.distance(p)); r = np.array(c.exterior.coords); e = np.diff(r, axis=0); e = e[np.argmax(np.hypot(*e.T))]; u = e / np.hypot(*e); n = np.array([-u[1], u[0]]); P = np.array([x, z])
            if h < .72:
                a = 1.0 if h < .4 else 2.0; g = Polygon([P + u * a + n * .9, P - u * a + n * .9, P - u * a - n * .9, P + u * a - n * .9]); Q.p.setdefault(('A', 20 if a > 1.5 else 12, 14), []).append(g); nuovo.append(g.buffer(.3, join_style='mitre'))
                for s in ((0,) if a < 1.5 else (-1.1, 1.1)): Q.og.append(['albero', *(P + u * s), 0, {'h': 4.5 + 3 * caso(h, s), 'sp': ('pero', 'latifoglia', 'leccio', 'oleandro')[int(caso(h, s, 's') * 4)]}])
                if a > 1.5: Q.og.append(['panchina', *(P + n * 1.7), math.atan2(*n), {}])
            else: Q.og.append(['fioriera' if h < .88 else 'vaso', *P, math.atan2(*n), {}])
    Q.reg = unary_union([Q.reg, *nuovo]); return len(messi)
