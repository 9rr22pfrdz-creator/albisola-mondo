#!/usr/bin/env python3
"""Aree spianate: campi di volo (e qualsiasi altro piazzale grande) stesi sui riquadri già scritti da build_world.py.

Regola generale, letta da tools/spianate.json: dentro l'impronta di ogni area il terreno diventa un piano (in pendenza
costante lungo l'asse), attorno si raccorda in modo dolce a quello di prima senza mai toccare carreggiate, marciapiedi,
fiumi, ponti e case vicine; via alberi, arredo, muretti, ombrelloni, auto in sosta, binari e i soli capannoni che cadono
nell'impronta (mai uno con un negozio, una casa, un'officina: in quel caso si ferma con un errore). Poi si stendono
pista, piazzale, strisce, recinto, lampioni e la strada d'ingresso, agganciata alla via vera anche nella rete
(data/net.json: solo per il navigatore, il traffico non ci entra).

Tocca: data/t/I_J.json e .png dei soli riquadri interessati, data/far.json, data/net.json, data/meta.json (numero dei
palazzi). Scrive data/piste.json (piste, posti, eliporti, hangar, torri, maniche: li leggono js/campo.js e i velivoli).

Ripetibile: un file già ritoccato porta il segno "sa"; rilanciato, lo strumento riparte dall'originale (la copia tenuta
in data-src/spianate, se c'è data-src, altrimenti l'ultima versione senza segno nella storia di git). Va in fondo alla
catena, dopo build_world.py e net_export e prima di tools/mappa.py.  Uso: python3 tools/spianate.py [--prova]
Serve: numpy, scipy, shapely, pillow. Lavora solo sui riquadri toccati: pochi secondi, poca memoria.
"""
import json, math, os, subprocess, sys, io
import numpy as np
import shapely
from scipy import ndimage
from shapely.geometry import Polygon, LineString, Point, MultiLineString, box
from shapely.ops import unary_union, substring
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'data'); CACHE = os.path.join(ROOT, 'data-src', 'spianate')
CFG = json.load(open(os.path.join(ROOT, 'tools', 'spianate.json')))
META = json.load(open(os.path.join(D, 'meta.json')))
X0, Z0, T, GS, TPX = META['x0'], META['z0'], META['tile'], META['gs'], META['tpx']
CPT = int(T / GS); N = CPT + 1; SDR = 1.2          # come in build_world.py
PROVA = '--prova' in sys.argv
LAMP, LAMP_T = 0, 30                               # tipi d'arredo: lampione a braccio, lampione alto
def R(v, n=2): return round(float(v), n)


# ------------------------------------------------------------------ originali: niente effetti doppi
def git(*a): return subprocess.run(['git', *a], cwd=ROOT, capture_output=True, check=True).stdout
def originale(rel, segnato, altri=()):
    """contenuto (byte) del file com'era prima di questo strumento, e degli altri che vanno con lui (il .png del riquadro)"""
    p = os.path.join(ROOT, rel); b = open(p, 'rb').read(); c = os.path.join(CACHE, rel.replace('/', '_'))
    if not segnato(b):
        out = [b] + [open(os.path.join(ROOT, q), 'rb').read() for q in altri]
        if os.path.isdir(os.path.dirname(CACHE)) and not PROVA:
            os.makedirs(CACHE, exist_ok=True)
            for q, v in zip((rel, *altri), out): open(os.path.join(CACHE, q.replace('/', '_')), 'wb').write(v)
        return out
    if os.path.exists(c): return [open(os.path.join(CACHE, q.replace('/', '_')), 'rb').read() for q in (rel, *altri)]
    for h in git('log', '--format=%H', '--', rel).decode().split():
        v = git('show', f'{h}:{rel}')
        if not segnato(v): return [v] + [git('show', f'{h}:{q}') for q in altri]
    raise SystemExit(f'{rel}: già ritoccato e nessun originale nella storia di git; rigenera il mondo')
segno = lambda b: b'"sa":' in b[-400:]              # il segno è l'ultima chiave del file


class Area:
    """riferimento locale: s lungo l'asse, t di lato (uz, -ux), quota del piano"""
    def __init__(self, c):
        self.c = c; (ax, az), (bx, bz) = c['asse']['a'], c['asse']['b']; self.L = math.hypot(bx - ax, bz - az)
        self.A = np.array([ax, az], float); self.u = np.array([bx - ax, bz - az]) / self.L; self.n = np.array([self.u[1], -self.u[0]]); self.q = c['quote']
        self.F = unary_union([Polygon([self.P(*q) for q in poly]) for poly in c['impronta']])
        self.asf = [Polygon([self.P(*q) for q in poly]) for poly in c.get('asfalto', [])]
        p = c.get('pista')
        if p: self.asf.append(Polygon([self.P(s, t) for s, t in ((p['da'], -p['w'] / 2), (p['a'], -p['w'] / 2), (p['a'], p['w'] / 2), (p['da'], p['w'] / 2))]))
        self.lib = unary_union([Polygon([self.P(*q) for q in poly]) for poly in c.get('libero', [])]) if c.get('libero') else Polygon()
        self.road = None
    def P(self, s, t): v = self.A + self.u * s + self.n * t; return float(v[0]), float(v[1])
    def y(self, x, z): s = ((x - self.A[0]) * self.u[0] + (z - self.A[1]) * self.u[1]) / self.L; return self.q[0] + (self.q[1] - self.q[0]) * s
    def yaw(self, verso):   # direzione nel gioco: avanti = (sin yaw, cos yaw)
        if isinstance(verso, (int, float)): f = self.u * math.cos(math.radians(verso)) + self.n * math.sin(math.radians(verso))
        else: f = {'s': self.u, '-s': -self.u, 't': self.n, '-t': -self.n}[verso]
        return R(math.atan2(f[0], f[1]), 3)


# ------------------------------------------------------------------ strisce della pista (nastri 'dec' dei riquadri: [colore, larghezza, tratto, vuoto, punti])
SEG7 = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg'}
def segni_pista(a):
    p = a.c['pista']; s0, s1, w = p['da'], p['a'], p['w']; out = []; hw = w / 2
    out.append([0, .45, 0, 0, [(s0 + 1, -hw + .8), (s1 - 1, -hw + .8)]]); out.append([0, .45, 0, 0, [(s0 + 1, hw - .8), (s1 - 1, hw - .8)]])
    k = s0 + 42
    while k + 18 < s1 - 40: out.append([0, .4, 0, 0, [(k, 0), (k + 18, 0)]]); k += 30
    for e, d in ((s0, 1), (s1, -1)):
        for i in range(4):   # soglia: tasti di pianoforte
            for sg in (1, -1): out.append([0, 1.0, 0, 0, [(e + d * 4, sg * (1.5 + i * 1.7)), (e + d * 16, sg * (1.5 + i * 1.7))]])
        for sg in (1, -1): out.append([0, 1.6, 0, 0, [(e + d * 100, sg * 3.6), (e + d * 116, sg * 3.6)]])        # punto di mira
        # numero della pista: la rotta magnetica in decine di gradi, letta da chi arriva da quel capo
        f = a.u * d; num = int(round((math.degrees(math.atan2(f[0], -f[1])) % 360) / 10)) or 36
        H, W, sw = 9.0, 3.0, .8
        for j, ch in enumerate('%02d' % num):   # l'uno, che ha solo il lato destro, sta in mezzo alla sua casella: se no si attacca alla cifra dopo
            # chi atterra vede la destra nel verso della corsa: con est a destra e z verso sud la destra di (ux, uz) è (-uz, ux) = -n
            o = (j - .5) * (W + 2.3) - (W / 2 if ch == '1' else 0); X = lambda lx, ly: (e + d * (21 + ly), -d * (o + lx))
            g = {'a': ((-W/2, H), (W/2, H)), 'g': ((-W/2, H/2), (W/2, H/2)), 'd': ((-W/2, 0), (W/2, 0)), 'f': ((-W/2, H/2), (-W/2, H)), 'b': ((W/2, H/2), (W/2, H)), 'e': ((-W/2, 0), (-W/2, H/2)), 'c': ((W/2, 0), (W/2, H/2))}
            for q in SEG7[ch]:
                (x0, y0), (x1, y1) = g[q]; dl = math.hypot(x1 - x0, y1 - y0) or 1; ex, ey = (x1 - x0) / dl * sw / 2, (y1 - y0) / dl * sw / 2
                out.append([0, sw, 0, 0, [X(x0 - ex, y0 - ey), X(x1 + ex, y1 + ey)]])
    return out
def nomi_pista(a):
    f = lambda d: int(round((math.degrees(math.atan2(a.u[0] * d, -a.u[1] * d)) % 360) / 10)) or 36
    return ['%02d' % f(1), '%02d' % f(-1)]


# ------------------------------------------------------------------ riquadri
class Riq:
    def __init__(self, i, j):
        self.i, self.j = i, j; self.ox, self.oz = X0 + i * T, Z0 + j * T; k = f'data/t/{i}_{j}'
        jb, pb = originale(k + '.json', segno, (k + '.png',)); self.d = json.loads(jb); self.png = np.array(Image.open(io.BytesIO(pb)).convert('RGB')); self.k = k
        self.h = np.array(self.d['h'], float).reshape(N, N) / 20; self.h0 = self.h.copy(); self.sa = set()
        q = T / TPX; self.px, self.pz = np.meshgrid(self.ox + (np.arange(TPX) + .5) * q, self.oz + (np.arange(TPX) + .5) * q)
        self.box = box(self.ox, self.oz, self.ox + T, self.oz + T)
AREE = [Area(c) for c in CFG['aree']]
RQ = {}
def riq(i, j):
    if (i, j) not in RQ:
        if not os.path.exists(os.path.join(D, 't', f'{i}_{j}.json')): return None
        RQ[(i, j)] = Riq(i, j)
    return RQ[(i, j)]
def riquadri(g, m=0.0):
    x0, z0, x1, z1 = g.bounds
    for j in range(int((z0 - m - Z0) // T), int((z1 + m - Z0) // T) + 1):
        for i in range(int((x0 - m - X0) // T), int((x1 + m - X0) // T) + 1):
            r = riq(i, j)
            if r and r.box.buffer(m).intersects(g): yield r
def tile_of(x, z): return riq(int((x - X0) // T), int((z - Z0) // T))
def quota(x, z):
    r = tile_of(x, z); fi, fj = (x - r.ox) / GS, (z - r.oz) / GS; i, j = min(CPT - 1, int(fi)), min(CPT - 1, int(fj)); fi -= i; fj -= j; h = r.h
    return h[j, i] * (1 - fi) * (1 - fj) + h[j, i + 1] * fi * (1 - fj) + h[j + 1, i] * (1 - fi) * fj + h[j + 1, i + 1] * fi * fj

netb, = originale('data/net.json', segno); NET = json.loads(netb)
farb, = originale('data/far.json', segno); FAR = json.loads(farb)
VIVI = {}   # palazzi che non si possono togliere: hanno una porta, una casa, un'armeria
for f in ('negozi', 'case', 'armerie'):
    for o in json.load(open(os.path.join(D, f + '.json'))): VIVI[o['b']] = f

def via_reale(a):
    """strada d'ingresso: dai punti locali all'innesto sulla via vera più vicina al punto 'verso'"""
    c = a.c.get('strada')
    if not c: return
    G = Point(a.P(*c['verso'])); best = None
    for ei, e in enumerate(NET['edges']):
        if e[3] < 4 or e[7] & (8 | 16 | 64 | 2 | 4): continue
        P = np.array(e[9]).reshape(-1, 3); x0, z0 = P[:, 0].min(), P[:, 1].min(); x1, z1 = P[:, 0].max(), P[:, 1].max()
        if G.x < x0 - 60 or G.x > x1 + 60 or G.y < z0 - 60 or G.y > z1 + 60: continue
        ln = LineString(P[:, :2]); dd = ln.distance(G)
        if best is None or dd < best[0]: best = (dd, ei, ln, P)
    assert best and best[0] < 25, a.c['id'] + ': nessuna via vicino all\'ingresso'
    _, ei, ln, P = best; s = ln.project(G); q = ln.interpolate(s); e = NET['edges'][ei]
    ss = np.r_[0, np.cumsum(np.hypot(*np.diff(P[:, :2], axis=0).T))]; qy = float(np.interp(s, ss, P[:, 2]))
    a.road = dict(ei=ei, s=s, q=(q.x, q.y), qy=qy, line=LineString([a.P(*p) for p in c['punti']] + [(q.x, q.y)]), hw=c['hw'], ehw=e[4])
    a.road['poly'] = a.road['line'].buffer(c['hw'], cap_style='flat')
    # rete: il tratto si spezza nel punto d'innesto (il primo pezzo tiene il suo posto: gli indici degli altri non cambiano)
    ni = len(NET['nodes']); NET['nodes'].append([R(q.x, 1), R(q.y, 1), R(qy, 1), 0])
    k = int(np.searchsorted(ss, s)); m = [R(q.x, 1), R(q.y, 1), R(qy, 1)]; fl = [v for p in P for v in p.tolist()]
    c1 = [v for t0 in range(0, len(e[10]), 3) if e[10][t0] <= s for v in e[10][t0:t0 + 3]]; c2 = [v for t0 in range(0, len(e[10]), 3) if e[10][t0] > s for v in (R(e[10][t0] - s, 1), *e[10][t0 + 1:t0 + 3])]
    assert not any(ei == w[0] for tl in NET.get('tolls', []) for w in tl[3]), 'innesto su un tratto con corsie di casello'
    NET['edges'].append([ni, e[1], *e[2:9], m + fl[k * 3:], c2]); e[1] = ni; e[9] = fl[:k * 3] + m; e[10] = c1
    if a.c['via'] not in NET['names']: NET['names'].append(a.c['via'])
    nj = len(NET['nodes']); x, z = a.road['line'].coords[0]; NET['nodes'].append([R(x, 1), R(z, 1), R(a.y(x, z), 1), 0])
    pt = []; L = a.road['line'].length
    for p in reversed(a.road['line'].coords): u = a.road['line'].project(Point(p)) / L; pt += [R(p[0], 1), R(p[1], 1), R(a.y(x, z) * (1 - u) + qy * u, 1)]
    NET['edges'].append([ni, nj, NET['names'].index(a.c['via']), 3, c['hw'], 0, 30, 0, 0, pt, []])

def terreno(a):
    """piano nell'impronta e raccordo attorno: il peso del piano scende da 1 a 0 fra l'impronta e la cosa da non toccare più
    vicina (o la larghezza del raccordo, se è libero), così non resta mai uno scalino"""
    RA = a.c['raccordo']; rs = list(riquadri(a.F, RA + 12)); i0, i1 = min(r.i for r in rs), max(r.i for r in rs); j0, j1 = min(r.j for r in rs), max(r.j for r in rs)
    W, H = (i1 - i0 + 1) * CPT + 1, (j1 - j0 + 1) * CPT + 1; h = np.full((H, W), np.nan); pr = np.zeros((H, W), bool)
    xs = X0 + i0 * T + np.arange(W) * GS; zs = Z0 + j0 * T + np.arange(H) * GS; gx, gz = np.meshgrid(xs, zs); pts = shapely.points(gx, gz)
    inside = shapely.contains(a.F, pts); drive = a.road['poly'] if a.road else None
    for j in range(j0, j1 + 1):
        for i in range(i0, i1 + 1):
            r = riq(i, j); sl = np.s_[(j - j0) * CPT:(j - j0) * CPT + N, (i - i0) * CPT:(i - i0) * CPT + N]
            if r is None: pr[sl] = True; continue
            h[sl] = r.h
            # carreggiate e marciapiedi: dalla mappa delle superfici, 1 m attorno a ogni nodo
            solid = ndimage.maximum_filter(np.maximum(r.png[..., 0], r.png[..., 1]), size=7) > 128
            q = np.clip((np.arange(N) * GS / T * TPX).astype(int), 0, TPX - 1); pr[sl] |= solid[np.ix_(q, q)]
            rv = np.array(r.d.get('rv') or [], float).reshape(-1, 3, 3)
            geo = [Polygon(b['r'][k:k + 2] for k in range(0, len(b['r']), 2)).buffer(1.8) for b in r.d['b'] if not Polygon(b['r'][k:k + 2] for k in range(0, len(b['r']), 2)).buffer(0).intersects(a.F)]
            for br in r.d['br']: p = np.array(br['p']).reshape(-1, 3)[:, [0, 2]]; geo.append(LineString(p).buffer(br['w'] / 2 + 1)) if len(p) > 1 else None
            if len(rv): geo.append(unary_union([Polygon(t[:, [0, 2]]).buffer(.02) for t in rv]).buffer(3.0))
            for g in geo:
                b = g.bounds
                if b[0] > r.ox + T or b[2] < r.ox or b[1] > r.oz + T or b[3] < r.oz: continue
                pr[sl] |= shapely.contains(g, pts[sl])
    h = np.where(np.isnan(h), 0, h)
    pr &= ~inside; plane = a.y(gx, gz)
    dp = ndimage.distance_transform_edt(~pr) * GS; df = shapely.distance(a.F, pts)
    w = np.where(inside, 1.0, np.clip(1 - df / np.maximum(1e-6, np.minimum(RA, df + np.maximum(0, dp - GS))), 0, 1)); w = np.where(pr, 0, w); w = w * w * (3 - 2 * w)
    h1 = plane * w + h * (1 - w)
    if a.road:   # rampa d'ingresso: dal piano alla quota vera del bordo della via, pendenza unica
        ln, hw = a.road['line'], a.road['hw']; L = ln.length; Le = L - a.road['ehw'] - 1.5; q = ln.interpolate(Le); ya = float(a.y(*ln.coords[0]))
        r = tile_of(q.x, q.y); yb = quota(q.x, q.y); d = shapely.distance(ln, pts); s = shapely.line_locate_point(ln, pts); yy = ya + (yb - ya) * np.clip(s / Le, 0, 1)
        w = np.clip(1 - (d - hw - 1.2) / 5.0, 0, 1); w = np.where(pr & (s > Le - 8), 0, w); w = np.where((s > Le) | ((s <= 0) & (d > hw + 1.2)), 0, w); w = w * w * (3 - 2 * w); h1 = yy * w + h1 * (1 - w)
        a.road['pend'] = (yb - ya) / Le
    ch = np.abs(h1 - h) > 1e-4
    for j in range(j0, j1 + 1):
        for i in range(i0, i1 + 1):
            r = riq(i, j); sl = np.s_[(j - j0) * CPT:(j - j0) * CPT + N, (i - i0) * CPT:(i - i0) * CPT + N]
            if r is not None and ch[sl].any(): r.h = np.where(ch[sl], h1[sl], r.h); r.sa.add(a.c['id'])
    print(f"  piano: scavo {float((h - h1).max()):.2f} m, riporto {float((h1 - h).max()):.2f} m; ingresso pendenza {a.road['pend'] * 100:.1f}%" if a.road else '')

def taglia(pts, F, st=2):
    """i pezzi di una spezzata fuori da F: [(punti, metri dall'inizio)]"""
    ln = LineString(pts)
    if not ln.intersects(F): return None
    g = ln.difference(F); out = []
    for q in (g.geoms if hasattr(g, 'geoms') else [g]):
        if q.geom_type == 'LineString' and q.length > .3: out.append((list(q.coords), ln.project(Point(q.coords[0]))))
    return out
def pulisci(a):
    F = a.F.union(a.road['poly']) if a.road else a.F; F2 = F.buffer(1.2); FL = F.buffer(4.5).union(a.lib); shapely.prepare(F2); shapely.prepare(FL); n = {}
    fuori = lambda G, L: [o for o in L if not shapely.contains_xy(G, o[0], o[1])]
    for r in riquadri(FL):
        d = r.d; r.sa.add(a.c['id'])
        for k, G in (('trees', FL), ('props', F2), ('cars', F.buffer(2.5)), ('umb', F2), ('zeb', F2)):
            if d.get(k): m = fuori(G, d[k]); n[k] = n.get(k, 0) + len(d[k]) - len(m); d[k] = m
        tieni = []
        for b in d['b']:
            p = Polygon([b['r'][k:k + 2] for k in range(0, len(b['r']), 2)]).buffer(0)
            if not p.intersects(F): tieni.append(b); continue
            if b['id'] in VIVI or any(len(e) > 3 and e[3] for e in b['ed']): raise SystemExit(f"{a.c['id']}: nell'impronta c'è un palazzo con un'attività ({b['id']}, {VIVI.get(b['id'])}): spostare l'area")
            n['palazzi'] = n.get('palazzi', 0) + 1; c = p.representative_point(); print('  tolto', b['id'], 'm²', round(p.area), 'in', round(c.x), round(c.y))
            q0 = len(FAR['b']); FAR['b'] = [f for f in FAR['b'] if not (f[5] == r.i and f[6] == r.j and Polygon([f[0][k:k + 2] for k in range(0, len(f[0]), 2)]).buffer(0).contains(c))]; n['lontani'] = n.get('lontani', 0) + q0 - len(FAR['b'])
        d['b'] = tieni
        dec = []
        for c, w, dl, gl, ph, p, dk in d['dec']:
            g = taglia([p[k:k + 2] for k in range(0, len(p), 2)], F)
            if g is None: dec.append([c, w, dl, gl, ph, p, dk]); continue
            n['righe'] = n.get('righe', 0) + 1
            dec += [[c, w, dl, gl, R(ph + s), [R(v) for xz in q for v in xz], dk] for q, s in g]
        d['dec'] = dec
        for k, ip in (('wl', 2), ('sw', 2)):
            if not d.get(k): continue
            out = []
            for w in d[k]:
                if k == 'wl' and w[0] >= 7:   # muraglioni, guardrail e bordi dell'autostrada: quota nei punti, non si toccano
                    out.append(w); continue
                p = w[ip]; g = taglia([p[q:q + 2] for q in range(0, len(p), 2)], F.buffer(1.0))
                if g is None: out.append(w); continue
                n[k] = n.get(k, 0) + 1; out += [[*w[:ip], [R(v) for xz in q for v in xz], *w[ip + 1:]] for q, _ in g]
            d[k] = out
        if d.get('rd'):
            for w in d['rd']: assert not LineString([w[4][q:q + 2] for q in range(0, len(w[4]), 2)]).intersects(a.F), f"{a.c['id']}: la via {w[0]} passa nell'impronta"
        assert not any(LineString(np.array(b['p']).reshape(-1, 3)[:, [0, 2]]).intersects(a.F) for b in d['br'] if len(b['p']) > 3), 'ponte nell\'impronta'
    print('  tolti:', n)

def superfici(a):
    A = unary_union(a.asf + ([a.road['poly'].intersection(a.road['line'].buffer(99))] if a.road else [])); Fp = a.F.union(a.road['poly']) if a.road else a.F
    for r in riquadri(Fp, 2):
        pts = shapely.points(r.px, r.pz); far = shapely.distance(Fp, pts) if r.box.intersects(Fp.buffer(2)) else None
        ins = shapely.contains(Fp, pts); edge = shapely.distance(Fp.boundary, pts); q = 127.0 / SDR; I = r.png.astype(float)
        out = np.clip(128 - np.where(ins, edge, -edge) * q, 0, 255)   # quel che c'era resta solo fuori dall'impronta
        road = I[..., 0].copy()
        for c in (0, 1): I[..., c] = np.where(ins | (edge < SDR), np.minimum(I[..., c], np.where(ins, np.minimum(out, 127), out) if c else out), I[..., c])
        if a.road: near = shapely.distance(Point(a.road['q']), pts) < a.road['ehw'] + a.road['hw'] + 6; I[..., 0] = np.where(near, np.maximum(I[..., 0], road), I[..., 0])   # la via vera non si interrompe all'innesto
        ins2 = shapely.contains(a.F, pts); I[..., 2] = np.where(ins2, 255, I[..., 2])
        sd = np.where(shapely.contains(A, pts), 1, -1) * shapely.distance(A.boundary, pts); I[..., 0] = np.maximum(I[..., 0], np.clip(128 + sd * q, 0, 255) * (sd > -SDR))
        am = I[..., 0] >= 128; I[..., 1] = np.where(am & (sd > -.4), 0, I[..., 1]); I[..., 2] = np.where(am & (sd > -.4), 128, I[..., 2])
        r.png = np.clip(np.round(I), 0, 255).astype(np.uint8); r.sa.add(a.c['id'])
        # colore di base (si vede poco, sotto il prato): erba secca invece di ghiaia e coltivi
        gx, gz = np.meshgrid(r.ox + np.arange(N) * GS, r.oz + np.arange(N) * GS); lc = np.frombuffer(r.d['lc'].encode(), np.uint8).reshape(N, N).copy(); lc[shapely.contains(a.F, shapely.points(gx, gz))] = ord('9'); r.d['lc'] = lc.tobytes().decode()

def stendi(a):
    def dec(c, w, dl, gl, P):   # una striscia per riquadro: si spezza ai bordi
        ln = LineString(P); s = 0.0
        for r in riquadri(ln):
            g = ln.intersection(r.box)
            for q in (g.geoms if hasattr(g, 'geoms') else [g]):
                if q.geom_type == 'LineString' and q.length > .02: r.d['dec'].append([c, w, dl, gl, R(ln.project(Point(q.coords[0]))) if dl else 0.0, [R(v) for xz in q.coords for v in xz], 0])
    for c, w, dl, gl, P in (segni_pista(a) if a.c.get('pista') else []) + a.c.get('linee', []): dec(c, w, dl, gl, [a.P(*p) for p in P])
    for P in a.c.get('recinto', []):   # recinzione leggera (tipo 1): si sfonda come le altre, i tratti a pezzi corti così stanno nel loro riquadro
        ln = LineString([a.P(*p) for p in P]); cs = [ln.project(Point(c)) for c in ln.coords]
        for s0, s1 in zip(cs[:-1], cs[1:]):
            m = max(1, math.ceil((s1 - s0) / 20))
            for k in range(m):
                q = [ln.interpolate(s0 + (s1 - s0) * (k + e) / m) for e in (0, 1)]; r = tile_of(q[0].x, q[0].y); r.d['wl'].append([1, 1.8, [R(v) for p in q for v in (p.x, p.y)], .05]); r.sa.add(a.c['id'])
    for s, t, k, *v in a.c.get('lampioni', []):
        x, z = a.P(s, t); r = tile_of(x, z); r.d['props'].append([R(x), R(z), a.yaw(v[0]) if v else a.yaw('-t'), k]); r.sa.add(a.c['id'])
    for s, t, v, col, tipo in a.c.get('auto', []):   # auto in sosta nei posti segnati (chi atterra trova di che proseguire)
        x, z = a.P(s, t); r = tile_of(x, z); r.d['cars'].append([R(x), R(z), a.yaw(v), col, tipo]); r.sa.add(a.c['id'])
    if a.road:
        c = [R(v, 1) for p in a.road['line'].coords for v in p]
        for r in riquadri(a.road['line']): r.d['rd'].append([a.c['via'], 3, a.road['hw'], 0, c]); r.sa.add(a.c['id'])

def voce(a):
    c = a.c; h = lambda s, t: R(a.y(*a.P(s, t))); xz = lambda o: dict(zip('xz', map(R, a.P(o['s'], o['t']))), y=h(o['s'], o['t'])); v = dict(id=c['id'], nome=c['nome'])
    if c.get('testo'): v['testo'] = c['testo']
    v['pista'] = []
    if c.get('pista'):
        p = c['pista']; (ax, az), (bx, bz) = a.P(p['da'], 0), a.P(p['a'], 0); v['pista'] = [dict(ax=R(ax), az=R(az), bx=R(bx), bz=R(bz), w=p['w'], tipo=p.get('tipo', 'asfalto'), ay=h(p['da'], 0), by=h(p['a'], 0), planata=p.get('planata', [4.6, 4.6]), nomi=nomi_pista(a))]
    v['posti'] = [dict(xz(o), yaw=a.yaw(o.get('verso', '-t')), k=o['k'], **({'dentro': 1} if o.get('dentro') else {})) for o in c.get('posti', [])]
    v['eliporti'] = [dict(xz(o), yaw=a.yaw(o.get('verso', '-t')), r=o['r'], **({'k': o['k']} if o.get('k') else {})) for o in c.get('eliporti', [])]
    v['hangar'] = [dict(xz(o), yaw=a.yaw(o.get('verso', '-t')), w=o['w'], d=o['d'], h=o['h'], nome=o['nome']) for o in c.get('hangar', [])]
    for k in ('torre', 'manica', 'ingresso', 'insegna', 'pompa'):
        if c.get(k): v[k] = xz(c[k])
    if c.get('torre'): v['torre']['yaw'] = a.yaw(c['torre'].get('verso', '-t'))
    if c.get('pompa'): v['pompa']['yaw'] = a.yaw(c['pompa'].get('verso', '-t'))
    if c.get('insegna'): v['insegna']['yaw'] = a.yaw(c['insegna'].get('verso', 't'))
    # luci blu: lungo il bordo del piazzale e dei raccordi, mezzo metro nell'erba; mai verso la pista, la strada, gli hangar o la torre
    if c.get('pista') and len(a.asf) > 1:
        A = unary_union(a.asf[:-1]); fuori = unary_union([a.asf[-1].buffer(4), *([a.road['poly'].buffer(1.5)] if a.road else []), *[Point(a.P(o['s'], o['t'])).buffer(max(o['w'], o['d']) * .62) for o in c.get('hangar', [])], *[Point(a.P(c['torre']['s'], c['torre']['t'])).buffer(6) for _ in (1,) if c.get('torre')]]); v['blu'] = []
        for g in (A.geoms if hasattr(A, 'geoms') else [A]):
            r = g.buffer(.5, join_style='mitre').exterior; m = max(1, round(r.length / 14))
            for k in range(m):
                q = r.interpolate(r.length * k / m)
                if not fuori.contains(q): v['blu'].append([R(q.x), R(q.y)])
    v['area'] = [[R(x, 1), R(z, 1)] for x, z in list(a.F.simplify(.5).exterior.coords)[:-1]]
    return v


def cavi(a):
    """linee elettriche: i sostegni nell'impronta se ne vanno e così ogni campata che ci passa sopra o che ci finiva (cavo interrato);
    un sostegno senza più campate sparisce. Una campata = i pezzi in fila fra due sostegni, anche a cavallo di più riquadri"""
    Z = a.F if a.road is None else a.F.union(a.road['line'].buffer(a.road['hw'] + 2)); RS = list(riquadri(a.F, 700)); pt = lambda x, z: (round(x, 1), round(z, 1))
    pali = {pt(f[1], f[2]) for r in RS for f in r.d.get('ft', []) if f[0] in 'TPF'}; via = {q for q in pali if Z.buffer(1.5).contains(Point(q))}
    pezzi = [f for r in RS for f in r.d.get('ft', []) if f[0] == 'C']; P = {}
    def cima(k):
        while P.setdefault(k, k) != k: k = P[k]
        return k
    for i, f in enumerate(pezzi):
        for q in (pt(f[1], f[2]), pt(f[4], f[5])):
            if q not in pali: P[cima(('c', i))] = cima(q)
    togli = {cima(('c', i)) for i, f in enumerate(pezzi) if pt(f[1], f[2]) in via or pt(f[4], f[5]) in via or LineString([(f[1], f[2]), (f[4], f[5])]).intersects(a.F)}
    if not togli and not via: return
    fuori = {id(f) for i, f in enumerate(pezzi) if cima(('c', i)) in togli}; toccati = {q for f in pezzi if id(f) in fuori for q in (pt(f[1], f[2]), pt(f[4], f[5]))}
    vivi = {q for f in pezzi if id(f) not in fuori for q in (pt(f[1], f[2]), pt(f[4], f[5]))}; via |= {q for q in pali & toccati if q not in vivi}; n = 0
    for r in RS:
        L = r.d.get('ft', []); K = [f for f in L if id(f) not in fuori and not (f[0] in 'TPF' and pt(f[1], f[2]) in via)]
        if len(K) < len(L): r.d['ft'] = K; r.sa.add(a.c['id']); n += len(L) - len(K)
    print('  linee elettriche: tolte', len(togli), 'campate e', len(via), 'sostegni,', n, 'pezzi')


for a in AREE:
    print(a.c['nome'], f'{a.L:.0f} m'); via_reale(a); cavi(a)
    pulisci(a); terreno(a); superfici(a); stendi(a)
VOCI = [voce(a) for a in AREE]
for p in CFG.get('piazzole', []):   # eliporti fuori dai campi: su un tetto piano (id del palazzo) o su un molo
    v = dict(id=p['id'], nome=p['nome'], pista=[], posti=[], hangar=[], **({'testo': p['testo']} if p.get('testo') else {})); e = dict(x=p['x'], z=p['z'], r=p['r']); r = riq(int((p['x'] - X0) // T), int((p['z'] - Z0) // T))
    if p.get('tetto'):
        b = next(b for q in [r, *[riq(r.i + i, r.j + j) for i in (-1, 0, 1) for j in (-1, 0, 1)]] if q for b in q.d['b'] if b['id'] == p['tetto']); g = Polygon([b['r'][k:k + 2] for k in range(0, len(b['r']), 2)])
        assert b['rk'] == 0 and g.buffer(-p['r'] - 1).contains(Point(p['x'], p['z'])), p['id'] + ': il tetto non basta'
        e['y'] = R(b['y1'] + .5); e['tetto'] = p['tetto']; e['tetti'] = [R(b['y1'] + .06), [R(v) for v in b['r']]]   # il tetto intorno si calpesta: chi scende dall'elicottero non ci casca dentro
    elif p.get('molo'): e['y'] = R(p['molo'] + .15); e['molo'] = 1
    if p.get('k'): e['k'] = p['k']
    # i velivoli girano indietro prima del bordo del mondo (VMARGIN in js/volo.js, 370 m più lo spazio per frenare): una piazzola lì non si raggiunge
    assert min(p['x'] - X0, X0 + META['ntx'] * T - p['x'], p['z'] - Z0, Z0 + META['ntz'] * T - p['z']) > 550, p['id'] + ': troppo vicino al bordo del mondo'
    v['eliporti'] = [e]; v['ingresso'] = dict(zip('xz', p['ingresso'])) if p.get('ingresso') else dict(x=p['x'], z=p['z']); VOCI.append(v)

# ------------------------------------------------------------------ uscita
if PROVA: print('prova: niente scritto'); sys.exit()
nt = 0
for (i, j), r in sorted(RQ.items()):
    if not r.sa: continue
    nt += 1; ch = np.abs(r.h - r.h0) > 1e-4; r.d.pop('sa', None)
    r.d['h'] = [(int(o) if o == int(o) else float(o)) if not c else R(v * 20) for o, c, v in zip(np.round(r.h0 * 20, 1).ravel(), ch.ravel(), r.h.ravel())]   # quote ritoccate con i decimali: niente gradini da 5 cm in pista
    r.d['sa'] = sorted(r.sa)
    Image.fromarray(r.png).save(os.path.join(ROOT, r.k + '.png'), optimize=True); json.dump(r.d, open(os.path.join(ROOT, r.k + '.json'), 'w'), separators=(',', ':'))
    for m in META['tiles']:
        if m[0] == i and m[1] == j: m[2] = len(r.d['b'])
fk = int(FAR['step'] / GS)
for (i, j), r in RQ.items():
    if not r.sa: continue
    for b in range(0, N, fk):
        for c in range(0, N, fk):
            if abs(r.h[b, c] - r.h0[b, c]) > 1e-4: FAR['h'][(j * CPT + b) // fk * FAR['nx'] + (i * CPT + c) // fk] = R(r.h[b, c] * 10, 1)
ids = [c['id'] for c in CFG['aree']]
for o, p in ((FAR, 'far.json'), (NET, 'net.json')): o['sa'] = ids; json.dump(o, open(os.path.join(D, p), 'w'), separators=(',', ':'), ensure_ascii=False)
json.dump(META, open(os.path.join(D, 'meta.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
json.dump(dict(v=1, campi=VOCI), open(os.path.join(D, 'piste.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print('riquadri ritoccati', nt, sorted(f'{i}_{j}' for (i, j), r in RQ.items() if r.sa))
