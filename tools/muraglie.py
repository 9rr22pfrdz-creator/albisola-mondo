"""Muri di sostegno veri lungo tutte le vie (gt88): la carta regionale da' la linea e la quota della cima di ogni muro; tools/vie_quote.py sceglie i tratti da fare, li porta fuori da asfalto e
marciapiedi e mette i nodi alle quote giuste; qui il terreno si taglia di netto lungo quella linea e il gioco disegna la faccia del muro (d.tz, js/salti.js, la stessa tecnica di tools/salti.py).
I muretti, i muri e le ringhiere di prima che stavano sulla stessa linea lasciano il posto a questi (col loro materiale; ringhiere e parapetti restano, in cima).
    python3 tools/muraglie.py [--togli]     per ultimo sul terreno, dopo ponti.py; per annullare va tolto per primo. Quello che c'era prima sta in tools/rilievo/muraglie_prima.json"""
import json, math, os, sys, collections
import numpy as np, shapely
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import linemerge, unary_union
import terreno as T, vie_quote as Q; from fantasmi_osm import orecchie
I = T.I; PRIMA = os.path.join(T.ROOT, 'tools', 'rilievo', 'muraglie_prima.json'); f_ = T.f_; rette = Q.rette; BOCCHE = [(-23.1, 361.35, 1.9)];
# muri disegnati a mano in js/luoghi_nord.js (MURO e MURO2): il taglio del terreno resta, la faccia no, se no si vedono due pietre diverse una dentro l'altra
A_MANO = [LineString(q) for q in ([(178.6, 277.6), (177, 277.9), (140, 286.4), (129.8, 288.7), (112.2, 294.6), (97.9, 300.4), (86.3, 306.2), (61.7, 321.1), (31.5, 340.9), (16.4, 349.9)], [(186.5, 268.3), (156.5, 275.35), (126.5, 282.4), (107.1, 288.6), (90.7, 295.9), (67.3, 308.4)])]
def a_mano(m, alto):   # dietro il muro (lato alto) fino a 1,5 m, davanti solo a filo
    for l in A_MANO:
        o = l.interpolate(l.project(m)); e = m.distance(o)
        if e < (1.5 if m.y < o.y else .15) and alto > 1: return True
    return False
 FASCIA, MIN = Q.FASCIA, Q.MIN
def main():
    pr = json.load(open(PRIMA)) if os.path.exists(PRIMA) else {}; D = {}
    for k, v in pr.items():
        t = D[k] = json.load(open(f_(*k.split('_')))); t.pop('tz', 0); v = v or {}
        if v.get('tz'): t['tz'] = v['tz']
        if v.get('wl') is not None: t['wl'] = v['wl']
        if v.get('pvwl') is not None: t['pv']['wl'] = v['pvwl']
        for a, b, c in v.get('auto', []): (t if a == 'd' else t[a])['cars'] = c   # b: quante erano
        I.T[tuple(map(int, k.split('_')))] = t
    pr = {}; S = collections.Counter()
    if '--togli' not in sys.argv:
        for Z in T.ZONE: zona(Z, D, pr, S)
        print('muraglie:', dict(S))
    for k, t in D.items(): json.dump(t, open(f_(*k.split('_')), 'w'), separators=(',', ':'), ensure_ascii=False)
    json.dump(pr, open(PRIMA, 'w'), separators=(',', ':'))
def zona(Z, D, pr, S):
    M = [Q.Tratto(d) for d in json.load(open(T.TRATTI))]; V = Q.Vie(Z, None); A = Asfalto(Z, V); F = [t.fronte() for t in M]; TM = STRtree(F)
    for key, t in Q.riquadri(Z):
        q = [k for k in TM.query(box(t['ox'] - 2, t['oz'] - 2, t['ox'] + 202, t['oz'] + 202), predicate='intersects').tolist() if not F[k].is_empty]
        if not q and not A.storte(t): continue
        pr[key] = json.loads(json.dumps(dict(tz=t.get('tz'), wl=t.get('wl'), pvwl=(t.get('pv') or {}).get('wl')))); D[key] = t; auto(t, q, F, M, S, pr[key]); C = recinti(t, q, F, M, S); K = sorted(q, key=lambda k: -M[k].m); tz = json.dumps(t.get('tz')); riquadro(t, K, M, F, V, C, collections.Counter()); storte = A.storte(t)
        if tz == 'null': t.pop('tz', 0)
        else: t['tz'] = json.loads(tz)
        riquadro(t, K, M, F, V, C, S, A, storte)
class Asfalto:   # la strada comanda: dove i nodi non bastano (due vie affiancate a quote diverse, un muro che finisce in curva) la cella si taglia sul bordo dell'asfalto e l'asfalto sta al piano della via
    def __init__(s, Z, V):
        s.V = V; s.G = [l.buffer(w - .02, cap_style='flat') for l, w in zip(V.L, V.w)]; s.R = [l.buffer(w + .05) for l, w in zip(V.L, V.w)]; s.T = STRtree(s.R); FE = [p.buffer(4) for p in T.autostrada(Z)] + [Point(a, b).buffer(r) for a, b, r, _ in T.FERMI]
        for _, t in Q.riquadri(Z):
            for b in t.get('br', []):
                p = b.get('p') or []
                if len(p) >= 6: FE.append(LineString(list(zip(p[::3], p[2::3]))).buffer(b.get('w', 6) / 2 + 3))
        s.F = STRtree(FE)
    def gruppi(s, cel):   # le vie nella cella, raccolte per quota: [quota, contorno]
        L = []; K = [int(k) for k in s.T.query(cel, predicate='intersects')]; qui = cel.buffer(4); P = {k: s.V.L[k].intersection(qui) for k in K}; y_ = {k: float(np.interp(s.V.L[k].project(cel.centroid), *s.V.q[k])) for k in K}
        for k in K:
            w = s.V.w[k] + .05
            for o in K:   # due vie a quote diverse che sulla carta si toccano: ognuna la sua meta'
                if abs(y_[k] - y_[o]) > .9 and not P[k].is_empty and not P[o].is_empty: w = min(w, max(.8, s.V.w[k] - (s.V.w[k] + s.V.w[o] - P[k].distance(P[o])) / 2))
            g = (s.R[k] if w > s.V.w[k] else s.V.L[k].buffer(w)).intersection(cel)
            if g.area > .01: L.append((float(np.interp(s.V.L[k].project(g.centroid), *s.V.q[k])), g))
        O = []
        for y, g in sorted(L, key=lambda v: v[0]):
            if O and y - O[-1][0] < .9: O[-1][1].append(g)
            else: O.append([y, [g]])
        return [(y, unary_union(g)) for y, g in O]
    def piano(s, x, z, y): p = s.V.piano(x, z, 5., sopra=y - 1.1, sotto=y + 1.1); return p[0] if p else y
    def storte(s, t):   # celle del riquadro dove l'asfalto si scosta dal piano della via
        O = set(); q = box(t['ox'], t['oz'], t['ox'] + 200, t['oz'] + 200)
        for k in s.T.query(q, predicate='intersects'):
            l, w = s.V.L[k], s.V.w[k]
            for d in np.arange(.4, l.length, .8):
                a, b, c = l.interpolate(max(0, d - .3)), l.interpolate(min(l.length, d + .3)), l.interpolate(d); m = math.dist(a.coords[0], b.coords[0]) or 1; nx, nz = -(b.y - a.y) / m, (b.x - a.x) / m; y = float(np.interp(d, *s.V.q[k]))
                for u in np.linspace(-w + .03, w - .03, 7):
                    x, z = c.x + nx * u, c.y + nz * u; e, r = int((x - t['ox']) // 2.5), int((z - t['oz']) // 2.5)
                    if not (0 <= e < 80 and 0 <= r < 80) or r * 80 + e in O: continue
                    g = I.alt(x, z)
                    if g is not None and abs(g - y) > .14 + Q.TRAV * abs(u) and abs(g - (s.V.piano(x, z, .01, sopra=g - 1, sotto=g + 1) or (99,))[0]) > .14 + Q.TRAV * abs(u) and not len(s.F.query(Point(x, z), predicate='intersects')): O.add(r * 80 + e)
        return O
def auto(t, q, F, M, S, pr):   # le auto ferme contro un muro: quelle rilevate si scostano verso la strada, le altre se non ci stanno si tolgono
    Zo = STRtree([M[k].z for k in q]); pr['auto'] = []
    for dove, C in (('d', t.get('cars')), ('su', (t.get('su') or {}).get('cars')), ('pv', (t.get('pv') or {}).get('cars'))):
        if not C: continue
        N = []; cambia = 0
        for c in C:
            def urta(x, z):
                a, b = math.cos(c[2]), math.sin(c[2]); G = Polygon([(x + b * u + a * v, z + a * u - b * v) for u, v in ((2.1, .95), (2.1, -.95), (-2.1, -.95), (-2.1, .95))]); return next((q[i] for i in Zo.query(G, predicate='intersects') if not M[q[i]].z.buffer(.05).covers(G)), None)
            k = urta(c[0], c[1])
            if k is None: N.append(c); continue
            cambia += 1; ok = None; a, b = math.cos(c[2]), math.sin(c[2])   # di fianco
            for d in np.arange(.15, 1.5 if dove == 'pv' else .8, .15):
                for v in (d, -d):
                    if ok is None and urta(c[0] + a * v, c[1] - b * v) is None: ok = [round(c[0] + a * v, 2), round(c[1] - b * v, 2), *c[2:]]
            if ok: N.append(ok); S['auto scostate'] += 1
            else: S['auto tolte'] += 1
        if cambia: pr['auto'].append([dove, len(C), C]); (t if dove == 'd' else t[dove])['cars'] = N
def recinti(t, q, F, M, S):   # toglie i muretti doppi e dice che cosa va in cima al muro: [linea, tipo, altezza]
    B = unary_union([F[k].buffer(1.3, cap_style='flat') for k in q]); C = []; no = set(((t.get('pv') or {}).get('no') or {}).get('wl', []))
    for L, sal in ((t.get('wl') or [], no), ((t.get('pv') or {}).get('wl') or [], ())):
        nuovi = []
        for n, w in enumerate(L):
            if n in sal or w[0] not in (0, 1, 2, 3, 4, 14, 16, 17) or len(w[2]) < 4: continue
            l = LineString(list(zip(w[2][::2], w[2][1::2])))
            if not l.intersects(B): continue
            d = l.intersection(B)
            if d.length < min(2., .5 * l.length): continue
            if w[0] in (2, 4, 17):   # siepi e guard-rail: restano, scostati dallo spigolo
                k = min(q, key=lambda k: F[k].distance(l)); p = []
                alto = M[k].z.intersection(l).length > .5 * d.length
                for x, z in l.segmentize(2.).coords:
                    P = Point(x, z); e = F[k].distance(P)
                    if e < .45:
                        c = F[k].interpolate(F[k].project(P)) if F[k].geom_type == 'LineString' else shapely.ops.nearest_points(F[k], P)[0]
                        for g in range(16):
                            u = Point(c.x + .5 * math.cos(g * math.pi / 8), c.y + .5 * math.sin(g * math.pi / 8))
                            if M[k].z.contains(u) == alto and F[k].distance(u) > .42: x, z = u.x, u.y; break
                    p += [round(x, 2), round(z, 2)]
                L[n] = [*w[:2], p, *w[3:]]; S['scostati'] += 1; continue
            for r in rette(d): C.append((r, w[0], w[1]))
            r = [r for r in rette(l.difference(B)) if r.length > .8]; S['muretti tolti, m'] += round(d.length); pezzi = [[*w[:2], [round(v, 2) for c in g.coords for v in c], *w[3:]] for g in r] or [[*w[:2], [], *w[3:]]]; L[n] = pezzi[0]; nuovi += pezzi[1:]
        L += nuovi
    return C
def cuci(t, PZ, FA, S):   # fianchi sul confine fra una cella tagliata e la vicina: senza, dalla fessura si vede sotto il terreno
    h = t['h']; ox, oz = t['ox'], t['oz']
    def y_(H, u, v): return (H[0] + (H[1] - H[0]) * u + (H[2] - H[0]) * v if u + v <= 1 else H[3] + (H[2] - H[3]) * (1 - u) + (H[1] - H[3]) * (1 - v)) / 20
    def lato(c, e, r, A, B, dentro):   # [da, a, quota da, quota a, pezzo] lungo il lato A-B della cella
        x, z = ox + e * 2.5, oz + r * 2.5; q = lambda H, p: y_(H, min(1, max(0, (p[0] - x) / 2.5)), min(1, max(0, (p[1] - z) / 2.5)))
        if c not in PZ: return [(0, 2.5, q([h[(r + b) * 81 + e + a] for a, b in ((0, 0), (1, 0), (0, 1), (1, 1))], A), q([h[(r + b) * 81 + e + a] for a, b in ((0, 0), (1, 0), (0, 1), (1, 1))], B), None)]
        l = LineString([(A[0] + dentro[0] * .004, A[1] + dentro[1] * .004), (B[0] + dentro[0] * .004, B[1] + dentro[1] * .004)]); O = []
        for k, H, g in PZ[c]:
            i = l.intersection(g)
            for w in getattr(i, 'geoms', [i]):
                if w.length < .02 or w.geom_type != 'LineString': continue
                a, b = sorted((l.project(Point(w.coords[0])), l.project(Point(w.coords[-1])))); P = lambda s_: (A[0] + (B[0] - A[0]) * s_ / 2.5, A[1] + (B[1] - A[1]) * s_ / 2.5); O.append((a, b, q(H, P(a)), q(H, P(b)), k))
        return O
    fatte = set()
    for c in PZ:
        r, e = divmod(c, 80); x, z = ox + e * 2.5, oz + r * 2.5
        for dr, de, A, B, n in ((0, 1, (x + 2.5, z), (x + 2.5, z + 2.5), (1, 0)), (0, -1, (x, z), (x, z + 2.5), (-1, 0)), (1, 0, (x, z + 2.5), (x + 2.5, z + 2.5), (0, 1)), (-1, 0, (x, z), (x + 2.5, z), (0, -1))):
            v = (r + dr) * 80 + e + de
            if not (0 <= r + dr < 80 and 0 <= e + de < 80) or (min(c, v), max(c, v)) in fatte or v not in PZ and str(v) in t['tz']['c']: continue
            fatte.add((min(c, v), max(c, v)))
            for a, b, y0, y1, k in lato(c, e, r, A, B, (-n[0], -n[1])):
                for a2, b2, w0, w1, k2 in lato(v, e + de, r + dr, A, B, n):
                    m, M_ = max(a, a2), min(b, b2)
                    if M_ - m < .03: continue
                    i1 = lambda s_: y0 + (y1 - y0) * (s_ - a) / (b - a); i2 = lambda s_: w0 + (w1 - w0) * (s_ - a2) / (b2 - a2); R = [[round(A[0] + (B[0] - A[0]) * q / 2.5, 2), round(A[1] + (B[1] - A[1]) * q / 2.5, 2), i1(q), i2(q)] for q in (m, M_)]; D = [p[2] - p[3] for p in R]
                    if D[0] * D[1] < 0 and min(map(abs, D)) > .02:   # si incrociano: due triangoli
                        f = D[0] / (D[0] - D[1]); R.insert(1, [round(R[0][i] + (R[1][i] - R[0][i]) * f, 3) for i in range(4)])
                    for p0, p1 in zip(R, R[1:]):
                        d = (p0[2] - p0[3] + p1[2] - p1[3]) / 2
                        if max(abs(p0[2] - p0[3]), abs(p1[2] - p1[3])) < .06: continue
                        su, giu = (k, k2) if d > 0 else (k2, k); FA[su if su is not None and su > -2 else -2, giu is None or giu < -1].append([[p[0], p[1], round(max(p[2:]), 2), round(min(p[2:]), 2)] for p in (p0, p1)]); S['lati chiusi'] += 1
def riquadro(t, K0, M, F, V, C, S, A=None, storte=()):
    PZ = {}; tz = t.setdefault('tz', dict(r=[], c={}, m=[], g=[])); h = t['h']; ox, oz = t['ox'], t['oz']; num = {}; FA = collections.defaultdict(list); casa = collections.defaultdict(list); TC = STRtree([c[0] for c in C])
    for k in K0:
        a, b, c, d = F[k].bounds; shapely.prepare(F[k])
        for r in range(max(0, int((b - oz) / 2.5)), min(79, int((d - oz) / 2.5)) + 1):
            for e in range(max(0, int((a - ox) / 2.5)), min(79, int((c - ox) / 2.5)) + 1):
                if F[k].intersects(box(ox + e * 2.5, oz + r * 2.5, ox + e * 2.5 + 2.5, oz + r * 2.5 + 2.5)): casa[r * 80 + e].append(k)
    def sopra(k, x, z):   # il punto sta dalla parte alta del muro, anche dietro la fascia
        P = Point(x, z)
        if M[k].z.covers(P): return True
        l = M[k].l; d = l.distance(P)
        if d < FASCIA - .3 or d > 8.5: return False
        s = l.project(P); a, b = l.interpolate(max(0, s - .3)), l.interpolate(min(l.length, s + .3)); return -(b.y - a.y) * (x - a.x) + (b.x - a.x) * (z - a.y) > 0
    for cella in storte: casa[cella]
    for cella, K in casa.items():
        if str(cella) in tz['c']: continue
        r, e = divmod(cella, 80); x, z = ox + e * 2.5, oz + r * 2.5; cel = box(x, z, x + 2.5, z + 2.5); vert = [(e, r), (e + 1, r), (e, r + 1), (e + 1, r + 1)]; pezzi = []; resto = cel; XZ = [(ox + a * 2.5, oz + b * 2.5) for a, b in vert]; su = [{k for k in K if sopra(k, *p)} for p in XZ]
        def bassa(q):   # quota di sotto in un angolo che sta sopra: la via se c'e', se no il nodo di sotto piu' vicino
            (px, pz), (a, b) = XZ[q], vert[q]; y = min(M[k].cima(px, pz) for k in su[q]); c = V.piano(px, pz, 5., sotto=y - MIN) or V.piano(px, pz, 2.6, sotto=y - .2)
            if c: return round(c[0] * 20)
            m = (99, None)
            for dr in range(-2, 3):
                for de in range(-2, 3):
                    u, v = a + de, b + dr
                    if 0 <= u <= 80 and 0 <= v <= 80 and (de or dr) and math.hypot(de, dr) < m[0] and not any(sopra(k, ox + u * 2.5, oz + v * 2.5) for k in K): m = (math.hypot(de, dr), h[v * 81 + u])
            return m[1]
        GR = A.gruppi(cel) if cella in storte else []
        for y, g in GR:   # prima di tutto l'asfalto
            g = g.intersection(resto); resto = resto.difference(g.buffer(1e-4))
            if g.area < 2e-3: continue
            H = []
            for (px, pz), (a, b) in zip(XZ, vert): v = A.piano(px, pz, y) * 20; H.append(h[b * 81 + a] if abs(h[b * 81 + a] - v) < 3 else round(v))
            pezzi.append((-2 - len(pezzi), H, g))
        for k in [*K, -1]:
            g = resto if k < 0 else resto.intersection(M[k].z); resto = resto if k < 0 else resto.difference(M[k].z)
            if g.geom_type == 'GeometryCollection': g = unary_union([v for v in g.geoms if v.geom_type.endswith('Polygon')])
            if g.area < 2e-3: continue
            H = []
            for q, (a, b) in enumerate(vert):
                y = h[b * 81 + a]
                if k < 0 and len(GR) > 1:   # fra due vie: la striscia che resta sta con quella piu' vicina (a pari distanza la bassa)
                    v = min(GR, key=lambda v: round(v[1].distance(g.representative_point()), 1))[0]; H.append(y if abs(y / 20 - v) < .9 else round(A.piano(*XZ[q], v) * 20)); continue
                if k >= 0: H.append(y if k in su[q] and not any(M[o].m > M[k].m + .3 for o in su[q]) else round(M[k].alto(*XZ[q], V) * 20))
                elif su[q]: v = bassa(q); H.append(y if v is None else v)
                else: H.append(y)
            pezzi.append((k, H, g))
        if len(pezzi) < 2 and not (pezzi and pezzi[0][0] < -1): continue
        out = []
        for k, H, g in pezzi:
            tri = []
            for m in (Polygon([(x, z), (x, z + 2.5), (x + 2.5, z)]), Polygon([(x + 2.5, z), (x, z + 2.5), (x + 2.5, z + 2.5)])):
                w = g.intersection(m)
                for a in getattr(w, 'geoms', [w]):
                    if a.geom_type == 'Polygon' and a.area > 1e-3: tri += [round((v - o) * 100) for q in orecchie([v for p in Polygon(a.exterior).exterior.coords[:-1] for v in p]) for p in q for v, o in zip(p, (x, z))]
            if not tri: continue
            if k < -1:   # l'asfalto: un contorno per pezzo, solo dentro la cella
                for a in getattr(g, 'geoms', [g]):
                    if a.geom_type != 'Polygon' or a.area < 1e-3: continue
                    out.append([len(tz['r']), *H, None, a]); tz['r'].append([round(v, 3) for p in a.exterior.coords[:-1] for v in p])
                n_ = [o for o in out if len(o) == 7]; [o.__setitem__(5, tri if m == 0 else []) or o.pop() for m, o in enumerate(n_)]; continue
            if k >= 0 and k not in num: num[k] = len(tz['r']); tz['r'].append([round(v, 2) for p in M[k].z.exterior.coords[:-1] for v in p])
            out.append([num.get(k, -1), *H, tri])
        if len(out) < 2 and not (pezzi[0][0] < -1 and out): continue
        tz['c'][str(cella)] = out; S['celle'] += 1; PZ[cella] = pezzi
        def quota(H, px, pz):
            u, v = (px - x) / 2.5, (pz - z) / 2.5; return (H[0] + (H[1] - H[0]) * u + (H[2] - H[0]) * v if u + v <= 1 else H[3] + (H[2] - H[3]) * (1 - u) + (H[1] - H[3]) * (1 - v)) / 20
        for a in range(len(pezzi)):   # facce: dove due pezzi si toccano
            for b in range(a + 1, len(pezzi)):
                g = pezzi[a][2].buffer(.006).intersection(pezzi[b][2].boundary); d = LineString([(x + 2.5, z), (x, z + 2.5)])
                for s in rette(linemerge(g) if g.geom_type == 'MultiLineString' else g):
                    if cel.boundary.buffer(.01).covers(s): continue
                    p = [s.coords[0]]
                    for c0, c1 in zip(s.coords, s.coords[1:]):
                        i_ = LineString([c0, c1]).intersection(d)
                        if i_.geom_type == 'Point' and .02 < i_.distance(Point(c0)) and .02 < i_.distance(Point(c1)): p.append(i_.coords[0])
                        p.append(c1)
                    R = [[round(px, 2), round(pz, 2), round(quota(pezzi[a][1], px, pz), 2), round(quota(pezzi[b][1], px, pz), 2)] for px, pz in p]
                    if max(v[2] - v[3] for v in R) > .12: FA[pezzi[a][0] if pezzi[a][0] > -2 else -2, pezzi[b][0] < -1].append(R)
                    elif min(v[2] - v[3] for v in R) < -.12: FA[pezzi[b][0] if pezzi[b][0] > -2 else -2, pezzi[a][0] < -1].append([[*v[:2], v[3], v[2]] for v in R])
    cuci(t, PZ, FA, S)
    for (k, basso), L in FA.items():   # si attaccano i pezzetti di celle vicine, poi si tolgono i punti inutili
        while L:
            p = L.pop(); mosso = True
            while mosso:
                mosso = False
                for n, q in enumerate(L):
                    for u in (q, q[::-1]):
                        if math.dist(p[-1][:2], u[0][:2]) < .05: p += u[1:]; mosso = True
                        elif math.dist(p[0][:2], u[-1][:2]) < .05: p = u[:-1] + p; mosso = True
                        if mosso: break
                    if mosso: L.pop(n); break
            o = [p[0]]
            for n in range(1, len(p) - 1):
                a, b, c = o[-1], p[n], p[n + 1]; l = math.dist(a[:2], c[:2]) or 1; u = min(1, math.dist(a[:2], b[:2]) / l)
                if l > 5 or abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / l > .02 or any(abs(a[m] + (c[m] - a[m]) * u - b[m]) > .04 for m in (2, 3)): o.append(b)
            o.append(p[-1])
            if math.dist(o[0][:2], o[-1][:2]) < .1 and len(o) < 3: continue
            G = []
            for bx, bz, r in BOCCHE:   # la faccia si apre dove esce un sottopasso: il muro li' lo disegna js/luoghi_*.js
                if LineString([v[:2] for v in o]).distance(Point(bx, bz)) < r: o = [v for a, b in zip(o, o[1:]) for v in [[round(a[i] + (b[i] - a[i]) * e / 8, 3) for i in range(4)] for e in range(8)]] + [o[-1]]
            for a, b in zip(o, o[1:]):   # materiale e cima dal recinto che c'era
                m = Point((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); c = [C[i] for i in TC.query(m, predicate='dwithin', distance=1.6)] if C else []; ty = {v[1] for v in c}
                st = 'cemento' if 14 in ty else 'pietra'; cima = ('ferro', 1.0) if ty & {1, 3} else ('cordolo', max(v[2] for v in c if v[1] == 0)) if 0 in ty and k >= 0 and M[k].su else ('', 0)
                if (k < 0 or basso) and max(a[2] - a[3], b[2] - b[3]) < .6: st, cima = 'nudo', ('', 0)   # gradino basso accanto all'asfalto: solo il fianco
                if any(m.distance(Point(bx, bz)) < r for bx, bz, r in BOCCHE) or a_mano(m, max(a[2] - a[3], b[2] - b[3])): G.append([None, None, []]); continue
                if G and G[-1][:2] == [st, cima]: G[-1][2].append(b)
                else: G.append([st, cima, [a, b]])
            for st, (su_, hs), q in (g for g in G if g[0]): tz['m'].append([st, su_, round(hs, 2), [v for a in q for v in a]]); S['facce'] += len(q) - 1
if __name__ == '__main__': main()
