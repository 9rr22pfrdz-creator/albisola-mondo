"""Quote di marciapiedi e percorsi pedonali.

Regola generale: il marciapiede di una strada sta alla quota della strada (più il cordolo, che mette il gioco); il versante
comincia DOPO il marciapiede, con un muro o una scarpata. La conferma viene dal rilievo: i 459 "marciapiede/sagrato/piazza"
del DB Topografico, dove toccano una strada, stanno alla sua quota (scarto mediano 1 cm, 90 % entro 40 cm).
Prima il piano della carreggiata finiva 0.5 m oltre il marciapiede generato e non sapeva niente dei marciapiedi disegnati a
parte in OSM (2-8 m dall'asse) né di quelli rilevati: restavano sul raccordo verso il DTM, cioè sulla parete (Corso Bigliati:
+6.6 m in 5 passi e poi giù; Lungomare Matteotti sotto Via Famagosta: +7 m per 96 m di marciapiede).

  accosta    trova i tratti di percorso pedonale che sono il marciapiede di una strada (etichetta OSM, o paralleli e vicini)
             e quelli che non lo sono perché il rilievo li dà a un altro livello (passeggiate sotto il muro, rampe)
  piano      vertici del terreno sotto marciapiedi generati, marciapiedi OSM e poligoni rilevati, con la quota della strada
             (o del rilievo dove la strada è lontana). L'asfalto di qualsiasi strada comanda sempre
  liberi     percorsi pavimentati lontani dalle strade: profilo di rete liscio e con pendenza massima (tools/quote_rete.py)
             e piano di traverso; scale e sentieri sterrati restano sul versante com'è
  rifila     ultimo controllo sul terreno finito: il marciapiede generato si stringe o si toglie dove il piano non c'è
  staccati   lo stesso per i marciapiedi disegnati in OSM
  ripidi     celle quasi verticali: lì non si dipinge pavimentazione, quindi i pedoni non ci vanno
"""
import math
import numpy as np, shapely
from shapely import STRtree
from shapely.geometry import LineString, Polygon, Point
from shapely.ops import substring, unary_union
from scipy import ndimage
from scipy.spatial import cKDTree
import quote_rete

DURO = ('footway', 'pedestrian', 'cycleway', 'path')
GWALK = dict(pedestrian=0.25, footway=0.28, cycleway=0.12, path=0.30)
PKW = dict(par=2.2, perp=5.0, ang=4.6, moto=2.0)

def _tan(ln, s):
    a = shapely.line_interpolate_point(ln, np.maximum(0.0, s - 1.0)); b = shapely.line_interpolate_point(ln, np.minimum(shapely.length(ln), s + 1.0))
    tx = shapely.get_x(b) - shapely.get_x(a); tz = shapely.get_y(b) - shapely.get_y(a); n = np.hypot(tx, tz) + 1e-9
    return tx / n, tz / n

def _tratti(m):
    """tratti consecutivi True: [(primo, ultimo)]"""
    d = np.diff(np.r_[0, m.astype(np.int8), 0]); return list(zip(np.nonzero(d == 1)[0], np.nonzero(d == -1)[0] - 1))

def _anelli(f):
    g = f['geometry']
    if not g: return []
    return [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates'] if g['type'] == 'MultiPolygon' else []

class Marciapiedi:
    def __init__(s, X0, Z0, GS, NX, NZ, roads, walks, nodi, NP, dbt_load, L, log=print):
        """nodi: id del percorso -> nodi OSM; NP: nodo -> (x, z); L: lng, lat -> x, z"""
        s.X0, s.Z0, s.GS, s.NX, s.NZ, s.NP, s.nodi, s.log = X0, Z0, GS, NX, NZ, NP, nodi, log
        s.roads = roads; s.rd = [r for r in roads if not r['bridge'] and 'prof' in r and r['hw'] != 'track']
        s.rt = STRtree([r['line'] for r in s.rd]); s.walks = walks
        # rilievo 3D della Regione: poligoni dei marciapiedi e punti quotati a terra
        s.man = []; pt = []
        for f in dbt_load('manufatti'):
            if 'marciapiede' not in (f['properties'].get('definizione') or '').lower(): continue
            for rg in _anelli(f):
                a = np.array([(*L(q[0], q[1]), q[2] if len(q) > 2 else 0.0) for q in rg[0]], float)
                if len(a) < 4 or (a[:, 2] == 0).all(): continue
                p = Polygon(a[:, :2], [[L(q[0], q[1]) for q in h] for h in rg[1:]])
                p = p if p.is_valid else p.buffer(0)
                if p.is_empty: continue
                s.man.append((p, a)); pt += list(map(tuple, a))
        for f in dbt_load('aree_str'):
            if (f['properties'].get('def_sede') or '').lower() not in ('a raso', 'su incrocio/biforcazione'): continue
            for rg in _anelli(f): pt += [(*L(q[0], q[1]), q[2]) for h in rg for q in h if len(q) > 2 and q[2]]
        for f in dbt_load('quote'):
            if 'suolo' in (f['properties'].get('definizione') or '').lower() and f['geometry']:
                q = f['geometry']['coordinates']
                if len(q) > 2: pt.append((*L(q[0], q[1]), q[2]))
        s.ril = np.array(pt, float) if pt else np.zeros((0, 3)); s.rk = cKDTree(s.ril[:, :2]) if len(pt) else None

    # ---------------------------------------------------------------- quali percorsi sono il marciapiede di una strada
    def accosta(s, Hs):
        s.Hs = Hs; P, own = [], []
        for w in s.walks:
            w.pop('mc', None)
            if w['bridge'] or w['area'] or w['dirt'] or w['hw'] not in DURO: continue
            Lw = w['line'].length
            if Lw < 2.0: continue
            st = np.linspace(0, Lw, max(2, int(Lw / 2.0) + 1)); q = shapely.line_interpolate_point(w['line'], st); tx, tz = _tan(w['line'], st)
            n = len(st); w['mc'] = dict(s=st, x=shapely.get_x(q), z=shapely.get_y(q), tx=tx, tz=tz, r=np.full(n, -1), p=np.zeros(n), d=np.full(n, 99.0), y=np.full(n, np.nan))
            P += list(q); own += [(w, k) for k in range(n)]
        if not P: return
        P = np.array(P); wi, ri = s.rt.query(P, predicate='dwithin', distance=17.0)
        lines = np.array([r['line'] for r in s.rd], object)[ri]; p = shapely.line_locate_point(lines, P[wi]); dd = shapely.distance(lines, P[wi])
        a = shapely.line_interpolate_point(lines, np.maximum(0, p - 1)); b = shapely.line_interpolate_point(lines, np.minimum(shapely.length(lines), p + 1))
        ux = shapely.get_x(b) - shapely.get_x(a); uz = shapely.get_y(b) - shapely.get_y(a); un = np.hypot(ux, uz) + 1e-9
        best = {}
        for k in range(len(wi)):
            w, j = own[wi[k]]; m = w['mc']; r = s.rd[ri[k]]; e = dd[k] - float(np.interp(p[k], r['st'], r['hw2']))
            c = abs(ux[k] * m['tx'][j] + uz[k] * m['tz'][j]) / un[k]
            if j in (0, len(m['s']) - 1) and 0 < p[k] < lines[k].length: c = max(c, 0.0)
            tag = w.get('fw') == 'sidewalk'
            if c < (0.7 if tag else 0.85) or e > (8.0 if tag else 4.5): continue
            sc = e + 6 * (1 - c) - 0.05 * r['rank']
            if wi[k] not in best or sc < best[wi[k]][0]: best[wi[k]] = (sc, ri[k], p[k], e)
        for k, (_, r_, p_, e_) in best.items():
            w, j = own[k]; m = w['mc']; m['r'][j] = r_; m['p'][j] = p_; m['d'][j] = e_; m['y'][j] = float(np.interp(p_, *s.rd[r_]['prof'][:2]))
        nm = nv = 0
        for w in s.walks:
            m = w.get('mc')
            if not m: continue
            ok = m['r'] >= 0
            if not ok.any(): continue
            # il rilievo (o, se il percorso è staccato dalla strada, il DTM) dice un altro livello per un tratto lungo: è un altro percorso
            v = np.zeros(len(ok)); u = np.zeros(len(ok))
            if s.rk is not None:
                dr, ir = s.rk.query(np.c_[m['x'], m['z']]); has = ok & (dr < 2.5)
                u += has; v += has & (np.abs(s.ril[ir, 2] - m['y']) > 1.0)
            far = ok & (m['d'] > 4.5) & (u == 0); u += far; v += far & (np.abs(Hs(m['x'], m['z']) - m['y']) > 2.0)
            med = lambda a_: ndimage.uniform_filter1d(a_.astype(float), 11, mode='constant') * 11; veto = med(v) > 0.5 * np.maximum(1.0, med(u))
            nv += int((ok & veto).sum()); ok &= ~veto
            ok = ndimage.binary_closing(np.pad(ok, 3), iterations=2)[3:-3] & (m['r'] >= 0) & ~veto      # via i buchi fino a 6 m
            for a_, b_ in _tratti(ok):
                if m['s'][b_] - m['s'][a_] < 6.0 and not (a_ == 0 and b_ == len(ok) - 1): ok[a_:b_ + 1] = False
            m['r'][~ok] = -1; nm += int(ok.sum())
        s.log('marciapiedi OSM legati alla loro strada (m)', nm * 2, 'a un altro livello secondo il rilievo (m)', nv * 2)

    # ---------------------------------------------------------------- piano alla quota della strada
    def _vertici(s, poly):
        """vertici (j, i) delle celle toccate dal poligono, come per l'asfalto: così non poggia mai su un triangolo inclinato"""
        x0, z0, x1, z1 = poly.bounds; G = s.GS
        i0, i1 = max(0, int((x0 - s.X0) / G) - 1), min(s.NX - 2, int((x1 - s.X0) / G) + 1); j0, j1 = max(0, int((z0 - s.Z0) / G) - 1), min(s.NZ - 2, int((z1 - s.Z0) / G) + 1)
        if i1 < i0 or j1 < j0: return None
        ci, cj = np.meshgrid(np.arange(i0, i1 + 1), np.arange(j0, j1 + 1)); ci = ci.ravel(); cj = cj.ravel()
        x = s.X0 + ci * G; z = s.Z0 + cj * G; m = shapely.intersects(poly, shapely.box(x, z, x + G, z + G))
        if not m.any(): return None
        ci, cj = ci[m], cj[m]; k = np.unique(np.r_[cj * s.NX + ci, cj * s.NX + ci + 1, (cj + 1) * s.NX + ci, (cj + 1) * s.NX + ci + 1])
        return k // s.NX, k % s.NX
    def _stendi(s, poly, fy, under=False):
        v = s._vertici(poly)
        if v is None: return
        jj, ii = v; x = s.X0 + ii * s.GS; z = s.Z0 + jj * s.GS; pt = shapely.points(x, z); d = shapely.distance(poly, pt).astype(np.float32)
        y = fy(x, z, pt); m = ~np.isnan(y) & (d < s.PD[jj, ii] - 1e-3) & ~s.sea[jj, ii]
        jj, ii = jj[m], ii[m]; s.PD[jj, ii] = d[m]; s.PH[jj, ii] = y[m]; s.PU[jj, ii] = under
    def _strada(s, r, p0, p1):
        a, b = max(0.0, p0 - 8.0), min(r['line'].length, p1 + 8.0); sub = substring(r['line'], a, b)   # solo il tratto accanto: nei tornanti niente salti sull'altro ramo
        return lambda x, z, pt: np.interp(shapely.line_locate_point(sub, pt) + a, r['prof'][0], r['prof'][1])
    def piano(s, core, sea):
        """core: vertici dell'asfalto e della massicciata (intoccabili). Ritorna (maschera, quote, sotto un sottopasso)"""
        s.sea = sea; s.PD = np.full((s.NZ, s.NX), 1e6, np.float32); s.PH = np.zeros((s.NZ, s.NX), np.float32); s.PU = np.zeros((s.NZ, s.NX), bool)
        for r in s.rd:   # marciapiedi generati
            for nm, sg in (('right', 1), ('left', -1)):
                sd = r['side'][nm]; sw = np.asarray(sd['sw'], float)
                if not (sw > 0).any(): continue
                pw = np.array([PKW.get(q, 0.0) for q in sd['park']]); pw[r['near_j']] = 0.0
                for k0, k1 in _tratti(sw > 0):
                    for a in range(k0, k1 + 1, 12):
                        b = min(k1, a + 12); st = r['st'][a:b + 1]
                        if len(st) < 2: continue
                        q = shapely.line_interpolate_point(r['line'], st); x = shapely.get_x(q); z = shapely.get_y(q); tx, tz = _tan(r['line'], st)
                        di = r['hw2'][a:b + 1] + pw[a:b + 1]; do = di + sw[a:b + 1] + 0.1
                        g = Polygon(np.r_[np.c_[x - tz * sg * di, z + tx * sg * di], np.c_[x - tz * sg * do, z + tx * sg * do][::-1]])
                        s._stendi(g if g.is_valid else g.buffer(0), s._strada(r, st[0], st[-1]), r['under'])
        for w in s.walks:   # marciapiedi disegnati in OSM: dalla carreggiata al bordo esterno
            m = w.get('mc')
            if not m: continue
            for r_ in np.unique(m['r'][m['r'] >= 0]):
                r = s.rd[r_]
                for k0, k1 in _tratti(m['r'] == r_):
                    for a in range(k0, k1 + 1, 12):
                        b = min(k1, a + 12); hw = w['w'] / 2 + 0.2; e0 = max(0.0, m['s'][a] - 1.0); e1 = min(w['line'].length, m['s'][b] + 1.0)
                        g = [substring(w['line'], e0, e1).buffer(hw, cap_style='flat')]
                        q = shapely.line_interpolate_point(r['line'], m['p'][a:b + 1]); rx = shapely.get_x(q); rz = shapely.get_y(q); x = m['x'][a:b + 1]; z = m['z'][a:b + 1]
                        for k in range(b - a):   # la striscia tra il marciapiede e l'asfalto (aiuola, cunetta)
                            t = Polygon([(rx[k], rz[k]), (rx[k + 1], rz[k + 1]), (x[k + 1], z[k + 1]), (x[k], z[k])])
                            if t.is_valid and t.area > 0.01: g.append(t)
                        s._stendi(unary_union(g), s._strada(r, m['p'][a:b + 1].min(), m['p'][a:b + 1].max()), r['under'])
        nman = 0
        for p, a in s.man:   # marciapiedi, sagrati e piazze rilevati: quota del rilievo; accanto alla strada (e d'accordo con lei) quella della strada
            seg = np.hypot(*np.diff(a[:, :2], axis=0).T); st = np.r_[0.0, np.cumsum(seg)]; t = np.linspace(0, st[-1], max(4, int(st[-1] / 2.0)))
            E = np.c_[np.interp(t, st, a[:, 0]), np.interp(t, st, a[:, 1])]; ez = np.interp(t, st, a[:, 2]); T = cKDTree(E)
            A = np.c_[np.ones(len(E)), E - E.mean(0)]; c = np.linalg.lstsq(A, ez, rcond=None)[0]
            buono = math.hypot(c[1], c[2]) < 0.35 and float(np.percentile(np.abs(A @ c - ez), 90)) < 1.0   # vertici presi sul muro o sul tetto accanto: non è un piano
            def fy(x, z, pt, T=T, ez=ez, buono=buono):
                d, k = T.query(np.c_[x, z], k=min(6, len(ez))); w_ = 1 / (d + 0.3) ** 2; y = (ez[k] * w_).sum(1) / w_.sum(1)
                out = y.copy() if buono else np.full(len(x), np.nan)
                qi, ri = s.rt.query_nearest(pt, max_distance=14.0, all_matches=False)
                for q, r_ in zip(qi, ri):
                    r = s.rd[r_]; pr = r['line'].project(pt[q]); e = r['line'].distance(pt[q]) - float(np.interp(pr, r['st'], r['hw2'])); yr = float(np.interp(pr, *r['prof'][:2]))
                    if e < 6.0 and (abs(yr - y[q]) < 0.6 or not buono and e < 3.0): out[q] = yr
                return out
            s._stendi(p, fy); nman += 1
        M = (s.PD < 1e5) & ~core
        s.log('marciapiedi in piano con la strada: vertici', int(M.sum()), 'poligoni rilevati', nman)
        PH, PU = s.PH, s.PU; del s.PD, s.PH, s.PU
        return M, PH, PU

    # ---------------------------------------------------------------- percorsi pavimentati liberi
    def liberi(s, H, flat, dout, sample, fix):
        """piano di traverso e pendenza limitata per i percorsi duri che non costeggiano una strada; ritorna il terreno corretto.
        fix: correzione del DTM vicino alle strade"""
        ways = []
        for w in s.walks:
            m = w.get('mc')
            if not m or w.get('livello'): continue
            i = np.clip(np.round((m['x'] - s.X0) / s.GS).astype(int), 0, s.NX - 1); j = np.clip(np.round((m['z'] - s.Z0) / s.GS).astype(int), 0, s.NZ - 1)
            mare = s.sea[j, i]
            if mare.mean() > 0.3: continue   # moli e pontili
            y = sample(H, m['x'], m['z']); yk = np.where(m['r'] >= 0, m['y'], np.nan); on = np.isnan(yk) & flat[j, i] & (dout[j, i] <= 0); yk[on] = y[on]
            if s.rk is not None:
                d, k = s.rk.query(np.c_[m['x'], m['z']]); ok = np.isnan(yk) & (d < 1.5) & (np.abs(s.ril[k, 2] - y) < 3.0); yk[ok] = s.ril[k[ok], 2]
            c = [(n, s.NP[n]) for n in s.nodi[w['id']] if n in s.NP]; q = np.array([v for _, v in c]); st = np.r_[0.0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
            ways.append(dict(ref=w, line=w['line'], nst=[(n, min(v, w['line'].length)) for (n, _), v in zip(c, st)], kind='raso', rank=dict(pedestrian=4, cycleway=3, footway=2, path=1)[w['hw']],
                             gmax=GWALK[w['hw']], hwid=w['w'] / 2, rb=False, closed=False, s=m['s'], xs=m['x'], zs=m['z'], ydbt=yk, ydtm=ndimage.gaussian_filter1d(y, 1.0, mode='nearest')))
        if not ways: return H
        Y, info = quote_rete.solve(ways, log=s.log)
        D = np.full((s.NZ, s.NX), 1e6, np.float32); F = np.zeros((s.NZ, s.NX), np.float32); no = 0
        for q, y in zip(ways, Y):
            w = q['ref']; m = w['mc']; li = m['r'] < 0
            h0 = s.Hs(m['x'], m['z']); h1 = h0 + sample(fix, m['x'], m['z'])
            if li.any() and np.minimum(np.abs(y - h0), np.abs(y - h1))[li].max() > 4.5: no += 1; continue   # sentieri davvero ripidi o quote inconciliabili: resta il versante
            for k0, k1 in _tratti(li):
                for a in range(k0, k1 + 1, 12):
                    b = min(k1, a + 12); e0 = max(0.0, m['s'][a] - 1.0); e1 = min(w['line'].length, m['s'][b] + 1.0)
                    if e1 - e0 < 0.2: continue
                    sub = substring(w['line'], e0, e1); g = sub.buffer(w['w'] / 2 + 0.1, cap_style='flat'); v = s._vertici(g)
                    if v is None: continue
                    jj, ii = v; pt = shapely.points(s.X0 + ii * s.GS, s.Z0 + jj * s.GS); d = shapely.distance(sub, pt)
                    o = (d < D[jj, ii]) & ~s.sea[jj, ii]; h = np.interp(shapely.line_locate_point(sub, pt) + e0, m['s'], y)
                    D[jj[o], ii[o]] = d[o]; F[jj[o], ii[o]] = h[o]
        M = (D < 1e5) & ~flat
        if not M.any(): return H
        dw, (wj, wi) = ndimage.distance_transform_edt(~M, return_indices=True, sampling=s.GS); f = F[wj, wi]
        B = np.clip(2.0 * np.abs(f - H), 2.5, 8.0); t = np.clip(dw / B, 0, 1); t = t * t * (3 - 2 * t)
        r = np.where(M, 1.0, np.clip((dout - 0.5) / 3.0, 0, 1))   # accanto al piano della strada comanda la strada
        g = (1 - t) * r * ~(s.sea & (dw > 0)); H2 = H * (1 - g) + f * g
        s.log('percorsi pedonali liberi: vertici', int(M.sum()), 'spostati di oltre 1 m', int((M & (np.abs(H2 - H) > 1)).sum()), '| lasciati sul versante', no, '| pendenza oltre il limite %', info.get('pendenza oltre il limite %'))
        return H2

    # ---------------------------------------------------------------- controlli sul terreno finito
    def rifila(s, alt, tol=0.3):
        """alt(x, z): terreno finito. Il marciapiede generato resta solo largo quanto il piano che ha sotto (almeno 1 m)"""
        ns = nt = 0
        for r in s.rd:
            if not any((np.asarray(sd['sw'], float) > 0).any() for sd in r['side'].values()): continue
            G = []   # campione e punti a 2/3 di metro prima e dopo: niente spigoli tra un campione e l'altro
            for ds in (0.0, -0.67, 0.67):
                st = np.clip(r['st'] + ds, 0.0, r['line'].length); q = shapely.line_interpolate_point(r['line'], st); G.append((shapely.get_x(q), shapely.get_y(q), *_tan(r['line'], st), np.interp(st, *r['prof'][:2])))
            for nm, sg in (('right', 1), ('left', -1)):
                sd = r['side'][nm]; sw = np.asarray(sd['sw'], float)
                if not (sw > 0).any(): continue
                pw = np.array([PKW.get(q_, 0.0) for q_ in sd['park']]); pw[r['near_j']] = 0.0; d0 = r['hw2'] + pw; best = np.zeros(len(sw)); vivo = sw > 0
                for w_ in (0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0):
                    c = np.minimum(w_, sw)
                    for x, z, tx, tz, yp in G: vivo = vivo & (np.abs(alt(x - tz * sg * (d0 + c), z + tx * sg * (d0 + c)) - yp) <= tol)
                    best = np.where(vivo, c, best)
                best[best < 1.0] = 0.0; best = np.where(best >= sw - 0.05, sw, best)
                b2 = np.minimum(best, np.minimum(np.r_[best[1:], best[-1]], np.r_[best[0], best[:-1]]))   # un campione di margine per parte
                b2 = np.where((best >= sw - 0.05) & (b2 >= sw - 0.05), sw, np.where(best > 0, b2, 0.0))
                for a, b in _tratti(b2 > 0):   # via i moncherini
                    if r['st'][b] - r['st'][a] < 6.0 and (b - a + 1) < len(sw): b2[a:b + 1] = np.where(sw[a:b + 1] - b2[a:b + 1] < 0.05, b2[a:b + 1], 0.0) if (a == 0 or b == len(sw) - 1) else 0.0
                ns += int(((b2 < sw - 0.05) & (b2 > 0)).sum()); nt += int(((b2 == 0) & (sw > 0)).sum()); sd['sw'] = b2
        s.log('marciapiedi generati: campioni ristretti', ns, 'tolti perché sotto non c\'è il piano della strada', nt)
    def staccati(s, alt, tol=0.5):
        """tratti dei marciapiedi OSM che la griglia non è riuscita a mettere in piano (un'altra carreggiata più bassa o più alta
        attaccata, un muro): non si dipingono. Ritorna {id del percorso: poligono da togliere}"""
        out = {}; n = 0
        for w in s.walks:
            m = w.get('mc')
            if not m or not (m['r'] >= 0).any(): continue
            o = max(0.3, w['w'] / 2 - 0.2); no = np.zeros(len(m['s']), bool)
            for c in (-o, 0.0, o): no |= np.abs(alt(m['x'] - m['tz'] * c, m['z'] + m['tx'] * c) - m['y']) > tol
            no &= m['r'] >= 0; n += int(no.sum())
            for a, b in _tratti(no):
                e0, e1 = max(0.0, m['s'][a] - 1.1), min(w['line'].length, m['s'][b] + 1.1); out.setdefault(w['id'], []).append(substring(w['line'], e0, e1).buffer(w['w'] / 2 + 0.1, cap_style='flat'))
        s.log('marciapiedi OSM tolti dove il piano della strada non ci sta (m)', n * 2)
        return {k: unary_union(v) for k, v in out.items()}
    def ripidi(s, H, gmax=0.8):
        """unione delle celle troppo ripide per una pavimentazione"""
        a, b, c, d = H[:-1, :-1], H[:-1, 1:], H[1:, :-1], H[1:, 1:]
        g = np.maximum(np.hypot(b - a, c - a), np.hypot(d - c, d - b)) / s.GS; jj, ii = np.nonzero(g > gmax)
        b_ = shapely.box(s.X0 + ii * s.GS - 0.02, s.Z0 + jj * s.GS - 0.02, s.X0 + (ii + 1) * s.GS + 0.02, s.Z0 + (jj + 1) * s.GS + 0.02); s.log('celle troppo ripide per una pavimentazione', len(b_))
        t = STRtree(b_)
        def taglia(p):
            k = t.query(p, predicate='intersects') if not p.is_empty else []
            return p.difference(unary_union(b_[k])) if len(k) else p
        return taglia
