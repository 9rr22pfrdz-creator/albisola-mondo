"""Superficie delle vie e muri accanto (gt88). La strada comanda: ogni via ha un profilo lungo l'asse, liscio, con poca pendenza di traverso; il muro di sostegno nasce fuori dall'asfalto e dai marciapiedi.
Lo usano terreno.py (quote dei nodi) e muraglie.py (taglio e facce). Da solo e' il controllo: quanto e' storto il suolo del gioco sulle vie, metro per metro.
    [N=righe] python3 tools/vie_quote.py [x0 z0 x1 z1]"""
import json, math, os, sys, collections
import numpy as np, shapely
from scipy import ndimage, sparse
from scipy.sparse.linalg import spsolve
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union, substring
import terreno as T; I = T.I
PROFILI = os.path.join(T.ROOT, 'data-src', 'vie_profili.json')   # rifatto a ogni giro di terreno.py
RIPIDA = .24   # pendenza massima di una via
ONDA, DOSSO, PIAZZA = 55., 32., 45.   # (gt94) sotto queste lunghezze (m) un'ondulazione della carreggiata, o di una piazza, e' rumore delle misure e si toglie
TRAV, MIN, VIA, FASCIA = .025, .8, 28., 4.3   # pendenza di traverso massima; salto minimo di un muro; fin dove da una via si taglia; larghezza della zona di sopra
# rampa fra i due muri di via Papa Sisto IV: dal piazzale (6,3 m) al piano della ferrovia (12,4). La quota e' la cima del muro di sotto (carta regionale; il muro doppio si vede nelle foto)
RAMPE = [[(181, 272.5, 6.3), (174, 275, 6.7), (139, 283.5, 8.1), (129, 286, 8.5), (110, 291.5, 8.8), (95, 298, 9.6), (84, 303, 10.1), (59.5, 317.5, 11), (30, 336.5, 12.4)]]
def riquadri(Z):
    for i in range(int((Z[0] + 6800) // 200), int((Z[2] + 6800) // 200) + 1):
        for j in range(int((Z[1] + 2800) // 200), int((Z[3] + 2800) // 200) + 1):
            t = I.riq(-6799 + i * 200, -2799 + j * 200)
            if t: yield f'{i}_{j}', t
def cm(p, ox, oz): p = np.array(p, float).reshape(-1, 2).cumsum(0) / 100; return p + (ox, oz)
def lastre(Z):   # marciapiedi, isole, aiuole e asfalto posati: poligoni
    P = []
    for _, t in riquadri(Z):
        v = t.get('pv') or {}; no = set((v.get('no') or {}).get('sw', []))
        for a in v.get('a', []):
            q = cm(a[3], t['ox'], t['oz'])
            if len(q) > 2: P.append(Polygon(q).buffer(0))
        for s in [s for k, s in enumerate((t.get('su') or {}).get('sw', [])) if k not in no] + v.get('sw', []):
            q, w = cm(s[2], t['ox'], t['oz']), s[1]; w = (max(map(abs, w)) if isinstance(w, list) else abs(w)) / 10; q = [a for k, a in enumerate(q) if not k or math.dist(a, q[k - 1]) > .03]
            if len(q) > 1:
                try: P.append(LineString(q).buffer(w, single_sided=True))
                except shapely.errors.GEOSException: pass
    return [g for p in P for g in getattr(p, 'geoms', [p]) if g.geom_type == 'Polygon' and g.area > .05]
class Vie:
    def __init__(s, Z, quota, prima=None):   # quota(x, z): terreno di partenza (vettori), o i profili gia' calcolati da terreno.py (PROFILI)
        s.L, s.w, s.q, s.n, s.k, s.r = [], [], [], [], [], []; pro = json.load(open(PROFILI)) if quota is None else None
        for k_, t in riquadri(Z):
            for n_, r in enumerate(t.get('rd', [])):
                if len(r[4]) < 4 or 'utostrad' in r[0]: continue
                l = LineString(list(zip(r[4][::2], r[4][1::2])))
                if l.length < 1: continue
                if pro is not None:
                    y = pro.get(f'{k_} {n_}')
                    if y: s.L.append(l); s.w.append(r[2]); s.q.append((np.linspace(0, l.length, len(y)), np.array(y))); s.n.append(r[0]); s.k.append(f'{k_} {n_}')
                    continue
                k = max(2, round(l.length) + 1); d = np.linspace(0, l.length, k); p = shapely.get_coordinates(shapely.line_interpolate_point(l, d)); y = quota(p[:, 0], p[:, 1])
                if not np.isfinite(y).all(): continue
                for R_ in RAMPE:   # la quota e' quella della rampa, non del terreno smussato fra i due muri
                    g = LineString([c[:2] for c in R_])
                    if g.buffer(3, cap_style='flat').contains(l.interpolate(.5, normalized=True)) and l.intersection(g.buffer(4)).length > .8 * l.length:
                        c = np.r_[0, np.cumsum([math.dist(u[:2], v[:2]) for u, v in zip(R_, R_[1:])])]; y = np.interp([g.project(Point(v)) for v in p], c, [v[2] for v in R_])
                rampa = any(LineString([c[:2] for c in R_]).distance(l.interpolate(.5, normalized=True)) < 3 for R_ in RAMPE)
                s.L.append(l); s.w.append(r[2]); s.q.append((d, y)); s.n.append(r[0]); s.k.append(f'{k_} {n_}'); s.r.append(rampa)
        s.T = STRtree(s.L)
        if prima is not None and s.L: s.liscia(Z); s.spiana(prima); s.liscia(Z, DOSSO)
    def liscia(s, Z, tonda=0):   # tonda: solo gli spigoli lasciati dal limite di pendenza, arrotondati su questi metri
        """(gt94) Il profilo di tutte le vie insieme. Le quote della carta ballano di 20-40 cm da un vertice all'altro, e il terreno che le segue faceva cunette e gobbe che nella realta' non ci sono
        (piazza Dante, segnalata dall'utente). Si cerca la rete piu' liscia che passa in mezzo alle misure: sotto ONDA metri niente su e giu', le misure sbagliate perdono peso, agli incroci le vie
        hanno la stessa quota e chi prosegue dritto lo fa senza spigoli. Restano ferme le testate dei ponti, le rampe e i bordi della zona."""
        ini = np.r_[0, np.cumsum([len(d) for d, _ in s.q])]; Y = np.concatenate([y for _, y in s.q]); XZ = np.concatenate([shapely.get_coordinates(shapely.line_interpolate_point(l, d)) for l, (d, _) in zip(s.L, s.q)]); N = len(Y); via = np.repeat(np.arange(len(s.L)), np.diff(ini)); W0 = np.ones(N); P_ = shapely.points(XZ); T_ = STRtree(P_)
        F = [Point(a, b).buffer(r) for a, b, r, _ in T.FERMI + T.VARCHI] + [Point(q[k], q[k + 2]).buffer(5) for _, t in riquadri(Z) for b in t.get('br', []) for q in [b.get('p') or []] if len(q) >= 6 for k in (0, len(q) - 3)]
        F += [p.buffer(4) for p in T.autostrada(Z)]; W0[np.unique(STRtree(F).query(P_, predicate='intersects')[0])] = 60; W0[np.isin(via, np.nonzero(s.r)[0])] = 60; W0[T.fuori(Z, XZ[:, 0], XZ[:, 1]) > T.BORDO - 5] = 60
        m = np.concatenate([np.arange(i + 1, j - 1) for i, j in zip(ini, ini[1:]) if j - i > 2] or [np.zeros(0, int)]); R3 = [np.stack([m - 1, m, m + 1], 1)]   # tre stazioni di fila: la loro curvatura
        capi = np.unique(np.r_[ini[:-1], ini[1:] - 1]); dentro = {}; [dentro.update({int(i): int(i) + 1, int(j) - 1: int(j) - 2}) for i, j in zip(ini, ini[1:])]; u, v = T_.query(P_[capi], predicate='dwithin', distance=.8); u = capi[u]; k = via[u] != via[v]; u, v = u[k], v[k]; best = {}; stesso = abs(Y[u] - Y[v]) < 1.2; u, v = u[stesso], v[stesso]
        for a, b in zip(u, v):   # chi prosegue dritto oltre l'incrocio (o oltre il bordo del riquadro)
            if int(b) not in dentro: continue
            p, q = XZ[dentro[int(a)]] - XZ[a], XZ[dentro[int(b)]] - XZ[b]; c = -(p @ q) / ((math.hypot(*p) * math.hypot(*q)) or 1)
            if c > .75 and (int(a) not in best or c > best[int(a)][0]): best[int(a)] = c, int(b)
        G3 = [(dentro[a], a, dentro[b]) for a, (_, b) in best.items()]; R3.append(np.array(G3).reshape(-1, 3)); R3 = np.concatenate(R3).astype(int); n3 = len(R3)
        C = sparse.csr_matrix((np.tile([1., -2., 1.], n3), (np.repeat(np.arange(n3), 3), R3.ravel())), shape=(n3, N)); nt = len(u); E = sparse.csr_matrix((np.tile([1., -1.], nt), (np.repeat(np.arange(nt), 2), np.stack([u, v], 1).ravel())), shape=(nt, N))
        # vie affiancate sullo stesso asfalto (piazze, carreggiate doppie): quasi alla stessa quota, se gia' lo erano
        x = np.concatenate([np.arange(i, j, 3) for i, j in zip(ini, ini[1:])]); a, b = T_.query(P_[x], predicate='dwithin', distance=9.); a = x[a]; w = np.array(s.w); d = np.hypot(*(XZ[a] - XZ[b]).T); k = (via[a] < via[b]) & (d < w[via[a]] + w[via[b]] + .5) & (d > .8) & (abs(Y[a] - Y[b]) < .5); a, b, d = a[k], b[k], d[k]; na = len(a); A = sparse.csr_matrix((np.tile([1., -1.], na), (np.repeat(np.arange(na), 2), np.stack([a, b], 1).ravel())), shape=(na, N))
        K = lambda onda: C.T @ C * (onda / 2 / math.pi) ** 4 + E.T @ E * 200. + A.T @ sparse.diags(.25 / (1 + d)) @ A
        if tonda: y = spsolve((K(tonda) + sparse.diags(W0)).tocsc(), W0 * Y); s.q = [(d_, y[i:j]) for (d_, _), i, j in zip(s.q, ini, ini[1:])]; return
        K1 = K(ONDA); W = W0.copy(); y = Y
        for giro in range(8): y = spsolve((K1 + sparse.diags(W)).tocsc(), W * Y); r = Y - y; W = np.where(W0 > 1, W0, 1 / (1 + (r / .3) ** 2))
        t = spsolve((K(DOSSO) + sparse.diags(W0)).tocsc(), W0 * (Y - y)); y = y + t * (1 - 1 / (1 + (t / .28) ** 4))   # i dossi veri delle vie di collina: quello che resta fuori per piu' di DOSSO metri di fila, e di piu' di una spanna, non e' rumore, e torna
        e = abs(y - Y)[W0 < 2]; print('profili lisciati: spostati', np.percentile(e, [50, 90, 99]).round(2), 'massimo', e.max().round(2), '| incroci', nt, 'affiancate', na); s.q = [(d_, y[i:j]) for (d_, _), i, j in zip(s.q, ini, ini[1:])]
    def spiana(s, prima):
        """Pendenze impossibili = misure prese dal livello sbagliato. Il limite vale su tutta la rete insieme, incroci compresi, se no due vie che si toccano finiscono a quote diverse (scalino).
        giu e su sono le due superfici piu' vicine che rispettano il limite, sotto e sopra; fra le due si sta dalla parte del terreno di prima. Dove la pendenza andava bene non cambia niente."""
        ini = np.r_[0, np.cumsum([len(d) for d, _ in s.q])]; Y = np.concatenate([y for _, y in s.q]); XZ = np.concatenate([shapely.get_coordinates(shapely.line_interpolate_point(l, d)) for l, (d, _) in zip(s.L, s.q)])
        a = np.concatenate([np.arange(i, j - 1) for i, j in zip(ini, ini[1:])]); b = a + 1; D = np.hypot(*(XZ[a] - XZ[b]).T); capi = np.unique(np.r_[ini[:-1], ini[1:] - 1]); via = np.repeat(np.arange(len(s.L)), np.diff(ini)); T_ = STRtree(shapely.points(XZ)); u, v = T_.query(shapely.points(XZ[capi]), predicate='dwithin', distance=.8); u = capi[u]; k = via[u] != via[v]; u, v = u[k], v[k]
        a, b, D = np.r_[a, u], np.r_[b, v], np.r_[D, np.hypot(*(XZ[u] - XZ[v]).T)] * RIPIDA
        def busta(y, op, g):
            y = y.copy()
            for _ in range(400):
                p = y.copy(); op.at(y, a, p[b] + g * D); op.at(y, b, p[a] + g * D)
                if abs(y - p).max() < .005: break
            return y
        giu, su = busta(Y, np.minimum, 1), busta(Y, np.maximum, -1); o = prima(XZ[:, 0], XZ[:, 1]); o = np.where(np.isfinite(o), o, Y); o = (busta(o, np.minimum, 1) + busta(o, np.maximum, -1)) / 2; y = np.minimum(su, np.maximum(giu, o))
        s.q = [(d, y[i:j]) for (d, _), i, j in zip(s.q, ini, ini[1:])]
    def piano(s, x, z, R=9., sopra=None, sotto=None):   # (quota della via piu' vicina, quanto se ne sta fuori) o None
        p = Point(x, z); C = []
        for k in s.T.query(p, predicate='dwithin', distance=R + 3.5):
            d = s.L[k].distance(p); e = max(0., d - s.w[k])
            if e > R: continue
            y = float(np.interp(s.L[k].project(p), *s.q[k]))
            if (sotto is None or y < sotto) and (sopra is None or y > sopra): C.append((e, d, y))
        if not C: return None
        m = min(c[0] for c in C); C = [c for c in C if c[0] <= m + .3]; w = [1 / (c[1] + .4) ** 2 for c in C]; return sum(a * c[2] for a, c in zip(w, C)) / sum(w), m, C[0][1]
def rette(g): return [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'LineString' and q.length > .01]
def tratti(Z, V, quota, parla=print):
    """Tratti di muro da fare: {l: linea, y: cima ogni metro, su: 1 se di sopra c'e' una via, z: zona di sopra (poligono), t: tipo}. quota = terreno corretto sulle vie."""
    S = collections.Counter(); LA = lastre(Z); TL = STRtree(LA); g1 = lambda x, z: float(quota(np.array([x]), np.array([z]))[0]); NO = []; CASE = []; OUT = []
    for _, t in riquadri(Z):
        for b in t.get('b', []): CASE.append(Polygon(list(zip(b['r'][::2], b['r'][1::2]))).buffer(-.25))
    NO += [Point(a, b).buffer(r) for a, b, r, _ in T.FERMI + T.VARCHI]; TN, TC = STRtree(NO), STRtree(CASE); SV = [l.buffer(w, cap_style='flat') for l, w in zip(V.L, V.w)]; TS = STRtree(SV)
    for q, tipo in T.muri(Z):
        l0 = LineString([a[:2] for a in q])
        if T.fuori(Z, *np.array(l0.interpolate(.5, normalized=True).coords[0])) > 0: S['fuori zona'] += round(l0.length); continue
        if l0.length < 2 or not len(V.T.query(l0, predicate='dwithin', distance=VIA)): S['lontani'] += round(l0.length); continue
        s0 = np.r_[0, np.cumsum([math.dist(a[:2], b[:2]) for a, b in zip(q, q[1:])])]; y0 = [a[2] for a in q]; n = max(3, round(l0.length) + 1); D = np.linspace(0, l0.length, n); C = np.interp(D, s0, y0); X = shapely.get_coordinates(shapely.line_interpolate_point(l0, D)); ok = []
        ferma = unary_union([NO[k] for k in TN.query(l0, predicate='intersects')] + [CASE[k] for k in TC.query(l0, predicate='intersects')])
        for k in range(n):
            a, b = X[max(0, k - 1)], X[min(n - 1, k + 1)]; L = math.dist(a, b) or 1; nx, nz = -(b[1] - a[1]) / L, (b[0] - a[0]) / L; (x, z), y = X[k], C[k]
            giu = V.piano(x - nx, z - nz, 3.5, sotto=y - MIN); su = V.piano(x + nx, z + nz, 3.5, sopra=y - 1.2, sotto=y + 1.5)
            g = giu[0] if giu else g1(x - nx * 4.5, z - nz * 4.5)
            if not np.isfinite(g): ok.append(0); continue
            v = MIN < y - g < 16 and not ferma.covers(Point(x, z))
            m = V.piano(x, z, .01)   # in mezzo a una via: solo se il muro sta sul bordo
            if v and not su and (o := V.piano(x + nx, z + nz, 1.5, sotto=y - 1.2)) and o[1] < .8 and not (giu and abs(giu[0] - o[0]) < .5 and giu[1] < o[1]): v = False   # di sopra ci sarebbe una via che sta in basso: la quota scritta e' della testa di un muro qualunque
            if v and m and m[1] == 0:
                near = [i for i in V.T.query(Point(x, z), predicate='dwithin', distance=3.5) if V.L[i].distance(Point(x, z)) < V.w[i] - 1.3]
                if near: v = False
            ok.append((2 if su else 1) if v else 0)
        k = 0
        while k < n:
            if not ok[k]: k += 1; continue
            e = k
            while e + 1 < n and (ok[e + 1] or e + 3 < n and (ok[e + 2] or ok[e + 3])): e += 1
            if D[e] - D[k] >= 3:
                s = substring(l0, D[k], D[e]).simplify(.04); A = s.buffer(FASCIA, single_sided=True, join_style='mitre', mitre_limit=1.5).buffer(0); B = s.buffer(-FASCIA, single_sided=True, join_style='mitre', mitre_limit=1.5).buffer(0); piu, meno = [A], []
                lim = s.buffer(FASCIA, cap_style='flat'); rotto = 0; alto = sum(1 for v in ok[k:e + 1] if v == 2) > (e - k) / 2
                for G in [SV[i] for i in TS.query(lim, predicate='intersects')] + [LA[i] for i in TL.query(lim, predicate='intersects')]:
                    try: a, b = G.intersection(A).area, G.intersection(B).area
                    except shapely.errors.GEOSException: continue
                    if a + b < .02: continue
                    if b > a: meno.append(G.buffer(.15, join_style='mitre').intersection(lim))
                    else: piu.append(G.buffer(.15, join_style='mitre').intersection(lim))
                    if min(a, b) > .35 * s.length and min(a, b) > .5 * max(a, b) and G.intersection(s).length > .4 * s.length: rotto = 1
                if rotto: S['in mezzo al suolo'] += round(s.length)
                else:
                    z_ = unary_union(piu).difference(unary_union(meno)) if meno else unary_union(piu)
                    for g in getattr(z_, 'geoms', [z_]):
                        if g.geom_type != 'Polygon' or g.area < 2.5: continue
                        g = Polygon(g.exterior).buffer(-.05).buffer(.05).simplify(.03)
                        if g.geom_type != 'Polygon' or g.area < 2.5: continue
                        OUT.append(dict(l=[[round(v, 2) for v in p] for p in s.coords], y=[round(float(v), 2) for v in np.interp(np.linspace(D[k], D[e], max(2, round(D[e] - D[k]) + 1)), s0, y0)], su=int(alto), z=[round(v, 2) for p in g.exterior.coords[:-1] for v in p], t=tipo))
                    S['metri'] += round(s.length)
            else: S['corti'] += 1
            k = e + 1
    parla('muri:', dict(S), 'zone', len(OUT)); return OUT
class Tratto:
    def __init__(s, d): s.l = LineString(d['l']); s.y = d['y']; s.d = np.linspace(0, s.l.length, len(s.y)); s.z = Polygon(list(zip(d['z'][::2], d['z'][1::2]))).buffer(0); s.su = d['su']; s.t = d['t']; s.m = sum(s.y) / len(s.y); s.z = max(getattr(s.z, 'geoms', [s.z]), key=lambda g: g.area)
    def cima(s, x, z): return float(np.interp(s.l.project(Point(x, z)), s.d, s.y))
    def alto(s, x, z, V):   # quota di sopra: la via se c'e', se no la cima del muro
        c = s.cima(x, z); p = V.piano(x, z, 5. if s.su else .3, sopra=c - (1.2 if s.su else MIN), sotto=c + (1.5 if s.su else 2.5))   # una via piu' in basso e' quella ai piedi del muro
        return p[0] if p else c
    def fronte(s): o = s.l.buffer(FASCIA, cap_style='flat').boundary; return s.z.boundary.difference(o.buffer(.35))   # il lato verso il basso: non il retro, non le testate
SPIA = None   # per le prove: riceve tutto quello che nodi() ha in mano
def nodi(Z, X0, Z0, H1, H0, visto, parla=print):
    """Quote finali dei nodi: H1 terreno con le misure della carta, H0 quello di partenza. Prima le vie (profilo dell'asse, poca pendenza di traverso), poi le fasce sopra i muri (quota della cima) e i piedi."""
    q = lambda A: (lambda x, z: ndimage.map_coordinates(A, [(np.asarray(z, float) - Z0) / T.G, (np.asarray(x, float) - X0) / T.G], order=1, mode='nearest')); V = Vie(Z, visto, q(H0)); json.dump({k: [round(float(v), 2) for v in q[1]] for k, q in zip(V.k, V.q)}, open(PROFILI, 'w'), separators=(',', ':')); NZ, NX = H1.shape; H = H1.copy(); FE = [p.buffer(4) for p in T.autostrada(Z)] + [Point(a, b).buffer(r) for a, b, r, _ in T.FERMI + T.VARCHI]
    TF = STRtree(FE); fermo = lambda x, z: len(TF.query(Point(x, z), predicate='intersects')) > 0
    fascia = unary_union([l.buffer(w + 8.5) for l, w in zip(V.L, V.w)]); shapely.prepare(fascia); jj, ii = np.mgrid[:NZ, :NX]; k = shapely.contains_xy(fascia, X0 + ii * T.G, Z0 + jj * T.G) & np.isfinite(H1); via = np.zeros(H.shape); n = 0
    def limita(j, i, v, e, d):
        g = TRAV * min(d, 6) + (.0 if e < 1.3 else .1 + .8 * (e - 1.3)); return min(v + g, max(v - g, H1[j, i]))
    for j, i in zip(*np.nonzero(k)):
        x, z = X0 + i * T.G, Z0 + j * T.G; c = V.piano(x, z, 8.5)
        if c is None or fermo(x, z): continue
        H[j, i] = limita(j, i, c[0], c[1], c[2]); via[j, i] = 2 if c[1] < .01 else 1; n += 1
    M = tratti(Z, V, visto, parla); K = [Tratto(m) for m in M]; best = {}
    for m, t in enumerate(K):   # nodi di sopra e piedi: comanda il muro piu' vicino
        a, b, c, d = t.l.buffer(FASCIA + 1).union(t.z).bounds
        for j in range(max(0, int((b - Z0) / T.G)), min(NZ - 1, int((d - Z0) / T.G) + 1) + 1):
            for i in range(max(0, int((a - X0) / T.G)), min(NX - 1, int((c - X0) / T.G) + 1) + 1):
                P = Point(X0 + i * T.G, Z0 + j * T.G); e = t.l.distance(P)
                if t.z.covers(P): u = 1
                elif e < 3.6:
                    s = t.l.project(P)
                    if s < .05 or s > t.l.length - .05: continue
                    u = 0
                else: continue
                if (j, i) not in best or e < best[j, i][0]: best[j, i] = (e, u, m)
    for (j, i), (e, u, m) in best.items():
        x, z = X0 + i * T.G, Z0 + j * T.G; t = K[m]
        if fermo(x, z): continue
        if u:
            if via[j, i] < 2: y = t.alto(x, z, V); H[j, i] = y if e < 3.2 or t.su else y + (H1[j, i] - y) * min(1, (e - 3.2) / 4) if H1[j, i] > y else y
        elif via[j, i] < 2:
            c = V.piano(x, z, 5., sotto=t.cima(x, z) - MIN)
            if c: H[j, i] = c[0]
            elif not via[j, i]: H[j, i] = min(H1[j, i], t.cima(x, z) - MIN)
    P = H.copy()   # ai piedi, dove non c'e' una via, niente punte: non piu' di un metro sopra il terreno che c'e' poco piu' in la', dalla stessa parte
    for (j, i), (e, u, m) in best.items():
        if u or via[j, i] or fermo(X0 + i * T.G, Z0 + j * T.G): continue
        v = [P[a, b] for a in range(max(0, j - 3), min(NZ, j + 4)) for b in range(max(0, i - 3), min(NX, i + 4)) if max(abs(a - j), abs(b - i)) > 1 and not best.get((a, b), (0, 0))[1] and np.isfinite(P[a, b]) and P[a, b] < K[m].cima(X0 + b * T.G, Z0 + a * T.G) - MIN / 2]
        if len(v) > 4: H[j, i] = min(H[j, i], float(np.median(v)) + 1.)
    # celle di strada che nessun muro taglia: tutti e quattro i nodi stanno al piano della via, se no l'asfalto si alza sul bordo. Nelle celle tagliate vale per i nodi di sotto
    tagliate = collections.defaultdict(list)
    for m, t in enumerate(K):
        F = t.fronte()
        if F.is_empty: continue
        a, b, c, d = F.bounds; shapely.prepare(F)
        for j in range(int((b - Z0) / T.G), int((d - Z0) / T.G) + 1):
            for i in range(int((a - X0) / T.G), int((c - X0) / T.G) + 1):
                if F.intersects(shapely.box(X0 + i * T.G, Z0 + j * T.G, X0 + (i + 1) * T.G, Z0 + (j + 1) * T.G)): tagliate[j, i].append(m)
    asf = unary_union([l.buffer(w - .05, cap_style='flat') for l, w in zip(V.L, V.w)]); shapely.prepare(asf); cel = shapely.box(X0 + ii * T.G, Z0 + jj * T.G, X0 + (ii + 1) * T.G, Z0 + (jj + 1) * T.G); st = shapely.intersects(asf, cel) & (via > 0); fatti = {}
    for j, i in zip(*np.nonzero(st)):
        for a, b in ((0, 0), (0, 1), (1, 0), (1, 1)):
            u, v = j + a, i + b
            if u >= NZ or v >= NX: continue
            if (j, i) in tagliate and (B := best.get((u, v))) and B[1]: continue
            fatti[u, v] = 1
    for u, v in fatti:
        x, z = X0 + v * T.G, Z0 + u * T.G; B = best.get((u, v)); c = V.piano(x, z, 4., sotto=K[B[2]].cima(x, z) - MIN) if B and not B[1] else V.piano(x, z, 4.)   # ai piedi di un muro non vale la via che passa di sopra
        if c is None or fermo(x, z) or not np.isfinite(H1[u, v]): continue
        g = TRAV * min(c[2], 6) + max(0, c[1] - 1.3) * .2; H[u, v] = min(c[0] + g, max(c[0] - g, H[u, v]))
    # punte isolate: un nodo che nessun muro spiega e che sta sopra (o sotto) a quasi tutti i vicini di oltre mezzo metro, e prima non era cosi'
    punte = 0; su_ = {q for q, b in best.items() if b[1]}
    for _ in range(3):
        P = H.copy(); v = np.sort(np.stack([np.roll(P, 1, 0), np.roll(P, -1, 0), np.roll(P, 1, 1), np.roll(P, -1, 1)]), 0); alto, basso = v[2] + .5, v[1] - .5; v0 = np.sort(np.stack([np.roll(H0, 1, 0), np.roll(H0, -1, 0), np.roll(H0, 1, 1), np.roll(H0, -1, 1)]), 0)
        for j, i in zip(*np.nonzero(((P > alto) & ~(H0 > v0[2] + .3) | (P < basso) & ~(H0 < v0[1] - .3)) & (abs(P - H0) > .3))):
            if (j, i) in su_ or via[j, i] == 2 or any((j + a, i + b) in su_ for a, b in ((0, 1), (1, 0), (0, -1), (-1, 0))) and P[j, i] < basso[j, i] or fermo(X0 + i * T.G, Z0 + j * T.G): continue
            H[j, i] = v[2, j, i] if P[j, i] > alto[j, i] else v[1, j, i]; punte += 1
    parla('punte isolate tolte', punte)
    # (gt94) piazze, rotonde, marciapiedi, isole: fra una via e l'altra il suolo lastricato e' una superficie sola, liscia, che passa per le vie (i nodi sull'asfalto restano al profilo della via, a pochi centimetri). Si arriva 6 m oltre il bordo, se no l'ultima fila di mattonelle si piega. Un muro la interrompe
    LA0 = lastre(Z); LA = [g.buffer(6.) for g in LA0]; TL = STRtree(LA); q = shapely.points(X0 + ii.ravel() * T.G, Z0 + jj.ravel() * T.G); las = np.zeros(NZ * NX, bool); las[np.unique(TL.query(q, predicate='intersects')[0])] = 1; a, b = TL.query(q, predicate='intersects'); posa = np.zeros(NZ * NX, bool); k = shapely.distance(q[a], np.array(LA0, object)[b]) < 1.; posa[a[k]] = 1; posa = posa.reshape(NZ, NX); las = (las.reshape(NZ, NX) | (via == 2)) & np.isfinite(H) & np.isfinite(H1)
    for (j, i) in best: las[j, i] = 0
    for j, i in zip(*np.nonzero(las)):
        if fermo(X0 + i * T.G, Z0 + j * T.G): las[j, i] = 0
    ix = -np.ones((NZ, NX), int); ix[las] = np.arange(las.sum()); U = T.Muri(Z); R = []
    for dj, di in ((0, 1), (1, 0)):
        c = np.zeros_like(las); c[dj:NZ - dj, di:NX - di] = las[dj:NZ - dj, di:NX - di] & las[:NZ - 2 * dj, :NX - 2 * di] & las[2 * dj:, 2 * di:]; j, i = np.nonzero(c); A, B = np.stack([X0 + (i - di) * T.G, Z0 + (j - dj) * T.G], 1), np.stack([X0 + (i + di) * T.G, Z0 + (j + dj) * T.G], 1); k = ~U.coperti(A, B); j, i = j[k], i[k]; R.append(np.stack([ix[j - dj, i - di], ix[j, i], ix[j + dj, i + di]], 1))
    R = np.concatenate(R); nr = len(R); C = sparse.csr_matrix((np.tile([1., -2., 1.], nr), (np.repeat(np.arange(nr), 3), R.ravel())), shape=(nr, las.sum())); o = H[las]; su = via[las] == 2; W = np.where(su, 40., np.where(posa[las], 1., 8.)); K_ = C.T @ C * (PIAZZA / 2 / math.pi / T.G) ** 4
    y = spsolve((K_ + sparse.diags(W)).tocsc(), W * o); y = o + .45 * np.tanh((y - o) / .45)   # mai piu' di mezzo metro: sui versanti la forma e' quella vera
    parla('suolo lastricato lisciato: nodi', len(o), 'spostati', np.percentile(abs(y - o), [50, 90, 99]).round(2), 'massimo', abs(y - o).max().round(2)); H[las] = y
    if SPIA: SPIA(locals())
    f = np.isfinite(H) & np.isfinite(H1); parla('nodi sulle vie', n, 'accanto ai muri', len(best), '| spostati dalle vie', np.percentile(abs(H - H1)[via > 0], [50, 90, 99]).round(2)); H[~f] = H1[~f]; return H, M
def storte(Z, N=30):   # il suolo del gioco sulle vie contro il profilo dell'asse, a mezzo metro
    G = np.vectorize(lambda x, z: I.alt(x, z) if I.alt(x, z) is not None else np.nan, otypes=[float]); V = Vie(Z, G); P = []; tot = 0
    for l, w, q, n in zip(V.L, V.w, V.q, V.n):
        for s in np.arange(1, l.length - .5, 2.):
            a, b = l.interpolate(s - .5), l.interpolate(s + .5); nx, nz = -(b.y - a.y), b.x - a.x; c = l.interpolate(s); y = np.interp(s, *q); m = 0
            for t in np.arange(-w, w + .01, w / 3):
                g = I.alt(c.x + nx * t, c.y + nz * t)
                if g is None: continue
                e = abs(g - y) - TRAV * abs(t)
                if e > .15 and abs(t) > w - 1.2 and (o := V.piano(c.x + nx * t, c.y + nz * t, .01, sopra=g - .6, sotto=g + .6)) and abs(o[0] - y) > .9: continue   # e' l'asfalto dell'altra via, piu' alta o piu' bassa
                m = max(m, e)
            tot += 1; P.append((m, c.x, c.y, n))
    m = np.array([p[0] for p in P]); print('stazioni', tot, '| storte oltre 15 cm', int((m > .15).sum()), '30 cm', int((m > .3).sum()), '60 cm', int((m > .6).sum()), '1 m', int((m > 1).sum()))
    P.sort(key=lambda p: -p[0]); F = []
    for p in P:
        if len(F) < N and p[0] > .3 and all(math.hypot(p[1] - f[1], p[2] - f[2]) > 25 for f in F): F.append(p); print('  %.1f m  (%.0f;%.0f)  %s' % p)
if __name__ == '__main__': A = [float(v) for v in sys.argv[1:5]]; storte(A if len(A) == 4 else (-1700, -1900, 800, 1000), int(os.environ.get('N', 30)))
