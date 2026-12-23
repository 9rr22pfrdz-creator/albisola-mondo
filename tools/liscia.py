"""Asfalto liscio (gt60): l'ultima parola sulle quote del terreno sotto le strade a raso, e il profilo delle gallerie.

Il gioco guida sui triangoli della griglia (2.5 m). Restavano tre irregolarità: attorno a ogni capo di via i vertici oltre il
capo prendevano la quota del capo invece di proseguire in pendenza (un dosso a ogni spezzone di OSM), agli innesti la quota
passava da una via all'altra di colpo, e fra due vie affiancate a quote diverse il gradino della griglia entrava ora in una
carreggiata ora nell'altra (dossi e buche fino a 4 m, Via Roglio, Via Bruciati, Via Arturo Labriola).

Regola: conta ogni vertice dei triangoli su cui passano le ruote, e la sua quota è quella del profilo della via proseguito in
pendenza. Se lo vogliono più vie: media pesata dalla vicinanza all'asse (quasi alla stessa quota), oppure vince la via più
bassa e quella di sopra, dove perde il suolo, continua su un impalcato (rende chi chiama)."""
import numpy as np, shapely
from shapely import STRtree
from shapely.geometry import Point


def vertici(roads, H, X0, Z0, GS, log=print):
    """corregge H sul posto; restituisce la maschera dei vertici sotto le ruote"""
    NZ, NX = H.shape; VK, VY, VW, VR = [], [], [], []
    for r in roads:
        ln, L = r['line'], r['line'].length; sv = np.linspace(0, L, max(2, int(L * 2) + 1)); st, hw = r['st'], r['hw2']; s_, y_ = r['prof'][0], r['prof'][1]
        ok = np.ones(len(sv), bool)
        for a, b in r.get('skip', ()): ok &= ~((sv >= a) & (sv <= b))
        sv = sv[ok]
        if not len(sv): continue
        P = shapely.line_interpolate_point(ln, sv); a = shapely.line_interpolate_point(ln, np.maximum(sv - .5, 0)); b = shapely.line_interpolate_point(ln, np.minimum(sv + .5, L))
        tx, tz = shapely.get_x(b) - shapely.get_x(a), shapely.get_y(b) - shapely.get_y(a); n = np.hypot(tx, tz) + 1e-9; tx /= n; tz /= n
        o = np.array([-1, -.68, -.34, 0, .34, .68, 1])[:, None] * (np.interp(sv, st, hw) + .35)   # un palmo di banchina: la ruota sul ciglio non deve trovare la parete
        x, z = (shapely.get_x(P) - tz * o).ravel(), (shapely.get_y(P) + tx * o).ravel()
        u, v = np.clip((x - X0) / GS, 0, NX - 1.001), np.clip((z - Z0) / GS, 0, NZ - 1.001); i, j = u.astype(int), v.astype(int); su = (u - i) + (v - j) <= 1
        k = np.unique(np.r_[j * NX + i + 1, (j + 1) * NX + i, np.where(su, j * NX + i, (j + 1) * NX + i + 1)])   # il triangolo della mesh (diagonale b-c)
        vx, vz = X0 + (k % NX) * GS, Z0 + (k // NX) * GS; Q = shapely.points(vx, vz); sl = shapely.line_locate_point(ln, Q); d = shapely.distance(ln, Q)
        y = np.interp(sl, s_, y_); w = np.maximum(.03, 1 - d / (np.interp(sl, st, hw) + 2.6)) ** 2 * 1.7 ** (r['rank'] - 5)
        for capo, s0 in ((0, 0.0), (1, L)):   # oltre il capo il profilo prosegue in pendenza, e pesa poco: lì di solito c'è la via che continua
            m = np.abs(sl - s0) < 1e-4
            if not m.any(): continue
            q = ln.coords[0 if capo == 0 else -1]; e = ln.interpolate(min(L, 1.5) if capo == 0 else max(0, L - 1.5)); dx, dz = q[0] - e.x, q[1] - e.y; g = float(np.hypot(dx, dz)) or 1
            f = ((vx[m] - q[0]) * dx + (vz[m] - q[1]) * dz) / g; sp = min(3.0, L); pd = (np.interp(s0, s_, y_) - np.interp(s0 + (sp if capo == 0 else -sp), s_, y_)) / max(sp, .1)
            y[m] += pd * np.maximum(f, 0); w[m] *= np.where(f > .2, .02, 1)
        VK.append(k); VY.append(y); VW.append(w); VR.append(np.full(len(k), r['rank']))
    K, Y, W = np.concatenate(VK), np.concatenate(VY), np.concatenate(VW); o = np.lexsort((Y, K)); K, Y, W = K[o], Y[o], W[o]
    u, i0 = np.unique(K, return_index=True); n = np.diff(np.r_[i0, len(K)]); forte = W > .1 * np.repeat(np.maximum.reduceat(W, i0), n)   # chi pesa poco non fa da via di sotto
    lo = np.minimum.reduceat(np.where(forte, Y, 1e9), i0); vic = np.clip(1 - (Y - np.repeat(lo, n) - .6) / .6, 0, 1); vic = vic * vic * (3 - 2 * vic)
    W2 = W * np.maximum(vic, 1e-9) * np.where(Y < np.repeat(lo, n) - .3, 1e-9, 1)   # più di 1.2 m sopra la più bassa: non conta
    y = np.add.reduceat(W2 * Y, i0) / np.add.reduceat(W2, i0); h = H.ravel(); d = np.abs(h[u] - y)
    dentro = (u % NX > 1) & (u % NX < NX - 2) & (u // NX > 1) & (u // NX < NZ - 2); h[u[dentro]] = y[dentro]; H[:] = h.reshape(NZ, NX)
    M = np.zeros(NZ * NX, bool); M[u] = True
    # dove due vie si fondono la transizione si allarga: media fra vertici opposti (una pendenza costante resta com'è)
    hi = np.maximum.reduceat(np.where(forte, Y, -1e9), i0); C = np.zeros(NZ * NX, bool); C[u[(hi - lo > .06) & (hi - lo < 2.5) & dentro]] = True; M2 = M.reshape(NZ, NX); C = C.reshape(NZ, NX)
    for _ in range(2): C[1:-1, 1:-1] |= C[:-2, 1:-1] | C[2:, 1:-1] | C[1:-1, :-2] | C[1:-1, 2:]
    C &= M2; C[:2] = C[-2:] = False; C[:, :2] = C[:, -2:] = False; J, I = np.nonzero(C)
    for _ in range(10):
        S = np.zeros(len(J)); N = np.zeros(len(J)); c0 = H[J, I]
        for dj, di in ((0, 1), (1, 0), (1, 1), (1, -1)):
            a, b = H[J + dj, I + di], H[J - dj, I - di]; ok = M2[J + dj, I + di] & M2[J - dj, I - di] & (np.abs(a - c0) < 1.5) & (np.abs(b - c0) < 1.5); S += np.where(ok, (a + b) / 2, 0); N += ok
        H[J, I] = np.where(N > 0, c0 * .4 + S / np.maximum(N, 1) * .6, c0)
    log('asfalto liscio: vertici sotto le ruote', len(u), 'spostati di oltre 5 cm', int((d > .05).sum()), 'di oltre 50 cm', int((d > .5).sum()), 'contesi fra vie a quote diverse', int((np.maximum.reduceat(np.where(forte, Y, -1e9), i0) - lo > .8).sum()))
    return M.reshape(NZ, NX)


def sotto_ponti(ponti, vx, vz, h):
    """il suolo che spunta dall'impalcato di un ponte vero scende sotto: accanto a due campate dell'autostrada la carreggiata di
    monte, che sta due metri più su, si prendeva anche i vertici sotto il ponte (denti di prato fin dentro la corsia).
    ponti: [(punti (x, y, z), larghezza)]; corregge h sul posto e rende quanti vertici ha spostato"""
    n = 0
    for pts, w in ponti:
        ln = shapely.LineString([(x, z) for x, _, z in pts]); L = ln.length; x0, z0, x1, z1 = ln.buffer(w / 2 + 1).bounds; k = np.nonzero((vx > x0) & (vx < x1) & (vz > z0) & (vz < z1))[0]
        if L < 4 or not len(k): continue
        Q = shapely.points(vx[k], vz[k]); s = shapely.line_locate_point(ln, Q); yp = np.interp(s, np.r_[0, np.cumsum([np.hypot(b[0] - a[0], b[2] - a[2]) for a, b in zip(pts[:-1], pts[1:])])], [q[1] for q in pts])
        c = (shapely.distance(ln, Q) < w / 2 + .8) & (h[k] > yp + .3) & (h[k] < yp + 5) & (s > 1.5) & (s < L - 1.5); h[k[c]] = yp[c] - .2; n += int(c.sum())
    return n


def innesti(roads):
    """ascisse di ogni via dove un'altra ci entra o ne esce: r['gi']"""
    T = STRtree([r['line'] for r in roads])
    for r in roads: r['gi'] = []
    for i, r in enumerate(roads):
        for c, s in ((r['line'].coords[0], 0.0), (r['line'].coords[-1], r['line'].length)):
            p = Point(c)
            for k in T.query(p, predicate='dwithin', distance=.5):
                if int(k) != i: q = roads[int(k)]; r['gi'].append(s); q['gi'].append(float(q['line'].project(p)))


def persi(r, sv, vuoto, passo):
    """tratti (s0, s1) in cui la via ha perso il suolo: dove manca più di 35 cm (90 vicino a un innesto: lì le due vie si fondono
    e un impalcato di mezzo metro sarebbe un gradino per l'altra), allungati finché manca più di 8 cm"""
    out = []; n = len(sv); k = 0; so = np.full(n, .35)
    for s in r.get('gi', ()): so[np.abs(sv - s) < 14] = .9
    for a, b in r.get('skip', ()): vuoto = np.where((sv >= a - .3) & (sv <= b + .3), 0, vuoto)
    while k < n:
        if vuoto[k] <= so[k]: k += 1; continue
        a = b = k
        while a > 0 and vuoto[a - 1] > .08: a -= 1
        while b + 1 < n and (vuoto[b + 1] > .08 or (vuoto[b + 1:b + 1 + int(6 / passo)] > so[b + 1:b + 1 + int(6 / passo)]).any()): b += 1
        out.append((max(0.0, float(sv[a]) - 1.0), min(float(sv[-1]), float(sv[b]) + 1.0))); k = b + 1
    return out


def profilo_galleria(ss, ha, hb, ga, gb, v):
    """quota lungo la galleria: pendenza costante, raccordata alle strade che arrivano (ga, gb: pendenze agli imbocchi, nel verso
    delle ascisse). Il raccordo è lungo quanto serve perché alla velocità v (m/s) la gobba resti sotto 0.06 g"""
    L = float(ss[-1]); g = (hb - ha) / max(L, .01); y = ha + g * ss
    for s, d in ((ss, ga - g), (L - ss, -(gb - g))):
        if not np.isfinite(d): continue
        d = float(np.clip(d, -.12, .12)); Lc = min(L * .5, max(20.0, 4 * abs(d) * v * v / .6)); f = np.clip(s / Lc, 0, 1); y = y + d * Lc * f * (1 - f) ** 2
    return y
