#!/usr/bin/env python3
"""Arredo urbano come nelle foto del posto (gt62): si stende sui riquadri già scritti (data/t/I_J.json), dopo suoli, alberate e
facciate e prima di mappa, fondale e lontano. Modelli, urti e luci stanno in js/arredo.js.

  python3 tools/arredo.py            tutto il mondo          python3 tools/arredo.py 33_17 33_16   solo quei riquadri
  python3 tools/arredo.py --conta    controlla quello che c'è: niente in carreggiata, davanti a porte, dentro i palazzi o in mezzo al
                                     marciapiede, niente doppioni entro 3 m, pali appiccicati, catene senza paletto, transenne contro un palo

Regole per tutta la mappa (partono dai lampioni e dagli oggetti che ci sono già, uno ogni 30 m circa):
- vie fra due file di palazzi alti: lampade appese a un cavo teso da una facciata all'altra, via i pali dal marciapiede;
- vicoli e centri storici: lanterne a parete o in ghisa; corsi rifatti: lampioni a cilindro; lungomare: pali alti;
- tutti gli altri lampioni e cartelli vanno al bordo della strada, mai in mezzo al passaggio; via i pali doppi e quelli senza posto;
- strisce delle vie principali: segnale appeso al braccio sopra la strada, transenne o archetti accanto;
- niente resta in carreggiata (strade disegnate e percorse): al bordo dalla stessa parte, o via se non c'è posto;
- cestini vicino a panchine e fermate, armadietti contro i muri, parcheggio e parchimetro dove si sosta, vasi accanto ai locali.
Poi gli oggetti letti dalle foto, in tools/arredo.json, che comandano; alla fine riordina() toglie doppioni e pali appiccicati.

Nel riquadro finiscono in coda a props gli oggetti nuovi, ca i cavi [xa, za, ya, xb, zb, yb, freccia, [frazioni delle lampade]], pa
[quanti nuovi, [[posto, oggetto vecchio tolto], ...]]: con pa si torna sempre ai dati di prima, quindi il passo si può ripetere."""
import collections, glob, json, math, os, sys
import numpy as np, shapely
from PIL import Image
from scipy import ndimage
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.environ.get('GT_DATA') or os.path.join(ROOT, 'data')
META = json.load(open(os.path.join(D, 'meta.json'))); X0, Z0, T, TPX = META['x0'], META['z0'], META['tile'], META['tpx']
CFG = json.load(open(os.path.join(ROOT, 'tools', 'arredo.json')))
# primo tipo nuovo 60, stesso ordine di js/arredo.js
TIPI = ['cilindro', 'cilindro2', 'alto', 'ghisa', 'ghisa2', 'parete', 'appeso', 'palo', 'cestone', 'fioriera', 'vaso', 'pietra', 'catena', 'paletto', 'archetto', 'arco', 'transenna', 'pannello', 'armadietto', 'pilomat',
        'savona', 'celle', 'genova', 'stazione', 'centro', 'spiagge', 'bandiera', 'pennone', 'panca', 'basso', 'cassetta']
K = {k: 60 + i for i, k in enumerate(TIPI)}
K.update(lampione=0, panchina=1, cestino=2, strisce=5, parcheggio=7, fermata=11, semaforo=12, rastrelliera=16, divieto=6, divieto_sosta=9, precedenza=4, parchimetro=21, cassonetti=27, tricolore=29, palina=59)
LUCE = {0, 30, K['cilindro'], K['cilindro2'], K['alto'], K['ghisa'], K['ghisa2'], K['parete'], K['basso']}
CARTELLI = {3, 4, 5, 6, 7, 8, 9, 10, 21, 46, 49, 50, 45, *range(32, 43)}   # stanno al bordo della strada
REGGE, DAPPESO = {0, K['cilindro'], K['cilindro2'], K['alto'], K['palo'], 30}, {3, 4, 5, 6, 7, 8, 9, *range(32, 43)}   # pali che reggono, cartelli che ci si montano
RAG = {K['fioriera']: .8, K['transenna']: .9, K['pannello']: .6, 11: 1.2, 27: 1.7, K['panca']: .8, 1: .75, 16: .7, K['armadietto']: .4, K['cestone']: .33, K['vaso']: .33, K['archetto']: .4, K['arco']: .4, K['cassetta']: .42}
PALI = {*LUCE, *CARTELLI, 11, 12, 29, 43, 59, K['palo'], K['appeso'], K['bandiera'], K['pennone'], *range(K['savona'], K['spiagge'] + 1)} - {K['parete'], 10}   # stanno in piedi su un palo: mai due appiccicati
FRECCE = set(range(K['savona'], K['spiagge'] + 1)); LUNGHI = {K['transenna']: 1.02, K['archetto']: .4, K['arco']: .4, K['pannello']: .68}
FILE = {K[k] for k in ('catena', 'paletto', 'archetto', 'arco', 'transenna', 'pietra', 'pilomat', 'panca', 'panchina', 'cassetta', 'fioriera', 'vaso')} | {10, 31}   # vanno in fila: vicini fra loro va bene
R = lambda v, n=2: round(float(v), n)
tq = lambda x, z: (int((x - X0) // T), int((z - Z0) // T))


class Riq:
    def __init__(r, f):
        r.f = f; r.d = d = json.load(open(f)); r.k = (d['i'], d['j']); r.h = None; r.m = None
        P = d['props']; n, via = d.get('pa') or [0, []]; P = P[:len(P) - n] if n else P[:]
        for i, o in via: P.insert(i, o)
        # suoli.py scosta certi arredi dalla sosta (su.pr, applicato al disegno): qui si ragiona su dove stanno davvero, nel file resta il posto di prima
        pr = (d.get('su') or {}).get('pr') or []; dove = lambda o: next(([q[2], q[3], *o[2:]] for q in pr if abs(o[0] - q[0]) < .06 and abs(o[1] - q[1]) < .06), o) if pr else o
        r.grezzi, r.orig, r.tolti, r.new, r.ca = P, [dove(o) for o in P], set(), [], []

    def suolo(r, x, z):
        if r.h is None: r.h = np.array(r.d['h'], float).reshape(81, 81) / 20
        u, v = min(79.999, max(0, (x - r.d['ox']) / 2.5)), min(79.999, max(0, (z - r.d['oz']) / 2.5)); i, j = int(u), int(v); u -= i; v -= j; h = r.h
        return float((h[j, i] * (1 - u) + h[j, i + 1] * u) * (1 - v) + (h[j + 1, i] * (1 - u) + h[j + 1, i + 1] * u) * v)


RQ = {}
for f in sorted(glob.glob(os.path.join(D, 't', '*.json'))): r = Riq(f); RQ[r.k] = r
print('riquadri', len(RQ))


# ---------------------------------------------------------------- superfici: distanza dal bordo dell'asfalto (negativa sull'asfalto)
_im = {}
def png(k):
    if k not in _im:
        f = os.path.join(D, 't', f'{k[0]}_{k[1]}.png'); _im[k] = np.asarray(Image.open(f).convert('RGB'))[..., :2] if k in RQ and os.path.exists(f) else np.zeros((TPX, TPX, 2), np.uint8)
        if len(_im) > 160: _im.pop(next(iter(_im)))
    return _im[k]
B_ = 40   # contorno di 40 pixel (15 m) preso dai vicini
def maschera(r):
    i, j = r.k; A = np.zeros((TPX + 2 * B_, TPX + 2 * B_, 2), np.uint8)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            M = png((i + a, j + b)); y0, x0 = B_ + b * TPX, B_ + a * TPX; Y0, X0_, Y1, X1 = max(0, y0), max(0, x0), min(A.shape[0], y0 + TPX), min(A.shape[1], x0 + TPX)
            A[Y0:Y1, X0_:X1] = M[Y0 - y0:Y1 - y0, X0_ - x0:X1 - x0]
    R_ = A[..., 0].astype(np.float32); asf = R_ > 127; px = T / TPX
    fu = ndimage.distance_transform_edt(~asf) * px; de = ndimage.distance_transform_edt(asf) * px
    f = np.where(asf, -de, fu); m = (R_ > 6) & (R_ < 249) & (np.abs(f) < 1.6); f[m] = (.5 - R_[m] / 255) * 2.4; r.m = f.astype(np.float32); r.g = A[..., 1]
def _px(x, z):
    r = RQ.get(tq(x, z))
    if r is None: return None
    if r.m is None:
        maschera(r); _px.vivi.append(r)
        if len(_px.vivi) > 200: q = _px.vivi.pop(0); q.m = q.g = None
    return r, (x - r.d['ox']) / T * TPX + B_ - .5, (z - r.d['oz']) / T * TPX + B_ - .5
_px.vivi = []
def bordo(x, z):   # metri dal bordo dell'asfalto: più = fuori
    q = _px(x, z)
    if q is None: return 9.0
    r, u, v = q; i, j = int(u), int(v); u -= i; v -= j; m = r.m
    return float((m[j, i] * (1 - u) + m[j, i + 1] * u) * (1 - v) + (m[j + 1, i] * (1 - u) + m[j + 1, i + 1] * u) * v)
def pavim(x, z): q = _px(x, z); return q is not None and q[0].g[int(q[2] + .5), int(q[1] + .5)] > 110
def suolo(x, z): r = RQ.get(tq(x, z)); return r.suolo(x, z) if r else 0.0


# ---------------------------------------------------------------- vie, palazzi, porte, auto, alberi, muretti
VIE, LV, PAL, PB, AUTO, ALB, MURI, ZEB, PONTI, IMP = [], [], [], [], [], [], [], [], [], []
for r in RQ.values():
    d = r.d; ox, oz = d['ox'], d['oz']
    for e in d['rd']:
        if len(e[4]) > 3: VIE.append(e); LV.append(LineString(list(zip(e[4][::2], e[4][1::2]))))
    for b in d['b']:
        if len(b['r']) < 6: continue
        p = Polygon(list(zip(b['r'][::2], b['r'][1::2])))
        if p.area > 2: PAL.append(p); PB.append(b)
    AUTO += [(c[0], c[1], c[2]) for c in d['cars'] + ((d.get('su') or {}).get('cars') or [])]; ALB += [(t[0], t[1]) for t in d['trees']]; ZEB += [tuple(z) for z in d['zeb'] if tq(z[0], z[1]) == r.k]
    for w in d['wl']:
        if w[0] in (9, 10): continue
        if len(w[2]) > 3 and len(w[2]) % 2 == 0 and (w[0] < 9 or w[0] > 13): MURI.append(LineString(list(zip(w[2][::2], w[2][1::2]))))
    for br in d['br']:
        p = br['p']
        if br.get('hw') == 'rail' or len(p) < 6: continue
        l = LineString([(p[q], p[q + 2]) for q in range(0, len(p), 3)]); PONTI.append(l.buffer(br['w'] / 2 + .5)); IMP.append((l, ([l.project(Point(p[q], p[q + 2])) for q in range(0, len(p), 3)], p[1::3]), br['w'] / 2))
SV, SP, SM, SPO = STRtree(LV), STRtree(PAL), STRtree(MURI), STRtree(PONTI)
class Griglia:   # punti vicini
    def __init__(g, L=(), c=6.0):
        g.c = c; g.q = collections.defaultdict(list)
        for p in L: g.add(p)
    def add(g, p): g.q[int(p[0] // g.c), int(p[1] // g.c)].append(p)
    def togli(g, p): g.q[int(p[0] // g.c), int(p[1] // g.c)].remove(p)
    def vicini(g, x, z, rr):
        for i in range(int((x - rr) // g.c), int((x + rr) // g.c) + 1):
            for j in range(int((z - rr) // g.c), int((z + rr) // g.c) + 1):
                for p in g.q.get((i, j), ()):
                    if math.hypot(p[0] - x, p[1] - z) < rr: yield p
J = lambda n: json.load(open(os.path.join(D, n))) if os.path.exists(os.path.join(D, n)) else []
PORTE = [(q['x'], q['z'], q['a'], 1.05, 4.0, q.get('c')) for q in J('negozi.json')] + [(q['x'], q['z'], q['a'], 1.05, 4.0, 'armi') for q in J('armerie.json')] + [(q['x'], q['z'], q['a'], 1.1, 3.0, 'casa') for q in J('case.json')]
PORTE += [(g[0], g[1], g[4], 2.7, 12.5, 'officina') for g in J('garages.json') if len(g) > 4]
def al_muro(q):
    """i posti delle porte stanno un metro e mezzo davanti al muro e guardano dentro: qui servono il punto sul muro e il verso fuori"""
    P = Point(q[0], q[1]); s, c = math.sin(q[2]), math.cos(q[2]); best = None
    for v in (1, -1):
        l = LineString([(q[0] - s * v * .3, q[1] - c * v * .3), (q[0] + s * v * 4, q[1] + c * v * 4)])
        for i in SP.query(l, predicate='intersects'):
            d = PAL[int(i)].intersection(l).distance(P)
            if best is None or d < best[0] - .2: best = (d, v)
    if best is None: C['porte senza muro'] += 1; return q
    d, v = best; return (q[0] + s * v * d, q[1] + c * v * d, q[2] + (math.pi if v > 0 else 0), *q[3:])
C = collections.Counter(); PORTE = [al_muro(q) for q in PORTE]
GA, GAL, GP, GZ = Griglia(AUTO), Griglia(ALB), Griglia(PORTE, 12.0), Griglia(ZEB, 12.0); GO = Griglia()   # GO: arredo (vecchio rimasto e nuovo) [x, z, tipo]
hr = lambda x, z, s=0: ((math.sin(x * 12.9898 + z * 78.233 + s * 37.719) * 43758.5453) % 1 + 1) % 1
print('vie', len(VIE), 'palazzi', len(PAL), 'porte', len(PORTE), 'auto', len(AUTO))


def via(x, z, rr=22, lo=3, hi=9, nomi=None):
    """la via più vicina: distanza, dati, punto sull'asse, verso"""
    P = Point(x, z); best = None
    for i in SV.query(P, predicate='dwithin', distance=rr):
        e = VIE[int(i)]
        if not lo <= e[1] <= hi or (nomi and e[0] not in nomi): continue
        g = LV[int(i)]; q = g.distance(P) - e[2]
        if best is None or q < best[0]: best = (q, e, g)
    if best is None: return None
    _, e, g = best; s = g.project(P); a, b, o = g.interpolate(max(0, s - .7)), g.interpolate(min(g.length, s + .7)), g.interpolate(s); l = math.hypot(b.x - a.x, b.y - a.y) or 1
    return g.distance(P), e, o.x, o.y, (b.x - a.x) / l, (b.y - a.y) / l


def facciata(x, z, nx, nz, quota, L=24.0):
    """primo palazzo in quella direzione che a quella quota c'è: (distanza, palazzo)"""
    ln = LineString([(x, z), (x + nx * L, z + nz * L)]); P = Point(x, z); best = None
    for i in SP.query(ln, predicate='intersects'):
        b = PB[int(i)]
        if not b['y0'] - 1 < quota < b['y1'] - .3: continue
        q = PAL[int(i)].intersection(ln).distance(P)
        if best is None or q < best[0]: best = (q, b, PAL[int(i)])
    return best


def cordolo(x, z, nx, nz, L=13.0):
    """dal centro della via verso (nx, nz): distanza a cui finisce l'asfalto, o None"""
    if bordo(x, z) > .3: return None
    s = 0.0
    while s < L:
        m = bordo(x + nx * s, z + nz * s)
        if m >= 0: return s
        s += max(.15, -m * .7)
    return None


def libero(x, z, k, rag=None, muro=.55, dist=None, strada=.3, porte=True, zeb=True, auto=True, bordo_max=None):
    """il posto va bene per un oggetto di tipo k: fuori dall'asfalto, dai palazzi, dalle porte, dalle strisce, dalle auto e dagli altri oggetti"""
    rag = RAG.get(k, .15) if rag is None else rag
    r = RQ.get(tq(x, z))
    if r is None: return False
    m = bordo(x, z)
    if m < rag * .7 + strada - .1 or (bordo_max is not None and m > bordo_max): return False
    P = Point(x, z)
    if len(SP.query(P, predicate='dwithin', distance=rag * .7 + muro)): return False
    if len(SM.query(P, predicate='dwithin', distance=.3 + rag * .5)): return False
    if len(SPO.query(P, predicate='intersects')): return False
    v = via(x, z, 14, 2, 10)
    if v and v[0] < v[1][2] + rag * .7 + .15: return False   # mai nella carreggiata di una via, anche dove la mappa delle superfici non basta
    if porte:
        for q in GP.vicini(x, z, 13.5):
            s, c = math.sin(q[2]), math.cos(q[2]); dx, dz = x - q[0], z - q[1]
            if -.6 < dx * s + dz * c < q[4] and abs(dx * c - dz * s) < q[3] + rag: return False
    if auto:
        for q in GA.vicini(x, z, 3.4):
            s, c = math.sin(q[2]), math.cos(q[2]); dx, dz = x - q[0], z - q[1]
            if abs(dx * s + dz * c) < 2.25 + rag and abs(dx * c - dz * s) < 1.02 + rag: return False
    for q in GAL.vicini(x, z, .55 + rag): return False
    if zeb:
        for q in GZ.vicini(x, z, 9):
            s, c = math.sin(q[2]), math.cos(q[2]); dx, dz = x - q[0], z - q[1]
            if abs(dx * s + dz * c) < 1.75 + rag and abs(dx * c - dz * s) < q[3] / 2 + 2.2: return False
    for q in GO.vicini(x, z, 3.2):
        if q[2] in FRECCE and k in FRECCE: continue
        d_ = dist if dist is not None else RAG.get(q[2], .15) + rag + .25
        if k in PALI and q[2] in PALI: d_ = max(d_, .95)
        elif k != q[2] and (k == K['transenna'] or q[2] == K['transenna']): d_ = max(d_, 1.35)
        if math.hypot(q[0] - x, q[1] - z) < d_: return False
    return True


def metti(x, z, a, k):
    r = RQ.get(tq(x, z))
    if r is None: return False
    r.new.append([R(x), R(z), R(math.atan2(math.sin(a), math.cos(a))), k]); GO.add((x, z, k)); C[k] += 1; return True


def al_bordo(x, z, tx, tz, nx, nz, k, off=.45, passi=(0, 1, -1, 2, -2, 3, -3, 4.5, -4.5, 6, -6), **kw):
    """punto al bordo della strada dalla parte (nx, nz), partendo dall'asse (x, z) e scorrendo lungo la via"""
    for s in passi:
        px, pz = x + tx * s, z + tz * s; c = cordolo(px, pz, nx, nz)
        if c is None: continue
        qx, qz = px + nx * (c + off), pz + nz * (c + off)
        if libero(qx, qz, k, **kw): return qx, qz, s
    return None


# ---------------------------------------------------------------- le regole
CAVI = Griglia(c=20.0)
def tendi(x, z, tx, tz, nome):
    """cavo da facciata a facciata sopra (x, z): vero se ci sta"""
    lati = []; g = suolo(x, z); alto = g + 8.2; pali = nome in CFG['cavi_su_pali']
    for sg in (1, -1):
        nx, nz = -tz * sg, tx * sg; f = facciata(x, z, nx, nz, g + 7.0, 17.0)
        if f is None or f[1]['y1'] - g < 7.4:
            if not pali: return False
            c = cordolo(x, z, nx, nz, 10)
            if c is None: return False
            q = al_bordo(x, z, tx, tz, nx, nz, K['palo'], .6, (0, 1.5, -1.5, 3, -3), muro=.5)
            if q is None: return False
            lati.append((q[0], q[1], suolo(q[0], q[1]) + 7.72, 'palo', math.atan2(-nx, -nz)))
        else: lati.append((x + nx * (f[0] + .02), z + nz * (f[0] + .02), min(alto, f[1]['y1'] - .7), 'muro', 0))
    if all(l[3] == 'palo' for l in lati): return False
    a, b = lati; L = math.hypot(a[0] - b[0], a[1] - b[1])
    if not 7.5 < L < (34 if pali else 26): return False
    da = math.hypot(a[0] - x, a[1] - z) / L; fr = [max(.15, da - 2.6 / L), min(.85, da + 2.6 / L)] if nome in CFG['due_lampade'] else [da]
    for l in lati:
        if l[3] == 'palo': metti(l[0], l[1], l[4], K['palo'])
    r = RQ[tq((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)]; r.ca.append([R(a[0]), R(a[1]), R(a[2]), R(b[0]), R(b[1]), R(b[2]), R(.25 + L * .022), [R(v, 3) for v in fr]]); CAVI.add((x, z)); C['cavi'] += 1; return True


def mare(x, z):
    return any(suolo(x + math.sin(a) * s, z + math.cos(a) * s) < -.4 for a in (k * math.pi / 6 for k in range(12)) for s in (45, 75) if tq(x + math.sin(a) * s, z + math.cos(a) * s) in RQ)


def lampione(r, i):
    """decide cosa diventa un lampione a braccio del mondo di base"""
    o = r.orig[i]; x, z = o[0], o[1]; v = via(x, z, 16)
    if v is None: return 'fermo'
    d, e, px, pz, tx, tz = v; nome, rk = e[0], e[1]; sg = 1 if (x - px) * -tz + (z - pz) * tx >= 0 else -1; nx, nz = -tz * sg, tx * sg
    if nome in CFG['intatte']: return 'fermo'
    ponte = len(SPO.query(Point(px, pz), predicate='intersects')) > 0
    g = suolo(px, pz); fa, fb = facciata(px, pz, nx, nz, g + 3.6, 15), facciata(px, pz, -nx, -nz, g + 3.6, 15); W = fa[0] + fb[0] if fa and fb else 99
    vic = [f for f in (fa, fb) if f]; storico = vic and min(vic, key=lambda f: f[0])[1]['k'] in ('storico', 'chiesa'); tutti = len(vic) == 2 and all(f[1]['k'] in ('storico', 'chiesa', 'palazzo') for f in vic)
    if storico and not ponte and W < (11.5 if rk <= 5 and tutti else 9.5):   # vicoli: lanterna a parete
        for s in (0, 1.2, -1.2, 2.4, -2.4, 3.6, -3.6):
            for n in ((nx, nz), (-nx, -nz)):
                f = facciata(px + tx * s, pz + tz * s, n[0], n[1], g + 3.6, 8)
                if f is None or any(math.hypot(q[0] - (px + tx * s + n[0] * f[0]), q[1] - (pz + tz * s + n[1] * f[0])) < q[3] + .5 for q in GP.vicini(px, pz, 14)): continue
                r.tolti.add(i); qx, qz = px + tx * s + n[0] * (f[0] - .03), pz + tz * s + n[1] * (f[0] - .03)
                if any(q[2] == K['parete'] for q in GO.vicini(qx, qz, 12)): return 'via (lanterna vicina)'
                bx, bz = muro(f[2], qx, qz); metti(qx, qz, math.atan2(bx, bz) if bx * -n[0] + bz * -n[1] > .5 else math.atan2(-n[0], -n[1]), K['parete']); return 'parete'
    if not ponte and nome not in CFG['cilindro'] and rk >= 4 and W >= 8:   # lampade appese
        if any(True for _ in CAVI.vicini(px, pz, 21)): r.tolti.add(i); return 'via (cavo vicino)'
        for s in (0, 2.5, -2.5, 5, -5):
            if (W < 26 or nome in CFG['cavi_su_pali']) and tendi(px + tx * s, pz + tz * s, tx, tz, nome): r.tolti.add(i); return 'cavo'
    k = K['cilindro'] if nome in CFG['cilindro'] else K['alto'] if rk >= 6 and (nome in CFG['lungomare'] or 'ungomare' in nome) and mare(px, pz) else K['ghisa'] if nome in CFG['ghisa'] or (storico and (rk <= 4 and W < 16 or rk <= 5 and tutti and W < 26)) else 0
    if ponte: return 'fermo'
    for a, b, lato in ((nx, nz, 1), (-nx, -nz, 0)):
        q = al_bordo(px, pz, tx, tz, a, b, k, .5, muro=.95) or al_bordo(px, pz, tx, tz, a, b, k, .32, muro=.5)
        if q is None: continue
        if k == 0 and math.hypot(q[0] - x, q[1] - z) < .35: return 'fermo'   # era già al suo posto
        r.tolti.add(i)
        if any(p[2] in LUCE for p in GO.vicini(q[0], q[1], 13)): return 'via (doppione)'
        metti(q[0], q[1], math.atan2(-a, -b), k); return 'bordo'
    m = bordo(x, z); f = SP.query(Point(x, z), predicate='dwithin', distance=.3)
    if m < .15 or len(f): r.tolti.add(i); return 'via (senza posto)'
    return 'fermo'


def muro(p, x, z):
    """normale verso fuori del lato di p più vicino a (x, z)"""
    c = list(p.exterior.coords); best = (1e9, 0, 1); s = 1 if p.exterior.is_ccw else -1
    for a, b in zip(c, c[1:]):
        dx, dz = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dz)
        if l < .05: continue
        t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l / l)); q = math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)
        if q < best[0]: best = (q, s * dz / l, -s * dx / l)
    return best[1], best[2]


def fila(x, z, tx, tz, nx, nz, k, n, passo, off, coda=None, **kw):
    """n pezzi in fila lungo il bordo a partire da (x, z) sull'asse, girati come il cordolo; conta quelli messi"""
    P = []
    for i in range(n + (1 if coda else 0)):
        px, pz = x + tx * passo * i, z + tz * passo * i; c = cordolo(px, pz, nx, nz)
        if c is None or (P and abs(c - P[-1][2]) > .3): break
        P.append((px + nx * (c + off), pz + nz * (c + off), c))
    return stendi(P, k, n + (1 if coda else 0), coda, (nx, nz), **kw)   # la catena finisce sempre in un paletto


def stendi(P, k, n, coda=None, faccia=None, **kw):
    """mette i pezzi sui punti di P, ognuno girato verso il prossimo; dove non c'è posto la fila si interrompe e riprende"""
    m = 0; aperta = False
    for i in range(min(n, len(P))):
        a = P[i]; b = P[i + 1] if i + 1 < len(P) else None; q = b or a; p0 = a if b else P[i - 1] if i else None
        if p0 is None: break
        ang = math.atan2(-(q[1] - p0[1]), q[0] - p0[0]); x, z = a[0], a[1]
        if k == K['transenna']:   # il pannello è lungo due metri, centrato
            x += math.cos(ang) * 1.02; z -= math.sin(ang) * 1.02
            if faccia and -faccia[0] * math.sin(ang) - faccia[1] * math.cos(ang) < 0: ang += math.pi
        ok = lambda x, z: libero(x, z, k, .12, dist=.55, **kw)
        if not ok(x, z): aperta = False; continue
        dopo = b and ok(b[0], b[1])
        kk = coda if coda and not (dopo and i + 1 <= n) else k
        if kk == coda and coda and not aperta: continue   # un paletto da solo no
        metti(x, z, ang, kk); m += 1; aperta = kk == k
    return m


def vicoli(solo):
    """vie pedonali e strette dei centri storici senza luce: una lanterna a parete ogni 24 m, ora da una parte ora dall'altra"""
    for e, g in zip(VIE, LV):
        if e[1] > 5 or e[1] < 3 or g.length < 14: continue
        s, lato = 8.0, 1
        while s < g.length - 4:
            o, q = g.interpolate(s), g.interpolate(min(g.length, s + .8)); l = math.hypot(q.x - o.x, q.y - o.y) or 1; tx, tz = (q.x - o.x) / l, (q.y - o.y) / l; x, z = o.x, o.y; s += 6
            if (solo and tq(x, z) not in solo) or tq(x, z) not in RQ or any(True for _ in CAVI.vicini(x, z, 22)) or any(p[2] in LUCE for p in GO.vicini(x, z, 22)): continue
            y = suolo(x, z); nx, nz = -tz * lato, tx * lato; f, h = facciata(x, z, nx, nz, y + 3.6, 7), facciata(x, z, -nx, -nz, y + 3.6, 7)
            if not f or not h or f[0] < .9 or f[0] + h[0] > 9.5 or f[1]['k'] not in ('storico', 'chiesa', 'palazzo') or f[1]['y1'] - y < 4.6: continue
            if len(SPO.query(Point(x, z), predicate='intersects')): continue
            qx, qz = x + nx * (f[0] - .03), z + nz * (f[0] - .03)
            if any(math.hypot(p[0] - qx, p[1] - qz) < p[3] + .5 for p in GP.vicini(qx, qz, 5)): continue
            bx, bz = muro(f[2], qx, qz)
            if -(bx * nx + bz * nz) < .8: continue
            metti(qx, qz, math.atan2(bx, bz), K['parete']); s += 16; lato = -lato


def strisce(q):
    """vie principali: segnale appeso al braccio prima delle strisce, venendo da una parte e dall'altra; transenne o archetti di fianco"""
    x, z, a, w = q; v = via(x, z, 6, 6, 9)
    if v is None: return
    d, e, px, pz, tx, tz = v; rk = e[1]
    if abs(math.sin(a) * tx + math.cos(a) * tz) < .8 or d > e[2] or e[0] in CFG['intatte']: return
    if rk >= 7 and not any(p[2] == K['appeso'] for p in GO.vicini(px, pz, 24)) and not any(True for _ in [1 for p in SIGN.vicini(px, pz, 16)]):
        sg = 1 if hr(px, pz) < .5 or e[3] else -1   # il lato; nei sensi unici la destra di chi arriva
        for s_, t_ in ((sg, 1), (-sg, 1), (sg, -1), (-sg, -1)):
            ux, uz = tx * s_, tz * s_; nx, nz = -uz * t_, ux * t_
            f = al_bordo(px - ux * 2.4, pz - uz * 2.4, -ux, -uz, nx, nz, K['appeso'], .4, (0, .5, 1, 1.6, 2.2), muro=.55)
            if f is None: continue
            metti(f[0], f[1], math.atan2(-nx, -nz), K['appeso'])
            for p in list(GO.vicini(f[0], f[1], 3.6)):   # il cartello a palo dallo stesso lato non serve più
                if p[2] == 5 and len(p) > 3 and p[4] not in p[3].tolti: p[3].tolti.add(p[4]); GO.togli(p)
            break
    if rk < 7: return
    for sx in (1, -1):
        for sy in (1, -1):
            h = hr(x, z, sx * 2 + sy); nx, nz = -tz * sx, tx * sx; ux, uz = tx * sy, tz * sy; f = facciata(px + ux * 4, pz + uz * 4, nx, nz, suolo(px, pz) + 1, 14); c = cordolo(px + ux * 4, pz + uz * 4, nx, nz)
            if c is None or (f and f[0] - c < 1.9): continue
            if h < .17 and any(p[2] in (K['transenna'], K['pannello']) for p in GO.vicini(px, pz, 75)): h += .17   # i pannelli ripetuti a ogni incrocio stancano
            if h < .17: fila(px + ux * 3.4, pz + uz * 3.4, ux, uz, nx, nz, K['transenna'], 2, 2.1, .38, muro=1.2, strada=.1)
            elif h < .34: fila(px + ux * 2.9, pz + uz * 2.9, ux, uz, nx, nz, K['archetto'], 3, 1.25, .34, muro=1.2, strada=.1)
            elif h < .44: fila(px + ux * 2.4, pz + uz * 2.4, ux, uz, nx, nz, K['catena'], 4, 1.5, .34, K['paletto'], muro=1.2, strada=.1)


def cartello(r, i):
    """cartelli e colonnine in mezzo al marciapiede o sull'asfalto: al bordo della via più vicina"""
    o = r.orig[i]; x, z, a, k = o; m = bordo(x, z)
    if .2 <= m <= .95: return
    v = via(x, z, 9)
    if v is None or v[1][0] in CFG['intatte'] or len(SPO.query(Point(x, z), predicate='dwithin', distance=2)): return
    d, e, px, pz, tx, tz = v
    if d > e[2] + 3.2: return
    sg = 1 if (x - px) * -tz + (z - pz) * tx >= 0 else -1; q = al_bordo(px, pz, tx, tz, -tz * sg, tx * sg, k, .42, (0, .4, -.4, .8, -.8, 1.2, -1.2), muro=.3, zeb=False, dist=.35)
    if q and math.hypot(q[0] - x, q[1] - z) > .35: r.tolti.add(i); metti(q[0], q[1], a, k); C['cartelli al bordo'] += 1


def vicino_a(x, z, a, k, lati, **kw):   # accanto a un oggetto: spostamenti lungo il suo lato
    for s in lati:
        qx, qz = x + math.cos(a) * s, z - math.sin(a) * s
        if libero(qx, qz, k, **kw): metti(qx, qz, a, k); return True
    return False


SIGN = Griglia(c=16.0)   # semafori della rete (li disegna js/traffic.js)
def semafori():
    N = J('net.json')
    if not N: return
    for n in N['nodes']:
        if n[3] & 1: SIGN.add((n[0], n[1]))
    for e in N['edges']:
        ctl = e[10] if len(e) > 10 and e[10] else []   # terne [posizione, 1 = semaforo, verso]
        for i in range(0, len(ctl) - 2, 3):
            if ctl[i + 1] == 1: p = LineString([(e[9][q], e[9][q + 1]) for q in range(0, len(e[9]), 3)]).interpolate(ctl[i]); SIGN.add((p.x, p.y))



def tutto(solo):
    semafori(); esiti = collections.Counter(); Q = [r for k, r in sorted(RQ.items()) if not solo or k in solo]
    for r in Q:
        for i, o in enumerate(r.orig):
            if o[3] != 0: GO.add((o[0], o[1], o[3], r, i))
    # 1) gli oggetti delle foto, che comandano; dove dicono via, si sgombra
    for q in CFG['via']:
        for r in Q:
            for i, o in enumerate(r.orig):
                if math.hypot(o[0] - q[0], o[1] - q[1]) < q[2] and (len(q) < 4 or o[3] in q[3]) and i not in r.tolti: r.tolti.add(i); C['tolti a mano'] += 1; [GO.togli(p) for p in list(GO.vicini(o[0], o[1], .01)) if len(p) > 3 and p[4] == i]
    for q in CFG['oggetti']:   # le righe di solo testo sono titoli
        if not isinstance(q, str): oggetto(q, solo)
    FOTO.update((R(o[0]), R(o[1]), o[3]) for r in Q for o in r.new)
    # 2) lampioni
    for r in Q:
        for i, o in enumerate(r.orig):
            if o[3] == 0 and i not in r.tolti:
                e = lampione(r, i); esiti[e] += 1
                if e == 'fermo': GO.add((o[0], o[1], 0, r, i))
    print('lampioni', dict(esiti))
    vicoli(solo); print('lanterne nei vicoli', C[K['parete']])
    # 3) strisce, semafori fissi (doppi di quelli accesi), cartelli
    for q in ZEB:
        if not solo or tq(q[0], q[1]) in solo: strisce(q)
    for r in Q:
        for i, o in enumerate(r.orig):
            if i in r.tolti: continue
            if o[3] == 12 and any(True for _ in SIGN.vicini(o[0], o[1], 28)): r.tolti.add(i); C['semafori doppi'] += 1
            elif o[3] in CARTELLI: cartello(r, i)
    # 4) quello che sta vicino ad altro
    for r in Q:
        for i, o in enumerate(r.orig):
            if i in r.tolti: continue
            x, z, a, k = o
            if k == 1 and not any(p[2] in (2, K['cestone']) for p in GO.vicini(x, z, 9)): vicino_a(x, z, a, 2, (1.3, -1.3, 1.6, -1.6), strada=.2)
            if k in (11, 59) and not any(p[2] in (2, K['cestone']) for p in GO.vicini(x, z, 9)): v = via(x, z, 12); vicino_a(x, z, a, K['cestone'] if v and v[1][1] >= 7 else 2, (-2.3, 2.7, -2.8) if k == 11 else (-1.1, 1.3, -1.6), strada=.2)
            if k == 11 and via(x, z, 12, 7) and not any(p[2] == K['pannello'] for p in GO.vicini(x, z, 130)): vicino_a(x, z, a, K['pannello'], (-4.2, 4.4, -5), muro=1.3)
    sosta(Q); muri(Q); locali(solo); sgombera(Q); riordina(Q); sgombera(Q)
    for r in Q:
        d = r.d; keep = [o for i, o in enumerate(r.grezzi) if i not in r.tolti]; d['props'] = keep + r.new; d.pop('ca', None); d.pop('pa', None)
        if r.new or r.tolti: d['pa'] = [len(r.new), [[i, r.grezzi[i]] for i in sorted(r.tolti)]]
        if r.ca: d['ca'] = r.ca
        s = json.dumps(d, separators=(',', ':'))
        if s != open(r.f).read(): open(r.f, 'w').write(s); C['riquadri scritti'] += 1


FOTO = set()   # messi dal json: non si toccano
def guai(L, mezzo=True):
    """difetti fra gli oggetti L = [(x, z, a, tipo, riquadro, indice o -1), ...]: (che cosa, quale è di troppo, l'altro)"""
    G = Griglia(L, 4.0); grado = lambda o: ((R(o[0]), R(o[1]), o[3]) in FOTO, o[3] in LUCE or o[3] in (K['palo'], K['appeso'], 11), o[5] < 0); fam = lambda k: next((i for i, f in enumerate(FAM) if k in f), 100 + k); out = []; visti = set()
    for o in L:
        x, z, a, k = o[:4]
        if k == K['catena']:
            ex, ez = x + math.cos(a) * 1.5, z - math.sin(a) * 1.5
            if not any(q[3] in (K['catena'], K['paletto']) for q in G.vicini(ex, ez, .45)): out.append(('catena senza paletto', o, None))
        if k in LUNGHI and k != K['pannello']:
            for q in G.vicini(x, z, LUNGHI[k] + .6):
                if q[3] in PALI and abs((q[0] - x) * math.cos(a) - (q[1] - z) * math.sin(a)) < LUNGHI[k] + .12 and abs((q[0] - x) * math.sin(a) + (q[1] - z) * math.cos(a)) < .3: out.append(('transenna contro un palo', o, q)); break
        for q in G.vicini(x, z, 9.0 if k in (5, K['appeso']) else 3.0):
            if q is o or (id(q), id(o)) in visti: continue
            visti.add((id(o), id(q))); D_ = math.hypot(q[0] - x, q[1] - z); p, s = sorted((o, q), key=grado)
            if {k, q[3]} == {5, K['appeso']}:
                if (o if k == 5 else q)[:2] and (R((o if k == 5 else q)[0]), R((o if k == 5 else q)[1]), 5) not in FOTO: out.append(('cartello sotto il segnale appeso', o if k == 5 else q, q if k == 5 else o))
            elif D_ >= 3 or k in FRECCE and q[3] in FRECCE or D_ < .2 and {k, q[3]} & REGGE and {k, q[3]} & DAPPESO: continue
            elif fam(k) == fam(q[3]) and k not in FILE and q[3] not in FILE and k != K['parete'] and not (k in (29, K['bandiera'], K['pennone'])): out.append(('doppione', p, s))
            elif k in PALI and q[3] in PALI and D_ < .9: out.append(('pali appiccicati', p, s))
        if mezzo and k in CARTELLI | {0, 43, 45, 59} and k != 10 and not any(q[3] in REGGE for q in G.vicini(x, z, .2) if q is not o):
            m = bordo(x, z)
            if 1.05 < m < 6 and pavim(x, z) and not len(SP.query(Point(x, z), predicate='dwithin', distance=.75)) and not len(SM.query(Point(x, z), predicate='dwithin', distance=.6)):
                v = via(x, z, 12, 4)
                if v and v[0] < v[1][2] + 4.5: out.append(('in mezzo al marciapiede', o, None))
    return out
def riordina(Q):
    """riordino: cartelli e pali di troppo si spostano lungo il cordolo se c'è posto, se no spariscono (meglio uno di meno che un palo in faccia)"""
    dentro = {r.k for r in Q}; tutti = lambda: [(o[0], o[1], o[2], o[3], r, i) for r in RQ.values() for i, o in enumerate(r.orig) if i not in r.tolti and o[3] in INT] + [(o[0], o[1], o[2], o[3], r, -1) for r in Q for o in r.new if o[3] in INT]
    INT = PALI | set(LUNGHI) | {K['catena'], K['paletto'], 2, K['cestone'], 21, 45}
    for giro in range(4):
        fatti = set(); n = 0
        for che, o, altro in guai(tutti()):
            if id(o) in fatti or (altro and id(altro) in fatti) or o[4].k not in dentro or (R(o[0]), R(o[1]), o[3]) in FOTO: continue
            fatti.add(id(o)); x, z, a, k, r, i = o; n += 1
            for p in list(GO.vicini(x, z, .02)):
                if p[2] == k: GO.togli(p); break
            if i >= 0: r.tolti.add(i)
            else: r.new.remove(next(q for q in r.new if q[0] == x and q[1] == z and q[3] == k))
            q = None; v = via(x, z, 12, 4)
            if giro < 3 and che in ('pali appiccicati', 'in mezzo al marciapiede') and k in CARTELLI | {0, 43, 45, 59} and v:
                _d, e, px, pz, tx, tz = v; sg = 1 if (x - px) * -tz + (z - pz) * tx >= 0 else -1; q = al_bordo(px, pz, tx, tz, -tz * sg, tx * sg, k, .42, (0, .8, -.8, 1.4, -1.4, 2, -2, 2.8, -2.8, 3.6, -3.6), muro=.35, zeb=False)
            if q and tq(q[0], q[1]) in dentro: metti(q[0], q[1], a, k); C['riordino: ' + che + ', spostati'] += 1
            else: C['riordino: ' + che + ', tolti'] += 1
        if not n: break
    monta(Q, tutti())


def monta(Q, L):
    """un cartello a due passi da un palo vero (lampione, palo della luce) non ha il palo suo: si appende a quello, rivolto come prima"""
    G = Griglia([o for o in L if o[3] in REGGE], 4.0); usati = set(); dentro = {r.k for r in Q}
    for o in L:
        x, z, a, k, r, i = o
        if k not in DAPPESO or r.k not in dentro: continue
        c = sorted((math.hypot(q[0] - x, q[1] - z), q[0], q[1]) for q in G.vicini(x, z, 1.6) if (q[0], q[1]) not in usati)
        if not c or c[0][0] < .2 or tq(c[0][1], c[0][2]) not in dentro: continue
        for p in list(GO.vicini(x, z, .02)):
            if p[2] == k: GO.togli(p); break
        if i >= 0: r.tolti.add(i)
        else: r.new.remove(next(q for q in r.new if q[0] == x and q[1] == z and q[3] == k))
        px, pz = c[0][1:]; usati.add((px, pz)); nx, nz = px + math.sin(a) * .1, pz + math.cos(a) * .1
        if (R(x), R(z), k) in FOTO: FOTO.add((R(nx), R(nz), k))
        metti(nx, nz, a, k); C['cartelli appesi a un palo vicino'] += 1


def sosta(Q):
    """dove si lascia l'auto lungo le vie: ogni tanto il cartello del parcheggio, e nelle vie principali il parchimetro"""
    GG = {7: Griglia(c=60.0), 21: Griglia(c=60.0)}
    for r in Q:
        for i, o in enumerate(r.orig):
            if o[3] in GG and i not in r.tolti: GG[o[3]].add((o[0], o[1]))
    for r in Q:
        for c in r.d['cars']:
            x, z = c[0], c[1]; v = via(x, z, 11, 5, 9)
            if v is None or not v[1][0] or v[1][0] in CFG['intatte']: continue
            d, e, px, pz, tx, tz = v; sg = 1 if (x - px) * -tz + (z - pz) * tx >= 0 else -1
            for k, dist, lo, s0 in ((7, 95, 5, 2.9), (21, 140, 7, -2.9)):
                if e[1] < lo or any(True for _ in GG[k].vicini(x, z, dist)): continue
                q = al_bordo(px + tx * s0, pz + tz * s0, tx, tz, -tz * sg, tx * sg, k, .42, (0, .6, -.6, 1.2, -1.2), muro=.95)
                if q is None: continue
                a = math.atan2(-tx, -tz) if k == 7 else math.atan2(tz * sg, -tx * sg)   # il cartello guarda chi arriva, il parchimetro la strada
                if k == 7 and sg < 0 and not e[3]: a += math.pi
                metti(q[0], q[1], a, k); GG[k].add((x, z))


def muri(Q):
    """armadietti elettrici ai piedi dei muri, lontano da porte e vetrine: circa uno ogni 170 m di via"""
    G = Griglia(c=60.0)
    for r in Q:
        for o in list(r.new) + r.orig:
            if o[3] not in (0, K['cilindro']) and o[3] not in (K['parete'],) or hr(o[0], o[1], 5) > .5: continue
            v = via(o[0], o[1], 10, 5, 8)
            if v is None or any(True for _ in G.vicini(o[0], o[1], 170)): continue
            d, e, px, pz, tx, tz = v
            for s in (4, -4, 7, -7, 10, -10):
                for sg in (1, -1):
                    nx, nz = -tz * sg, tx * sg; qx, qz = px + tx * s, pz + tz * s; f = facciata(qx, qz, nx, nz, suolo(qx, qz) + 1, 12)
                    if f is None or f[0] - (cordolo(qx, qz, nx, nz) or 99) < 1.5: continue
                    fx, fz = qx + nx * f[0], qz + nz * f[0]; bx, bz = muro(f[2], fx, fz)
                    if not cieco(f, fx, fz): continue
                    ax, az = fx + bx * .25, fz + bz * .25
                    if bx * -nx + bz * -nz > .9 and libero(ax, az, K['armadietto'], muro=-.25, dist=1.2): metti(ax, az, math.atan2(bx, bz), K['armadietto']); G.add((ax, az)); break
                else: continue
                break


def cieco(f, x, z):   # il lato del palazzo non ha negozi, portoni o garage (classe 0 del piano terra)
    b = f[1]; r = b['r']; n = len(r) // 2; best = (1e9, 0)
    for q in range(n):
        ax, az, bx, bz = r[q * 2], r[q * 2 + 1], r[(q + 1) % n * 2], r[(q + 1) % n * 2 + 1]; l = math.hypot(bx - ax, bz - az) or 1; t = max(0, min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l / l)); d = math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t)
        if d < best[0]: best = (d, q)
    e = b['ed'][best[1]] if best[1] < len(b['ed']) else [9]; return e[0] in (0, 3) and len(e) < 4


def locali(solo):
    """vasi di terracotta ai due lati della porta di qualche bar e ristorante, contro il muro"""
    for x, z, a, w, _l, c in PORTE:
        if c not in ('bar', 'cibo') or hr(x, z, 9) > .42 or (solo and tq(x, z) not in solo): continue
        for s in (1, -1):
            qx, qz = x + math.cos(a) * s * 1.45 + math.sin(a) * .42, z - math.sin(a) * s * 1.45 + math.cos(a) * .42; g = facciata(qx, qz, -math.sin(a), -math.cos(a), suolo(qx, qz) + 1, 1.0); dav = facciata(qx, qz, math.sin(a), math.cos(a), suolo(qx, qz) + 1, 3)
            if g and g[0] < .7 and not dav and bordo(qx + math.sin(a) * 1.5, qz + math.cos(a) * 1.5) > .1 and libero(qx, qz, K['vaso'], muro=-.05): metti(qx, qz, a, K['vaso'])


def dal_palo(x, z, v):
    """palo visto nelle foto: il cavo con le lampade va dall'altra parte della via, a un palazzo o a un altro palo"""
    d, e, px, pz, tx, tz = v; nx, nz = (px - x) / max(d, .1), (pz - z) / max(d, .1); y = suolo(x, z) + 7.72; f = facciata(px, pz, nx, nz, suolo(px, pz) + 7, 17)
    if any(True for _ in CAVI.vicini(px, pz, 12)): return
    if f and f[1]['y1'] - suolo(px, pz) > 7.4: b = (px + nx * (f[0] + .02), pz + nz * (f[0] + .02), min(suolo(px, pz) + 8.2, f[1]['y1'] - .7))
    else:
        q = al_bordo(px, pz, tx, tz, nx, nz, K['palo'], .6, muro=.5)
        if q is None: return
        metti(q[0], q[1], math.atan2(-nx, -nz), K['palo']); b = (q[0], q[1], suolo(q[0], q[1]) + 7.72)
    L = math.hypot(b[0] - x, b[1] - z); fr = [max(.15, d / L - 2.6 / L), min(.85, d / L + 2.6 / L)] if e[0] in CFG['due_lampade'] else [d / L]
    RQ[tq((x + b[0]) / 2, (z + b[1]) / 2)].ca.append([R(x), R(z), R(y), R(b[0]), R(b[1]), R(b[2]), R(.25 + L * .022), [R(q, 3) for q in fr]]); CAVI.add((px, pz)); C['cavi'] += 1


FAM = [{0, 30, K['cilindro'], K['cilindro2'], K['alto'], K['ghisa'], K['ghisa2'], K['basso']}, {1, K['panca']}, {2, K['cestone']}, {11, 59}, {21}, {16}, {27}, {7}, {9}, {6}, {29, K['bandiera'], K['pennone']}, {5}, {10, K['pietra']}]
def oggetto(q, solo):
    """riga del json: [tipo, x, z, {a: gradi | verso: [x, z] | niente = guarda la strada, bordo: metri dal cordolo, fila: [[x, z], ...], passo, coda}]"""
    k, x, z = K[q[0]], q[1], q[2]; o = q[3] if len(q) > 3 else {}
    if solo and tq(x, z) not in solo: return
    def cordo(x, z, off):   # portato al bordo dell'asfalto della via più vicina
        v = via(x, z, 25)
        if not v: return x, z
        d, e, px, pz, tx, tz = v; sg = 1 if (x - px) * -tz + (z - pz) * tx >= 0 else -1; c = cordolo(px, pz, -tz * sg, tx * sg)
        return (px - tz * sg * (c + off), pz + tx * sg * (c + off)) if c is not None else (x, z)
    def fuori(x, z):   # mai sull'asfalto di una via né dentro un palazzo: si scivola fuori
        for _ in range(60):
            v = via(x, z, 12, 4, 9)
            if bordo(x, z) >= o.get('min', .3) or (o.get('piazza') and not (v and v[0] < v[1][2] + .3)): break
            gx, gz = bordo(x + .4, z) - bordo(x - .4, z), bordo(x, z + .4) - bordo(x, z - .4); l = math.hypot(gx, gz)
            if l < 1e-3: break
            x, z = x + gx / l * .15, z + gz / l * .15
        for i in SP.query(Point(x, z), predicate='within'):   # la pianta del gioco qui sporge più del vero: ai piedi del muro
            q = PAL[int(i)].exterior; c = q.interpolate(q.project(Point(x, z))); n = muro(PAL[int(i)], x, z); x, z = c.x + n[0] * (RAG.get(k, .15) + .12), c.y + n[1] * (RAG.get(k, .15) + .12)
        return x, z
    if 'fila' in o:
        S = LineString([(x, z)] + [tuple(p) for p in o['fila']]); ps = o.get('passo', 1.5); P = []; n = int(S.length / ps + .3)
        for i in range(n + 1):
            p = S.interpolate(min(S.length, i * ps)); P.append(cordo(p.x, p.y, o['bordo']) if 'bordo' in o else (p.x, p.y))
        v = via(x, z, 25); stendi(P, k, n if k in (K['transenna'], K['catena']) and not o.get('coda') else n + 1, K[o['coda']] if 'coda' in o else None, (x - v[2], z - v[3]) if v else None, muro=.2, strada=-9 if o.get('piazza') else .1, porte=not o.get('piazza'), zeb=False); return
    if 'bordo' in o: x, z = cordo(x, z, o['bordo'])
    x, z = fuori(x, z); fam = next((f for f in FAM if k in f), {k})
    if o.get('scorri', 1) and not libero(x, z, k, muro=.15, zeb=False, strada=.1):   # auto in sosta, alberi, porte: si scorre un poco lungo la via
        v = via(x, z, 25)
        if v:
            for s in (.6, -.6, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6, 3.4, -3.4):
                if libero(x + v[4] * s, z + v[5] * s, k, muro=.15, zeb=False, strada=.1): x, z = x + v[4] * s, z + v[5] * s; break
            else: C['posti delle foto un po\' stretti'] += 1
    v = via(x, z, 25)
    if 'a' in o: a = math.radians(o['a'])
    elif 'verso' in o: a = math.atan2(-(o['verso'][1] - z), o['verso'][0] - x)   # la freccia (+x) punta lì
    elif v: a = math.atan2(v[2] - x, v[3] - z)
    else: a = 0
    for p in list(GO.vicini(x, z, o.get('sgombra', 6))):   # l'oggetto dello stesso genere che c'era lì vicino era lo stesso
        if len(p) > 3 and p[2] in fam and p[4] not in p[3].tolti: p[3].tolti.add(p[4]); GO.togli(p)
    if k in LUCE:
        for i in (R0 := RQ.get(tq(x, z))) and range(len(R0.orig)) or ():
            p = R0.orig[i]
            if p[3] == 0 and math.hypot(p[0] - x, p[1] - z) < 11: R0.tolti.add(i)
    metti(x, z, a, k)
    if k == K['palo'] and v: dal_palo(x, z, v)


# ---------------------------------------------------------------- niente in carreggiata: né oggetti di prima né nuovi
_CAR = []
def carreggiate():
    """assi, mezze larghezze e quote di tutte le strade del traffico: quelle disegnate nei riquadri e quelle percorse (data/net.json)"""
    if _CAR: return _CAR[0], _CAR[1]
    L = [(g, e[2], None) for e, g in zip(VIE, LV) if e[1] >= 4]
    for e in (J('net.json') or {'edges': []})['edges']:
        if e[3] < 4 or e[7] & 2 or len(e[9]) < 6: continue
        p = e[9]
        for q in range(0, len(p) - 5, 3):
            if math.hypot(p[q + 3] - p[q], p[q + 4] - p[q + 1]) > .05: L.append((LineString([(p[q], p[q + 1]), (p[q + 3], p[q + 4])]), e[4], (p[q + 2], p[q + 5])))
    _CAR.extend([STRtree([q[0] for q in L]), L]); return _CAR
def dentro_strada(x, z):
    """quanto il punto sta dentro una carreggiata (metri dal bordo, più = dentro), l'asse e la mezza larghezza"""
    T_, L = carreggiate(); P = Point(x, z); g = t = suolo(x, z); best = (-9, None, 0)
    for i in SPO.query(P, predicate='intersects'):   # sull'impalcato conta la strada di sopra
        l, y, w = IMP[int(i)]
        if l.distance(P) <= w: g = max(g, float(np.interp(l.project(P), *y)))
    for i in T_.query(P, predicate='dwithin', distance=8):
        ln, hw, y = L[int(i)]
        if abs((y[0] + (y[1] - y[0]) * ln.project(P, normalized=True) if y else t) - g) > 2.5: continue
        m = hw - ln.distance(P)
        if m > best[0]: best = (m, ln, hw)
    return best
def al_margine(x, z, k):
    """il posto più vicino fuori dalla carreggiata per un oggetto che ci sta dentro, dalla sua parte se si può; None se non c'è"""
    m, ln, hw = dentro_strada(x, z); P = Point(x, z); s = ln.project(P); a, b, o = ln.interpolate(max(0, s - .5)), ln.interpolate(min(ln.length, s + .5)), ln.interpolate(s); l = math.hypot(b.x - a.x, b.y - a.y) or 1; tx, tz = (b.x - a.x) / l, (b.y - a.y) / l
    sg = 1 if (x - o.x) * -tz + (z - o.y) * tx >= 0 else -1; rag = min(.45, RAG.get(k, .15))
    su = [float(np.interp(IMP[int(i)][0].project(P), *IMP[int(i)][1])) for i in SPO.query(P, predicate='intersects') if IMP[int(i)][0].distance(P) <= IMP[int(i)][2]]; alto = su and max(su) > suolo(x, z) + 1
    for sotto in (.1, -9):   # prima fuori da ogni asfalto, poi almeno fuori dalla carreggiata (slarghi, banchine asfaltate)
        for v in (sg, -sg):
            for w in range(9):
                for u in (0, .8, -.8, 1.6, -1.6, 2.6, -2.6):
                    d = hw + .2 + rag + w * .25; q = (o.x + tx * u - tz * v * d, o.y + tz * u + tx * v * d)
                    if dentro_strada(*q)[0] > -.12 - rag: continue
                    if tq(*q) in RQ and len(SPO.query(Point(q), predicate='intersects')) > 0 if alto or su and w > 3 else libero(*q, k, muro=.25, strada=sotto, zeb=False, dist=.4): return q
    return None
def sgombera(Q):
    for r in Q:
        for i, o in enumerate(r.orig):
            if i in r.tolti or o[3] == K['parete'] or dentro_strada(o[0], o[1])[0] < .05: continue
            q = al_margine(o[0], o[1], o[3]); r.tolti.add(i)
            if q is None: C['dalla carreggiata: tolti'] += 1; continue
            metti(q[0], q[1], o[2], o[3]); C['dalla carreggiata: al bordo'] += 1
        n = len(r.new); r.new = [o for o in r.new if o[3] == K['parete'] or dentro_strada(o[0], o[1])[0] < .05 and not len(SP.query(Point(o[0], o[1]), predicate='within'))]; C['nuovi in carreggiata o dentro un palazzo: tolti'] += n - len(r.new)


def conta():
    """controllo su quello che c'è nei riquadri"""
    n = collections.Counter(); male = collections.defaultdict(list)
    for r in RQ.values():
        r.orig = [next(([q[2], q[3], *o[2:]] for q in (r.d.get('su') or {}).get('pr') or [] if abs(o[0] - q[0]) < .06 and abs(o[1] - q[1]) < .06), o) for o in r.d['props']]
        for x, z, a, k in r.orig:
            n[k] += 1; P = Point(x, z); v = via(x, z, 12, 4, 9)
            m = dentro_strada(x, z)
            if m[0] > .05 and k != K['parete']: male['in carreggiata'].append((k, x, z, v[1][0] if v else '', R(m[0])))
            if len(SPO.query(P, predicate='intersects')): continue
            if k >= 60 and k != K['parete'] and len(SP.query(P, predicate='within')): male['dentro un palazzo'].append((k, x, z))
            for q in GP.vicini(x, z, 10):
                s, c = math.sin(q[2]), math.cos(q[2]); dx, dz = x - q[0], z - q[1]
                if -.3 < dx * s + dz * c < min(3, q[4]) and abs(dx * c - dz * s) < q[3] - .25 and k != K['parete']: male['davanti a una porta'].append((k, x, z, q[5]))
    FOTO.update((R(o[0]), R(o[1]), o[3]) for o in ())
    for che, o, q in guai([(o[0], o[1], o[2], o[3], r, i) for r in RQ.values() for i, o in enumerate(r.orig)]): male[che].append((o[3], R(o[0]), R(o[1])) + ((q[3],) if q else ()))
    print('oggetti', sum(n.values()), {(TIPI[k - 60] if k >= 60 else 'base%d' % k): v for k, v in sorted(n.items())}, 'cavi', sum(len(r.d.get('ca') or []) for r in RQ.values()))
    for k, L in male.items(): print(k, len(L), 'dei tipi nuovi', sum(1 for q in L if q[0] >= 60), L[:12])


if __name__ == '__main__':
    A = sys.argv[1:]
    if '--conta' in A: conta()
    else: tutto({tuple(map(int, a.split('_'))) for a in A if '_' in a}); print({(k if isinstance(k, str) else TIPI[k - 60] if k >= 60 else 'base%d' % k): v for k, v in C.items()})
