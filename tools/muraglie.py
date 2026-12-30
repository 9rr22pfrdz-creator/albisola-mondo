"""Muri di sostegno veri lungo tutte le vie (gt88): la carta regionale da' la linea e la quota della cima di ogni muro; qui il terreno, gia' corretto da tools/terreno.py, si taglia di netto lungo la
linea, sopra a quota cima e sotto ai piedi, e il gioco disegna la faccia del muro (d.tz, js/salti.js, la stessa tecnica dei piazzali di tools/salti.py).
    python3 tools/muraglie.py [--togli]     per ultimo sul terreno, dopo ponti.py; per annullare va tolto per primo. Prima di tutto sta in tools/rilievo/muraglie_prima.json"""
import json, math, os, sys, collections
import numpy as np
from shapely import STRtree
from shapely.geometry import LineString, MultiLineString, Point, Polygon, box
from shapely.ops import linemerge, unary_union
import terreno as T; from fantasmi_osm import orecchie
I = T.I; PRIMA = os.path.join(T.ROOT, 'tools', 'rilievo', 'muraglie_prima.json'); f_ = T.f_
MIN, VIA, FASCIA, FUORI = .8, 28., 4.3, .3   # salto minimo; fin dove da una via si taglia (piu' lontano basta la scarpata ripida); larghezza della zona di sopra; di quanto il taglio sta dentro il lato alto
def rette(g): return [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'LineString' and q.length > .01]
def main():
    pr = json.load(open(PRIMA)) if os.path.exists(PRIMA) else {}; D = {}
    for k, v in pr.items():
        t = D[k] = json.load(open(f_(*k.split('_')))); t.pop('tz', 0)
        if v: t['tz'] = v
        I.T[tuple(map(int, k.split('_')))] = t
    pr = {}; S = collections.Counter()
    if '--togli' not in sys.argv:
        for Z in T.ZONE: zona(Z, D, pr, S)
        print('muraglie:', dict(S))
    for k, t in D.items(): json.dump(t, open(f_(*k.split('_')), 'w'), separators=(',', ':'), ensure_ascii=False)
    json.dump(pr, open(PRIMA, 'w'), separators=(',', ':'))
def zona(Z, D, pr, S):
    RD = []; NO = []; CASE = []; FOTO = []
    for i in range(int((Z[0] + 6800) // 200), int((Z[2] + 6800) // 200) + 1):
        for j in range(int((Z[1] + 2800) // 200), int((Z[3] + 2800) // 200) + 1):
            t = I.riq(-6799 + i * 200, -2799 + j * 200) or {}
            for r in t.get('rd', []):
                if len(r[4]) > 3: RD.append((LineString(list(zip(r[4][::2], r[4][1::2]))), r[2]))
            for b in t.get('br', []):
                p = b.get('p') or []
                if len(p) >= 6: NO.append(LineString(list(zip(p[::3], p[1::3]))).buffer(b.get('w', 6) / 2 + 2.5))
            for b in t.get('b', []): CASE.append(Polygon(list(zip(b['r'][::2], b['r'][1::2]))).buffer(-.25))
            for w in t.get('wl', []) + (t.get('pv') or {}).get('wl', []):
                p = next((q for q in w if isinstance(q, list)), [])
                if w[0] in (14, 16) and len(p) > 3: FOTO.append((LineString(list(zip(p[::2], p[1::2]))), 'cemento' if w[0] == 14 else 'pietra'))
            for u in t.get('tu', []) if isinstance(t.get('tu'), list) else []: pass
    TR = STRtree([r[0] for r in RD]); vie = unary_union([l.buffer(w + .5, cap_style='flat') for l, w in RD]); no = unary_union([*NO, *[Point(a, b).buffer(r) for a, b, r, _ in T.FERMI]]); casa = STRtree(CASE); TF = STRtree([f[0] for f in FOTO])
    M = []   # muri tenuti: linea del taglio, quota della cima lungo la linea, zona di sopra
    for q, tipo in T.muri(Z):
        l0 = LineString([a[:2] for a in q])
        if l0.length < 2 or not len(TR.query(l0, predicate='dwithin', distance=VIA)): S['lontani dalle vie'] += round(l0.length); continue
        s0 = np.r_[0, np.cumsum([math.dist(a[:2], b[:2]) for a, b in zip(q, q[1:])])]; y0 = [a[2] for a in q]; cima = lambda p, l0=l0, s0=s0, y0=y0: float(np.interp(l0.project(p), s0, y0))
        l = l0.offset_curve(FUORI, join_style='mitre', mitre_limit=2.)
        dentro = [CASE[k] for k in casa.query(l, predicate='intersects')]; l = l.difference(unary_union([vie.intersection(l.buffer(1)), no.intersection(l.buffer(1)), *dentro]))
        for m in rette(linemerge(l) if l.geom_type == 'MultiLineString' else l):
            n = max(2, int(m.length / 1.5)); ok = []   # tiene i tratti dove il salto c'e' davvero
            for k in range(n + 1):
                a, b = m.interpolate(k / n, normalized=True), m.interpolate(min(1, (k + .2) / n) if k < n else 1 - .2 / n, normalized=True); d = 1 if k < n else -1; L = math.dist(a.coords[0], b.coords[0]) or 1; nx, nz = -(b.y - a.y) / L * d, (b.x - a.x) / L * d
                g = I.alt(a.x - nx * 2.2, a.y - nz * 2.2); ok.append(g is not None and MIN < cima(a) - g < 16)
            k = 0
            while k <= n:
                if not ok[k]: k += 1; continue
                e = k
                while e < n and (ok[e + 1] or e + 2 <= n and ok[e + 2]): e += 1
                if (e - k) * m.length / n >= 2.4:
                    from shapely.ops import substring
                    s = substring(m, k / n, e / n, normalized=True).simplify(.04); A = s.buffer(FASCIA, single_sided=True, join_style='mitre', mitre_limit=1.5).buffer(0)
                    if A.geom_type == 'MultiPolygon': A = max(A.geoms, key=lambda g: g.area)
                    if A.geom_type == 'Polygon' and A.area > 3:
                        f = TF.query(s, predicate='dwithin', distance=2.) ; st = FOTO[f[0]][1] if len(f) else 'cemento' if tipo.startswith('Scarp') else 'pietra'
                        M.append((s, cima, Polygon(A.exterior).simplify(.03), st, sum(y0) / len(y0))); S['metri tagliati'] += round(s.length)
                k = e + 1
    TM = STRtree([m[0] for m in M])
    for i in range(int((Z[0] + 6800) // 200), int((Z[2] + 6800) // 200) + 1):
        for j in range(int((Z[1] + 2800) // 200), int((Z[3] + 2800) // 200) + 1):
            t = I.riq(-6799 + i * 200, -2799 + j * 200)
            if not t: continue
            q = sorted(TM.query(box(t['ox'], t['oz'], t['ox'] + 200, t['oz'] + 200), predicate='intersects').tolist(), key=lambda k: -M[k][4])
            if not q: continue
            key = f'{i}_{j}'; pr[key] = json.loads(json.dumps(t['tz'])) if t.get('tz') else None; D[key] = t; riquadro(t, q, M, S)
def riquadro(t, Q, M, S):
    tz = t.setdefault('tz', dict(r=[], c={}, m=[], g=[])); h = t['h']; ox, oz = t['ox'], t['oz']; num = {}; F = collections.defaultdict(list); V = {}
    casa = collections.defaultdict(list)
    for k in Q:
        a, b, c, d = M[k][0].bounds
        for r in range(max(0, int((b - oz) / 2.5)), min(79, int((d - oz) / 2.5)) + 1):
            for e in range(max(0, int((a - ox) / 2.5)), min(79, int((c - ox) / 2.5)) + 1):
                if M[k][0].intersects(box(ox + e * 2.5, oz + r * 2.5, ox + e * 2.5 + 2.5, oz + r * 2.5 + 2.5)): casa[r * 80 + e].append(k)
    sopra = {}   # nodi che stanno nella zona alta di un muro vicino: non dicono la quota di sotto
    def alto(e, r, K):
        p = Point(ox + e * 2.5, oz + r * 2.5); return next((k for k in K if M[k][2].covers(p)), -1)
    for cella, K in casa.items():
        if str(cella) in tz['c']: continue
        r, e = divmod(cella, 80); x, z = ox + e * 2.5, oz + r * 2.5; C = box(x, z, x + 2.5, z + 2.5); vert = [(e, r), (e + 1, r), (e, r + 1), (e + 1, r + 1)]; chi = [alto(*v, K) for v in vert]; pezzi = []; resto = C
        def bassa(a, b):   # quota di sotto in un angolo che sta sopra: il nodo di sotto piu' vicino
            m = (99, None)
            for dr in range(-2, 3):
                for de in range(-2, 3):
                    u, v = a + de, b + dr
                    if 0 <= u <= 80 and 0 <= v <= 80 and (de or dr) and math.hypot(de, dr) < m[0] and alto(u, v, K) < 0: m = (math.hypot(de, dr), h[v * 81 + u])
            return m[1]
        for k in [*K, -1]:
            g = resto if k < 0 else resto.intersection(M[k][2]); resto = resto if k < 0 else resto.difference(M[k][2])
            if g.area < 2e-3: continue
            H = []
            for (a, b), c in zip(vert, chi):
                if c == k: H.append(h[b * 81 + a])
                elif k >= 0: H.append(round(M[k][1](Point(ox + a * 2.5, oz + b * 2.5)) * 20))
                else: y = bassa(a, b); H.append(h[b * 81 + a] if y is None else y)
            pezzi.append((k, H, g))
        if len(pezzi) < 2: continue
        out = []
        for k, H, g in pezzi:
            tri = []
            for m in (Polygon([(x, z), (x, z + 2.5), (x + 2.5, z)]), Polygon([(x + 2.5, z), (x, z + 2.5), (x + 2.5, z + 2.5)])):
                w = g.intersection(m)
                for a in getattr(w, 'geoms', [w]):
                    if a.geom_type == 'Polygon' and a.area > 1e-3: tri += [round((v - o) * 100) for q in orecchie([v for p in Polygon(a.exterior).exterior.coords[:-1] for v in p]) for p in q for v, o in zip(p, (x, z))]
            if not tri: continue
            if k >= 0 and k not in num: num[k] = len(tz['r']); tz['r'].append([round(v, 2) for p in M[k][2].exterior.coords[:-1] for v in p])
            out.append([num.get(k, -1), *H, tri])
        if len(out) < 2: continue
        tz['c'][str(cella)] = out; S['celle'] += 1
        def quota(H, px, pz):
            u, v = (px - x) / 2.5, (pz - z) / 2.5; return (H[0] + (H[1] - H[0]) * u + (H[2] - H[0]) * v if u + v <= 1 else H[3] + (H[2] - H[3]) * (1 - u) + (H[1] - H[3]) * (1 - v)) / 20
        for a in range(len(pezzi)):   # facce: dove due pezzi si toccano
            for b in range(a + 1, len(pezzi)):
                g = pezzi[a][2].buffer(.004).intersection(pezzi[b][2].boundary); d = LineString([(x + 2.5, z), (x, z + 2.5)])
                for s in rette(linemerge(g) if g.geom_type == 'MultiLineString' else g):
                    if C.boundary.buffer(.01).covers(s): continue
                    p = [s.coords[0]]
                    for c0, c1 in zip(s.coords, s.coords[1:]):
                        i_ = LineString([c0, c1]).intersection(d)
                        if i_.geom_type == 'Point' and .02 < i_.distance(Point(c0)) and .02 < i_.distance(Point(c1)): p.append(i_.coords[0])
                        p.append(c1)
                    R = [[round(px, 2), round(pz, 2), round(quota(pezzi[a][1], px, pz), 2), round(quota(pezzi[b][1], px, pz), 2)] for px, pz in p]
                    if max(v[2] - v[3] for v in R) > .12: F[pezzi[a][0]].append(R)
    for k, L in F.items():   # si attaccano i pezzetti di celle vicine, poi si tolgono i punti inutili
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
            if math.dist(o[0][:2], o[-1][:2]) > .1 or len(o) > 2: tz['m'].append([M[k][3], '', 0, [v for q in o for v in q]]); S['facce'] += len(o) - 1
if __name__ == '__main__': main()
