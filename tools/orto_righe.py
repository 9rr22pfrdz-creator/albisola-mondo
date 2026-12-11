"""Segnaletica orizzontale per strada, misurata sulla mappa "vernice" ricavata dall'ortofoto (tools/orto_dati.py).

Per ogni strada si campionano profili trasversali ogni 0.5 m (passo 0.2 m, oltre il bordo previsto di 1.2 m).
In finestre di 24 m si cercano le righe longitudinali (picchi persistenti alla stessa distanza dall'asse):
  continua  presente in >= 62% dei profili della finestra
  tratteggio 18-62% con alternanza regolare (tratti >= 1.5 m)
Le zebre sono profili con molte strisce chiare alternate per 2-5 m; le linee d'arresto un profilo pieno per < 1 m.
Restituisce solo misure (distanze dall'asse, tratti), nessun pixel.
"""
import os, math
import numpy as np
from PIL import Image
import geo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'data-src', 'orto_dati')
X0, Z0, NTX, NTZ = geo.world_grid()
RES = 0.2; NPX = int(geo.TILE / RES)
_cache = {}


def _tile(i, j):
    k = (i, j)
    if k not in _cache:
        f = os.path.join(SRC, f'{i}_{j}_paint.png')
        _cache[k] = np.asarray(Image.open(f)) if os.path.exists(f) else None
    return _cache[k]


def covered(x, z):
    return _tile(int((x - X0) // geo.TILE), int((z - Z0) // geo.TILE)) is not None


def sample(xs, zs):
    """intensità vernice (n, 3) nei punti; -1 dove non c'è ortofoto"""
    xs = np.asarray(xs, float); zs = np.asarray(zs, float)
    out = np.full(xs.shape + (3,), -1.0)
    ti = np.floor((xs - X0) / geo.TILE).astype(int); tj = np.floor((zs - Z0) / geo.TILE).astype(int)
    for (i, j) in set(zip(ti.ravel().tolist(), tj.ravel().tolist())):
        A = _tile(i, j)
        if A is None: continue
        m = (ti == i) & (tj == j)
        c = np.clip(((xs[m] - X0 - i * geo.TILE) / RES).astype(int), 0, NPX - 1)
        r = np.clip(((zs[m] - Z0 - j * geo.TILE) / RES).astype(int), 0, NPX - 1)
        out[m] = A[r, c]
    return out


def _runs(b):
    """(inizio, fine) dei tratti True"""
    d = np.diff(np.concatenate([[0], b.astype(np.int8), [0]]))
    return list(zip(np.nonzero(d == 1)[0], np.nonzero(d == -1)[0]))


def analyze(line, hw, thr=45, step=0.5):
    """line: shapely LineString (asse OSM), hw: semilarghezza carreggiata.
    -> dict(cov, lines=[(s0, s1, offset, 'solid'|'dash', colore)], zebra=[s], stop=[s])"""
    Ls = line.length
    if Ls < 8: return None
    ss = np.arange(step / 2, Ls, step)
    P = np.array([line.interpolate(s).coords[0] for s in ss])
    Pa = np.array([line.interpolate(max(0, s - 1.0)).coords[0] for s in ss])
    Pb = np.array([line.interpolate(min(Ls, s + 1.0)).coords[0] for s in ss])
    T = Pb - Pa; T /= np.maximum(1e-6, np.hypot(T[:, 0], T[:, 1]))[:, None]
    Nn = np.stack([-T[:, 1], T[:, 0]], 1)
    oo = np.arange(-(hw + 1.2), hw + 1.2 + 1e-6, 0.2)
    X = P[:, 0:1] + Nn[:, 0:1] * oo[None]; Z = P[:, 1:2] + Nn[:, 1:2] * oo[None]
    V = sample(X, Z)                                    # (ns, no, 3)
    valid = V[..., 0] >= 0
    cov = float(valid[:, len(oo) // 2].mean())
    if cov < 0.6: return dict(cov=cov, lines=[], zebra=[], stop=[])
    W = (V[..., 0] > thr); Bl = (V[..., 1] > thr); Ye = (V[..., 2] > thr)
    paint_any = W | Bl | Ye
    # tolleranza laterale: la riga può spostarsi di un pixel tra profili
    Wd = paint_any.copy(); Wd[:, 1:] |= paint_any[:, :-1]; Wd[:, :-1] |= paint_any[:, 1:]
    inside = np.abs(oo) <= hw - 0.3
    # --- zebre e linee d'arresto: profili trasversali molto "dipinti"
    frac = (paint_any[:, inside]).mean(1) if inside.any() else np.zeros(len(ss))
    edges = np.abs(np.diff(paint_any[:, inside].astype(np.int8), axis=1)).sum(1) if inside.any() else np.zeros(len(ss))
    zeb = (frac > 0.3) & (edges >= max(5, int(hw * 1.6)))
    full = frac > 0.7
    zebra, stop = [], []
    for a, b in _runs(zeb):
        ln_ = (b - a) * step
        if 2.0 <= ln_ <= 6.5: zebra.append(float(ss[(a + b - 1) // 2]))
    for a, b in _runs(full & ~zeb):
        if (b - a) * step <= 1.0: stop.append(float(ss[(a + b - 1) // 2]))
    zmask = np.zeros(len(ss), bool)
    for a, b in _runs(zeb | full): zmask[max(0, a - 4):b + 4] = True
    # --- righe longitudinali per finestre
    lines = []
    win = int(24 / step); stride = int(12 / step)
    for w0 in range(0, max(1, len(ss) - win // 2), stride):
        w1 = min(len(ss), w0 + win)
        rows = ~zmask[w0:w1] & valid[w0:w1, len(oo) // 2]
        if rows.sum() < win * 0.4: continue
        Wd_ = Wd[w0:w1][rows]
        f = Wd_.mean(0)
        for k in range(1, len(oo) - 1):
            if f[k] < 0.18 or f[k] < f[k - 1] or f[k] < f[k + 1]: continue
            if abs(oo[k]) > hw + 0.5: continue
            centre = abs(oo[k]) <= min(1.2, hw * 0.35)
            col = Wd_[:, k]
            rr = _runs(col)
            if len(rr) == 0: continue
            lens = np.array([(b - a) * step for a, b in rr])
            # la vernice è sottile: a 0.6-0.8 m di lato non deve essere dipinto (le auto sì)
            PA = paint_any[w0:w1][rows]
            side = PA[:, max(0, k - 4)] | PA[:, min(len(oo) - 1, k + 4)] | PA[:, max(0, k - 3)] | PA[:, min(len(oo) - 1, k + 3)]
            if (side & col).sum() > 0.35 * col.sum(): continue
            if f[k] >= 0.62: sty = 'solid'
            else:
                # tratteggio: tratti di 1.5-6 m ripetuti
                good = (lens >= 1.5) & (lens <= 6.5)
                if good.sum() < 2: continue
                # tratteggi lontani dall'asse su strade a una corsia per senso: quasi sempre auto in sosta
                if not centre and hw < 4.5: continue
                g_ = lens[good]
                if good.sum() < 3 or np.std(g_) > 0.35 * np.mean(g_): continue
                gaps = np.array([(rr[q + 1][0] - rr[q][1]) * step for q in range(len(rr) - 1)])
                if len(gaps) and np.median(gaps) < 1.5: continue
                sty = 'dash'
            c3 = V[w0:w1][rows][:, max(0, k - 1):k + 2]
            cnt = [(c3[..., q] > thr).sum() for q in range(3)]
            colr = ('white', 'blue', 'yellow')[int(np.argmax(cnt))]
            lines.append([float(ss[w0]), float(ss[w1 - 1]), float(oo[k]), sty, colr, float(f[k])])
    # fonde finestre consecutive con stessa riga (offset +-0.45 m, stesso stile)
    lines.sort(key=lambda l: (l[2], l[0]))
    merged = []
    for l in sorted(lines, key=lambda l: l[0]):
        for m in merged:
            if m[3] == l[3] and m[4] == l[4] and abs(m[2] - l[2]) <= 0.45 and l[0] <= m[1] + 0.1:
                m[2] = (m[2] * m[6] + l[2]) / (m[6] + 1); m[6] += 1; m[1] = max(m[1], l[1]); break
        else:
            merged.append(l[:6] + [1])
    # nella stessa finestra due picchi a meno di 0.5 m sono la stessa riga: tieni il più forte
    out = []
    for m in sorted(merged, key=lambda m: -m[5] * m[6]):
        if any(abs(o[2] - m[2]) < 0.5 and min(o[1], m[1]) - max(o[0], m[0]) > 4 for o in out): continue
        out.append(m)
    return dict(cov=cov, lines=[tuple(m[:5]) for m in out], zebra=zebra, stop=stop)
