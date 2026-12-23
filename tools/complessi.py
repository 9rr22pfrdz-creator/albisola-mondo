#!/usr/bin/env python3
"""Complessi su più livelli (gt60): centri commerciali con parcheggi sovrapposti, piazze pensili, gallerie carrabili, tetti a
parcheggio. Il rilievo CTR e il DTM li conoscono male (una pianta, una quota) e OSM ne dà vie e corpi uno sopra l'altro: qui si
descrivono una volta in tools/complessi.json, in un riferimento locale [s, t], e si stendono sui riquadri già scritti.

Due momenti: build_world.py chiama togli_vie (le vie e i corpi OSM che il complesso si disegna da sé non entrano nel mondo a
terra); poi `python3 tools/complessi.py`, dopo build_world.py e prima di spianate.py, mappa.py, fondale.py e negozi.mjs.
Tocca data/t/I_J.json e .png dei riquadri toccati, data/far.json (palazzi), data/net.json (quote), data/meta.json (numeri).
Non è ripetibile sugli stessi riquadri (il terreno si raccorda a quello di prima): se li trova già fatti si ferma.

Chiavi del json: o origine, u verso di s (t sta a sinistra: x = o + s*u + t*(uz, -ux)); vie: way OSM da togliere; area: dove
cadono via palazzi, auto, alberi, arredo, righe e superfici vecchi; tieni/togli: palazzi da non toccare / da togliere anche fuori.
 tettoie (in cima al json): edifici del rilievo a cavallo dei binari, serve solo a --ritocca
 rete: tratti [s,t,y] della rete stradale da rimettere sulla corsia (il primo e l'ultimo punto dicono dove attaccarli)
 quote: terreno, in ordine: r (poligono) con y o piano [tre punti s,t,y], oppure linea [s,t,y] larga w; sfuma = raccordo in metri
 suolo: superfici a terra (asfalto, pave, erba)      corpi: palazzi (y0, y1; vetrine = lati con negozi)   negozi: [corpo, nome, tipo, s, t]
 piani: solai (y o piano, sp spessore, k asfalto|cemento|pave|erba, gente = ci si cammina); chi viene prima ha la precedenza a pari quota
 scale: gradinate da a a b     muri: y1 fissa o "terra" (sostiene il terreno dalla parte fuori: 1 sinistra, -1 destra; capi = [1, 1] cala fino a terra ai due capi)
 parapetti, pilastri, pensiline, cassoni (fioriere, lucernari), stalli ([s, t0, t1, profondità, verso]; stalli_u per file lungo s:
 [t, s0, s1, profondità, verso]), righe, luci (plafoniere), lampioni (a = braccio, gradi da s verso t), alberi
Nel riquadro finisce la chiave cx (la disegna js/complesso.js): p solai, e fasce, w muri e parapetti, c pilastri, l luci, r righe,
s gradinate, b cassoni, t pensiline.
"""
import json, math, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = json.load(open(os.path.join(ROOT, 'tools', 'complessi.json')))['complessi']

def bocche(c):   # dove un ponte del complesso si attacca alla via: lì niente auto in sosta di traverso
    from shapely.geometry import Polygon
    O, U = c['o'], c['u']; return [Polygon([(O[0] + s * U[0] + t * U[1], O[1] + s * U[1] - t * U[0]) for s, t in q['r']]).buffer(1.2) for q in c.get('piani', []) if q['n'].startswith('ponte')]

def spiana_bocche(c, vx, vz, h):
    """dove un ponte arriva a filo della strada (raso) il ciglio della via non deve spuntare dal solaio: era un gradino di 26 cm"""
    import numpy as np, shapely
    O, U = c['o'], c['u']; s, t = (vx - O[0]) * U[0] + (vz - O[1]) * U[1], (vx - O[0]) * U[1] - (vz - O[1]) * U[0]; n = 0
    for q in c.get('piani', []):
        if not q.get('raso'): continue
        a, b, d = np.linalg.solve([[p[0], p[1], 1] for p in q['piano']], [p[2] for p in q['piano']]); y = a * s + b * t + d
        m = shapely.contains_xy(shapely.Polygon(q['r']).buffer(.8), s, t) & (h > y - .03) & (h < y + 1); h[m] = np.floor((y[m] - .03) * 20) / 20; n += int(m.sum())
    return n

def taglia(L, BO):   # marciapiedi interrotti davanti alle bocche: erano lastre di sbieco in mezzo all'ingresso
    from shapely.geometry import LineString
    out = []
    for o in L:
        ln = LineString(list(zip(o[2][::2], o[2][1::2])))
        if not any(b.intersects(ln) for b in BO): out.append(o); continue
        for b in BO: ln = ln.difference(b.buffer(o[1] / 2))
        out += [[*o[:2], [round(v, 2) for xz in g.coords for v in xz]] for g in getattr(ln, 'geoms', [ln]) if g.length > .6]
    return out

def togli_vie(WAYS, log=print):
    v = [w for c in CFG for w in c['vie'] if WAYS.pop(w, None)]
    log('complessi: vie e corpi OSM disegnati a parte', len(v))


def rete(NET, c):
    """tratti di rete rimessi sulla corsia del complesso: OSM segue l'asse a due o tre metri, e su un solaio vuol dire sul muro o di sotto"""
    O, U = c['o'], c['u']; W = lambda s, t: (O[0] + s * U[0] + t * U[1], O[1] + s * U[1] - t * U[0]); n = 0
    for L in c.get('rete', []):
        P = [(*W(s, t), y) for s, t, y in L]
        for e in NET['edges']:
            Q = [e[9][k:k + 3] for k in range(0, len(e[9]), 3)]; vic = lambda p: min(range(len(Q)), key=lambda i: math.dist(Q[i][:2], p[:2]))
            a, b = vic(P[0]), vic(P[-1])
            if a == b or max(math.dist(Q[a][:2], P[0][:2]), math.dist(Q[b][:2], P[-1][:2])) > 2: continue
            M = [[round(v, 1) for v in p] for p in (P if a < b else P[::-1])]; i, j = min(a, b), max(a, b)
            if i == 0: M[0] = Q[0]
            if j == len(Q) - 1: M[-1] = Q[-1]
            e[9] = [v for q in Q[:i] + M + Q[j + 1:] for v in q]; n += 1
    return n


def ritocca():   # python3 tools/complessi.py --ritocca: rete e palazzi «togli» sui riquadri già stesi, senza rifare il mondo (poi lontano.py)
    D = os.environ.get('GT_DATA') or os.path.join(ROOT, 'data'); J = lambda f: json.load(open(os.path.join(D, f))); NET, META, FAR = J('net.json'), J('meta.json'), J('far.json'); T, via = META['tile'], []
    for c in CFG:
        O, U = c['o'], c['u']; K = {(int((O[0] + s * U[0] + t * U[1] - META['x0']) // T), int((O[1] + s * U[1] - t * U[0] - META['z0']) // T)) for s, t in c['area']}
        for m in META['tiles']:
            if (m[0], m[1]) not in K: continue
            f = f"t/{m[0]}_{m[1]}.json"; d = J(f); L = [q for q in d['b'] if q['id'].split('_p')[0].split('_k')[0] in c.get('togli', ())]
            if not L: continue
            d['b'] = [q for q in d['b'] if q not in L]; m[2] = len(d['b']); via += L; json.dump(d, open(os.path.join(D, f), 'w'), separators=(',', ':'))
    # schegge di piante OSM larghe meno di 2,4 m rimaste contro un altro palazzo e dentro una carreggiata (build_world.py ora non le fa più)
    from shapely.geometry import Polygon, LineString
    from shapely.strtree import STRtree
    EV = [e for e in NET['edges'] if e[3] >= 4 and not e[7] & 6]; LN = [LineString(list(zip(e[9][::3], e[9][1::3]))) for e in EV]; TV = STRtree(LN); pol = lambda q: Polygon(list(zip(q['r'][::2], q['r'][1::2]))).buffer(0)
    for m in META['tiles']:
        f = f"t/{m[0]}_{m[1]}.json"; d = J(f); L = []
        for q in d['b']:
            if not q['id'].startswith('osm') or not pol(q).buffer(-1.2).is_empty: continue
            p = pol(q)
            if any(LN[k].distance(p) < EV[k][4] - .5 for k in TV.query(p.buffer(5))) and any(o is not q and pol(o).distance(p) < .3 for o in d['b']): L.append(q)
        if L: d['b'] = [q for q in d['b'] if q not in L]; m[2] = len(d['b']); via += L; json.dump(d, open(os.path.join(D, f), 'w'), separators=(',', ':'))
    # suolo che spunta dagli impalcati (tools/liscia.py, sotto_ponti)
    import numpy as np, liscia
    ng = 0
    for m in META['tiles']:
        f = f"t/{m[0]}_{m[1]}.json"; d = J(f); PP = [([q['p'][k:k + 3] for k in range(0, len(q['p']), 3)], q['w']) for q in d['br'] if q['hw'] not in ('rail', 'footway', 'path', 'steps', 'cycleway', 'pedestrian', 'bridleway') and 'x' not in str(q['id'])]
        h = np.array(d['h']) / 20; nn = int(round(len(h) ** .5)); g = T / (nn - 1); r, c = np.divmod(np.arange(len(h)), nn); VX, VZ = d['ox'] + c * g, d['oz'] + r * g; k = liscia.sotto_ponti(PP, VX, VZ, h) + sum(spiana_bocche(q, VX, VZ, h) for q in CFG)
        if k: ng += k; d['h'] = [u if abs(v * 20 - u) < .5 else round(float(v * 20), 1) for u, v in zip(d['h'], h)]; json.dump(d, open(os.path.join(D, f), 'w'), separators=(',', ':'))
    # capannoni a cavallo dei binari: resta il tetto (build_world.py li riconosce da sé, livelli.sui_binari); auto fuori dalle bocche dei ponti
    from shapely import delaunay_triangles
    from shapely.geometry import Point
    TET = set(json.load(open(os.path.join(ROOT, 'tools', 'complessi.json'))).get('tettoie', ())); BO = [b for c in CFG for b in bocche(c)]; na = 0; tet = []
    for m in META['tiles']:
        f = f"t/{m[0]}_{m[1]}.json"; d = J(f); L = [q for q in d['b'] if q['id'].split('_p')[0].split('_k')[0] in TET]; AU = [q for q in d.get('cars', ()) if not any(b.contains(Point(q[0], q[1])) for b in BO)]
        SW = taglia(d.get('sw', []), BO)
        if not L and len(AU) == len(d.get('cars', ())) and SW == d.get('sw', []): continue
        if 'sw' in d: d['sw'] = SW
        na += len(d.get('cars', ())) - len(AU); d['cars'] = AU; d['b'] = [q for q in d['b'] if q not in L]; m[2] = len(d['b']); via += L; tet += [q['id'] for q in L]
        for q in L:
            p = pol(q); nn = int(round(len(d['h']) ** .5)); i, j = (int(round((v - o) / (T / (nn - 1)))) for v, o in ((p.centroid.x, d['ox']), (p.centroid.y, d['oz'])))
            tri = [round(v, 2) for t in delaunay_triangles(p).geoms if p.buffer(.05).contains(t) for xz in list(t.exterior.coords)[:3] for v in xz]
            d['cn'].append([round(d['h'][min(max(j, 0), nn - 1) * nn + min(max(i, 0), nn - 1)] / 20 + 5.2, 2), q['r'], tri])
        json.dump(d, open(os.path.join(D, f), 'w'), separators=(',', ':'))
    n = len(FAR['b']); med = lambda r: (sum(r[0::2]) / (len(r) / 2), sum(r[1::2]) / (len(r) / 2)); C = [med(q['r']) for q in via]
    FAR['b'] = [q for q in FAR['b'] if not any(math.dist(med(q[0]), p) < 4 for p in C)]
    print('complessi: tratti di rete sulla corsia', sum(rete(NET, c) for c in CFG), 'palazzi tolti', [q['id'] for q in via], 'da lontano', n - len(FAR['b']), 'vertici sotto gli impalcati', ng, 'tettoie sui binari', tet, 'auto tolte dalle bocche', na)
    for o, f in ((NET, 'net.json'), (META, 'meta.json'), (FAR, 'far.json')): json.dump(o, open(os.path.join(D, f), 'w'), separators=(',', ':'), ensure_ascii=False)


def stendi():
    import numpy as np, shapely, cv2
    from shapely.geometry import Polygon, LineString, Point, box
    from shapely.ops import unary_union
    from PIL import Image
    D = os.environ.get('GT_DATA') or os.path.join(ROOT, 'data'); J = lambda f: json.load(open(os.path.join(D, f)))
    META, FAR, NET = J('meta.json'), J('far.json'), J('net.json')
    X0, Z0, T, GS, TPX = META['x0'], META['z0'], META['tile'], META['gs'], META['tpx']; CPT = int(T / GS); N = CPT + 1; SDR = 1.2
    R = lambda v, n=2: round(float(v), n)
    CARCOL = [0xe8e8e8, 0x2a2c30, 0x9a9da1, 0xc4c8cc, 0x3a6aa0, 0xb02a2a, 0xf4f4ee, 0x6d7d55, 0xd8c49a, 0x4a86c0, 0xb4b4b4, 0x7a3a3a, 0xf0f0f0, 0xdedede, 0x8e9296, 0x4c4f54]
    SIGN = {'pharmacy': 0x2e9e48, 'supermarket': 0xd9532c, 'hairdresser': 0x9a3c7a}; SIGNS = [0x2b5c9e, 0xb3332e, 0x2f7d4f, 0x444444, 0x7a2f8a, 0x1f8a9e]; AWN = [0x2f6d4f, 0xb3332e, 0x2b5c9e, 0x8a5a2b]
    BAR = ('restaurant', 'cafe', 'bar', 'pizzeria', 'fast_food', 'ice_cream', 'pub')
    def hr(*a):
        h = 2166136261
        for ch in repr(a): h = ((h ^ ord(ch)) * 16777619) & 0xffffffff
        return ((h ^ (h >> 13)) * 1540483477 & 0xffffffff) / 2 ** 32
    TL = {}
    class Riq:
        def __init__(s, i, j):
            s.i, s.j, s.ox, s.oz = i, j, X0 + i * T, Z0 + j * T; s.box = box(s.ox, s.oz, s.ox + T, s.oz + T)
            s.d = J(f't/{i}_{j}.json'); s.im = np.asarray(Image.open(os.path.join(D, 't', f'{i}_{j}.png')).convert('RGB')).copy()
            if 'cx' in s.d: raise SystemExit(f'complessi: il riquadro {i}_{j} è già steso; rigenera il mondo con tools/build_world.py')
            s.H = np.array(s.d['h'], float).reshape(N, N) / 20; g = np.arange(N) * GS; s.gx, s.gz = np.meshgrid(s.ox + g, s.oz + g)
            s.cx = dict(p=[], e=[], w=[], c=[], l=[], r=[], s=[], b=[], t=[])
    exist = {(a, b) for a, b, *_ in META['tiles']}
    def riq(x, z):
        k = (int((x - X0) // T), int((z - Z0) // T))
        if k not in TL: TL[k] = Riq(*k)
        return TL[k]
    def quota(x, z, H=None):   # come groundAt: due triangoli per cella, diagonale b-c
        r = riq(x, z); i, j = (x - r.ox) / GS, (z - r.oz) / GS; a, b = min(CPT - 1, int(i)), min(CPT - 1, int(j)); f, g = i - a, j - b; H = r.H if H is None else H[id(r)]
        if f + g <= 1: return H[b, a] + (H[b, a + 1] - H[b, a]) * f + (H[b + 1, a] - H[b, a]) * g
        return H[b + 1, a + 1] + (H[b + 1, a] - H[b + 1, a + 1]) * (1 - f) + (H[b, a + 1] - H[b + 1, a + 1]) * (1 - g)

    for c in CFG:
        ox, oz = c['o']; ux, uz = c['u']
        def W(s, t): return ox + ux * s + uz * t, oz + uz * s - ux * t
        def pol(r): p = Polygon([W(*q[:2]) for q in r]); return p if p.is_valid else p.buffer(0)
        def piano(tre):   # y = a*x + b*z + k, da tre punti [s, t, y]
            M = np.array([[*W(q[0], q[1]), 1.0] for q in tre]); return tuple(np.linalg.solve(M - [ox, oz, 0], [q[2] for q in tre]))
        yp = lambda P, x, z: P[0] * (x - ox) + P[1] * (z - oz) + P[2]
        PL = lambda o: piano(o['piano']) if 'piano' in o else (0.0, 0.0, o['y'])
        AREA = pol(c['area']); tutto = unary_union([AREA] + [pol(q['r']) if 'r' in q else LineString([W(*p[:2]) for p in q['linea']]).buffer(q['w'] / 2) for q in c['quote']]).buffer(9)
        x0, z0, x1, z1 = tutto.bounds
        zona = [riq(X0 + (i + .5) * T, Z0 + (j + .5) * T) for i in range(int((x0 - X0) // T), int((x1 - X0) // T) + 1) for j in range(int((z0 - Z0) // T), int((z1 - Z0) // T) + 1) if (i, j) in exist]

        # ---- terreno (le strade vere che passano fuori dall'area tengono il loro)
        VIE = [LineString(list(zip(q[4][::2], q[4][1::2]))).difference(AREA).buffer(q[2] + .15) for r in zona for q in r.d['rd'] if len(q[4]) >= 4]; VIE = unary_union(VIE).difference(AREA); shapely.prepare(VIE)
        FERMI = {}   # vertici dei triangoli che toccano una strada: non si muovono, se no la strada perde il bordo
        for r in zona:
            F = np.zeros((N, N), bool); X, Z_ = r.gx, r.gz; Q = [(X[:-1, :-1], Z_[:-1, :-1]), (X[:-1, 1:], Z_[:-1, 1:]), (X[1:, :-1], Z_[1:, :-1]), (X[1:, 1:], Z_[1:, 1:])]
            for tr in ((0, 1, 2), (1, 3, 2)):
                P_ = shapely.polygons(np.stack([np.stack(Q[k], -1) for k in tr], -2)); m = shapely.intersects(VIE, P_)
                for k in tr: F[k >> 1:N - 1 + (k >> 1), k & 1:N - 1 + (k & 1)] |= m
            FERMI[id(r)] = F
        for r in zona:   # i bordi in comune fra riquadri vicini restano uguali
            for e in zona:
                if (e.i, e.j) == (r.i + 1, r.j): a = FERMI[id(r)][:, -1] | FERMI[id(e)][:, 0]; FERMI[id(r)][:, -1] = FERMI[id(e)][:, 0] = a
                if (e.i, e.j) == (r.i, r.j + 1): a = FERMI[id(r)][-1] | FERMI[id(e)][0]; FERMI[id(r)][-1] = FERMI[id(e)][0] = a
        H0 = {id(r): r.H.copy() for r in zona}
        for q in c['quote']:
            if 'linea' in q:
                pts = [W(p[0], p[1]) for p in q['linea']]; ln = LineString(pts); g = ln.buffer(q['w'] / 2, cap_style='flat'); acc = [0.0]
                for a, b in zip(pts, pts[1:]): acc.append(acc[-1] + math.dist(a, b))
                fy = lambda x, z: np.interp(shapely.line_locate_point(ln, shapely.points(x, z)), acc, [p[2] for p in q['linea']])
            else:
                g = pol(q['r']); P = PL(q); fy = lambda x, z, P=P: yp(P, x, z)
            sf = q.get('sfuma', 0)
            for r in zona:
                if not r.box.buffer(sf + 3).intersects(g): continue
                d = shapely.distance(g, shapely.points(r.gx, r.gz)); m = (d <= sf) & ~FERMI[id(r)]
                if not m.any(): continue
                y = fy(r.gx[m], r.gz[m]); k = np.where(d[m] > 0, d[m] / (sf or 1), 0); k = k * k * (3 - 2 * k); r.H[m] = y * (1 - k) + r.H[m] * k
        # dietro i muri di sostegno il terreno scende con chi sta dentro per 3,6 m: i triangoli da 2,5 m non bucano il muro; lo copre il terrapieno
        for q in c['muri']:
            if q['y1'] != 'terra': continue
            pts = [W(*p) for p in q['p']]; ln = LineString(pts); fs = q['fuori']; giu = []
            for r in zona:
                if not r.box.buffer(4).intersects(ln): continue
                P_ = shapely.points(r.gx, r.gz); m = (shapely.distance(ln, P_) < 3.6) & ~FERMI[id(r)]
                for j, i in zip(*np.nonzero(m)):
                    d_ = ln.project(Point(r.gx[j, i], r.gz[j, i])); a, b, o = ln.interpolate(max(0, d_ - .5)), ln.interpolate(d_ + .5), ln.interpolate(d_); L = math.dist((a.x, a.y), (b.x, b.y)); nx, nz = -(b.y - a.y) / L, (b.x - a.x) / L
                    giu.append((r, j, i, min(r.H[j, i], *(quota(o.x + nx * fs * v, o.y + nz * fs * v) for v in (2.6, 4.2)))))
            for r, j, i, y in giu: r.H[j, i] = y
        for r in zona: spiana_bocche(c, r.gx.ravel(), r.gz.ravel(), hh := r.H.ravel().copy()); r.H = hh.reshape(r.H.shape)   # anche i vertici fermi sotto la via: lì serve
        for r in zona: r.d['h'] = [int(round(v * 20)) for v in r.H.ravel()]; r.H = np.array(r.d['h'], float).reshape(N, N) / 20

        # ---- via quello che c'era
        tieni, togli = set(c.get('tieni', ())), tuple(c.get('togli', ())); via = []
        BO = bocche(c); APREP = unary_union([AREA] + [LineString([W(*p) for p in q['p']]).buffer(3.7) for q in c['muri'] if q['y1'] == 'terra']).difference(VIE); shapely.prepare(APREP); dentro = lambda x, z: APREP.contains(Point(x, z))
        for r in zona:
            d = r.d; keep = []
            for b in d['b']:
                p = Polygon(list(zip(b['r'][::2], b['r'][1::2]))).buffer(0); base = str(b['id'])
                if not any(base.startswith(k) for k in tieni) and (any(base.startswith(k) for k in togli) or p.area > 0 and p.intersection(AREA).area > .4 * p.area): via.append(p); continue
                keep.append(b)
            d['b'] = keep
            for k in ('trees', 'cars', 'props', 'umb', 'zeb', 'ex', 'ar'):
                if k in d: d[k] = [o for o in d[k] if not dentro(o[0], o[1])]
            if 'sw' in d: d['sw'] = taglia(d['sw'], BO)
            if 'cars' in d: d['cars'] = [o for o in d['cars'] if not any(b.contains(Point(o[0], o[1])) for b in BO)]
            for k in ('sw', 'wl'):
                if k in d: d[k] = [o for o in d[k] if not LineString(list(zip(o[2][::2], o[2][1::2]))).intersects(AREA.buffer(-.5))]
            dec = []
            for o in d['dec']:
                ln = LineString(list(zip(o[5][::2], o[5][1::2])))
                if not ln.intersects(AREA): dec.append(o); continue
                q = ln.difference(AREA)
                for g in getattr(q, 'geoms', [q]):
                    if g.geom_type == 'LineString' and g.length > .3: dec.append([*o[:5], [R(v) for xz in g.coords for v in xz], *o[6:]])
            d['dec'] = dec; d['cn'] = [o for o in d['cn'] if not dentro(o[1][0], o[1][1])]
        nf = len(FAR['b']); VU = unary_union(via) if via else Polygon()
        def lontano_via(b):
            p = Polygon(list(zip(b[0][::2], b[0][1::2]))).buffer(0); return p.area > 0 and p.intersection(VU).area > .6 * p.area
        x0, z0, x1, z1 = VU.bounds if via else (0, 0, 0, 0)
        FAR['b'] = [b for b in FAR['b'] if not (x0 - 5 < b[0][0] < x1 + 5 and z0 - 5 < b[0][1] < z1 + 5 and lontano_via(b))]
        print(c['id'], 'palazzi tolti', len(via), 'da lontano', nf - len(FAR['b']))

        # ---- superfici: dentro l'area si ridisegnano, sul bordo la distanza col segno si ricalcola con quel che c'è fuori
        SS = 4; n = TPX * SS; k_ = n / T
        for r in zona:
            if not r.box.intersects(AREA): continue
            def maschera(g):
                m = np.zeros((n, n), np.uint8); g = g.intersection(r.box.buffer(1))
                for q in getattr(g, 'geoms', [g]):
                    if q.geom_type == 'Polygon' and not q.is_empty: cv2.fillPoly(m, [np.round((np.array(q.exterior.coords) - [r.ox, r.oz]) * k_).astype(np.int32)], 1)
                return m > 0
            A = maschera(AREA); su = lambda ch: cv2.resize(r.im[:, :, ch], (n, n), interpolation=cv2.INTER_LINEAR) > 127
            asf, pav = su(0) & ~A, su(1) & ~A; erba = np.zeros((n, n), bool)
            for q in c['suolo']:
                g = maschera(LineString([W(*p) for p in q['linea']]).buffer(q['w'] / 2, cap_style='flat') if 'linea' in q else pol(q['r'])) & A
                asf = asf | g if q['k'] == 'asfalto' else asf & ~g; pav = pav | g if q['k'] == 'pave' else pav & ~g; erba = erba | g if q['k'] == 'erba' else erba & ~g
            def sdf(a):
                if not a.any(): return np.zeros((TPX, TPX), np.uint8)
                if a.all(): return np.full((TPX, TPX), 255, np.uint8)
                di, do = (cv2.distanceTransform(v.astype(np.uint8), cv2.DIST_L2, cv2.DIST_MASK_PRECISE) for v in (a, ~a))
                s = np.where(a, di - .5, .5 - do) / k_; return np.clip(np.round(128 + s.reshape(TPX, SS, TPX, SS).mean(axis=(1, 3)) * 127 / SDR), 0, 255).astype(np.uint8)
            M = cv2.dilate(A.astype(np.uint8), np.ones((int(k_ * 3),) * 2, np.uint8))[SS // 2::SS, SS // 2::SS] > 0; Ap = A[SS // 2::SS, SS // 2::SS]
            for ch, a in ((0, asf), (1, pav)): r.im[:, :, ch] = np.where(M, sdf(a), r.im[:, :, ch])
            r.im[:, :, 2] = np.where(Ap, np.where(cv2.resize(erba.astype(np.uint8), (TPX, TPX), interpolation=cv2.INTER_AREA) > 0, 255, 128), r.im[:, :, 2])

        # ---- solai: a pari quota chi viene prima toglie posto a chi viene dopo; poi si tagliano sui riquadri
        PIANI = []
        for q in c['piani']:
            g = pol(q['r']); P = PL(q)
            for o in PIANI:
                if not o['g'].intersects(g): continue
                m = o['g'].intersection(g).representative_point()
                if abs(yp(o['P'], m.x, m.y) - yp(P, m.x, m.y)) < 1.8: g = g.difference(o['g'].buffer(.001))
            PIANI.append(dict(q=q, g=g.buffer(-.002), P=P, sp=q.get('sp', .5)))
        def solaio(x, z, ymax=1e9):   # il solaio più alto sotto ymax in quel punto
            pt = Point(x, z); v = [yp(o['P'], x, z) for o in PIANI if o['g'].buffer(.02).contains(pt)]; v = [y for y in v if y <= ymax]; return max(v) if v else None
        def parti(g): return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > .05]
        for o in PIANI:
            q, P = o['q'], o['P']
            for r in zona:
                for p in parti(o['g'].buffer(.004).intersection(r.box)):
                    for h in parti(p) if not p.interiors else [t for t in shapely.constrained_delaunay_triangles(p).geoms]:
                        r.cx['p'].append([q['k'], 1 if q.get('gente') else 0, o['sp'], R(P[0], 5), R(P[1], 5), R(yp(P, r.ox, r.oz), 3), [R(v) for xz in list(h.exterior.coords)[:-1] for v in xz]])
            for p in parti(o['g']):   # fascia sul bordo, dove non continua un altro solaio alla stessa quota
                for a, b in zip(p.exterior.coords, p.exterior.coords[1:]):
                    L = math.dist(a, b); ns = max(1, int(L / 2)); run = None
                    if L < .05: continue
                    lib = []
                    for k in range(ns):
                        f = (k + .5) / ns; x, z = a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f; y = yp(P, x, z); m = Point(x, z)
                        lib.append(not any(e is not o and e['g'].distance(m) < .08 and abs(yp(e['P'], x, z) - y) < .12 for e in PIANI))
                    k = 0
                    while k < ns:
                        if not lib[k]: k += 1; continue
                        e = k
                        while e < ns and lib[e] and (e - k) * L / ns < 24: e += 1
                        A_, B_ = [(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f) for f in (k / ns, e / ns)]; ya, yb = yp(P, *A_), yp(P, *B_)
                        fa = (lambda v, w_: quota(*w_) - .3) if q.get('fianchi') else (lambda v, w_: v - q.get('fascia', max(.9, o['sp'] + .1) if o['sp'] >= .4 else o['sp']))
                        r = riq((A_[0] + B_[0]) / 2, (A_[1] + B_[1]) / 2); r.cx['e'].append([R(v) for v in (*A_, *B_, ya, yb, fa(ya, A_), fa(yb, B_))]); k = e

        # ---- palazzi e negozi
        for q in c['corpi']:
            P = [W(*p) for p in q['r']]; col = int(q['c'].lstrip('#'), 16); ed = [[1, SIGNS[int(hr(q['id'], k) * 6)], 1, [], 30] if k in q['vetrine'] else [5, 0x8c867a, 0] for k in range(len(P))]
            for cid, nome, tipo, s, t in c['negozi']:
                if cid != q['id']: continue
                w = Point(W(s, t)); best = None
                for k in (q['vetrine'] or range(len(P))):
                    a, b = P[k], P[(k + 1) % len(P)]; ln = LineString([a, b]); d = ln.distance(w)
                    if best is None or d < best[0]: best = (d, k, ln.project(w) / ln.length)
                _, k, f = best; col_ = SIGN.get(tipo.rstrip('!'), (AWN if tipo in BAR else SIGNS)[int(hr(nome) * (4 if tipo in BAR else 6))])
                if len(ed[k]) < 5: ed[k] = [5, 0, 1, [], 30]
                ed[k][3].append([nome, R(f, 3), col_, tipo])
                if tipo in BAR and all(z_[3] in BAR for z_ in ed[k][3]): ed[k][0] = 4; ed[k][1] = col_
            for e in ed:
                if len(e) > 3: e[3] = sorted(e[3], key=lambda z_: z_[1]) or 0
            m = Polygon(P).centroid; r = riq(m.x, m.y)
            r.d['b'].append(dict(id=f"cx-{c['id']}-{q['id']}", r=[R(v) for xz in P for v in xz], y0=q['y0'], y1=q['y1'], fh=q['fh'], c=col, g=col, s=0x6b7278, u=q['u'], k='centro', rc=0xb9b4a8, rk=1, ed=ed, rv=[], st=c['nome'], **(dict(sotto=1) if (lambda y: y is not None and q['y1'] - .5 < y < q['y1'] + 1)(solaio(m.x, m.y, q['y1'] + 1)) and q['y0'] < 12 else {})))
            FAR['b'].append([[R(v, 1) for xz in P for v in xz], q['y0'], q['y1'], col, 0xb9b4a8, r.i, r.j])
            if q.get('tetto', 1) and not any(abs(yp(o['P'], m.x, m.y) - q['y1']) < .3 and o['g'].contains(m) for o in PIANI):   # tetto piano dove non c'è un solaio sopra
                r.cx['p'].append(['tetto', 0, 0, 0, 0, q['y1'], [R(v) for xz in P for v in xz]])
        for q in c['piani']:   # da lontano i solai grandi a mezz'aria sono un basamento pieno
            if 'y' in q and q['y'] < 16 and pol(q['r']).area > 1500: p = pol(q['r']); m = p.centroid; r = riq(m.x, m.y); FAR['b'].append([[R(v, 1) for xz in list(p.exterior.coords)[:-1] for v in xz], q['y'] - 6, q['y'] - .3, 0xb9b4aa, 0xb3aea2, r.i, r.j])

        # ---- muri, parapetti, pilastri
        def tratti(p, passo):
            for a, b in zip(p, p[1:]):
                L = math.dist(a, b); n = max(1, math.ceil(L / passo))
                for k in range(n): yield [a[i] + (b[i] - a[i]) * k / n for i in range(2)], [a[i] + (b[i] - a[i]) * (k + 1) / n for i in range(2)]
        incl = [o for o in PIANI if 'piano' in o['q'] and 'scala' not in o['q'] and o['sp'] >= .7]
        def sotto_ponte(x, z, y):
            for o in incl:
                if o['g'].distance(Point(x, z)) < .6: y = min(y, yp(o['P'], x, z) - .35)
            return y
        for q in c['muri']:
            terra = q['y1'] == 'terra'
            if not terra:
                for a, b in tratti(q['p'], 30):
                    A_, B_ = W(*a), W(*b); ya, yb = quota(*A_), quota(*B_); r = riq((A_[0] + B_[0]) / 2, (A_[1] + B_[1]) / 2)
                    r.cx['w'].append([q['k'], *map(R, (*A_, *B_, min(ya, yb) - .3, min(ya, yb) - .3, q['y1'], q['y1'], .25, max(ya, yb))), 0]); 
                    if q.get('mancorrente'): r.cx['w'][-1][-1] = 1
                continue
            f_ = q['fuori']; P = [list(a) for a, _ in tratti(q['p'], 2.5)] + [q['p'][-1]]; V = []
            for k, p in enumerate(P):   # testa del muro: il terreno che sta 4 m fuori, addolcito; piede: dove si cammina, 1 m dentro
                a, b = P[max(0, k - 1)], P[min(len(P) - 1, k + 1)]; dx, dt = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dt) or 1; nx, nt = -dt / L * f_, dx / L * f_
                fuo, den = W(p[0] + nx * 4, p[1] + nt * 4), W(p[0] - nx, p[1] - nt); D_ = 7.0
                while D_ > 1 and VIE.distance(Point(W(p[0] + nx * D_, p[1] + nt * D_))) < .15: D_ -= .5
                est = W(p[0] + nx * D_, p[1] + nt * D_); yi = solaio(*den, 17); yi = quota(*den) if yi is None else yi; V.append([W(*p), est, max(quota(*W(p[0] + nx * D_ * f, p[1] + nt * D_ * f), H0) for f in (.15, .35)), yi, quota(*est, H0)])
            for k, (p, fuo, yo, yi, _) in enumerate(V):
                m = [v[2] for v in V[max(0, k - 1):k + 2]]; V[k][4:] = [max(max(m) + .15, yi + .9), V[k][4]]
            LG = [0.0]
            for v, w_ in zip(V, V[1:]): LG.append(LG[-1] + math.dist(v[0], w_[0]))
            for k, v in enumerate(V):   # ai capi segnati il muro cala fino a terra e il terreno fa scarpata
                for lib, e in zip(q.get('capi', (0, 0)), (LG[k], LG[-1] - LG[k])):
                    if lib: v[4] = min(v[4], v[3] + .3 + e * .55)
            for v, w_ in zip(V, V[1:]):
                A_, B_ = v[0], w_[0]; ta, tb = sotto_ponte(*A_, v[4]), sotto_ponte(*B_, w_[4]); r = riq((A_[0] + B_[0]) / 2, (A_[1] + B_[1]) / 2)
                r.cx['w'].append([q['k'], *map(R, (*A_, *B_, v[3] - .5, w_[3] - .5, ta, tb, .35, (v[3] + w_[3]) / 2)), 0])
                oa, ob = (min(v[5] + .05, ta) if ta < v[4] else v[5] + .05), (min(w_[5] + .05, tb) if tb < w_[4] else w_[5] + .05)
                r.cx['b'].append(['terrapieno', *map(R, (*A_, ta - .02, *B_, tb - .02, *w_[1], ob, *v[1], oa))])
                for T3 in (((*A_, ta), (*B_, tb), (*w_[1], ob)), ((*A_, ta), (*w_[1], ob), (*v[1], oa))):   # ci si cammina sopra, chi sale dal monte non ci cade dentro
                    g = Polygon([q_[:2] for q_ in T3])
                    if g.area < .05: continue
                    P3 = np.linalg.solve([[q_[0] - ox, q_[1] - oz, 1] for q_ in T3], [q_[2] - .02 for q_ in T3])
                    for e in zona:
                        for h in parti(g.intersection(e.box)): e.cx['p'].append(['niente', 0, .2, R(P3[0], 5), R(P3[1], 5), R(yp(P3, e.ox, e.oz), 3), [R(v_) for xz in list(h.exterior.coords)[:-1] for v_ in xz]])
        for q in c['parapetti']:
            sc = c['scale'][0] if q.get('scala') else None
            for a, b in tratti(q['p'], 3 if q.get('piano') or sc else 30):
                A_, B_ = W(*a), W(*b)
                if sc: Y = [sc['a'][2] + (sc['b'][2] - sc['a'][2]) * max(0, min(1, (v[1] - sc['a'][1]) / (sc['b'][1] - sc['a'][1]))) for v in (a, b)]
                elif q.get('piano'): Y = [min(((o['g'].distance(Point(v)), yp(o['P'], *v)) for o in incl))[1] for v in (A_, B_)]
                else: Y = [q['y']] * 2
                h = q.get('h', 1.05); r = riq((A_[0] + B_[0]) / 2, (A_[1] + B_[1]) / 2); r.cx['w'].append(['parapetto' if not sc else 'scala', *map(R, (*A_, *B_, Y[0] - .1, Y[1] - .1, Y[0] + h, Y[1] + h, .16, sum(Y) / 2)), 0])
        for q in c['pilastri']:
            for s, t in q.get('punti') or [(s, t) for s in q['griglia']['s'] for t in q['griglia']['t']]:
                x, z = W(s, t); riq(x, z).cx['c'].append([R(x), R(z), q['l'], R(quota(x, z) - .1), q['y1']])
        # ---- gradinate, pensiline, cassoni, luci, lampioni, alberi
        for q in c['scale']:
            (s0, t0, y0), (s1, t1, y1) = q['a'], q['b']; A_, B_ = W(s0, t0), W(s1, t1); r = riq((A_[0] + B_[0]) / 2, (A_[1] + B_[1]) / 2)
            r.cx['s'].append([*map(R, (*A_, *B_, y0, y1, q['w'])), max(3, round((y1 - y0) / .165)), q.get('ripiani', 0)]); dx, dt = s1 - s0, t1 - t0; L = math.hypot(dx, dt); nx, nt = -dt / L * q['w'] / 2, dx / L * q['w'] / 2
            r_ = [[s0 + nx, t0 + nt], [s1 + nx, t1 + nt], [s1 - nx, t1 - nt], [s0 - nx, t0 - nt]]; P = piano([[s0 + nx, t0 + nt, y0], [s0 - nx, t0 - nt, y0], [s1, t1, y1]])
            for e in zona:
                for p in parti(pol(r_).intersection(e.box)): e.cx['p'].append(['niente', 1, .2, R(P[0], 5), R(P[1], 5), R(yp(P, e.ox, e.oz), 3), [R(v) for xz in list(p.exterior.coords)[:-1] for v in xz]])
        for q in c['pensiline']:
            P = [W(*p) for p in q['r']]; r = riq(*P[0]); r.cx['t'].append([int(q['k'][1:], 16), q['y'], q['da'], [R(v) for p in P for v in p], [R(v) for p in q['pali'] for v in W(*p)]])
        an = math.atan2(ux, uz)
        for q in c['cassoni']:
            for s, t in q['p']: x, z = W(s, t); riq(x, z).cx['b'].append(['cassone', R(x), R(z), R(an, 4), q['l'][0], q['l'][1], q['y'], q['h'], q['verde'], int(q.get('k', '#a49c8e')[1:], 16)])
        for q in c['luci']:
            p = [W(*v) for v in q['p']]; ln = LineString(p); n = max(1, round(ln.length / q['passo']))
            for k in range(n):
                s = (k + .5) * ln.length / n; a, b = ln.interpolate(s - .4), ln.interpolate(s + .4); riq(a.x, a.y).cx['l'].append([R((a.x + b.x) / 2), q['y'], R((a.y + b.y) / 2), R(math.atan2(b.x - a.x, b.y - a.y), 3), R(quota(a.x, a.y))])
        for q in c['lampioni']:
            g = math.radians(q.get('a', 0)); dx, dz = ux * math.cos(g) + uz * math.sin(g), uz * math.cos(g) - ux * math.sin(g)
            for s, t in q['p']: x, z = W(s, t); riq(x, z).d['props'].append([R(x), R(z), R(math.atan2(dx, dz)), q['k']])
        for q in c['alberi']:
            for s, t in q['p']: x, z = W(s, t); riq(x, z).d['trees'].append([R(x), R(z), q['k'], R(q['r'] * (.85 + .3 * hr(s, t)))])
        # ---- stalli: righe e auto in sosta
        nauto = nst = 0
        for lungo, G in ((0, c['stalli']), (1, c.get('stalli_u', []))):
            for q in G:
                for a0, b0, b1, prof, verso in q['file']:
                    n = int((b1 - b0) / 2.5 + 1e-6); pt = (lambda a, b: W(b, a)) if lungo else (lambda a, b: W(a, b)); yy = (lambda x, z: quota(x, z)) if q['y'] == 'terra' else (lambda x, z: q['y'])
                    for k in range(n + 1):
                        A_, B_ = pt(a0, b0 + k * 2.5), pt(a0 + prof, b0 + k * 2.5); riq(*A_).cx['r'].append([*map(R, (*A_, *B_, yy(*A_), yy(*B_), .1))]); nst += 1
                        if k == n: break
                        if hr(a0, b0, k, prof, q['n']) < q['auto']:
                            C, E = pt(a0 + prof * .5, b0 + (k + .5) * 2.5), pt(a0 + prof * .5 + verso, b0 + (k + .5) * 2.5); g = math.atan2(E[0] - C[0], E[1] - C[1]) + (math.pi if hr(a0, k, 'v') < .3 else 0)
                            riq(*C).d['cars'].append([R(C[0]), R(C[1]), R(g, 3), CARCOL[int(hr(b0, k, a0) * len(CARCOL))], int(hr(k, a0, b1) * 4), R(yy(*C))]); nauto += 1
                    A_, B_ = pt(a0, b0), pt(a0, b0 + n * 2.5)
                    if q['y'] != 'terra': riq(*A_).cx['r'].append([*map(R, (*A_, *B_, yy(*A_), yy(*B_), .1))])
        for q in c['righe']:
            for a, b in zip(q['p'], q['p'][1:]): A_, B_ = W(*a), W(*b); riq(*A_).cx['r'].append([*map(R, (*A_, *B_, q['y'], q['y'], q['w']))])
        # ---- rete stradale: le vie che restano nell'area stanno sul solaio o sul terreno nuovi
        nq = 0; Z = tutto.buffer(-6); x0, z0, x1, z1 = Z.bounds
        def yrete(x, z): y = solaio(x, z, 17); return quota(x, z) if y is None else y
        for q in NET['nodes']:
            if x0 < q[0] < x1 and Z.contains(Point(q[0], q[1])): q[2] = R(yrete(q[0], q[1]), 1)
        for e in NET['edges']:
            p = e[9]
            if e[7] & 6: continue
            for k in range(0, len(p), 3):
                if x0 < p[k] < x1 and z0 < p[k + 1] < z1 and Z.contains(Point(p[k], p[k + 1])): y = R(yrete(p[k], p[k + 1]), 1); nq += y != p[k + 2]; p[k + 2] = y
        rete(NET, c)
        print(c['id'], 'stalli', nst, 'auto', nauto, 'quote della rete rifatte', nq, 'solai', sum(len(r.cx['p']) for r in zona), 'muri', sum(len(r.cx['w']) for r in zona))
        for r in zona:
            st = int(FAR['step'] / GS)
            for j in range(0, CPT, st):
                for i in range(0, CPT, st): FAR['h'][int((r.oz - Z0 + j * GS) / FAR['step']) * FAR['nx'] + int((r.ox - X0 + i * GS) / FAR['step'])] = int(round(r.H[j, i] * 10))

    nb = {}
    for (i, j), r in TL.items():
        if any(r.cx.values()): r.d['cx'] = r.cx
        nb[(i, j)] = len(r.d['b']); json.dump(r.d, open(os.path.join(D, 't', f'{i}_{j}.json'), 'w'), separators=(',', ':'))
        Image.fromarray(r.im).save(os.path.join(D, 't', f'{i}_{j}.png'), optimize=True)
    for m in META['tiles']:
        if (m[0], m[1]) in nb: m[2] = nb[(m[0], m[1])]
    for o, f in ((FAR, 'far.json'), (NET, 'net.json'), (META, 'meta.json')): json.dump(o, open(os.path.join(D, f), 'w'), separators=(',', ':'), ensure_ascii=False)
    print('complessi: riquadri', sorted(TL))


if __name__ == '__main__': ritocca() if '--ritocca' in sys.argv else stendi()
