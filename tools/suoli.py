#!/usr/bin/env python3
"""Suoli dal vero (gt62): marciapiedi fino al cordolo, materiali per via, sosta lungo strada, aiuole, segnaletica a terra.

La fascia beige fra carreggiata e marciapiede era il colore di base del suolo urbano: OSM disegna i marciapiedi come linee
larghe 1,8 m a qualche metro dall'asse e in mezzo non c'era niente. Qui, sui riquadri già scritti:
  sosta     dove fra asfalto e palazzi c'è posto la carreggiata si allarga di 2,1 m con stalli, auto, moto, aiuole col cordolo
  riempi    asfalto-marciapiede, marciapiede-muro e asfalto-muro si toccano; restano libere solo le corti
  materiali ogni pezzo di pavimentazione prende il materiale della via più vicina (tools/suoli.json, poi regole per comune)
  cortili   gli spiazzi rimasti nudi prendono un fondo credibile (asfalto rappezzato, autobloccanti, quadrotti, ghiaia, prato) per isolato e per palazzo
  cordoli   tutto il bordo fra asfalto e pavimentazione diventa marciapiede rialzato (sostituisce d.sw)
  segni     STOP, BUS, triangoli di precedenza, zebrate, doppie linee, tombini e caditoie

Uso: python3 tools/suoli.py [i_j ...]   dopo build_world, complessi e spianate, prima di alberate, facciate, arredo e mappa.
Ripetibile: nel json scrive solo la chiave su (il resto non si tocca); nel png tiene l'originale dei pixel cambiati in un blocco
privato (suOr), da cui riparte a ogni lancio.
Chiave su: mt [tavolozza [mat, gradi, 1 se cortile: ci si cammina come sulla terra], righe compresse] 256 x 256 (nord in alto), sw [mat, larghezze per punto in decimetri (sotto zero: il bordo lontano sfuma a terra), punti in cm dall'angolo del riquadro (il primo, poi differenze), gradi, 1 scivolo all'inizio + 2 alla fine + 4 chiuso],
dec e cars in più, sg segni [tipo, x, z, verso, largo, lungo], ai aiuole [x, z, verso, lunga, larga], no {dec: indici, trees: [x, z]} da non disegnare, pr arredi scostati dalla sosta [x, z, x nuovo, z nuovo]
"""
import collections, hashlib, json, lzma, math, multiprocessing, os, struct, sys, time
import cv2, numpy as np, shapely
from PIL import Image, PngImagePlugin
from scipy import ndimage
from scipy.spatial import cKDTree
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import linemerge

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, 'tools'))
D = os.environ.get('GT_DATA') or os.path.join(ROOT, 'data')
CFG = json.load(open(os.path.join(ROOT, 'tools', 'suoli.json'))); REG = CFG['regole']; PRATO = -1
META = json.load(open(os.path.join(D, 'meta.json'))); X0, Z0, T = META['x0'], META['z0'], META['tile']
TPX, HP, SDR = 512, 1024, 1.2      # pixel dei riquadri, pixel di lavoro, metri per parte della distanza dal bordo
MG = 128; PX = T / HP              # margine attorno al riquadro (25 m), metri per pixel di lavoro
FERMATE = (11, 59); AUTO = 2.05    # pensilina e palina; larghezza della fila di sosta
CARCOL = [0xe8e8e8, 0x2a2c30, 0x9a9da1, 0xc4c8cc, 0x3a6aa0, 0xb02a2a, 0xf4f4ee, 0x6d7d55, 0xd8c49a, 0x4a86c0, 0xb4b4b4, 0x7a3a3a, 0xf0f0f0, 0xdedede, 0x8e9296, 0xf2f2f2, 0x4c4f54, 0x3a3d42]
t0 = time.time()
def log(*a): print(f'{time.time() - t0:6.1f}s', *a, flush=True)
def hr(*k): return int.from_bytes(hashlib.md5('|'.join(map(str, k)).encode()).digest()[:6], 'big') / 2 ** 48
def pesca(L, h):
    s = sum(w for _, w in L) * h
    for m, w in L:
        s -= w
        if s <= 0: return m
    return L[-1][0]
def comune(x, z):
    for c in CFG['comuni']:
        a = c['box']
        if a[0] <= x < a[2] and a[1] <= z < a[3]: return c['n']
    return 'savona'

# ---------------------------------------------------------------- png con dentro l'originale
def leggi_png(k):
    f = os.path.join(D, 't', k + '.png'); raw = open(f, 'rb').read(); a = np.array(Image.open(f).convert('RGB')); p = 8
    while p < len(raw):
        n, = struct.unpack('>I', raw[p:p + 4]); c = raw[p + 4:p + 8]
        if c == b'pvOr': z = lzma.decompress(raw[p + 8:p + 8 + n]); nb = TPX * TPX // 8; m = np.unpackbits(np.frombuffer(z[:nb], np.uint8)).astype(bool).reshape(TPX, TPX); a[m] = np.frombuffer(z[nb:], np.uint8).reshape(-1, 3)   # prima si toglie la pianta vera (tools/pianta.py), che sta sopra
        if c == b'suOr':
            z = lzma.decompress(raw[p + 8:p + 8 + n]); nb = TPX * TPX // 8; q = 3 * nb
            for c in range(3):
                m = np.unpackbits(np.frombuffer(z[c * nb:c * nb + nb], np.uint8)).astype(bool).reshape(TPX, TPX); k_ = int(m.sum()); a[..., c][m] = np.cumsum(np.frombuffer(z[q:q + k_], np.uint8), dtype=np.uint8); q += k_
        p += 12 + n
    return a
def scrivi_png(k, orig, new):
    m = (orig != new).any(-1); f = os.path.join(D, 't', k + '.png'); info = PngImagePlugin.PngInfo()
    if m.any():
        M3 = [orig[..., c] != new[..., c] for c in range(3)]; info.add(b'suOr', lzma.compress(b''.join(np.packbits(q).tobytes() for q in M3) + b''.join(np.diff(orig[..., c][M3[c]], prepend=np.uint8(0)).tobytes() for c in range(3)), preset=6))
    Image.fromarray(new).save(f + '.tmp', 'PNG', optimize=True, pnginfo=info); os.replace(f + '.tmp', f); return int(m.sum())

# ---------------------------------------------------------------- lettura
class Riq: pass
def carica():
    R = {}
    for i, j, *_ in META['tiles']:
        k = f'{i}_{j}'; d = json.load(open(os.path.join(D, 't', k + '.json'))); r = Riq(); r.i, r.j, r.ox, r.oz = i, j, d['ox'], d['oz']
        r.h = np.array(d['h'], np.float32).reshape(81, 81) / 20; r.lc = np.frombuffer(d['lc'].encode(), np.uint8).reshape(81, 81) - 48
        for q in ('b', 'rd', 'wl', 'zeb', 'cars', 'trees', 'props', 'dec', 'br'): setattr(r, q, d.get(q) or [])
        r.b = [dict(id=b['id'], r=b['r'], y0=b['y0'], y1=b['y1'], lf=b.get('lf'), pp=b.get('pp'), pz=b.get('pz'), gar=[e for e, v in enumerate(b['ed']) if v[0] == 2]) for b in r.b]
        r.acqua = d.get('rv') or None; r.cx = 1 if d.get('cx') else 0; r.tu = d.get('tu') or []; R[k] = r
    return R
R = carica(); log('riquadri', len(R))
def quota(x, z):
    r = R.get(f'{int((x - X0) // T)}_{int((z - Z0) // T)}')
    if r is None: return 0.0
    u = (x - r.ox) / 2.5; v = (z - r.oz) / 2.5; i = min(79, int(u)); j = min(79, int(v)); u -= i; v -= j; h = r.h
    return (h[j, i] * (1 - u) + h[j, i + 1] * u) * (1 - v) + (h[j + 1, i] * (1 - u) + h[j + 1, i + 1] * u) * v

# palazzi, muri: indici di tutto il mondo (il palazzo sta nel riquadro del suo centro ma sporge in quelli accanto)
PAL, MUR, GAR = [], [], []
for r in R.values():
    for b in r.b:
        p = Polygon(list(zip(b['r'][::2], b['r'][1::2]))).buffer(0)
        if p.is_empty: continue
        c = p.representative_point()
        if b['lf'] or b['pp'] or b['y0'] > quota(c.x, c.y) + 2.2: continue      # sospesi e corpi sopra i portici: sotto si passa
        PAL.append(p)
        n = len(b['r']) // 2
        for e in b['gar']:
            a, q = e, (e + 1) % n; GAR.append(((b['r'][a * 2] + b['r'][q * 2]) / 2, (b['r'][a * 2 + 1] + b['r'][q * 2 + 1]) / 2, math.hypot(b['r'][a * 2] - b['r'][q * 2], b['r'][a * 2 + 1] - b['r'][q * 2 + 1])))
    for w in r.wl:
        if (w[0] < 9 or w[0] > 13) and len(w[2]) >= 4: MUR.append(LineString(list(zip(w[2][::2], w[2][1::2]))))
for g in json.load(open(os.path.join(D, 'garages.json'))):
    if len(g) > 4: GAR.append((g[0], g[1], 5.0))
PALT, MURT = STRtree(PAL), STRtree(MUR); GARK = cKDTree([g[:2] for g in GAR])
CXA = []
for c in json.load(open(os.path.join(ROOT, 'tools', 'complessi.json')))['complessi']:
    O, U = c['o'], c['u']; CXA.append(Polygon([(O[0] + s * U[0] + t * U[1], O[1] + s * U[1] - t * U[0]) for s, t in c['area']]).buffer(3))
CXT = STRtree(CXA)

# ---------------------------------------------------------------- vie: i pezzi dei riquadri ricuciti
def vie():
    G = collections.defaultdict(list)
    for r in R.values():
        tb = box(r.ox, r.oz, r.ox + T, r.oz + T)
        for q in r.rd:
            if q[1] in (2, 9, 10): continue
            g = LineString(list(zip(q[4][::2], q[4][1::2]))).intersection(tb)
            for p in getattr(g, 'geoms', [g]):
                if p.geom_type == 'LineString' and p.length > .3: G[(q[0], q[1], q[2], q[3])].append(np.array(p.coords))
    out = []
    for (n, rk, hw, ow), L in G.items():
        E = np.array([e for c in L for e in (c[0], c[-1])]); K = cKDTree(E); can = np.arange(len(E))
        for a, b in sorted(K.query_pairs(0.4)): can[max(a, b)] = min(can[a], can[b])
        for q, c in enumerate(L): c[0] = E[can[2 * q]]; c[-1] = E[can[2 * q + 1]]
        L2 = {}
        for c in L:
            if len(c) >= 2 and np.hypot(*(c[-1] - c[0])) > 1e-6 or len(c) > 2: L2[tuple(map(tuple, np.round(c, 2)))] = LineString(c)
        m = linemerge(shapely.MultiLineString(list(L2.values())), directed=bool(ow)) if L2 else None
        for g in getattr(m, 'geoms', [m] if m is not None else []):
            if g.length > .5: out.append(dict(n=n, rk=rk, hw=hw, ow=ow, ln=g))
    return out
VIE = vie(); log('vie', len(VIE), 'km', round(sum(v['ln'].length for v in VIE) / 1000, 1))
VT = STRtree([v['ln'] for v in VIE])
# corsie percorse (data/net.json, come in tools/liscio.mjs): lì sotto le ruote non deve salire nessun cordolo nuovo
COR, TRAF = [], []   # TRAF: quelle dove passa il traffico
for e in json.load(open(os.path.join(D, 'net.json')))['edges']:
    if e[7] & 2 or len(e[9]) < 6: continue
    lar = (0 if e[5] or e[7] & 1 else min(e[4] * .5, 1.7, max(0, e[4] - 1))) + 1.1; P3 = list(zip(e[9][::3], e[9][1::3], e[9][2::3]))
    if not e[7] & 4: COR.append(LineString([q[:2] for q in P3]).buffer(lar)); TRAF += [COR[-1]] if e[3] >= 4 and not e[7] & 72 else []; continue
    for a, b in zip(P3[:-1], P3[1:]):   # dei ponti solo le testate a livello del suolo: il marciapiede che ci passa sotto resta
        n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); c = [[a[q] + (b[q] - a[q]) * u / n for q in (0, 1, 2)] for u in range(n + 1)]
        COR += [LineString([p[:2], q[:2]]).buffer(lar) for p, q in zip(c[:-1], c[1:]) if p[:2] != q[:2] and min(p[2] - quota(*p[:2]), q[2] - quota(*q[:2])) < .8]
CORT, TRAFT = STRtree(COR), STRtree(TRAF)
def regola(n, x, z, tipo):
    for q in CFG['vie']:
        a = q['box']
        if q['nome'] == n and a[0] <= x < a[2] and a[1] <= z < a[3]: return q
    return None
def materiale(n, x, z, tipo): return pesca(REG[comune(x, z)][tipo], hr(n or (round(x / 60), round(z / 60)), 'mat'))
def pedonali():   # vie pedonali e sentieri: nei riquadri non ci sono, il nome viene da OSM
    import geo, osmload
    N, W, _ = osmload.load(os.path.join(ROOT, 'data-src')); out = []
    for w, (nd, tg) in W.items():
        h = tg.get('highway')
        if h not in ('pedestrian', 'footway', 'path', 'cycleway', 'living_street') or tg.get('footway') in ('sidewalk', 'crossing') or tg.get('tunnel') == 'yes' or tg.get('bridge') == 'yes': continue
        c = [geo.L(*N[n][:2]) for n in nd if n in N]
        if len(c) < 2: continue
        n = tg.get('name') or ''; mx, mz = c[len(c) // 2]; q = regola(n, mx, mz, 'pedonali')
        nuda = h in ('footway', 'path', 'cycleway') and not n
        out.append((LineString(c), (5.0 if h == 'pedestrian' else 2.0), q['mat'] if q else materiale(n, mx, mz, 'sentieri' if nuda else 'pedonali'), nuda))
    return out
PED = pedonali(); log('pedonali', len(PED))

# ---------------------------------------------------------------- superfici a richiesta (512 px): asfalto 1, pavimentazione 2, prato 4, palazzo 16, muro 32, fuori dall'abitato 64
CL = {}
IM = collections.OrderedDict()
def orig(k):   # le ultime 40 immagini: tutte insieme sarebbero 1,2 GB
    if k not in R: return None
    if k in IM: IM.move_to_end(k)
    else:
        IM[k] = leggi_png(k)
        if len(IM) > 40: IM.popitem(False)
    return IM[k]
def disegna(g, ox, oz, k, m, n, v=255, sp=0):   # poligoni (o linee spesse sp pixel) in una maschera n x n col margine m
    a = np.zeros((n, n), np.uint8); f = lambda c: np.round(((np.asarray(c)[:, :2] - (ox, oz)) * k + m - .5) * 16).astype(np.int32)
    for p in g:
        for q in getattr(p, 'geoms', [p]):
            if q.is_empty: continue
            if q.geom_type == 'Polygon':
                cv2.fillPoly(a, [f(q.exterior.coords)] + [f(h.coords) for h in q.interiors], v, cv2.LINE_8, 4)
            elif q.geom_type == 'LineString': cv2.polylines(a, [f(q.coords)], False, v, max(1, sp), cv2.LINE_8, 4)
    return a
def classi(k):
    if k in CL: return CL[k]
    im = orig(k)
    if im is None: CL[k] = None; return None
    r = R[k]; tb = box(r.ox, r.oz, r.ox + T, r.oz + T); c = (im[..., 0] >= 128) * 1 + (im[..., 1] >= 128) * 2 + (im[..., 2] > 200) * 4
    c = c.astype(np.uint8); s = TPX / T
    c[disegna([PAL[q] for q in PALT.query(tb)], r.ox, r.oz, s, 0, TPX) > 0] |= 16; c[disegna([MUR[q] for q in MURT.query(tb)], r.ox, r.oz, s, 0, TPX, sp=1) > 0] |= 32
    ii = np.minimum(80, ((np.arange(TPX) + .5) / TPX * 80).round().astype(int)); c[(r.lc[ii][:, ii] != 0)] |= 64
    CL[k] = c; return c
def cls(x, z):
    i = np.floor((x - X0) / T).astype(int); j = np.floor((z - Z0) / T).astype(int); o = np.full(x.shape, 64 | 16, np.uint8)
    for a, b in set(zip(i.ravel().tolist(), j.ravel().tolist())):
        c = classi(f'{a}_{b}')
        if c is None: continue
        m = (i == a) & (j == b); u = np.clip(((x[m] - X0 - a * T) * TPX / T).astype(int), 0, TPX - 1); v = np.clip(((z[m] - Z0 - b * T) * TPX / T).astype(int), 0, TPX - 1); o[m] = c[v, u]
    return o

# ---------------------------------------------------------------- sosta, aiuole e segni lungo le vie
ZEBD = [q[:4] for r in R.values() for q in r.zeb]; ZEB = np.array([q[:2] for q in ZEBD]); ZK = cKDTree(ZEB)
FER = [(p[0], p[1]) for r in R.values() for p in r.props if p[3] in FERMATE]; FK = cKDTree(FER)
ALB = [(q[0], q[1], k) for k, r in R.items() for q in r.trees]; ARR = [(q[0], q[1], k) for k, r in R.items() for q in r.props]; PRK = cKDTree([a[:2] for a in ARR]); SPOST = {}; AK = cKDTree([a[:2] for a in ALB])
FIL = []
if os.path.exists(os.path.join(ROOT, 'tools', 'alberate.json')):
    for q in json.load(open(os.path.join(ROOT, 'tools', 'alberate.json')))['filari']:
        FIL += [(p[0], p[1]) for p in q['p'] if (next((v for v in p[2:] if isinstance(v, str)), q['specie'])) not in ('arbusto', 'oleandro', 'nana', 'macchia')]
FILK = cKDTree(FIL or [(1e9, 1e9)])
SEGST = cKDTree([(p[0], p[1]) for r in R.values() for p in r.props if p[3] == 3] or [(1e9, 1e9)])
ASF, AIU, ISO = [], [], []       # asfalto in più, aiuole (poligoni, coi dati), isole pavimentate
OUT = collections.defaultdict(lambda: dict(dec=[], cars=[], sg=[], ai=[], sw=[], no=dict(dec=[], trees=[]), pr=[]))
def tk(x, z): return f'{int((x - X0) // T)}_{int((z - Z0) // T)}'
F2 = lambda *v: [round(float(q), 2) for q in v]
conta = collections.Counter()
def dec(ci, w, dl, gl, pts, k=None):
    k = k or tk(*pts[len(pts) // 2])
    if k in R: OUT[k]['dec'].append([ci, w, dl, gl, 0, [v for p in pts for v in F2(*p)], 0])
def segno(tipo, x, z, a, w, h):
    k = tk(x, z)
    if k in R: OUT[k]['sg'].append([tipo, *F2(x, z), round(float(a), 3), *F2(w, h)]); conta['segno ' + tipo] += 1
def auto(x, z, a, tipo, *s):
    k = tk(x, z); h = .6 if tipo > 9 else 1.2; x, z = float(x), float(z); u = LineString([(x - math.sin(a) * h, z - math.cos(a) * h), (x + math.sin(a) * h, z + math.cos(a) * h)])
    if TRAFT.query(u, predicate='dwithin', distance=.2 if tipo > 9 else .78).size: conta['posti lasciati liberi: il traffico li toccava'] += 1; return   # chi passa in corsia (largo 1,8 m) non striscia sull'auto ferma
    if k in R: OUT[k]['cars'].append([*F2(x, z), round(a, 3), CARCOL[int(hr(*s, 'c') * len(CARCOL))], tipo]); conta['moto' if tipo > 9 else 'auto'] += 1
def lungo(ln, L, s):
    p = shapely.line_interpolate_point(ln, s); a = shapely.line_interpolate_point(ln, np.maximum(0, s - .6)); b = shapely.line_interpolate_point(ln, np.minimum(L, s + .6))
    tx = shapely.get_x(b) - shapely.get_x(a); tz = shapely.get_y(b) - shapely.get_y(a); n = np.hypot(tx, tz) + 1e-9
    return shapely.get_x(p), shapely.get_y(p), tx / n, tz / n
def tratti(m):
    d = np.diff(np.r_[0, m.astype(np.int8), 0]); return list(zip(np.nonzero(d == 1)[0], np.nonzero(d == -1)[0] - 1))

def sosta(v, n_):
    ln, hw, L = v['ln'], v['hw'], v['ln'].length; vid = (v['n'], round(ln.coords[0][0]), round(ln.coords[0][1]))
    if L < 14: return
    m = ln.interpolate(.5, normalized=True); q0 = regola(v['n'], m.x, m.y, '') or {}
    s = np.arange(0, L, .5); x, z, tx, tz = lungo(ln, L, s); st = REG['sosta']
    altre = [o for o in VT.query(ln.buffer(hw + 14)) if VIE[o] is not v and not VIE[o]['ln'].equals(ln)]
    for sg, lato in ((1, 'dx'), (-1, 'sx')):
        q = [regola(v['n'], x[e], z[e], '') for e in range(0, len(s), 20)]   # lungo la via la regola può cambiare
        si = np.zeros(len(s), bool); caso = hr(*vid, sg, 'sosta') < st.get(str(v['rk']), 0) and v['n'] and not (v['ow'] and v['rk'] < 6 and sg < 0)
        for e in range(len(q)): si[e * 20:e * 20 + 20] = (lato in (q[e].get('sosta') or '').split()) if q[e] else caso
        if not si.any(): continue
        nx, nz = -tz * sg, tx * sg; off = np.arange(0, 9.2, .2); X = x[:, None] + nx[:, None] * (hw - .6 + off); Z = z[:, None] + nz[:, None] * (hw - .6 + off); c = cls(X, Z)
        asf = (c & 1) > 0; e0 = np.where(asf.all(1), 99, np.argmin(asf, 1)); bordo = hw - .6 + e0 * .2          # dove finisce l'asfalto
        o = np.arange(len(off))[None, :] >= e0[:, None]; stop = o & (((c & (1 | 16 | 32 | 64)) > 0) | ((c & 6) == 4)); lib = np.where(stop.any(1), np.argmax(stop, 1), len(off)) - e0; lib = lib * .2
        guida = np.array([bool(q[min(len(q) - 1, e // 20)]) for e in range(len(s))])
        ok = si & (e0 < 9) & (np.abs(bordo - hw) < .7) & (lib >= np.where(guida, AUTO + 1.15, AUTO + 1.5)); xb, zb = x + nx * (bordo + 1), z + nz * (bordo + 1)
        if not ok.any(): continue
        P = np.c_[xb, zb]; ok &= ZK.query(np.c_[x, z])[0] > 4.6
        fd = FK.query(P)[0]; ok &= fd > 10
        gd, gi = GARK.query(P, k=1); ok &= ~((gd < 9) & (np.abs((np.array(GAR)[gi, 0] - x) * tx + (np.array(GAR)[gi, 1] - z) * tz) < np.array(GAR)[gi, 2] / 2 + .8))
        for oi in altre:
            w = VIE[oi]; ok &= shapely.distance(w['ln'], shapely.points(xb, zb)) > w['hw'] + (3.2 if w['rk'] > 3 else 1.6)
        ok &= np.array([abs(quota(xb[e], zb[e]) - quota(x[e], z[e])) < .22 and abs(quota(xb[e] + nx[e] * 1.2, zb[e] + nz[e] * 1.2) - quota(xb[e], zb[e])) < .16 if ok[e] else False for e in range(len(s))])
        if CXT.query(ln, predicate='intersects').size: ok[:] = False
        for a, b in tratti(ok):
            if s[b] - s[a] < 6.4: continue
            aa, bb = s[a] + .4, s[b] - .4; mm = (a + b) // 2; qq = q[min(len(q) - 1, mm // 20)] or {}; e = float(np.median(bordo[a:b + 1])) if np.ptp(bordo[a:b + 1]) < 1 else None
            if e is None: continue
            pos = lambda u, d: (lambda p: (p[0][0] + -p[3][0] * sg * d, p[1][0] + p[2][0] * sg * d, p[2][0], p[3][0]))(lungo(ln, L, np.array([u])))
            n0 = conta['auto']; piene, moto, passo = qq.get('piene', st['piene']), qq.get('moto', st['moto']), qq.get('aiuole', 0)
            # alberi già in mezzo alla fila: ognuno diventa un'aiuola; nelle vie col passo le aiuole sono regolari
            def fila(K, L_):
                o_ = []
                for t_ in K.query_ball_point(pos((aa + bb) / 2, e + 1)[:2], (bb - aa) / 2 + 3):
                    p_ = L_[t_]; pt = Point(p_[:2]); u = ln.project(pt); d = ln.distance(pt)
                    if aa - .5 < u < bb + .5 and e - 1.0 < d < e + AUTO + .5 and ((p_[0] - pos(u, 0)[0]) * -tz[mm] + (p_[1] - pos(u, 0)[1]) * tx[mm]) * sg > 0: o_.append((u, t_))
                return sorted(o_)
            T_ = fila(AK, ALB); F_ = fila(FILK, FIL) if FIL else []
            if F_: A_ = [u for u, _ in F_]                     # i filari di tools/alberate.json hanno già il loro posto
            elif passo and T_: A_ = []; nA = 0                 # nelle vie col passo: due posti, un'aiuola, due posti...
            else: A_ = [u for u, _ in T_]
            if passo and not F_:
                per = max(2, round((passo - 2.1) / 5.3)) * 5.3 + 2.1; nA = int((bb - aa + .5) // per) if bb - aa > per + 5 else 0; r0 = (bb - aa - (nA * per + (per - 2.1 if (bb - aa) - nA * per > 5.2 else 0))) / 2
                A_ = [aa + max(0, r0) + (w + 1) * per - 1.05 for w in range(nA)]; A_ = [u for u in A_ if u < bb - .9]
            A_ = [min(max(u, aa + 1.05), bb - 1.05) for u in A_]; A_ = [u for w, u in enumerate(A_) if not w or u - A_[w - 1] > 2.6]
            for u, t_ in T_:   # chi resta in mezzo a un posto auto lascia l'aiuola
                if min((abs(u - w) for w in A_), default=9) > .7: OUT[ALB[t_][2]]['no']['trees'].append(F2(*ALB[t_][:2]))
            capi = [aa] + [w for u in A_ for w in (u - 1.05, u + 1.05)] + [bb]
            if max(capi[w + 1] - capi[w] for w in range(0, len(capi), 2)) < 4.6: continue
            lin = [(aa, 'capo')] + [(w, 'ai') for w in A_] + [(bb, 'capo')]
            corda = [pos(u, e - .05) for u in np.arange(aa - .5, bb + .5, 1.0)] + [pos(bb + .5, e - .05)]; fuori = [pos(u, e + AUTO) for u in np.arange(aa, bb, 1.0)] + [pos(bb, e + AUTO)]
            ASF.append(Polygon([p[:2] for p in corda] + [p[:2] for p in fuori[::-1]]).buffer(0)); conta['metri di sosta'] += bb - aa
            for t_ in PRK.query_ball_point(pos((aa + bb) / 2, e + 1)[:2], (bb - aa) / 2 + 3):   # lampioni, pali e cestini della fila passano sul marciapiede
                p_ = ARR[t_]; pt = Point(p_[:2]); u = ln.project(pt); d = ln.distance(pt)
                if t_ not in SPOST and aa - .3 < u < bb + .3 and e - .5 < d < e + AUTO + .3 and ((p_[0] - pos(u, 0)[0]) * -tz[mm] + (p_[1] - pos(u, 0)[1]) * tx[mm]) * sg > 0:
                    SPOST[t_] = 1; OUT[p_[2]]['pr'].append([*F2(*p_[:2]), *F2(*pos(u, e + AUTO + .45)[:2])])
            for u in A_:
                p = pos(u, e + AUTO / 2 - .02); al = math.atan2(p[2], p[3]); AIU.append((p[0], p[1], al, 2.0, AUTO - .1)); conta['aiuole'] += 1
            for (u0, k0), (u1, k1) in zip(lin, lin[1:]):
                u0 += 1.05 if k0 == 'ai' else 0; u1 -= 1.05 if k1 == 'ai' else 0; g = u1 - u0
                if g < 4.6: continue
                nst = max(1, int(g // 5.0)); lst = min(5.6, g / nst); u0 += (g - nst * lst) / 2
                p = [pos(u, e + .02)[:2] for u in np.linspace(u0, u0 + nst * lst, max(2, int(nst * lst / 4) + 1))]; dec(qq.get('col', 0), .12, .5, .45, p)
                for w in range(nst + 1):
                    a_, b_ = pos(u0 + w * lst, e + .02), pos(u0 + w * lst, e + AUTO - .1); dec(qq.get('col', 0), .12, 0, 0, [a_[:2], b_[:2]])
                for w in range(nst):
                    um = u0 + (w + .5) * lst; h_ = hr(*vid, sg, round(um), 'auto')
                    if hr(*vid, sg, round(um), 'moto') < moto:
                        for y in range(int(lst // 1.0)):
                            if hr(*vid, sg, round(um), y, 'm') < .8:
                                p = pos(u0 + w * lst + .5 + y * (lst - .4) / max(1, lst // 1.0), e + 1.02 + .1 * hr(um, y)); auto(p[0], p[1], math.atan2(-p[3] * sg, p[2] * sg) + math.pi * (hr(um, y, 'v') < .6) + .22 * (hr(um, 'v2') - .2), 10 + int(hr(um, y, 't') * (4 if qq else 1)), um, y)   # fuori dalle vie guardate a mano un modello solo: meno chiamate di disegno
                               
                        for y in range(1, int(lst // 1.0)): b_, a_ = pos(u0 + w * lst + y * lst / int(lst // 1.0), e + .5), pos(u0 + w * lst + y * lst / int(lst // 1.0), e + AUTO - .1); dec(0, .08, 0, 0, [a_[:2], b_[:2]])
                    elif h_ < piene:
                        p = pos(um + (hr(um, 'd') - .5) * max(0, lst - 4.9), e + 1.02 + .08 * (hr(um, 'e') - .5)); a_ = math.atan2(p[2], p[3]) + (math.pi if sg < 0 and not v['ow'] else 0) + (math.pi if hr(um, 'gira') < .08 else 0) + .03 * (hr(um, 's') - .5); auto(p[0], p[1], a_, int(hr(um, 't') * 4), *vid, um)
    # doppia linea al posto del tratteggio di mezzeria
    if q0.get('doppia') and v['rk'] >= 7 and not v['ow']:
        for o_ in (-.13, .13):
            g = ln.offset_curve(o_)
            zone = [Point(ZEB[w]).buffer(2.2) for w in ZK.query_ball_point((m.x, m.y), L / 2 + 5) if ln.distance(Point(ZEB[w])) < 2] + [VIE[o]['ln'].buffer(VIE[o]['hw'] + .5) for o in altre if VIE[o]['rk'] > 3 and VIE[o]['n'] != v['n'] and VIE[o]['ln'].distance(ln) < 1.5]
            if zone: g = g.difference(shapely.union_all(zone))
            for p in getattr(g, 'geoms', [g]):
                if p.geom_type == 'LineString' and p.length > 2:
                    c = list(p.simplify(.05).coords)
                    for w in range(0, len(c) - 1, 12): dec(0, .12, 0, 0, c[w:w + 13])
        togli_mezzeria(ln)
def togli_mezzeria(g, tol=.35):
    a, b, c, d = g.bounds
    for i in range(int((a - X0) // T) - 1, int((c - X0) // T) + 2):
        for j in range(int((b - Z0) // T) - 1, int((d - Z0) // T) + 2):
            r = R.get(f'{i}_{j}')
            if r is None: continue
            for n, e in enumerate(r.dec):
                if e[0] != 0 or e[2] not in (3.0, 4.5) or len(e) > 6 and e[6]: continue
                q = LineString(list(zip(e[5][::2], e[5][1::2])))
                if g.distance(q.interpolate(.5, normalized=True)) < tol and g.distance(Point(q.coords[0])) < 1.2: OUT[f'{i}_{j}']['no']['dec'].append(n)

def margini():
    """La riga bianca di margine di build_world.py (30 cm dentro il bordo, su ogni via) in città è un'eccezione: resta sulle vie che ce l'hanno
    dal vero (regole.margine per rango, o margine nella via) e mai davanti alla sosta. Fuori dall'abitato e sui ponti non si tocca."""
    at = STRtree(ASF) if ASF else None; mg = REG['margine']
    for k, r in R.items():
        for n, e in enumerate(r.dec):
            if e[0] != 0 or e[2] or abs(e[1] - .12) > .01 or len(e) > 6 and e[6] or len(e[5]) < 4: continue
            q = LineString(list(zip(e[5][::2], e[5][1::2])))
            if q.length < 1 or q.length > 1.9 and q.length < 2.1 and len(e[5]) == 4: continue
            m = q.interpolate(.5, normalized=True); m2 = q.interpolate(.2, normalized=True); v = None
            for o in VT.query(m.buffer(9)):
                w = VIE[o]
                if abs(w['ln'].distance(m) - w['hw'] + .3) < .16 and abs(w['ln'].distance(m2) - w['hw'] + .3) < .22: v = w; break
            if v is None or r.lc[min(80, int(round((m.y - r.oz) / 2.5)))][min(80, int(round((m.x - r.ox) / 2.5)))] != 0: continue
            q0 = regola(v['n'], m.x, m.y, '') or {}; tiene = q0['margine'] if 'margine' in q0 else hr(v['n'] or (round(m.x / 80), round(m.y / 80)), 'margine') < mg.get(str(v['rk']), 0)
            if not tiene: OUT[k]['no']['dec'].append(n); conta['margini tolti'] += 1; continue
            z = [ASF[w].buffer(.8) for w in at.query(q.buffer(.8), predicate='intersects')] if at is not None else []
            if not z: continue
            OUT[k]['no']['dec'].append(n); g = q.difference(shapely.union_all(z)); conta['margini accorciati'] += 1
            for p in getattr(g, 'geoms', [g]):
                if p.geom_type == 'LineString' and p.length > 2: dec(0, .12, 0, 0, list(p.coords), k)
def isolati():   # i pezzi di città chiusi fra le vie: ognuno ha il suo modo di fare i cortili
    g = shapely.polygonize([shapely.union_all([v['ln'] for v in VIE if v['rk'] >= 4])]); return [q for q in g.geoms if q.area > 60]
def cortile(iso, p, x, z):   # materiale di un cortile dall'isolato e dal palazzo più vicino
    c = REG['cortili'][comune(x, z)]; casa = p is not None and hr(round(p[0]), round(p[1]), 'corte') < .4
    if p is not None and p[2] > 900: return pesca([[11, .5], [9, .5]], hr(round(p[0]), round(p[1]), 'capannone'))   # capannoni e scuole: asfalto
    return pesca(c, hr(round(p[0]), round(p[1]), 'fondo')) if casa else pesca(c, hr(*iso, 'isolato'))
def incroci():   # STOP o precedenza dove una via minore sbocca su una maggiore
    for v in VIE:
        if v['rk'] not in (4, 5, 6, 7) or v['hw'] < 2.0 or v['ln'].length < 16: continue
        ln, L = v['ln'], v['ln'].length
        for capo in (0, 1):
            if v['ow'] and capo == 0: continue
            e = Point(ln.coords[-1 if capo else 0]); g = [VIE[o] for o in VT.query(e.buffer(.8), predicate='intersects') if VIE[o]['rk'] > v['rk'] and VIE[o]['rk'] >= 7]
            if not g or comune(e.x, e.y) != 'savona' and False: continue
            o = max(g, key=lambda q: q['hw']); x, z, tx, tz = (float(q[0]) for q in lungo(ln, L, np.array([L - o['hw'] if capo else o['hw']]))); fx, fz = (tx, tz) if capo else (-tx, -tz)   # f = verso l'incrocio
            pa = e.distance(Point(x, z)); d = pa
            while d < pa + 6 and o['ln'].distance(ln.interpolate(L - d if capo else d)) < o['hw'] + .5: d += .25
            dz = ZK.query((x, z))[0]; r_ = [ln.project(Point(ZEB[w])) for w in ZK.query_ball_point((e.x, e.y), 14) if ln.distance(Point(ZEB[w])) < 1.2]; zd = min([abs((L if capo else 0) - u) for u in r_], default=99)
            if L < d + 7: continue
            u = lambda q: tuple(float(w[0]) for w in lungo(ln, L, np.array([L - q if capo else q]))); rx, rz = -fz, fx; hw = v['hw']   # r = destra di chi arriva
            la, lb = (-hw + .25, hw - .25) if v['ow'] else (.12, hw - .25); fermo = SEGST.query((x, z))[0] < 10 or hr(v['n'], round(e.x), round(e.y), 'stop') < .45
            if max(abs(quota(*u(d)[:2]) - quota(*u(d + 5)[:2])), 0) > 1.2: continue
            if fermo:
                p = u(d + .25); dec(0, .45, 0, 0, [(p[0] + rx * la, p[1] + rz * la), (p[0] + rx * lb, p[1] + rz * lb)]); q = d + 2.3 if not d < zd < d + 4.5 else zd + 3.2
                if q + 2 < L: p = u(q); mc = (la + lb) / 2; segno('STOP', p[0] + rx * mc, p[1] + rz * mc, math.atan2(fx, fz), min(2.1, (lb - la) * .9), 1.6)
            else:
                p = u(d + .4); nt = max(3, round((lb - la) / .75))
                for w in range(nt): mc = la + (lb - la) * (w + .5) / nt; segno('TRI', p[0] + rx * mc, p[1] + rz * mc, math.atan2(fx, fz), .5, .7)

def fermate():
    for x, z in FER:
        L = [(VIE[o]['ln'].distance(Point(x, z)) - VIE[o]['hw'], o) for o in VT.query(Point(x, z).buffer(14)) if VIE[o]['rk'] >= 5]
        if not L: continue
        d, o = min(L); v = VIE[o]; ln = v['ln']
        if d > 4.5 or ln.length < 20: continue
        s = min(max(ln.project(Point(x, z)), 8), ln.length - 8); a = lungo(ln, ln.length, np.array([s])); tx, tz = float(a[2][0]), float(a[3][0]); px, pz = float(a[0][0]), float(a[1][0]); sg = 1 if (x - px) * -tz + (z - pz) * tx > 0 else -1
        f = lambda u, q: (lambda p: (float(p[0][0]) + -float(p[3][0]) * sg * q, float(p[1][0]) + float(p[2][0]) * sg * q))(lungo(ln, ln.length, np.array([u]))); hw = v['hw']; b = max(1.0, hw - 2.4)
        if cls(np.array([f(s - 6, hw - .4)[0], f(s + 6, hw - .4)[0]]), np.array([f(s - 6, hw - .4)[1], f(s + 6, hw - .4)[1]])).astype(int).min() & 1 == 0: continue
        for u in (s - 6, s + 6): dec(2, .12, 0, 0, [f(u, b), f(u, hw - .15)])
        zz = [f(s - 6 + q * 1.5, hw - .15 if q % 2 else hw - .75) for q in range(9)]; dec(2, .12, 0, 0, zz); dec(2, .12, .9, .6, [f(u, b) for u in np.linspace(s - 6, s + 6, 5)])
        al = math.atan2(tx, tz) if sg > 0 else math.atan2(-tx, -tz); p = f(s - 2.5 * sg, (b + hw - .7) / 2); segno('BUS', *p, al, 1.5, 2.4)

def minuti():   # tombini in corsia, caditoie lungo il cordolo
    for v in VIE:
        ln, L = v['ln'], v['ln'].length
        if v['rk'] < 5 or not v['n'] or L < 20: continue
        s = np.arange(6 + 10 * hr(v['n'], L, 'cad'), L - 4, 24.0)
        for n, u in enumerate(s):
            p = [float(q[0]) for q in lungo(ln, L, np.array([u]))]; al = math.atan2(p[2], p[3])
            if int(cls(np.array([p[0]]), np.array([p[1]]))[0]) & 65 != 1: continue
            for sg in (1, -1):
                if hr(L, n, sg) < .75: segno('CAD', p[0] - p[3] * sg * (v['hw'] - .32), p[1] + p[2] * sg * (v['hw'] - .32), al, .42, .75)
            if hr(L, n, 'tom') < .55: o = (hr(L, n, 'l') - .5) * v['hw'] * 1.1; segno('TOM', p[0] - p[3] * o, p[1] + p[2] * o, al + hr(L, n), .72, .72)

def stalli_vecchi():
    """La sosta in fila di build_world.py (trattini da 2 m ogni 5,6): dov'era finita sul marciapiede o sulla fascia vuota, sotto ci va l'asfalto."""
    L = []
    for k, r in R.items():
        via = set(OUT[k]['no']['dec']) if k in OUT else ()
        for n, q in enumerate(r.dec):
            p = q[5]
            if len(p) == 4 and not q[2] and abs(q[1] - .12) < .02 and n not in via and 1.8 < math.hypot(p[2] - p[0], p[3] - p[1]) < 2.2: L.append(p)
    if not L: return
    L = np.array(L, float); L = L[np.unique(np.round(L, 1), axis=0, return_index=True)[1]]; u = L[:, 2:] - L[:, :2]; u /= np.hypot(*u.T)[:, None]
    for a, b in sorted(cKDTree(L[:, :2]).query_pairs(6.2)):
        d = L[b, :2] - L[a, :2]; l = np.hypot(*d)
        if l < 5 or u[a] @ u[b] < .96 or abs(d @ u[a]) > 1.0 or abs(d @ u[b]) > 1.0: continue
        t = d / l; dentro = [L[a, :2] - u[a] * .45 - t * .1, L[b, :2] - u[b] * .45 + t * .1, L[b, :2] + u[b] * 2.12 + t * .1, L[a, :2] + u[a] * 2.12 - t * .1]
        g = Polygon(dentro).buffer(0)
        if g.area > 8: ASF.append(g); conta['stalli vecchi sull\'asfalto'] += 1

def zebrate():
    for q in CFG['zebrate']:
        ln = LineString(q['p']); w = q['w'] / 2; L = ln.length
        strisce = [Point(ZEB[e]).buffer(2.3) for e in ZK.query_ball_point(ln.centroid.coords[0], L) if ln.distance(Point(ZEB[e])) < 9]; via_ = shapely.union_all([box(-1, -1, 1, 1)] if not strisce else strisce)
        for e in range(len(ZEB)):   # le strisce pedonali la interrompono per tutta la loro larghezza
            if strisce and Point(ZEB[e]).distance(ln) < 9: b_ = next(z for r_ in R.values() for z in r_.zeb if z[0] == ZEB[e][0] and z[1] == ZEB[e][1]); c_, s_ = math.cos(b_[2]), math.sin(b_[2]); via_ = via_.union(LineString([(b_[0] - c_ * b_[3] / 2, b_[1] + s_ * b_[3] / 2), (b_[0] + c_ * b_[3] / 2, b_[1] - s_ * b_[3] / 2)]).buffer(2.1, cap_style='flat'))
        for o in (w, -w):
            g = ln.offset_curve(o).difference(via_)
            for p in getattr(g, 'geoms', [g]):
                if p.length > 1: dec(0, .12, 0, 0, list(p.coords))
        for s in np.arange(1.2, L - 1, 2.6):
            a, b = [ln.interpolate(min(L, max(0, u))) for u in (s - .45, s + .45)]; tx, tz = (b.x - a.x) / .9, (b.y - a.y) / .9; g = LineString([(a.x + tz * w, a.y - tx * w), (b.x - tz * w, b.y + tx * w)])
            if not g.intersects(via_): dec(0, .42, 0, 0, list(g.coords))
        togli_mezzeria(ln, 1.0)

def pettini():   # posti in fila uno accanto all'altro, dalla linea p in là (lato: 1 a destra di chi la percorre): auto o moto
    for n, q in enumerate(CFG['pettini']):
        (ax, az), (bx, bz) = q['p']; L = math.hypot(bx - ax, bz - az); ux, uz = (bx - ax) / L, (bz - az) / L; rx, rz = -uz * q.get('lato', 1), ux * q.get('lato', 1); mo = q.get('tipo') == 'moto'; w = q.get('w', .95 if mo else 2.4); lu = q.get('lung', 2.2 if mo else 4.7); N_ = int(L // w)
        if q.get('asfalto'): ASF.append(Polygon([(ax - rx * .1, az - rz * .1), (bx - rx * .1, bz - rz * .1), (bx + rx * lu, bz + rz * lu), (ax + rx * lu, az + rz * lu)]).buffer(0))
        for e in range(N_ + 1):
            if mo and e % 4 and e < N_: continue
            x, z = ax + ux * e * w, az + uz * e * w; dec(q.get('col', 0), .1, 0, 0, [(x + rx * .1, z + rz * .1), (x + rx * lu, z + rz * lu)])
        dec(q.get('col', 0), .1, 0, 0, [(ax + rx * lu, az + rz * lu), (ax + ux * N_ * w + rx * lu, az + uz * N_ * w + rz * lu)])
        for e in range(N_):
            if hr(n, e, 'pettine') < q.get('piene', .8): auto(ax + ux * (e + .5) * w + rx * lu * .5, az + uz * (e + .5) * w + rz * lu * .5, math.atan2(rx, rz) + math.pi * (hr(n, e, 'v') < .5) + (.16 * (hr(n, e, 'g') - .3) if mo else 0), (10 if mo else 0) + int(hr(n, e, 't') * 4), n, e)

# ---------------------------------------------------------------- un riquadro: riempimento, materiali, cordoli
CR = cv2.getStructuringElement(cv2.MORPH_CROSS, (3, 3)); QU = np.ones((3, 3), np.uint8)
def passi(seme, libero, mt):   # distanza in metri camminando sul libero
    cur = seme.astype(np.uint8); lb = libero.astype(np.uint8); dd = np.full(cur.shape, 99, np.float32); dd[seme] = 0
    for n in range(1, int(mt / PX) + 1):
        new = cv2.dilate(cur, CR if n % 2 else QU) & lb & (1 - cur)
        if not new.any(): break
        dd[new > 0] = n * PX; cur |= new
    return dd
def mosaico(i, j):
    m = MG // 2; n = TPX + 2 * m; a = np.zeros((n, n, 3), np.uint8); a[..., 2] = 128
    for e in (-1, 0, 1):
        for f in (-1, 0, 1):
            o = orig(f'{i + e}_{j + f}')
            if o is None: continue
            x0, y0 = m + e * TPX, m + f * TPX; ax, ay = max(0, x0), max(0, y0); bx, by = min(n, x0 + TPX), min(n, y0 + TPX); a[ay:by, ax:bx] = o[ay - y0:by - y0, ax - x0:bx - x0]
    return a
def sdf(m):
    if not m.any(): return np.zeros((TPX, TPX), np.float32)
    if m.all(): return np.full((TPX, TPX), 255, np.float32)
    u = m.astype(np.uint8); d = np.where(m, cv2.distanceTransform(u, cv2.DIST_L2, 5) - .5, .5 - cv2.distanceTransform(1 - u, cv2.DIST_L2, 5))[MG:-MG, MG:-MG] * PX
    return np.clip(128 + d.reshape(TPX, 2, TPX, 2).mean((1, 3)) * 127 / SDR, 0, 255)
def liscia(m, giro):   # i cambi di materiale durano almeno 1,5 m lungo il cordolo
    m = m.copy(); n = len(m); c = np.nonzero(m != np.roll(m, 1))[0]
    for a, b in zip(c, np.r_[c[1:], c[:1] + n]):
        if b - a < 3: m[np.arange(a, b) % n] = m[a - 1]
    return m
def compatta(c, ox, oz):   # centimetri dall'angolo del riquadro, poi differenze
    q = np.round((np.asarray(c, float)[:, :2] - (ox, oz)) * 100).astype(int); return np.r_[q[:1], np.diff(q, axis=0)].ravel().tolist()
def tieni(c, tol):   # Douglas-Peucker su x, z e larghezza: quali punti restano
    k = np.zeros(len(c), bool); k[[0, -1]] = True; S = [(0, len(c) - 1)]
    while S:
        a, b = S.pop()
        if b - a < 2: continue
        d = c[b] - c[a]; L = d @ d; p = c[a + 1:b] - c[a]; u = np.clip(p @ d / L, 0, 1)[:, None] if L > 1e-9 else 0; e = np.linalg.norm(p - u * d, axis=1); i = int(e.argmax())
        if e[i] > tol: i += a + 1; k[i] = True; S += [(a, i), (i, b)]
    return k
def rle(a):
    v = a.ravel(); c = np.r_[0, np.nonzero(np.diff(v))[0] + 1, len(v)]; return [int(q) for a_, b_ in zip(c[:-1], c[1:]) for q in (v[a_], b_ - a_)]

def riquadro(k):
    r = R[k]; i, j, ox, oz = r.i, r.j, r.ox, r.oz; tb = box(ox, oz, ox + T, oz + T); tm = tb.buffer(MG * PX, join_style='mitre'); o = OUT.get(k) or dict(dec=[], cars=[], sg=[], ai=[], sw=[], no=dict(dec=[], trees=[]), pr=[])
    mo = mosaico(i, j); N = HP + 2 * MG; hi = cv2.resize(mo, (N, N), interpolation=cv2.INTER_LINEAR); K = 1 / PX; dis = lambda g, sp=0: disegna(g, ox, oz, K, MG, N, 1, sp) > 0
    A0 = hi[..., 0] >= 128; P0 = hi[..., 1] >= 128; B = hi[..., 2]; A, P = A0.copy(), P0.copy()
    lc = np.zeros((N, N), np.uint8) + 9; xi = ((np.arange(N) - MG + .5) * PX) / 2.5
    for e in (-1, 0, 1):
        for f in (-1, 0, 1):
            q = R.get(f'{i + e}_{j + f}')
            if q is None: continue
            u = xi - e * 80; w = xi - f * 80; mu, mw = (u >= 0) & (u < 80), (w >= 0) & (w < 80)
            if mu.any() and mw.any(): lc[np.ix_(mw, mu)] = q.lc[np.round(w[mw]).astype(int)][:, np.round(u[mu]).astype(int)]
    U = lc == 0
    pal = dis([PAL[q] for q in PALT.query(tm)]); mur = dis([MUR[q] for q in MURT.query(tm)], 2)
    ae = [(q, Polygon(q['r'])) for q in CFG['aree']]; ae = [(q, p) for q, p in ae if p.intersects(tm)]
    asf = [p for p in ASF_T.geometries[ASF_T.query(tm)]] if ASF else []
    if asf: m = dis(asf) & ~pal; A |= m; P &= ~m
    CO = np.zeros((N, N), bool); ST_ = CO.copy()
    for q, p in ae:
        if q.get('suolo') == 'pave': m = dis([p]) & ~A0 & ~pal; P |= m; B = np.where(m, 128, B)
    # strisce che passano sopra un'isola di pavimentazione: sotto ci va l'asfalto; e una toppa d'asfalto chiusa nei cubetti di porfido diventa porfido
    for q in ZK.query_ball_point((ox + 100, oz + 100), 175):
        zx, zz, za, zw = ZEBD[q]; c_, s_ = math.cos(za), math.sin(za); u = np.arange(-zw / 2 + .2, zw / 2 - .1, PX / 2); w = np.arange(-1.75, 1.76, PX / 2); X = zx - c_ * u[:, None] + s_ * w; Z = zz + s_ * u[:, None] + c_ * w   # u lungo l'attraversamento, w lungo la via
        ix = ((X - ox) / PX + MG).astype(int); iz = ((Z - oz) / PX + MG).astype(int)
        if ix.min() < 0 or iz.min() < 0 or ix.max() >= N or iz.max() >= N: continue
        a = A[iz, ix]; dentro = np.logical_or.accumulate(a, 0) & np.logical_or.accumulate(a[::-1], 0)[::-1] & ~a & ~pal[iz, ix]
        if dentro.mean() > .04: A[iz[dentro], ix[dentro]] = True; P[iz[dentro], ix[dentro]] = False
    por = (B < 60) & A
    if por.sum() * PX * PX > 60:
        cor = dis([VIE[q]['ln'].buffer(VIE[q]['hw'] + .4) for q in VT.query(tm) if VIE[q]['rk'] >= 5 and VIE[q]['n']]); nc, lb, sta, _ = cv2.connectedComponentsWithStats((A & ~por & ~cor).astype(np.uint8), connectivity=4)
        for q in range(1, nc):
            if sta[q, 4] * PX * PX > 1200: continue
            x_, y_, w_, h_ = sta[q, :4]; sl = np.s_[max(0, y_ - 2):y_ + h_ + 2, max(0, x_ - 2):x_ + w_ + 2]; m = lb[sl] == q; bo = (cv2.dilate(m.astype(np.uint8), QU) > 0) & ~m & A[sl]
            if bo.sum() > 8 and (bo & por[sl]).sum() > .5 * bo.sum(): B = B.copy() if not B.flags.writeable else B; B[sl][m] = 0; ST_[sl][m] = True
    verde = (B > 200) & ~A & ~P; terra = (B < 60) & ~A & ~P
    if U.any() and (A | P).any():
        # macchioline di prato lungo la strada (chiome viste dall'alto): non sono aiuole
        dA0 = cv2.distanceTransform((~A).astype(np.uint8), cv2.DIST_L2, 5) * PX
        nc, lab, sta, _ = cv2.connectedComponentsWithStats(verde.astype(np.uint8), connectivity=8); ar = sta[:, cv2.CC_STAT_AREA] * PX * PX; piccole = np.zeros(nc, bool)
        for q in range(1, nc):
            if ar[q] < 34:
                x_, y_, w_, h_ = sta[q, :4]; s_ = np.s_[y_:y_ + h_, x_:x_ + w_]; piccole[q] = dA0[s_][lab[s_] == q].min() < 5
        finto = piccole[lab] & U; verde &= ~finto
        liberi = U & ~A & ~P & ~verde & ~terra & ~pal & ~mur; cx = [c for c in CXA if c.intersects(tm)]
        if cx: liberi &= ~dis(cx)
        ost = pal | mur; dA, dP, dO = passi(A, liberi, 8), passi(P, liberi, 8), passi(ost, liberi, 5)
        pieno = liberi & ((dA + dP <= 8.6) | (dP + dO <= 5.2) | (dA + dO <= 4.6))
        resto = liberi & ~pieno; nc, lab, sta, _ = cv2.connectedComponentsWithStats(resto.astype(np.uint8), connectivity=4)
        x_, y_, w_, h_ = sta[:, 0], sta[:, 1], sta[:, 2], sta[:, 3]; chiuse = (sta[:, 4] * PX * PX < 70) & (x_ > 0) & (y_ > 0) & (x_ + w_ < N) & (y_ + h_ < N); chiuse[0] = False
        tocca = np.zeros(nc, bool); tocca[np.unique(lab[cv2.dilate((A | P | pieno).astype(np.uint8), QU) > 0])] = True; pieno |= (chiuse & tocca)[lab]   # non le stanze dei ruderi, chiuse da muri
        pieno &= cv2.morphologyEx((pieno | A | P | ost).astype(np.uint8), cv2.MORPH_OPEN, CR) > 0
        P |= pieno; P |= (cv2.dilate(P.astype(np.uint8), QU, iterations=4) > 0) & pal & U; P |= (cv2.dilate(P.astype(np.uint8), QU, iterations=1) > 0) & mur & U
        B = np.where(finto & P, 128, B); CO = (cv2.GaussianBlur(U.astype(np.float32), (0, 0), 10) > .5) & ~A & ~P & ~verde & ~terra & ~pal & ~mur   # il bordo dell'abitato è a scalini di 2,5 m: qui si arrotonda
        if cx: CO &= ~dis(cx)
        CO = cv2.morphologyEx(CO.astype(np.uint8), cv2.MORPH_OPEN, QU) > 0
        CO |= (cv2.dilate(CO.astype(np.uint8), QU, iterations=3) > 0) & (mur | pal) & ~P & ~A
    # materiali: la via più vicina (al bordo, non all'asse)
    n2 = 256 + 64; k2 = 256 / T; lab = np.full((n2, n2), -1, np.int32); PAL2, idx = [], {}
    def tav(m, a, corte=0):
        a = int(round(a / 3) * 3) % 180; q = idx.get((m, a, corte))
        if q is None: q = idx[(m, a, corte)] = len(PAL2); PAL2.append([m, a, 1] if corte else [m, a])
        return q
    t2 = tb.buffer(25)
    def linea(ln, w, m):
        for g in getattr(c_ := ln.intersection(t2), 'geoms', [c_]):
            if g.geom_type != 'LineString' or g.length < .5: continue
            c = np.array(g.simplify(1.2).coords)
            for a, b in zip(c[:-1], c[1:]):
                q = tav(m, math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))); f = lambda p: tuple(int(round(((p[e] - (ox, oz)[e]) * k2 + 32 - .5) * 16)) for e in (0, 1)); cv2.line(lab_, f(a), f(b), q + 1, max(1, int(round(2 * w * k2))), cv2.LINE_8, 4)
    lab_ = np.zeros((n2, n2), np.int32)
    ps = [PED[q] for q in PEDT.query(t2)]
    for g, w, m, nuda in ps:
        if nuda: linea(g, w / 2, m)
    if lab_.any():   # un sentiero senza nome accanto a una via ne prende il materiale: se no il passaggio resta una toppa in mezzo alla pavimentazione
        vie_ = [VIE[q]['ln'].buffer(VIE[q]['hw'] + 11) for q in VT.query(t2) if VIE[q]['rk'] >= 5 and VIE[q]['n']] + [g.buffer(w + 6) for g, w, m, nuda in ps if not nuda]
        if vie_: lab_[disegna(vie_, ox, oz, k2, 32, n2, 1) > 0] = 0
    for q in sorted(VT.query(t2), key=lambda q: VIE[q]['rk']):
        v = VIE[q]; c = v['ln'].interpolate(v['ln'].project(tb.centroid)); reg = regola(v['n'], c.x, c.y, '')
        if v['rk'] < 4 and not v['n']: continue
        linea(v['ln'], v['hw'], reg['mat'] if reg and 'mat' in reg else materiale(v['n'], *v['ln'].interpolate(.5, normalized=True).coords[0], 'grandi' if v['rk'] >= 7 else 'vie'))
    for g, w, m, nuda in ps:
        if not nuda: linea(g, w / 2, m)
    if lab_.any(): _, ind = ndimage.distance_transform_edt(lab_ == 0, return_indices=True); lab_ = lab_[ind[0], ind[1]] - 1
    else: lab_[:] = tav(pesca(REG[comune(ox + 100, oz + 100)]['vie'], .1), 0)
    u_ = np.unique(lab_)   # i confini fra due pavimentazioni sono linee pulite, non serpentine
    if len(u_) > 1: lab_ = u_[np.argmax([cv2.GaussianBlur((lab_ == q).astype(np.float32), (0, 0), 3.2) for q in u_], 0)].astype(lab_.dtype)
    for q, p in ae:
        a = q.get('ang')
        if a is None: c = np.array(p.minimum_rotated_rectangle.exterior.coords); e = max(range(2), key=lambda e: np.hypot(*(c[e + 1] - c[e]))); a = math.degrees(math.atan2(c[e + 1][1] - c[e][1], c[e + 1][0] - c[e][0]))
        m = disegna([p.buffer(.5)], ox, oz, k2, 32, n2, 1) > 0; lab_[m] = tav(q['mat'], a)
    m2 = np.array([q[0] == 2 for q in PAL2])[lab_]   # corso Mazzini: gli angoli con le altre vie sono tutti di porfido
    if m2.any() and not m2.all():
        k_ = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)); g_ = (cv2.dilate(m2.astype(np.uint8), k_) > 0) & (cv2.dilate((~m2).astype(np.uint8), k_) > 0); rm = m2 & ~g_; g_ |= rm & (cv2.morphologyEx(rm.astype(np.uint8), cv2.MORPH_OPEN, np.ones((4, 4), np.uint8)) == 0) & (cv2.dilate(g_.astype(np.uint8), k_) > 0); a2 = next(q[1] for q in PAL2 if q[0] == 2); lab_[g_] = tav(13, a2)
    # toppe: pezzi di pavimentazione sotto i 100 m² di un altro materiale passano a quello che li circonda
    if P.any():
        pv = cv2.resize(cv2.copyMakeBorder(P.astype(np.uint8), *[max(0, 32 * HP // 256 - MG)] * 4, cv2.BORDER_REPLICATE), None, fx=256 / HP, fy=256 / HP, interpolation=cv2.INTER_AREA); q = (pv.shape[0] - n2) // 2; pv = pv[q:q + n2, q:q + n2] > 0; fisse = np.zeros((n2, n2), bool)
        for q, p in ae: fisse |= disegna([p.buffer(.5)], ox, oz, k2, 32, n2, 1) > 0
        if m2.any(): fisse |= np.array([q[0] == 13 for q in PAL2])[lab_]   # gli angoli di porfido di corso Mazzini restano
        for soglia in (15, 65, 160):
            M_ = np.array([q[0] for q in PAL2])[lab_]; pic = np.zeros((n2, n2), bool)
            for mm in np.unique(M_[pv]):
                nc, lb, sta, _ = cv2.connectedComponentsWithStats(((M_ == mm) & pv).astype(np.uint8), connectivity=4); pq = sta[:, 4] < soglia; pq[0] = False; pic |= pq[lb]
            pic &= ~fisse; buoni = pv & ~pic
            if not pic.any() or not buoni.any(): break
            dn, ind = ndimage.distance_transform_edt(~buoni, return_indices=True); v = pic & (dn < 5 + soglia // 16); lab_[v] = lab_[ind[0][v], ind[1][v]]
    if CO.any():   # cortili
        cp = cv2.resize(CO.astype(np.uint8) * 255, None, fx=256 / HP, fy=256 / HP, interpolation=cv2.INTER_AREA); q = (n2 - cp.shape[0]) // 2; cp = cp[-q:-q + n2, -q:-q + n2] if q < 0 else cv2.copyMakeBorder(cp, q, q, q, q, cv2.BORDER_CONSTANT); cp = cp > 100
        bl = np.zeros((n2, n2), np.int32); qi = PALT.query(t2); f = lambda c: np.round(((np.asarray(c)[:, :2] - (ox, oz)) * k2 + 32 - .5) * 16).astype(np.int32)
        for n_, q in enumerate(qi):
            for g in getattr(PAL[q], 'geoms', [PAL[q]]): cv2.fillPoly(bl, [f(g.exterior.coords)], n_ + 1, cv2.LINE_8, 4)
        if bl.any(): dn, ind = ndimage.distance_transform_edt(bl == 0, return_indices=True); vic = bl[ind[0], ind[1]]
        else: dn = np.full((n2, n2), 99.); vic = bl
        vic = np.where(dn * T / 256 > 20, 0, vic); iso = np.zeros((n2, n2), np.int32); qb = ISOT.query(t2)
        for n_, q in enumerate(qb): cv2.fillPoly(iso, [f(ISO_[q].exterior.coords)], n_ + 1, cv2.LINE_8, 4)
        fer = [LineString(list(zip(e[5][::2], e[5][1::2]))).buffer(5.5) for e_ in (-1, 0, 1) for f_ in (-1, 0, 1) if f'{i + e_}_{j + f_}' in R for e in R[f'{i + e_}_{j + f_}'].dec if e[0] == 3]
        fer = disegna(fer, ox, oz, k2, 32, n2, 1) > 0 if fer else np.zeros((n2, n2), bool)
        PRT = np.zeros((n2, n2), np.uint8)
        for c_ in np.unique((iso * 4096 + vic)[cp]):
            b_, v_ = divmod(int(c_), 4096); m = cp & (iso == b_) & (vic == v_); pz = None; a_ = 0
            if v_:
                g = PAL[qi[v_ - 1]]; o_ = g.representative_point(); pz = (o_.x, o_.y, g.area); e = np.array(g.minimum_rotated_rectangle.exterior.coords); u = max(range(2), key=lambda q: np.hypot(*(e[q + 1] - e[q]))); a_ = math.degrees(math.atan2(e[u + 1][1] - e[u][1], e[u + 1][0] - e[u][0]))
            g = ISO_[qb[b_ - 1]].centroid if b_ else None; mt_ = cortile((round(g.x), round(g.y)) if b_ else (round(ox / 200), round(oz / 200), 'fuori'), pz, *(pz[:2] if pz else (ox + 100, oz + 100)))
            muro = m & (dn * T / 256 < 1.7) if mt_ in (PRATO, 18) else None
            if mt_ == PRATO: PRT[m] = 255; PRT[muro] = 0
            else: lab_[m] = tav(mt_, a_, 1)
            if muro is not None: lab_[muro] = tav(19, a_, 1)   # il giro di quadrotti attorno alla casa
        m = cp & fer; PRT[m] = 0; lab_[m] = tav(18, 0, 1)
        PRT = cv2.resize(cv2.GaussianBlur(PRT, (0, 0), 1.0), (int(n2 * HP / 256),) * 2, interpolation=cv2.INTER_LINEAR); q = 32 * HP // 256 - MG; PRT = PRT[q:q + N, q:q + N] if q >= 0 else cv2.copyMakeBorder(PRT, -q, -q, -q, -q, cv2.BORDER_REPLICATE); PRT = CO & (PRT > 127); CO &= ~PRT
    else: PRT = CO
    MT = lab_[32:-32, 32:-32]; MAT = np.array([q[0] for q in PAL2]); ANG = np.array([q[1] for q in PAL2])
    HM = cv2.resize(MAT[lab_].astype(np.uint8), (int(n2 * HP / 256),) * 2, interpolation=cv2.INTER_NEAREST); q = 32 * HP // 256; HM = cv2.copyMakeBorder(HM, max(0, MG - q), max(0, MG - q), max(0, MG - q), max(0, MG - q), cv2.BORDER_REPLICATE); q = (HM.shape[0] - N) // 2; HM = HM[q:q + N, q:q + N]
    P &= ~(pal & np.isin(HM, (6, 8)))          # ardesia e mosaico: il bordo di ciottoli segue i muri
    # angoli arrotondati anche nella mappa delle superfici, come i cordoli che ci passano sopra: se no la pavimentazione spunta in strada
    if P.any():
        m = cv2.GaussianBlur(A.astype(np.float32), (0, 0), 3.0) > .5; m &= ~pal; d_ = cv2.morphologyEx((m != A).astype(np.uint8), cv2.MORPH_OPEN, CR) > 0; d_ &= (cv2.dilate(P.astype(np.uint8), QU, iterations=3) > 0) & U & ~pal & ~mur
        A = np.where(d_, m, A); P = np.where(d_, ~m, P)
    # superfici nuove: dove non cambia niente i pixel restano quelli di prima
    nuovo = orig(k).copy(); m0 = np.s_[MG:-MG, MG:-MG]
    for ch, a, b in ((0, A0, A), (1, P0, P)):
        c = a != b
        if not c.any(): continue
        v = cv2.dilate(c.astype(np.uint8), np.ones((13, 13), np.uint8)) > 0; v = v[m0].reshape(TPX, 2, TPX, 2).any((1, 3)); v2 = sdf(b).round().astype(np.uint8); nuovo[..., ch] = np.where(v & (np.abs(v2.astype(int) - nuovo[..., ch]) > 6), v2, nuovo[..., ch])
    b = nuovo[..., 2]; am = (nuovo[..., 0] >= 128) | (nuovo[..., 1] >= 128); vm = (orig(k)[..., 0] >= 128) | (orig(k)[..., 1] >= 128); b[am & ~vm] = 128
    porf = HM[m0][::2, ::2]; b[(nuovo[..., 1] >= 128) & (nuovo[..., 0] < 128) & np.isin(porf, (8, 9)) & (b < 60)] = 128
    if ST_.any(): b[ST_[m0][::2, ::2] & (nuovo[..., 0] >= 128)] = 0
    if CO.any(): v = np.minimum(sdf(P | CO), 141).round().astype(np.uint8); v[~cv2.dilate(CO[m0].astype(np.uint8).reshape(TPX, 2, TPX, 2).max((1, 3)), np.ones((5, 5), np.uint8)).astype(bool)] = 0; nuovo[..., 1] = np.maximum(nuovo[..., 1], v); b[(CO[m0].reshape(TPX, 2, TPX, 2).mean((1, 3)) > .5) & (nuovo[..., 0] < 128)] = 128
    if PRT.any(): v = PRT[m0].reshape(TPX, 2, TPX, 2).mean((1, 3)); b[:] = np.where(v > 0, np.maximum(b, 128 + 127 * v), b).astype(np.uint8)
    # cordoli: il bordo dell'asfalto dove di là c'è pavimentazione
    sw = []; PW = P & ~A & ~pal & ~mur; PV = PW & ~dis([COR[q] for q in CORT.query(tm)])
    if A.any() and PV.any():
        cc, _ = cv2.findContours(A.astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        zk = [ZEB[q] for q in ZK.query_ball_point((ox + 100, oz + 100), 160)] if len(ZEB) else []; zk = cKDTree(zk) if len(zk) else None
        tun = [tuple(p) for tu in r.tu for p in zip(tu['p'][::3], tu['p'][2::3])]; tun = cKDTree(tun) if tun else None
        dAs = cv2.distanceTransform((~A).astype(np.uint8), cv2.DIST_L2, 5) * PX
        for c in cc:
            c = c[:, 0, :].astype(np.float32); n = len(c)
            if n < 24: continue
            s = ndimage.gaussian_filter1d(c, 1.8, axis=0, mode='wrap'); s = s[::3]; n = len(s); t_ = np.roll(s, -1, 0) - np.roll(s, 1, 0); t_ /= np.hypot(*t_.T)[:, None] + 1e-6; nn = np.c_[-t_[:, 1], t_[:, 0]]
            g = lambda M, p: M[np.clip(np.round(p[:, 1]).astype(int), 0, N - 1), np.clip(np.round(p[:, 0]).astype(int), 0, N - 1)]
            if g(A, s + nn * 3).mean() > .5: nn = -nn; destra = False
            else: destra = True
            s = s + nn * .5; W = np.zeros(n, np.float32); vivo = np.ones(n, bool); oltre = np.zeros(n, bool)
            for d in np.arange(.5, 3.6, .25):
                p = s + nn * d * K; vivo &= g(PV, p) & (g(dAs, p) >= d * .86 - .12);   # oltre la metà di un'isola tocca al cordolo di fronte
                W[vivo] = d
            W = np.minimum(W + .12, 3.0)
            wx, wz = ox + (s[:, 0] - MG + .5) * PX, oz + (s[:, 1] - MG + .5) * PX; nella = (wx >= ox) & (wx < ox + T) & (wz >= oz) & (wz < oz + T); nella |= np.roll(nella, 1) | np.roll(nella, -1); ok = (W >= .5) & nella
            if not ok.any(): continue
            if zk is not None: ok &= zk.query(np.c_[wx, wz])[0] > 0; dz_, iz = zk.query(np.c_[wx, wz], k=min(3, zk.n)); dz_ = np.atleast_2d(dz_.T).T; iz = np.atleast_2d(iz.T).T
            for q in r.zeb + [q for e in (-1, 0, 1) for f in (-1, 0, 1) if e or f for q in (R[f'{i + e}_{j + f}'].zeb if f'{i + e}_{j + f}' in R else [])]:   # davanti alle strisce il marciapiede scende
                dx, dz = wx - q[0], wz - q[1]; ok &= ~((np.abs(dx * math.sin(q[2]) + dz * math.cos(q[2])) < 1.8) & (np.abs(dx * math.cos(q[2]) - dz * math.sin(q[2])) < q[3] / 2 + 3.4))
            if tun is not None: ok &= tun.query(np.c_[wx, wz])[0] > 12
            for e in np.nonzero(ok)[0]:   # niente gradini: il piano di là deve essere quello della strada
                q = quota(wx[e], wz[e])
                while W[e] >= .5 and max(abs(quota(wx[e] + nn[e, 0] * W[e] * w, wz[e] + nn[e, 1] * W[e] * w) - q) - .1 * W[e] * w for w in (.5, 1)) > .1: W[e] -= .3
                if W[e] < .5: ok[e] = False
            giro = bool(ok.all()); W = ndimage.gaussian_filter1d(ndimage.minimum_filter1d(np.where(ok, W, 9), 5, mode='wrap'), 1.2, mode='wrap'); W = np.minimum(W, 3.0); oltre = g(PW, s + nn * (W + .25)[:, None] * K) | g(PW, s + nn * (W + .6)[:, None] * K) | g(PW, s + nn * (W + 1)[:, None] * K)
            mt = lab_[np.clip(((wz - oz) * k2 + 32).astype(int), 0, n2 - 1), np.clip(((wx - ox) * k2 + 32).astype(int), 0, n2 - 1)]; mt = liscia(mt, giro)
            z0 = int(np.nonzero(~ok)[0][0]) if not giro else next((q for q in range(n) if mt[q] != mt[q - 1]), 0); ok, W, mt, oltre, wx, wz, nella = (np.roll(q, -z0, 0) for q in (ok, W, mt, oltre, wx, wz, nella)); uno = giro and (mt == mt[0]).all()
            for a, b in tratti(ok):
                Lt = np.hypot(np.diff(wx[a:b + 1]), np.diff(wz[a:b + 1])).sum()
                if Lt < 1.6 or np.median(W[a:b + 1]) < .7: continue
                e = a
                while e <= b:
                    f = e
                    while f < b and mt[f + 1] == mt[e]: f += 1
                    v = np.arange(e, min(b, f + 1) + 1)
                    if uno: v = np.r_[v, 0]
                    elif giro and f == b: v = np.r_[v, 0]
                    if len(v) > 1:
                        c = np.c_[wx[v], wz[v], W[v] * .35]; t = tieni(c, .06); w = np.where(oltre[v], -1, 1) * np.round(W[v], 2); cambia = np.nonzero(np.diff(oltre[v]))[0]; t[cambia] = True; t[np.minimum(cambia + 1, len(v) - 1)] = True
                        fl = (4 if uno else 0) + (1 if e == a and not giro and nella[a - 1] else 0) + (2 if f == b and not giro and nella[(b + 1) % n] else 0); c, w = c[t], w[t]
                        if not destra: c, w = c[::-1], w[::-1]; fl = fl & 4 | (fl & 1) << 1 | (fl & 2) >> 1
                        sw.append([int(MAT[mt[e]]), [int(round(q * 10)) or 1 for q in w.tolist()], compatta(c, ox, oz), int(ANG[mt[e]]), fl])
                    e = f + 1
    for x, z, a, l, w in AIU:
        if not (ox <= x < ox + T and oz <= z < oz + T): continue
        fx, fz = math.sin(a), math.cos(a); rx, rz = -fz, fx   # la striscia ha il cordolo a sinistra e la terra a destra
        sw.append([12, [round(w * 10)] * 2, compatta([(x - fx * l / 2 - rx * w / 2, z - fz * l / 2 - rz * w / 2), (x + fx * l / 2 - rx * w / 2, z + fz * l / 2 - rz * w / 2)], ox, oz), int(round(math.degrees(math.atan2(fz, fx)))) % 180, 0]); o['ai'].append([*F2(x, z), round(a, 3), l, round(w, 2)])
    d = json.load(open(os.path.join(D, 't', k + '.json'))); usa = np.unique(MT); mappa = {int(q): e for e, q in enumerate(usa)}; mtc = np.vectorize(mappa.get)(MT).ravel()
    vede = cv2.dilate(((nuovo[..., 1] > 60)).astype(np.uint8).reshape(256, 2, 256, 2).max((1, 3)), np.ones((5, 5), np.uint8)).ravel() > 0   # dove non c'è pavimentazione vale quello di prima: file più corto
    if vede.any(): mtc = mtc[np.maximum.accumulate(np.where(vede, np.arange(65536), np.argmax(vede)))]
    su = dict(mt=[[PAL2[q] for q in usa], rle(mtc)], sw=sw, dec=o['dec'], cars=o['cars'], sg=o['sg'], ai=o['ai'], pr=o['pr'], no={a: sorted(set(map(lambda q: tuple(q) if isinstance(q, list) else q, b))) for a, b in o['no'].items() if b})
    # auto di prima finite sul marciapiede nuovo o dentro un'aiuola
    if not (P0 | A0).any(): su = None
    d.pop('su', None)
    if su: d['su'] = {a: b for a, b in su.items() if b}
    json.dump(d, open(os.path.join(D, 't', k + '.json'), 'w'), separators=(',', ':')); return k, scrivi_png(k, orig(k), nuovo), len(sw)

for n_, v_ in enumerate(VIE): sosta(v_, n_)
incroci(); fermate(); minuti(); zebrate(); pettini()
stalli_vecchi(); margini(); ISO_ = isolati(); ISOT = STRtree(ISO_); log('isolati', len(ISO_))
for q_ in CFG['aiuole']: AIU.append(tuple(q_))
for q_ in CFG['segni']: segno(*q_)
ASF_T = STRtree(ASF) if ASF else None; PEDT = STRtree([p[0] for p in PED]); log('sosta e segni', dict(conta))
if __name__ == '__main__':
    ks = [a for a in sys.argv[1:] if '_' in a and a in R] or [k for k, r in R.items()]; CL.clear(); IM.clear(); px = n = 0
    with multiprocessing.get_context('fork').Pool(int(os.environ.get('GT_PROC', 2))) as po:
        for e, (k, p, s) in enumerate(po.imap_unordered(riquadro, ks, chunksize=4)):
            px += p; n += s
            if e % 200 == 199: log(e + 1, '/', len(ks))
    log('riquadri', len(ks), 'pixel cambiati', px, 'marciapiedi rialzati', n)
