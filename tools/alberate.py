#!/usr/bin/env python3
"""Alberi giusti al posto giusto (gt62): specie, grandezza e posizione degli alberi dei riquadri già fatti (data/t/*.json).

La posizione viene dal mondo (ortofoto 2022, DB Topografico, OpenStreetMap); qui si decide che albero è: da OpenStreetMap quando lo dice,
dai filari e dai giardini riconosciuti sul posto (tools/alberate.json), se no dalla regola generale: viale (una specie per via), giardino,
lungomare, uliveto, bosco e macchia a chiazze. Chi sporge sulla strada è di una specie che lì ha i rami sopra i 2,5 m; gli alberi in mezzo
ai marciapiedi si accostano al cordolo, o si tolgono se fino al muro non resta il passaggio, quelli appiccicati ai muri si stringono, i cespugli finiti sotto una chioma spariscono.

Ordine: build_world, complessi, spianate, suoli, ALBERATE, facciate, arredo, mappa, …, lontano. Si può rilanciare: il secondo lancio non
cambia niente. Per rifare da capo i filari dopo aver cambiato il json si riparte dai riquadri di prima (git checkout data/t).
Ogni albero è [x, z, specie, scala] più, facoltativo, 1 (messo da qui, dal json) o 2 (fissato: specie certa o spostato). 'alb': 1 nel riquadro
dice che le scale sono quelle di js/alberi.js (SPECIE): prima valevano i raggi di build_world.
"""
import collections, json, math, os, sys, time
import numpy as np, shapely
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(ROOT, 'data'); sys.path.insert(0, os.path.join(ROOT, 'tools'))
import geo, osmload
VERS = 1
RV = {0: 2.6, 1: 3.2, 2: 2.4, 3: 1.1, 4: 2.6, 5: 1.0, 6: 1.6, 7: 1.0}   # raggi a scala 1 di build_world (TREE_R)
#                raggio, quota dei primi rami, scala minima e massima (js/alberi.js)
SP = dict(latifoglia=(0, 2.6, 2.75, .72, 1.6), pino=(1, 4.1, 7.3, .62, 1.32), palma=(2, 2.4, 7.2, .6, 1.25), cipresso=(3, 1.7, 1.0, .5, 1.25), leccio=(4, 3.0, 2.4, .62, 1.6), arbusto=(5, .95, 0, .4, 1.6), olivo=(6, 2.0, 1.8, .55, 1.6),
          oleandro=(7, 1.3, 0, .5, 1.45), platano=(8, 4.2, 6.0, .66, 1.35), pero=(9, 1.6, 2.25, .68, 1.45), cedro=(10, 4.3, 2.0, .6, 1.3), magnolia=(11, 2.9, 1.7, .58, 1.45), marittimo=(12, 2.8, 7.4, .64, 1.6), nana=(13, 1.3, 0, .5, 1.3), quercia=(14, 3.1, 2.6, .6, 1.7), macchia=(15, 1.8, 0, .55, 1.8))
R = {v[0]: v[1] for v in SP.values()}; ID = {k: v[0] for k, v in SP.items()}
BASSI = {5, 7, 13, 15}   # cespugli: niente tronco


def h01(*a):
    """numero fra 0 e 1 sempre uguale per gli stessi valori"""
    x = 2166136261
    for v in a:
        for b in str(v).encode(): x = (x ^ b) * 16777619 & 0xffffffff
    x ^= x >> 15; x = x * 2246822519 & 0xffffffff; x ^= x >> 13; return (x & 0xffffff) / 0x1000000


def chiazza(x, z, L, seme):
    """macchie morbide larghe circa L metri, fra 0 e 1"""
    u, v = x / L, z / L; i, j = math.floor(u), math.floor(v); f = lambda t: t * t * (3 - 2 * t); a, b = f(u - i), f(v - j); q = lambda p, r: h01(seme, p, r)
    return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b


def sta(n, r): _i, R_, _y, a, b = SP[n]; return a <= r / R_ + 1e-6 and r / R_ - 1e-6 <= b
def scegli(mix, r, u, alto=0.0):
    """una specie dal miscuglio [(nome, peso)] fra quelle che hanno senso con quel raggio (e coi rami sopra 'alto' metri)"""
    L = [(n, p) for n, p in mix if p > 0 and sta(n, r) and SP[n][2] * r / SP[n][1] >= alto - 1e-6]
    if not L: return None
    u *= sum(p for _, p in L)
    for n, p in L:
        u -= p
        if u < 0: return n
    return L[-1][0]


VIALE = [('latifoglia', 4), ('platano', 3), ('leccio', 3), ('pero', 5), ('pino', .8)]
GIARDINO = [('latifoglia', 3), ('leccio', 2.2), ('pino', 1.6), ('magnolia', 1.6), ('cedro', .9), ('olivo', 2), ('cipresso', 1.5), ('pero', .8), ('palma', .5), ('oleandro', 2), ('arbusto', 4), ('nana', .5)]
MARE = [('pino', 2), ('leccio', 1.6), ('olivo', 1.6), ('palma', 2.4), ('magnolia', .5), ('latifoglia', .6), ('oleandro', 3), ('arbusto', 2), ('nana', 1.2)]
ULIVETO = [('olivo', 14), ('cipresso', .3), ('latifoglia', .6), ('leccio', .6), ('arbusto', .5)]
SOPRA = ('platano', 'latifoglia', 'leccio', 'pero', 'pino', 'marittimo', 'quercia', 'palma')   # specie coi rami in alto, per chi sporge sulla strada


def main():
    t0 = time.time(); meta = json.load(open(os.path.join(D, 'meta.json'))); J = json.load(open(os.path.join(ROOT, 'tools', 'alberate.json')))
    X0, Z0, T, GS = meta['x0'], meta['z0'], meta['tile'], meta['gs']; N = int(round(T / GS)) + 1; nome = lambda i, j, e='json': os.path.join(D, 't', f'{i}_{j}.{e}')
    # ---- quel che serve di tutto il mondo: strade, marciapiedi, palazzi, auto in sosta
    RD, RP, RS, SW, SWW, BL, CA, HL, MU = {}, [], [], [], [], [], [], {}, []
    for i, j, *_ in meta['tiles']:
        d = json.load(open(nome(i, j))); HL[i, j] = (np.array(d['h'], np.float32).reshape(N, N) / 20, np.frombuffer(d['lc'].encode(), np.uint8).reshape(N, N) - 48)
        for r in d['rd']:
            k = (r[0], r[1], r[2], r[3], *r[4][:2], *r[4][-2:])
            if k not in RD and len(r[4]) >= 4: RD[k] = 1; RP.append(LineString(np.array(r[4]).reshape(-1, 2))); RS.append(r[:4])
        su = d.get('su') or {}; sw = d.get('sw') or []
        if su.get('sw'):   # marciapiedi e auto di tools/suoli.py, che al disegno prendono il posto di d.sw (unisci in js/suoli.js); 12 = aiuole, fatte per gli alberi
            sw = []
            for v in su['sw']:
                if v[0] == 12: continue
                c = np.cumsum(np.array(v[2], float).reshape(-1, 2), 0) / 100 + (d['ox'], d['oz']); sw.append((float(np.mean(v[1])) < 0, max(.3, abs(float(np.mean(v[1]))) / 10), c.ravel().tolist()))   # larghezza sotto zero: di là dalla striscia la pavimentazione continua a livello
        for oltre, w, p in sw:
            for q in range(0, len(p) - 3, 2):
                ax, az, bx, bz = p[q:q + 4]; L = math.hypot(bx - ax, bz - az)
                if L > 0.3: nx, nz = -(bz - az) / L * w, (bx - ax) / L * w; SW.append(Polygon([(ax, az), (bx, bz), (bx + nx, bz + nz), (ax + nx, az + nz)])); SWW.append((w, ax, az, bx, bz, nx / w, nz / w, oltre is True))
        for b in d['b']:
            if len(b['r']) >= 6: BL.append(shapely.make_valid(Polygon(np.array(b['r']).reshape(-1, 2))))
        MU += [LineString(np.array(w[2]).reshape(-1, 2)) for w in d['wl'] if (w[0] < 9 or w[0] > 13) and len(w[2]) > 3 and len(w[2]) % 2 == 0]
        CA += [c[:3] for c in d['cars'] + (su.get('cars') or [])]
    RT, ST, BT, MT = STRtree(RP), STRtree(SW), STRtree(BL), STRtree(MU); CT = STRtree([LineString([(c[0] - math.sin(c[2]) * 1.6, c[1] - math.cos(c[2]) * 1.6), (c[0] + math.sin(c[2]) * 1.6, c[1] + math.cos(c[2]) * 1.6)]) for c in CA] or [Point(1e9, 1e9)])
    # ---- OpenStreetMap: specie certe, giardini, uliveti
    NO, W, _ = osmload.load(os.path.join(ROOT, 'data-src')); NOTI = []
    GEN = [('platan', 'platano'), ('quercus ilex', 'leccio'), ('olea', 'olivo'), ('prunus', 'pero'), ('pyrus', 'pero'), ('phoenix', 'palma'), ('washingtonia', 'palma'), ('trachycarpus', 'palma'), ('pinus', 'pino'), ('magnolia', 'magnolia'), ('cupressus', 'cipresso'), ('cedrus', 'cedro'), ('tilia', 'latifoglia'), ('eucalyptus', 'quercia'), ('nerium', 'oleandro'), ('musa', 'nana'), ('citrus', 'pero')]
    for lo, la, tg in NO.values():
        if tg.get('natural') != 'tree': continue
        s = ' '.join((tg.get(k) or '').lower() for k in ('genus', 'species', 'taxon')); n = next((v for k, v in GEN if k in s), None) or ('palma' if tg.get('leaf_type') == 'palm' else 'pino' if tg.get('leaf_type') == 'needleleaved' else None)
        if n: NOTI.append((*geo.L(lo, la), n))
    AR = []
    for nds, tg in W.values():
        k = 'giardino' if tg.get('leisure') in ('park', 'garden') or tg.get('landuse') == 'cemetery' else 'uliveto' if tg.get('landuse') == 'orchard' or tg.get('trees') == 'olive_trees' else None
        p = [geo.L(*NO[n][:2]) for n in nds if n in NO] if k else []
        if len(p) > 3 and Polygon(p).area < 4e5: AR.append((k, shapely.make_valid(Polygon(p))))
    AT = STRtree([a[1] for a in AR]); ZO = [(shapely.make_valid(Polygon(z['r'])), list(z['mix'].items())) for z in J['zone']]
    TOGLI = [tuple(q) for q in J['togli']]; conta = collections.Counter(); specie = collections.Counter(); avvisi = []

    def strade(pts, dist=9.0):
        """per ogni punto: margine dal bordo della carreggiata peggiore, e la via (rango 4 o più) più vicina"""
        m = np.full(len(pts), 99.0); via = [None] * len(pts); dv = np.full(len(pts), 99.0); as_ = [None] * len(pts); a, b = RT.query(pts, predicate='dwithin', distance=dist)
        if len(a):
            q = shapely.distance(pts[a], np.array(RP, object)[b])
            for i, k, d_ in zip(a.tolist(), b.tolist(), q.tolist()):
                nm, rk, hw, br = RS[k]
                if br and rk >= 9: continue
                g = d_ - hw
                if g < m[i]: m[i] = g; as_[i] = k
                if rk >= 4 and g < dv[i]: dv[i] = g; via[i] = nm
        return m, via, dv, as_

    def muri(pts):
        out = np.full(len(pts), 99.0); a, b = BT.query(pts, predicate='dwithin', distance=8.0)
        if len(a): np.minimum.at(out, a, shapely.distance(pts[a], np.array(BL, object)[b]))
        return out

    def passaggio(x, z, nx, nz, w):
        """metri liberi dal cordolo (x, z) verso l'interno: fino a un palazzo, un muretto o un'altra carreggiata, al massimo 7"""
        P = Point(x + nx * .15, z + nz * .15); r = LineString([P, (x + nx * 7, z + nz * 7)]); d = min([BL[k].distance(P) if BL[k].contains(P) else BL[k].intersection(r).distance(P) for k in BT.query(r, predicate='intersects')] + [MU[k].intersection(r).distance(P) for k in MT.query(r, predicate='intersects')], default=6.85) + .15
        s = np.arange(max(1.0, w), d, .5)
        if len(s):
            m = strade(shapely.points(np.column_stack([x + nx * s, z + nz * s])))[0]; i = np.nonzero(m < 0)[0]
            if len(i): d = float(s[i[0]])
        return d

    # ---- i filari del json, posati una volta sola: fuori dalla carreggiata, dai muri e dalle auto ferme
    POSA = collections.defaultdict(list); tutti = []
    for f in J['filari']:
        for p in f['p']:
            x, z = p[0], p[1]; n = p[2] if len(p) > 2 and isinstance(p[2], str) else f['specie']; s = next((q for q in p[2:] if not isinstance(q, str)), f.get('s', 1)); gap = f.get('bordo', 0.9)
            for _ in range(3):
                P_ = shapely.points([(x, z)]); m, _v, _d, k = strade(P_)
                if m[0] >= gap - 0.02 or k[0] is None: break
                ln, hw = RP[k[0]], RS[k[0]][2]; q = ln.interpolate(ln.project(P_[0])); d_ = math.hypot(x - q.x, z - q.y) or 1e-6; x, z = q.x + (x - q.x) / d_ * (hw + gap), q.y + (z - q.y) / d_ * (hw + gap)
            if len(CT.query(Point(x, z), predicate='dwithin', distance=1.4)) and k[0] is not None:   # un'auto in sosta proprio lì: si scorre un po' lungo la via
                ln = RP[k[0]]; t_ = ln.project(Point(x, z)); q, b_ = ln.interpolate(max(0, t_ - .5)), ln.interpolate(min(ln.length, t_ + .5)); l_ = math.hypot(b_.x - q.x, b_.y - q.y) or 1; ux, uz = (b_.x - q.x) / l_, (b_.y - q.y) / l_
                for e in (.8, -.8, 1.6, -1.6, 2.4, -2.4, 3.2, -3.2, 4, -4):
                    pe = Point(x + ux * e, z + uz * e)
                    if not len(CT.query(pe, predicate='dwithin', distance=1.4)) and strade(shapely.points([(pe.x, pe.y)]))[0][0] >= gap - .1: x, z = pe.x, pe.y; break
            pt = Point(x, z); w = min((BL[k].distance(pt) for k in BT.query(pt.buffer(3))), default=9); c = CT.query(pt, predicate='dwithin', distance=1.5)
            if strade(shapely.points([(x, z)]))[0][0] < 0.3 or w < 0.6: avvisi.append(f"{f['dove']}: {p} finisce in strada o contro un muro, lasciato fuori"); continue
            if len(c): avvisi.append(f"{f['dove']}: {p} sopra un'auto in sosta")
            e = [round(x, 2), round(z, 2), ID[n], round(s, 3), 1]; tutti.append((e[0], e[1], s * SP[n][1], ID[n] in BASSI)); POSA[int((x - X0) // T), int((z - Z0) // T)].append(e)
    from scipy.spatial import cKDTree
    KP = cKDTree([q[:2] for q in tutti] or [(1e9, 1e9)]); KN = cKDTree([q[:2] for q in NOTI] or [(1e9, 1e9)]); PR = [Point(q[:2]) for q in tutti]

    SALTI = [(q['x'], q['z'], math.sin(q['a']), math.cos(q['a'])) for q in json.load(open(os.path.join(D, 'attivita.json')))['jumps']]
    salto = lambda x, z: any(-40 < (x - a) * s_ + (z - b) * c_ < 55 and abs((x - a) * c_ - (z - b) * s_) < 2.6 for a, b, s_, c_ in SALTI if abs(x - a) < 60 and abs(z - b) < 60)

    # ---- riquadro per riquadro
    for i, j, *_ in meta['tiles']:
        f = nome(i, j); d = json.load(open(f)); prima = d['trees']; vecchio = d.get('alb') != VERS; h, lc = HL[i, j]; ox, oz = d['ox'], d['oz']
        L = [t for t in prima if not (len(t) > 4 and t[4] == 1)]; out = []
        if L:
            pts = shapely.points(np.array([t[:2] for t in L], float)); marg, via, dvia, _a = strade(pts); mur = muri(pts); ddb = KN.query([t[:2] for t in L], distance_upper_bound=1.5)
            sw = [[] for _ in L]; a, b = ST.query(pts, predicate='intersects')
            for q, k in zip(a.tolist(), b.tolist()): sw[q].append(k)
            ar = [None] * len(L); a, b = AT.query(pts, predicate='intersects')
            for q, k in zip(a.tolist(), b.tolist()): ar[q] = 'uliveto' if AR[k][0] == 'uliveto' or ar[q] == 'uliveto' else AR[k][0]
            zo = [next((mx for g, mx in ZO if g.contains(p)), None) for p in pts] if any(g.intersects(shapely.box(ox, oz, ox + T, oz + T)) for g, _ in ZO) else [None] * len(L)
        for q, t in enumerate(L):
            x, z, ty, s = t[:4]; fisso = len(t) > 4 and t[4] == 2
            if any(math.hypot(x - a, z - b) < r_ for a, b, r_ in TOGLI): conta['tolti dal json'] += 1; continue
            r = min(5.6, max(0.4, round(s * (RV if vecchio else R)[ty], 1)))
            occupato = lambda r_, x_=x, z_=z: any(k < len(tutti) and dd < max(1.8 if tutti[k][3] else 2.4, (tutti[k][2] + r_) * 0.62) for dd, k in zip(*KP.query([x_, z_], k=6, distance_upper_bound=7.0)))
            if occupato(r): conta['al posto di un filare'] += 1; continue
            if fisso: out.append([*t[:4], 2]); continue
            if marg[q] < 0.35: conta['in carreggiata'] += 1; continue
            c = lc[min(N - 1, max(0, int(round((z - oz) / GS)))), min(N - 1, max(0, int(round((x - ox) / GS))))]; y = float(h[min(N - 1, max(0, int((z - oz) / GS))), min(N - 1, max(0, int((x - ox) / GS)))]); u = h01(round(x, 1), round(z, 1)); v = h01(round(x, 1), round(z, 1), 'b')
            noto = NOTI[ddb[1][q]][2] if ddb[0][q] < 1.5 else {3: 'cipresso', 7: 'oleandro'}.get(ty) if vecchio and c == 0 else None
            if vecchio and c in (1, 2): r = max(r, min(round(3.7 + 1.5 * v, 1), round(r * (1.32 if c == 1 else 1.15), 1)))   # nei boschi le chiome si toccano
            if mur[q] < 0.5: conta['contro un muro'] += 1; continue
            if mur[q] < 6: r = min(r, max(0.7, round(mur[q] / 0.72, 1)))
            if noto:
                n = noto; k_ = SP[n]; s = min(k_[4], max(k_[3], r / k_[1]))
                if occupato(s * k_[1]): conta['al posto di un filare'] += 1
                else: out.append([x, z, k_[0], round(s, 3), 2]); specie[n] += 1
                continue
            sposta = None
            for k in sw[q]:   # in mezzo al marciapiede: accanto al cordolo se ci si passa ancora, se no via
                w, ax, az, bx, bz, nx, nz, oltre = SWW[k]; e = (x - ax) * nx + (z - az) * nz; m2 = strade(shapely.points([(x - nx * e, z - nz * e), (x + nx * (w - e), z + nz * (w - e))]), 12)[0]; e2 = 0.45 if m2[0] <= m2[1] else w - 0.45
                # quanto è largo davvero: la striscia è alta al massimo 3 m, ma spesso la pavimentazione continua fino al muro
                c0 = (x - nx * e, z - nz * e); lib = passaggio(*c0, nx, nz, w) if w < 2.4 or oltre else w
                if max(w, lib) < 1.75: sposta = 0; break
                if w < 1.5 and not oltre:   # marciapiede stretto con un prato o un'aiuola dietro: l'albero sta di là
                    if lib < w + 1.0: sposta = 0; break
                    e2 = w + 0.5; conta['dietro il marciapiede'] += 1
                elif oltre or m2[0] <= m2[1]: e2 = 0.45
                if abs(e - e2) > 0.12: sposta = (round(x + nx * (e2 - e), 2), round(z + nz * (e2 - e), 2))
            if sposta == 0: conta['marciapiede stretto'] += 1; continue
            sporge = marg[q] < r * 0.9; strada = dvia[q] < 3.6 and c == 0; mare = c == 4 or (y < 9 and z > 0 and any(0 <= a_ < N and 0 <= b_ < N and lc[b_, a_] == 4 for a_, b_ in ((int((x - ox + e * 45) / GS), int((z - oz + g * 45) / GS)) for e, g in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1), (.7, .7), (-.7, .7)))))
            if strada and sw[q] and r >= 1.1 or sporge and r >= 1.1:   # viale: una specie per via, coi rami sopra le auto
                r = max(r, 1.8); vi = J['vie'].get(via[q] or '', None); M = [(vi['piccoli'], 1)] if vi and r < vi.get('soglia', 2.6) else [(vi['grandi'], 1)] if vi else VIALE if c == 0 else [('quercia', 3), ('marittimo', 3), ('leccio', 2), ('latifoglia', 1)]
                if mare and not vi: M = M + [('palma', 3), ('pino', 3)]
                uu = h01(via[q]) if via[q] and c == 0 else u; n = scegli(M, r, uu, 2.45) or scegli(VIALE, r, uu, 2.45)
                if n is None: r = 1.8 if r < 2.4 else 2.5; n = 'pero' if r < 2.4 else 'latifoglia'
            elif r < 1.1 and marg[q] < r * 0.8: conta['cespugli sulla strada'] += 1; continue
            else:
                c1, c2 = chiazza(x, z, 150, 'b'), chiazza(x, z, 90, 'm')
                if zo[q]: M = zo[q]
                elif c == 3 or ar[q] == 'uliveto': M = ULIVETO
                elif mare: M = MARE
                elif c == 0 or ar[q] == 'giardino': M = GIARDINO
                elif c == 2: M = [('macchia', 6), ('leccio', 2), ('marittimo', 1.5 * c1), ('olivo', .8), ('quercia', 1), ('arbusto', 1)]
                elif c == 9: M = [('latifoglia', 1.5), ('olivo', 2), ('quercia', 2), ('leccio', 1), ('macchia', 2), ('cipresso', .4), ('arbusto', 1)]
                else: M = [('marittimo', .4 + 5 * max(0, c1 - .35)), ('leccio', .5 + 4 * max(0, c2 - .4)), ('quercia', .6 + 4 * max(0, .75 - c1) + (1 if y > 140 else 0)), ('macchia', 1.5), ('latifoglia', .3), ('arbusto', .3)]
                if marg[q] < r + 2.5: M = [m_ for m_ in M if m_[0] not in ('cedro', 'magnolia')]   # rami bassi: non sopra i marciapiedi
                n = scegli(M, r, u) or scegli(GIARDINO + [('macchia', 1), ('quercia', 1)], r, u) or ('quercia' if r > 1.5 else 'arbusto')
            k_ = SP[n]; s = min(k_[4], max(k_[3], r / k_[1]))
            if sposta: x, z = sposta; conta['accostati al cordolo'] += 1
            if occupato(s * k_[1], x, z): conta['al posto di un filare'] += 1; continue
            specie[n] += 1
            out.append([x, z, k_[0], round(s, 3)] + ([2] if sposta else []))
        # cespugli sotto una chioma grande: via (sull'ortofoto erano i suoi rami)
        G = [(t[0], t[1], t[3] * R[t[2]]) for t in out + POSA[i, j] if t[2] not in BASSI and t[3] * R[t[2]] >= 2.2]
        if G:
            K = cKDTree([g[:2] for g in G]); n0 = len(out); fuori = lambda t: t[3] * R[t[2]] >= 1.65 or not any(k < len(G) and dd < G[k][2] * 0.95 for dd, k in zip(*K.query(t[:2], k=4, distance_upper_bound=6.0)))
            out = [t for t in out if len(t) > 4 or fuori(t)]; conta['sotto una chioma'] += n0 - len(out)
        if out:   # ultimo controllo sul posto definitivo: niente tronchi in carreggiata né sulla corsia dei salti unici
            m = strade(shapely.points(np.array([t[:2] for t in out], float))); n0 = len(out)
            out = [t for t, g, k in zip(out, m[0], m[3]) if not (g < .2 and k is not None and 4 <= RS[k][1] <= 8) and not salto(t[0], t[1])]; conta['in carreggiata o sui salti'] += n0 - len(out)
        out += POSA[i, j]
        for t in POSA[i, j]: specie[next(k for k, v in ID.items() if v == t[2])] += 1
        if vecchio or out != prima: d['trees'] = out; d['alb'] = VERS; json.dump(d, open(f, 'w'), separators=(',', ':')); conta['riquadri scritti'] += 1
    for a in avvisi: print('  attenzione,', a)
    print('alberate:', dict(conta)); print('specie:', dict(specie.most_common()), 'in tutto', sum(specie.values()), '-', round(time.time() - t0, 1), 's')


if __name__ == '__main__': main()
