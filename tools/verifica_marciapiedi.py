#!/usr/bin/env python3
"""Verifica dei marciapiedi sul mondo generato (data/t). Uso: S/gv/bin/python verifica_marciapiedi.py <radice progetto> [casi.json]
Legge solo i riquadri pubblicati e i dati OSM di data-src; non dipende dall'interno del generatore.
  A  marciapiedi rialzati (campo sw): cordolo e bordo esterno contro la quota della strada accanto
  B  percorsi OSM che costeggiano una strada: quota contro la strada (esclusi quelli che il rilievo dà a un altro livello)
  C  pavimentazione (canale G) su terreno quasi verticale, scale e sterrati esclusi: è lì che i pedoni salivano sui muri
Codice di uscita 1 se restano casi oltre le soglie."""
import sys, os, json, glob, math, collections
import numpy as np, shapely
from shapely import STRtree
from shapely.geometry import LineString
from scipy import ndimage
from scipy.spatial import cKDTree
from PIL import Image
sys.dont_write_bytecode = True; R = os.path.abspath(sys.argv[1]); sys.path.insert(0, os.path.join(R, 'tools'))
import geo, osmload
M = json.load(open(R + '/data/meta.json')); X0, Z0, NTX, NTZ = M['x0'], M['z0'], M['ntx'], M['ntz']; T_ = 200.0; C = 80
H = np.full((NTZ * C + 1, NTX * C + 1), np.nan, np.float32); SW = []; TT = []
for f in glob.glob(R + '/data/t/*.json'):
    d = json.load(open(f)); i, j = d['i'], d['j']; TT.append((i, j)); H[j * C:j * C + C + 1, i * C:i * C + C + 1] = np.array(d['h'], np.float32).reshape(C + 1, C + 1) / 20; SW += d.get('sw', [])
def h(x, z):   # come groundAt di js/world.js
    x = np.asarray(x, float); z = np.asarray(z, float); u = (x - X0) / 2.5; v = (z - Z0) / 2.5; fuori = (u < 0) | (v < 0) | (u > H.shape[1] - 1) | (v > H.shape[0] - 1)
    i = np.clip(np.floor(u).astype(int), 0, H.shape[1] - 2); j = np.clip(np.floor(v).astype(int), 0, H.shape[0] - 2); u = u - i; v = v - j
    a, b, c, d = H[j, i], H[j, i + 1], H[j + 1, i], H[j + 1, i + 1]
    return np.where(fuori, np.nan, np.where(u + v <= 1, a + (b - a) * u + (c - a) * v, d + (c - d) * (1 - u) + (b - d) * (1 - v)))
_PN = {}
def dipinto(x, z):
    """dove la mappa delle superfici ha pavimentazione (canale G oltre il bordo)"""
    o = np.zeros(len(x), bool); ti = np.floor((x - X0) / T_).astype(int); tj = np.floor((z - Z0) / T_).astype(int)
    for t in set(zip(ti.tolist(), tj.tolist())):
        if t not in _PN:
            f = R + '/data/t/%d_%d.png' % t; _PN[t] = np.asarray(Image.open(f).convert('RGB'))[:, :, 1] if os.path.exists(f) else None
        if _PN[t] is None: continue
        m = (ti == t[0]) & (tj == t[1]); o[m] = _PN[t][np.clip(((z[m] - Z0 - t[1] * T_) / T_ * 512).astype(int), 0, 511), np.clip(((x[m] - X0 - t[0] * T_) / T_ * 512).astype(int), 0, 511)] > 0.55 * 255
    return o
N, WAYS, _ = osmload.load(R + '/data-src'); k = list(N); lx, lz = geo.L(np.array([N[q][0] for q in k]), np.array([N[q][1] for q in k])); NP = dict(zip(k, zip(lx, lz)))
W_ = dict(motorway=10, trunk=8, primary=7.5, secondary=7, tertiary=6.5, unclassified=5, residential=5.5, living_street=4.5, service=3.6, motorway_link=6, trunk_link=6, primary_link=6, secondary_link=6, tertiary_link=5.5, road=5)
PON = ('yes', 'viaduct', 'cantilever', 'movable', 'aqueduct'); st, pe, sc = [], [], []
def numero(v, d):
    try: return float(str(v).replace(',', '.').split()[0])
    except Exception: return d
for w, (nd, tg) in WAYS.items():
    hw = tg.get('highway'); c = [NP[n] for n in nd if n in NP]
    if not hw or len(c) < 2 or tg.get('bridge') in PON or tg.get('tunnel') in ('yes', 'culvert'): continue
    if hw in W_ and tg.get('area') != 'yes': st.append((LineString(c), numero(tg.get('width'), W_[hw]), tg.get('name') or tg.get('ref') or '', w))
    elif hw in ('footway', 'pedestrian', 'cycleway') and tg.get('area') != 'yes' and tg.get('indoor') != 'yes': pe.append((LineString(c), numero(tg.get('width'), 2.0), tg, w))
    if hw in ('steps', 'path', 'bridleway', 'track'): sc.append(LineString(c).buffer(2.6))
if len(st) < 1000 or len(pe) < 500: sys.exit(f'dati OSM mancanti in {R}/data-src (strade {len(st)}, percorsi {len(pe)}): verifica non eseguita')
RT = STRtree([q[0] for q in st]); SC = STRtree(sc)
pt = []
if not os.path.exists(R + '/data-src/dbt/manufatti.json'): print('ATTENZIONE: rilievo regionale assente, la parte B non può escludere i percorsi a un altro livello')
for nm, ok in (('manufatti', lambda p: 'arciapiede' in p.get('definizione', '')), ('aree_str', lambda p: 'raso' in p.get('def_sede', '').lower() or 'incrocio' in p.get('def_sede', '').lower())):
    p_ = R + f'/data-src/dbt/{nm}.json'
    if not os.path.exists(p_): continue
    for f in json.load(open(p_))['features']:
        g = f['geometry']
        if g and ok(f['properties']):
            for rg in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']): pt += [(*geo.L(q[0], q[1]), q[2]) for q in rg[0] if len(q) > 2]
RIL = np.array(pt) if pt else None; RK = cKDTree(RIL[:, :2]) if pt else None
def strada(x, z, reach=16.0):
    """strada più vicina al bordo: (indice, distanza dal bordo, quota del mondo sull'asse, tx, tz)"""
    P = shapely.points(x, z); a, b = RT.query(P, predicate='dwithin', distance=reach); n = len(x); out = np.full((n, 5), np.nan); out[:, 0] = -1; out[:, 1] = 1e9
    ln = np.array([q[0] for q in st], object)[b]; e = shapely.distance(ln, P[a]) - np.array([q[1] / 2 for q in st])[b]; p = shapely.line_locate_point(ln, P[a]); q = shapely.line_interpolate_point(ln, p); q2 = shapely.line_interpolate_point(ln, p + 1); q1 = shapely.line_interpolate_point(ln, np.maximum(0, p - 1))
    y = h(shapely.get_x(q), shapely.get_y(q)); tx = shapely.get_x(q2) - shapely.get_x(q1); tz = shapely.get_y(q2) - shapely.get_y(q1); t = np.hypot(tx, tz) + 1e-9
    for k in np.argsort(-e): out[a[k]] = (b[k], e[k], y[k], tx[k] / t[k], tz[k] / t[k])
    return out
CASI = []
def gruppi(tipo, X, soglia):
    """X: righe (x, z, scarto, indice strada, metri). Raggruppa i punti oltre soglia a meno di 8 m"""
    X = X[np.abs(X[:, 2]) > soglia]
    if not len(X): return 0
    pr = cKDTree(X[:, :2]).query_pairs(8.0, output_type='ndarray'); from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    n, l = connected_components(coo_matrix((np.ones(len(pr)), (pr[:, 0], pr[:, 1])), shape=(len(X),) * 2), directed=False)
    for g in range(n):
        Y = X[l == g]; b = Y[np.argmax(np.abs(Y[:, 2]))]; CASI.append(dict(tipo=tipo, x=round(float(b[0]), 1), z=round(float(b[1]), 1), disl=round(float(b[2]), 2), metri=round(float(Y[:, 4].sum())), via=st[int(b[3])][2] if b[3] >= 0 else ''))
    return n
# A
rA = []
for kind, w, p in SW:
    q = np.array(p, float).reshape(-1, 2); d = np.diff(q, axis=0); l = np.hypot(*d.T) + 1e-9
    for a, dd, L in zip(q, d, l):
        for f in np.arange(0, L, 1.0): rA.append((*(a + dd / L * f), -dd[1] / L, dd[0] / L, w))
rA = np.array(rA) if rA else np.zeros((0, 5)); S = strada(rA[:, 0] - rA[:, 2] * 0.3, rA[:, 1] - rA[:, 3] * 0.3); yk = h(rA[:, 0], rA[:, 1]); yo = h(rA[:, 0] + rA[:, 2] * rA[:, 4], rA[:, 1] + rA[:, 3] * rA[:, 4])
A = np.c_[rA[:, 0], rA[:, 1], yo - yk, S[:, 0], np.ones(len(rA))]; dk = yk - S[:, 2]
print(f'A  marciapiedi rialzati: {len(A)} m;  bordo esterno contro cordolo', {t: int((np.abs(A[:, 2]) > t).sum()) for t in (.3, .5, 1, 2, 4)}, '| cordolo contro asse strada', {t: int((np.abs(dk) > t).sum()) for t in (.5, 1, 2)}); nA = gruppi('A marciapiede rialzato', A, 0.5)
# B
rB = []; alt = 0
for ln, w, tg, wid in pe:
    s = np.arange(0, ln.length, 2.0); q = shapely.line_interpolate_point(ln, s); q2 = shapely.line_interpolate_point(ln, s + 1); q1 = shapely.line_interpolate_point(ln, np.maximum(0, s - 1)); x, z = shapely.get_x(q), shapely.get_y(q); tx = shapely.get_x(q2) - shapely.get_x(q1); tz = shapely.get_y(q2) - shapely.get_y(q1); t = np.hypot(tx, tz) + 1e-9
    y = h(x, z)
    if np.isnan(y).all(): continue
    Q = strada(x, z); c = np.abs(Q[:, 3] * tx + Q[:, 4] * tz) / t; tag = tg.get('footway') == 'sidewalk'; m = (Q[:, 0] >= 0) & (Q[:, 1] < (8 if tag else 4.5)) & (c > (.7 if tag else .85)) & ~np.isnan(y - Q[:, 2])
    if RK is not None:
        dr, ir = RK.query(np.c_[x, z]); has = m & (dr < 2.5); v = (has & (np.abs(RIL[ir, 2] - Q[:, 2]) > 1.0)).astype(float); f = lambda a_: ndimage.uniform_filter1d(a_, 11, mode='constant') * 11; al = m & (f(v) > .5 * np.maximum(1, f(has.astype(float)))); alt += int(al.sum()) * 2; m &= ~al
    m &= ndimage.uniform_filter1d(m.astype(float), 3, mode='nearest') > .99
    rB += [(x[k], z[k], y[k] - Q[k, 2], Q[k, 0], 2.0) for k in np.nonzero(m)[0]]
B = np.array(rB); print(f'B  percorsi OSM lungo strada: {len(B) * 2} m (a un altro livello secondo il rilievo: {alt} m);  scarto dalla strada', {t: int((np.abs(B[:, 2]) > t).sum()) * 2 for t in (.5, 1, 2, 4)}); dp = dipinto(B[:, 0], B[:, 1]); print('   dove la pavimentazione c\'è davvero:', int(dp.sum()) * 2, 'm; scarto', {t: int((np.abs(B[dp, 2]) > t).sum()) * 2 for t in (.5, 1, 2, 4)}); B = B[dp]; nB = gruppi('B percorso OSM lungo strada', B, 1.0)
# C
rC = []; tot = 0
for i, j in TT:
    im = np.asarray(Image.open(R + f'/data/t/{i}_{j}.png').convert('RGB')); G = im[::2, ::2, 1] > 0.62 * 255; tot += int(G.sum())
    if not G.any(): continue
    v, u = np.nonzero(G); x = X0 + i * T_ + (u * 2 + .5) * T_ / 512; z = Z0 + j * T_ + (v * 2 + .5) * T_ / 512; e = 0.1; gx = (h(x + e, z) - h(x - e, z)) / (2 * e); gz = (h(x, z + e) - h(x, z - e)) / (2 * e); g = np.hypot(gx, gz); m = g > 0.8
    if m.any():
        x, z, g = x[m], z[m], g[m]; P = shapely.points(x, z); hit = np.zeros(len(x), bool); hit[SC.query(P, predicate='within')[0]] = True; rC += [(a, b, c_) for a, b, c_ in zip(x[~hit], z[~hit], g[~hit])]
px = (T_ / 256) ** 2
if rC:
    rC = np.array(rC); Q = strada(rC[:, 0], rC[:, 1], 14.0); Cc = np.c_[rC, Q[:, 0], np.full(len(rC), px)]
else: Cc = np.zeros((0, 5))
print(f'C  pavimentazione: {tot * px:.0f} m2;  su terreno con pendenza', {t: round(float((Cc[:, 2] > t).sum() * px)) for t in (.8, 1, 1.5, 3)}, 'm2 | entro 6 m da una strada', round(float((Q[:, 1] < 6).sum() * px)) if len(Cc) else 0); nC = gruppi('C pavimentazione ripida (m2)', Cc, 1.0)
CASI.sort(key=lambda c: -abs(c['disl'])); print('gruppi di casi: A', nA, 'B', nB, 'C', nC)
for c in CASI[:25]: print('  ', c)
if len(sys.argv) > 2: json.dump(CASI, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
okA = (np.abs(A[:, 2]) > 0.5).sum() <= 0.0005 * max(1, len(A)); okB = (np.abs(B[:, 2]) > 1).mean() <= 0.002 if len(B) else True; okC = (Cc[:, 2] > 1).sum() <= 0.0003 * max(1, tot)
print('ESITO', 'ok' if okA and okB and okC else 'restano casi', dict(A=bool(okA), B=bool(okB), C=bool(okC))); sys.exit(0 if okA and okB and okC else 1)
