"""Scarto comune del rilievo (gt81): quanto vanno spostate le coordinate ricalcate per stare sulle piante del gioco.

    from campo import campo;  dx, dz = campo(x, z)       metri da SOMMARE a un punto ricalcato (numeri o elenchi numpy)
    python3 tools/rilievo/campo.py [cartella]            quello che risulta, ogni 60 m dove ci sono linee E

I ricalchi sono esatti fra loro, a pochi cm su decine di metri, ma l'insieme può essere scivolato di 1-2,5 m, in modo dolce da una via all'altra. Se i muri dei
due lati di una via risultano spostati nello stesso verso ha torto il rilievo (e il campo lo toglie); se la via risulta più larga o più stretta ha torto
la pianta: le due normali sono opposte, qui si annullano e lo scarto resta a tools/piante.py. Un lato solo, senza altri muri attorno, non si può dire di chi è:
se lo dividono, e si vede dall'elenco dei lati.
Stima: di ogni facciata conta solo lo scarto lungo la normale, a pezzi di 8 m; regressione con nucleo gaussiano di 50 m tirata verso una di 150 m, questa verso
una di 400 e l'ultima verso zero, pesi robusti (chi non va d'accordo coi vicini conta poco), al massimo 3 m. Due passate di abbinamento: larga (4,5 m) sulle E grezze, poi
stretta (3 m) su quelle già corrette. Il campo si misura sulle piante di prima (chiave pt di tools/piante.py): non cambia se le piante si sono già spostate, e
tools/pianta.py e tools/piante.py ricavano lo stesso. Fra i nodi di una maglia di 6 m è lineare. Senza linee E è zero esatto.
Cartella dei ricalchi: argomento, variabile GT_RICALCHI, o tools/rilievo/suolo."""
import collections, glob, json, math, os, sys
import numpy as np
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon, box

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = os.environ.get('GT_DATA') or os.path.join(ROOT, 'data')
META = json.load(open(os.path.join(D, 'meta.json'))); X0, Z0, T = META['x0'], META['z0'], META['tile']; RIQ = {f'{i}_{j}' for i, j, *_ in META['tiles']}
ANG, PASSO, ALTO = 12, .25, 2.6              # gradi fra E e lato, metri fra i campioni, altezza minima del palazzo
LARGO, STRETTO, MAX = 4.5, 3.0, 3.0          # distanza fra E e lato nelle due passate; campo massimo
NUCLEI, TIRO, SGHEMBO, MAGLIA = (400, 150, 50), (15, 10, 6), .4, 6.   # raggi dei nuclei, metri di muro che valgono quanto il freno, scarto di chi è fuori dal coro
cartella = lambda c=None: c or os.environ.get('GT_RICALCHI') or os.path.join(ROOT, 'tools', 'rilievo', 'suolo')
gira = lambda d, u: abs((math.degrees(math.atan2(d[1], d[0]) - math.atan2(u[1], u[0])) + 90) % 180 - 90)   # angolo fra due rette


def ricalchi(cart):   # linee E in metri del mondo: [pannello, (primo, ultimo punto tagliati dal bordo del pannello), punti]
    E = []
    for f in sorted(glob.glob(os.path.join(cart, '*.json'))):
        d = json.load(open(f)); s = d.get('ppm') or 1536 / d.get('w', 36)
        for e in d.get('o', ()):
            if e[0] == 'E' and len(e[1]) > 1: W, H = d.get('w', 36) * s, d.get('h', 30) * s; E.append((os.path.basename(f)[:-5], [min(x, z, W - x, H - z) < .4 * s for x, z in (e[1][0], e[1][-1])], np.array([(d['x0'] + x / s, d['z0'] + z / s) for x, z in e[1]])))
    return E
def riquadri(E):   # il palazzo sta nel riquadro del suo centro: si guarda anche in quelli accanto
    Q = set()
    for *_, p in E:
        for i in range(math.floor((p[:, 0].min() - 60 - X0) / T), math.floor((p[:, 0].max() + 60 - X0) / T) + 1):
            for j in range(math.floor((p[:, 1].min() - 60 - Z0) / T), math.floor((p[:, 1].max() + 60 - Z0) / T) + 1): Q |= {f'{i + a}_{j + b}' for a in (-1, 0, 1) for b in (-1, 0, 1)}
    return sorted(Q & RIQ)

class Pal: pass
def palazzi(DD):   # {riquadro: dati} -> palazzi con le piante di prima
    P = []
    for k in sorted(DD):
        prima = (DD[k].get('pt') or {}).get('r') or {}
        for b in DD[k]['b']:
            if len(b['r']) < 6: continue
            p = Pal(); p.k, p.b, p.id = k, b, b['id']; p.r = np.array(prima.get(b['id'], b['r']), float).reshape(-1, 2); p.n = len(p.r); q = np.roll(p.r, -1, 0) - p.r; p.L = np.hypot(*q.T); p.u = q / np.maximum(p.L, 1e-9)[:, None]
            a = (p.r[:, 0] * np.roll(p.r[:, 1], -1) - np.roll(p.r[:, 0], -1) * p.r[:, 1]).sum() / 2; p.s = 1 if a > 0 else -1; p.A = abs(a); p.o = p.s * np.stack([p.u[:, 1], -p.u[:, 0]], 1); p.g = Polygon(p.r); P.append(p)   # o: normale verso fuori
    return P
class Muri:   # tutti i lati, coi loro indici, e le strade
    def __init__(s, DD):
        s.P = P = palazzi(DD); s.lati = [(i, q) for i, p in enumerate(P) for q in range(p.n) if p.L[q] > .05]; s.S = [LineString([P[i].r[q], P[i].r[(q + 1) % P[i].n]]) for i, q in s.lati]; s.A = STRtree(s.S); s.ALB = STRtree([p.g for p in P])
        V = [r for k in sorted(DD) for r in DD[k]['rd'] if len(r[4]) > 3]; s.strade = [LineString(list(zip(r[4][::2], r[4][1::2]))) for r in V]; s.mezza = [r[2] for r in V]; s.ST = STRtree(s.strade) if V else None
    def chiuso(s, h, t):   # un altro palazzo appoggiato a quel punto del lato: lì una facciata non si vede
        i, q = s.lati[h]; p = s.P[i]; c = Point(p.r[q] + p.u[q] * t + p.o[q] * .3); return any(j != i and s.P[j].id.split('_k')[0].split('_q')[0] != p.id.split('_k')[0].split('_q')[0] and s.P[j].g.covers(c) for j in s.ALB.query(c))

def abbina(M, E, lontano):
    """tratti diritti delle E -> lati. Torna {indice in M.lati: [(posto sul lato, scarto verso fuori, metri)]}, i tratti senza lato, gli spigoli delle facciate"""
    P, V, soli, angoli = M.P, collections.defaultdict(list), [], []
    for nome, tagli, pts in E:
        C = np.array(LineString(pts).simplify(.2).coords)
        for i, c in enumerate(C):   # capi della facciata (se non li taglia il pannello) e cambi di direzione
            if not tagli[i > 0] if i in (0, len(C) - 1) else gira(C[i] - C[i - 1], C[i + 1] - C[i]) > 25: angoli.append((nome, c))
        for a, b in zip(C[:-1], C[1:]):
            lun = math.hypot(*(b - a))
            if lun < .6: continue
            d = (b - a) / lun; tol = min(25, max(ANG, math.degrees(math.atan(.25 / lun)))); n = max(2, round(lun / PASSO)); X = a + np.outer((np.arange(n) + .5) / n * lun, d); cand = []
            for x in X:
                c = Point(x); K = []; y = np.zeros(2); vista = c
                if M.ST is not None: s = M.strade[M.ST.nearest(c)]; y = np.array(s.interpolate(s.project(c)).coords[0]) - x; vista = LineString([x, x + y]); y = y / max(.5, math.hypot(*y))
                for h in M.A.query(c.buffer(lontano)):
                    i, q = M.lati[h]; p = P[i]
                    if p.L[q] < 1 or p.b['y1'] - p.b['y0'] < ALTO or p.b.get('lf') and not p.b.get('pz') or gira(d, p.u[q]) > tol: continue
                    t, o = (x - p.r[q]) @ p.u[q], (x - p.r[q]) @ p.o[q]
                    if -.3 <= t <= p.L[q] + .3 and abs(o) <= lontano and (p.o[q] @ y > -.35 or vista.intersection(p.g).length > 1) and not M.chiuso(h, min(p.L[q], max(0, t))): K.append((int(h), float(t), float(o)))
                cand.append(K)
            mu = [min((k[2] for k in K), key=abs) for K in cand if K]; mu = float(np.median(mu)) if mu else 0
            for _ in range(3):   # fra lati paralleli vince quello che va d'accordo col resto della facciata
                sc = [min(K, key=lambda k: (abs(k[2] - mu) + .3 * abs(k[2]), k[0])) if K else None for K in cand]; v = [k[2] for k in sc if k]; mu = float(np.median(v)) if v else 0
            for k in sc:
                if k: V[k[0]].append((k[1], k[2], lun / n))
            vuoti = sum(k is None for k in sc) * lun / n
            if vuoti > max(1, .3 * lun): soli.append((nome, a, b, lun, vuoti))
    return V, soli, angoli


class Campo:
    def __init__(s): s.nodi = {}; s.liv = []
    def prove(s, M, V):   # (punto, normale, scarto che il campo deve togliere, metri di muro): pezzi di 8 m, un lato non pesa mai più di 15 m
        out = []
        for h, C in sorted(V.items()):
            i, q = M.lati[h]; p = M.P[i]; tot = sum(c[2] for c in C); n = max(1, round(p.L[q] / 8))
            if tot < 1.5: continue
            for k in range(n):
                c = [c for c in C if k <= c[0] / p.L[q] * n < k + 1 or k == 0 > c[0] or k == n - 1 and c[0] >= p.L[q]]; m = sum(e[2] for e in c)
                if m > .7: x = p.r[q] + p.u[q] * float(np.median([e[0] for e in c])); n_ = p.o[q]; out.append((*x, *n_, -float(np.median([e[1] for e in c])) + float(n_ @ s(*x)), m * min(1, 15 / tot)))
        return np.array(out).reshape(-1, 6)
    def fissa(s, D_):   # pesi robusti: prima come una mediana, poi chi resta fuori dal coro non conta quasi più
        s.nodi = {}; s.liv = []
        if not len(D_): return s
        X, N, y, w = D_[:, :2], D_[:, 2:4], D_[:, 4], D_[:, 5]; liv = []
        for R, tiro in zip(NUCLEI, TIRO):
            z = y - (N * s.valuta(X, liv)).sum(1); r = z
            for giro in range(40):
                a = np.abs(r); ro = 1 / np.maximum(a, .15) * .15 if giro < 20 else (SGHEMBO ** 2 / (SGHEMBO ** 2 + a * a)) ** 2; L = [(R, tiro, X, N, z, w * ro)]; r = z - (N * s.valuta(X, L)).sum(1)
            liv += L
        s.liv = liv; return s
    def valuta(s, Q, liv):
        o = np.zeros((len(Q), 2))
        for R, tiro, X, N, z, w in liv:
            for a in range(0, len(Q), 4000):
                q = Q[a:a + 4000]; K = np.exp(-((q[:, None] - X[None]) ** 2).sum(2) / (2 * R * R)) * w; A = np.einsum('ij,jk,jl->ikl', K, N, N) + np.eye(2) * tiro; B = np.einsum('ij,jk,j->ik', K, N, z); o[a:a + 4000] += np.linalg.solve(A, B[..., None])[..., 0]
        return o
    def __call__(s, x, z):   # lineare fra i nodi della maglia
        if not s.liv: return (np.zeros(np.shape(x)), np.zeros(np.shape(z))) if np.ndim(x) else (0., 0.)
        x_, z_ = np.atleast_1d(np.asarray(x, float)), np.atleast_1d(np.asarray(z, float)); i, j = np.floor(x_ / MAGLIA).astype(int), np.floor(z_ / MAGLIA).astype(int); u, v = x_ / MAGLIA - i, z_ / MAGLIA - j
        serve = sorted({(a, b) for a, b in {(int(a) + e, int(b) + f) for a, b in set(zip(i.tolist(), j.tolist())) for e in (0, 1) for f in (0, 1)} if (a, b) not in s.nodi})
        if serve:
            c = s.valuta(np.array(serve, float) * MAGLIA, s.liv); m = np.hypot(*c.T); c *= np.minimum(1, MAX / np.maximum(m, 1e-9))[:, None]; s.nodi.update({k: np.round(e, 4) for k, e in zip(serve, c)})
        G = lambda e, f: np.array([s.nodi[a + e, b + f] for a, b in zip(i.tolist(), j.tolist())]); u, v = u[:, None], v[:, None]
        o = (G(0, 0) * (1 - u) + G(1, 0) * u) * (1 - v) + (G(0, 1) * (1 - u) + G(1, 1) * u) * v
        return (o[:, 0].reshape(np.shape(x)), o[:, 1].reshape(np.shape(z))) if np.ndim(x) else (float(o[0, 0]), float(o[0, 1]))
    def punto(s, x, z): dx, dz = s(x, z); return (x + dx, z + dz)
    def contorno(s, x0, z0, x1, z1):   # un pannello spostato col campo: vertici ogni 2 m del mondo, così due pannelli accanto hanno lo stesso bordo
        if not s.liv: return box(x0, z0, x1, z1)
        g = lambda a, b: [a, *[v for v in np.arange(math.floor(a / 2) * 2, b, 2.).tolist() if a < v < b], b]; X, Z = g(x0, x1), g(z0, z1)
        return Polygon([s.punto(*p) for p in [(x, z0) for x in X] + [(x1, z) for z in Z[1:]] + [(x, z1) for x in X[-2::-1]] + [(x0, z) for z in Z[-2:0:-1]]])
    def fitti(s, L, passo):   # punti in più sui tratti lunghi (solo se il campo c'è)
        if not s.liv: return L
        o = [L[0]]
        for a, b in zip(L[:-1], L[1:]): n = math.ceil(math.hypot(b[0] - a[0], b[1] - a[1]) / passo) or 1; o += [[a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n] for i in range(1, n + 1)]
        return o
    def sposta(s, L):   # un elenco di punti [x, z]
        L = np.asarray(L, float).reshape(-1, 2); return L + np.stack(s(L[:, 0], L[:, 1]), 1)

def corrette(E, c): return [(n, r, c.sposta(p)) for n, r, p in E] if c.liv else E
def calcola(E, DD):   # E grezze e riquadri attorno -> campo e muri
    c, M = Campo(), Muri(DD)
    for lontano in (LARGO, STRETTO):
        c.fissa(c.prove(M, abbina(M, corrette(E, c), lontano)[0]))
    return c, M

_C = {}
def di(cart=None):   # il campo di una cartella di ricalchi, calcolato una volta sola
    k = cartella(cart)
    if k not in _C: E = ricalchi(k); _C[k] = calcola(E, {q: json.load(open(os.path.join(D, 't', q + '.json'))) for q in riquadri(E)})[0] if E else Campo()
    return _C[k]
def campo(x, z, cart=None): return di(cart)(x, z)
def elenco(E, c, passo=60):   # righe leggibili: il campo ogni 60 m dove ci sono linee
    if not c.liv: return []
    C = collections.Counter((math.floor(x / passo), math.floor(z / passo)) for *_, p in E for x, z in p); return [f'{(i + .5) * passo:7.0f} {(j + .5) * passo:7.0f}   {a:+.2f} est {b:+.2f} sud' for i, j in sorted(C, key=lambda k: k[::-1]) for a, b in [c((i + .5) * passo, (j + .5) * passo)]]

if __name__ == '__main__':
    A = sys.argv[1:]; E = ricalchi(cartella(*A[:1])); print(len(E), 'linee E'); print('\n'.join(elenco(E, di(*A[:1]))))
