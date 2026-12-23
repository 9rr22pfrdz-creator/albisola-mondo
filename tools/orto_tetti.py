"""C'è ancora un tetto? Lettura dell'ortofoto 2022 sotto ogni pianta (gt60).

Il rilievo della Regione (CTR L8178) è vecchio e in OSM restano piante mai riguardate: qui si misura, pianta per pianta, se
nell'ortofoto (data-src/orto, 20 cm/pixel, colori e infrarosso) c'è un tetto oppure asfalto, prato, alberi o auto in sosta.
Nessun pixel esce da qui: solo un punteggio 0..1 per pianta, usato da tools/fantasmi.py quando prepara tools/fantasmi.json.

Metodo: misure semplici dentro la pianta e in un anello attorno (colore, verde, trama, ombra a nord, quanto il bordo della pianta
cade su un bordo vero dell'immagine, anche spostato di pochi metri perché i palazzi alti pendono), poi una foresta di alberi di
decisione che impara dal posto stesso: «tetto» sono le piante dove CTR e OSM combaciano, «non tetto» le stesse forme spostate a
caso dove nessuna fonte ha un edificio (strade, piazzali, prati, orti). Ogni pianta è giudicata da una foresta che non ha visto il suo
riquadro. Serve scikit-learn (solo qui).
"""
import os, math
os.environ.setdefault('OMP_NUM_THREADS', '2')
from concurrent.futures import ProcessPoolExecutor
import numpy as np, shapely
from PIL import Image, ImageDraw
from scipy import ndimage
from shapely import STRtree
from shapely.affinity import translate, rotate
import geo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'data-src', 'orto')
X0, Z0, _, _ = geo.world_grid()
RES = 0.4; M = 8.0   # si legge a 40 cm/pixel (basta e dimezza il rumore), con 8 m di margine attorno alla pianta
_cache = {}


def _tile(i, j):
    if (i, j) not in _cache:
        if len(_cache) > 12: _cache.clear()
        p = os.path.join(SRC, f'{i}_{j}_')
        _cache[i, j] = np.concatenate([np.asarray(Image.open(p + k + '.jpg').resize((500, 500), Image.BOX), np.float32)[..., :c] for k, c in (('rgb', 3), ('ir', 1))], -1) if os.path.exists(p + 'ir.jpg') else None
    return _cache[i, j]


def finestra(x0, z0, x1, z1):
    """ritaglio (altezza, larghezza, 4) sulla griglia da 40 cm e la sua origine; None se manca l'ortofoto"""
    a, b = int(math.floor((x0 - X0) / RES)), int(math.floor((z0 - Z0) / RES)); w, h = int(math.ceil((x1 - x0) / RES)) + 1, int(math.ceil((z1 - z0) / RES)) + 1
    out = np.zeros((h, w, 4), np.float32); ok = 0
    for i in range(a // 500, (a + w - 1) // 500 + 1):
        for j in range(b // 500, (b + h - 1) // 500 + 1):
            t = _tile(i, j)
            if t is None: continue
            u0, u1, v0, v1 = max(a, i * 500), min(a + w, (i + 1) * 500), max(b, j * 500), min(b + h, (j + 1) * 500)
            out[v0 - b:v1 - b, u0 - a:u1 - a] = t[v0 - j * 500:v1 - j * 500, u0 - i * 500:u1 - i * 500]; ok += (u1 - u0) * (v1 - v0)
    return (out, X0 + a * RES, Z0 + b * RES) if ok > 0.98 * w * h else None


def _mask(P, ox, oz, sh):
    im = Image.new('1', (sh[1], sh[0])); d = ImageDraw.Draw(im)
    for g in getattr(P, 'geoms', [P]):
        if g.geom_type != 'Polygon' or g.is_empty: continue
        d.polygon([((x - ox) / RES, (z - oz) / RES) for x, z in g.exterior.coords], fill=1)
        for h in g.interiors: d.polygon([((x - ox) / RES, (z - oz) / RES) for x, z in h.coords], fill=0)
    return np.asarray(im)


def misure(P):
    f = finestra(P.bounds[0] - M, P.bounds[1] - M, P.bounds[2] + M, P.bounds[3] + M)
    if f is None: return None
    a, ox, oz = f; r, g, b, ir = (a[..., k] for k in range(4)); L = (r + g + b) / 3; nd = (ir - r) / (ir + r + 1); veg = (nd > 0.12) | ((g - r > 3) & (nd > 0.05))
    mi = _mask(P.buffer(-min(1.0, P.area / P.length * 0.6)), ox, oz, L.shape); mf = _mask(P, ox, oz, L.shape); ma = _mask(P.buffer(4.5), ox, oz, L.shape) & ~_mask(P.buffer(1.0), ox, oz, L.shape)
    if mi.sum() < 6 or ma.sum() < 6: return None
    Lg = ndimage.gaussian_filter(L, 0.8); gx, gz = ndimage.sobel(Lg, 1) / 8, ndimage.sobel(Lg, 0) / 8; gm = np.hypot(gx, gz); sd = np.sqrt(np.maximum(0, ndimage.uniform_filter(L * L, 5) - ndimage.uniform_filter(L, 5) ** 2))
    sat = a[..., :3].max(-1) - a[..., :3].min(-1)
    o = [P.area, 4 * math.pi * P.area / P.length ** 2]
    for m in (mi, ma): o += [float(q[m].mean()) for q in (L, r - g, g - b, nd, veg, sat, sd, gm)] + [float(np.percentile(L[m], p)) for p in (10, 50, 90)] + [float((gm[m] > 6).mean()), float((L[m] < 60).mean())]
    n = len(o) // 2; o += [o[2 + k] - o[2 + 13 + k] for k in range(13)]
    # quanto cambia il colore attraversando il bordo e quanto il bordo segue un gradiente: il migliore fra gli spostamenti fino a 5 m
    S = []; per = P.exterior if P.geom_type == 'Polygon' else max(P.geoms, key=lambda q: q.area).exterior
    c = np.array(per.coords)
    for p, q in zip(c[:-1], c[1:]):
        l = math.hypot(*(q - p))
        if l < 1.2: continue
        t = (np.arange(0.6, l - 0.5, 0.8) / l)[:, None]; k = p + (q - p) * t; S.append(np.c_[k, np.full(len(k), (q[1] - p[1]) / l), np.full(len(k), -(q[0] - p[0]) / l)])
    if not S: return None
    S = np.concatenate(S); U, V = (S[:, 0] - ox) / RES, (S[:, 1] - oz) / RES; H, W = L.shape; tot = {}
    for dx in range(-10, 11, 2):
        for dz in range(-10, 11, 2):
            u = np.clip(np.round(U + dx).astype(int), 0, W - 1); v = np.clip(np.round(V + dz).astype(int), 0, H - 1)
            gn = np.abs(gx[v, u] * S[:, 2] + gz[v, u] * S[:, 3]); tot[dx, dz] = (float(np.minimum(gn, 12).mean()), float((gn > 4).mean()))
    B = max(tot.values()); q0 = max(tot[k] for k in tot if abs(k[0]) <= 2 and abs(k[1]) <= 2); med = np.median([v[0] for v in tot.values()])
    o += [B[0], B[1], q0[0], q0[1], float(med), B[0] / (med + 0.5), B[0] / (float(gm[mf].mean()) + 0.5)]
    # ombra: il sole sta a sud, quindi a nord di un corpo alto c'è una fascia scura che a sud non c'è
    zc = np.arange(H)[:, None] * np.ones(W); mz = zc[mf].mean(); N_, S_ = ma & (zc < mz), ma & (zc >= mz)
    o += [float((L[N_] < 55).mean()) if N_.any() else 0, float((L[S_] < 55).mean()) if S_.any() else 0]; o.append(o[-2] - o[-1])
    # rumore dentro: auto in sosta e chiome danno macchie, i tetti piani no
    o += [float(np.percentile(sd[mi], p)) for p in (25, 75)] + [float(np.percentile(gm[mi], 90))]
    return o


def _mis(P):   # un blocco di piante vicine per volta: i riquadri restano in memoria
    return [misure(p) for p in P]


def misure_tutte(P, proc=3):
    ix = sorted(range(len(P)), key=lambda k: (P[k].centroid.x // 200, P[k].centroid.y // 200)); bl = [ix[k:k + 150] for k in range(0, len(ix), 150)]; out = [None] * len(P)
    with ProcessPoolExecutor(proc) as ex:
        for b, r in zip(bl, ex.map(_mis, [[P[k] for k in b] for b in bl])):
            for k, q in zip(b, r): out[k] = q
    return out


def punteggi(piante, sicure, occupato, luoghi, log=print):
    """piante: elenco di poligoni; sicure: indici dove due fonti combaciano; occupato: ogni pianta nota (per i falsi); luoghi: punti di strade,
    parcheggi, campi e giardini attorno a cui spostare le forme. Torna un punteggio 0..1 per pianta (None senza ortofoto)."""
    from sklearn.ensemble import HistGradientBoostingClassifier
    rn = np.random.default_rng(60); T = STRtree(occupato); neg = []
    for k in rn.permutation(sicure):
        p = piante[k]; c = p.centroid
        for _ in range(6):
            if rn.random() < 0.65: x, z = luoghi[rn.integers(len(luoghi))]; x += rn.normal(0, 4); z += rn.normal(0, 4)
            else: x, z = c.x + rn.uniform(-45, 45), c.y + rn.uniform(-45, 45)
            q = rotate(translate(p, x - c.x, z - c.y), rn.uniform(0, 180))
            if not len(T.query(q.buffer(0.5), predicate='intersects')): neg.append(q); break
    log('ortofoto: piante', len(piante), 'sicure', len(sicure), 'controprove', len(neg))
    F = misure_tutte(list(piante) + neg); n = len(piante); log('ortofoto: misure fatte'); s = set(int(k) for k in sicure)
    grp = lambda p: (int((p.centroid.x - X0) // 200) * 7 + int((p.centroid.y - Z0) // 200) * 3) % 5
    G = np.array([grp(p) for p in list(piante) + neg]); ok = np.array([f is not None for f in F]); y = np.array([1 if k in s else 0 if k >= n else -1 for k in range(len(F))])
    X = np.array([f if f is not None else [0] * len(next(q for q in F if q is not None)) for f in F], np.float32); out = np.full(len(F), np.nan)
    for g in range(5):
        tr = ok & (y >= 0) & (G != g); m = HistGradientBoostingClassifier(max_iter=160, learning_rate=0.1, max_leaf_nodes=24, l2_regularization=2.0, class_weight='balanced', random_state=60).fit(X[tr], y[tr])
        te = ok & (G == g); out[te] = m.predict_proba(X[te])[:, 1]
    a, b = out[(y == 1) & ok], out[(y == 0) & ok]
    log('ortofoto: tetti veri sotto 0.1 %.2f%%, sotto 0.3 %.2f%% · controprove sopra 0.3 %.1f%%, sopra 0.7 %.1f%%' % (100 * (a < 0.1).mean(), 100 * (a < 0.3).mean(), 100 * (b > 0.3).mean(), 100 * (b > 0.7).mean()))
    return [None if np.isnan(v) else round(float(v), 3) for v in out[:n]]
