"""Livelli (gt60): binari, gallerie, solette, pile e rilevati che stanno sopra o sotto una via.

Regole generali, valide per ogni comune, chiamate da build_world.py nel punto in cui servono:

  binari        tutta la rete ferroviaria (a raso e ponti) si risolve insieme come le strade: prima ogni tratto OSM aveva il suo
                profilo e ai giunti restavano scalini, fino a 4 m
  sotto_le_vie  una galleria che passa sotto una via a cielo aperto ci passa davvero sotto: la retta fra i due imbocchi si
                abbassa quel che serve, con le pendenze della strada (Via Tissoni correva alla stessa quota di Via della
                Fontanassa e il tubo le murava la carreggiata)
  volte         altezza della volta punto per punto: non spunta dal terreno né dalla via sopra se il tubo ci può stare
  solette       spessore dell'impalcato: 0.9 m, meno se sotto ci passa una via e non resterebbero 4.6 m liberi
  pile_libere   nessuna pila dentro una carreggiata, una galleria o l'impalcato di un altro ponte
  rilevati      dove il DB Topografico segna muri di sostegno ai due lati di un "ponte" ferroviario, alti quanto il binario,
                quello è un rilevato murato: pieno fino a terra, aperto solo dove passa una via
"""
import math, collections
import numpy as np
import shapely
from shapely import STRtree
from shapely.geometry import Point, LineString
import quote_rete

VOLTA, VOLTA_MIN, SOPRA = 6.2, 4.75, 0.45   # altezza normale della volta, minima, terreno o strada sopra la volta
LIBERA = 4.6                                # altezza libera cercata sotto una soletta


def a_pezzi(g, nv=300):
    """poligono enorme -> pezzi piccoli che insieme lo ricompongono (per interrogarlo con un STRtree)"""
    out, st = [], list(getattr(g, 'geoms', [g]))
    while st:
        p = st.pop()
        if p.is_empty or p.geom_type not in ('Polygon', 'MultiPolygon', 'GeometryCollection'): continue
        if p.geom_type != 'Polygon': st += list(p.geoms); continue
        x0, z0, x1, z1 = p.bounds
        if shapely.get_num_coordinates(p) <= nv or max(x1 - x0, z1 - z0) < 4: out.append(p); continue
        xm, zm = (x0 + x1) / 2, (z0 + z1) / 2
        for r in ((x0 - 1, z0 - 1, xm, z1 + 1), (xm, z0 - 1, x1 + 1, z1 + 1)) if x1 - x0 > z1 - z0 else ((x0 - 1, z0 - 1, x1 + 1, zm), (x0 - 1, zm, x1 + 1, z1 + 1)): st.append(shapely.clip_by_rect(p, *r))
    return out


def _campioni(ln, passo=2.0):
    n = max(2, int(ln.length / passo) + 1); s = np.linspace(0, ln.length, n); P = shapely.line_interpolate_point(ln, s)
    return s, shapely.get_x(P), shapely.get_y(P)


def binari(rails, nst, dbt_z, tangent, terreno, gmax, log):
    """rl['prof'] (a raso) e rl['deck'] (ponti) dalla rete intera; ritorna le coperture del rilievo dei tratti a raso"""
    if not rails: return []
    net = []
    for rl in rails:
        ln = rl['line']; s, xs, zs = _campioni(ln); kind = 'ponte' if rl['bridge'] else 'raso'; yb = np.full(len(s), np.nan)
        for k in range(len(s)):
            tx, tz = tangent(ln, s[k]); r = dbt_z(xs[k], zs[k], tx, tz, 'rail', kind, 9.0 if rl['bridge'] else 6.0)
            if r is None and rl['bridge']: r = dbt_z(xs[k], zs[k], tx, tz, 'rail', 'raso', 4.0)   # ponte in OSM, rilevato nel rilievo: la quota è quella
            elif r is None: r = dbt_z(xs[k], zs[k], tx, tz, 'rail', 'ponte', 4.0)
            if r is not None: yb[k] = r[1]
        net.append(dict(line=ln, nst=nst(rl), kind=kind, rank=4 if rl.get('svc') in ('yard', 'spur', 'crossover') else 5 if rl.get('svc') else 7, gmax=gmax, hwid=0.8, rb=False, closed=False,
                        s=s, xs=xs, zs=zs, ydbt=yb, ydtm=terreno(xs, zs)))
    lam = quote_rete.LAMC; quote_rete.LAMC = 6000.0   # un binario è molto più rigido di una strada
    try: Y, st = quote_rete.solve(net, log)
    finally: quote_rete.LAMC = lam
    cv = []
    for rl, w, y in zip(rails, net, Y):
        c = float((~np.isnan(w['ydbt'])).mean())
        if rl['bridge']: rl['deck'] = (w['s'], y, c)
        else: rl['prof'] = (w['s'], y, c); cv.append(c)
    log('binari: rete risolta', {k: st[k] for k in ('incognite', 'nodi legati', 'rilievo scartato %', 'pendenza oltre il limite %')})
    return cv


class Vie:
    """vie a cielo aperto con la loro quota, per chi deve passarci sotto o sopra"""
    def __init__(self, voci, auto=()):   # voci: (linea, semilarghezza, s, y, nodi, id); auto: id delle carreggiate autostradali
        self.auto = set(auto)
        self.V = [v for v in voci if v[0].length > 0.5]; self.T = STRtree([v[0] for v in self.V])
    def vicine(self, ln, d): return [self.V[int(k)] for k in self.T.query(ln, predicate='dwithin', distance=d)]
    @staticmethod
    def quota(v, p): return np.interp(shapely.line_locate_point(v[0], p), v[2], v[3])


def sotto_le_vie(tu, ss, ys, vie, gmax, collegate, visti=None, retta=None, capi=(None, None)):
    """profilo della galleria abbassato dove una via la scavalca; None se la retta va già bene. collegate(id) -> stazioni vicine
    a un nodo comune: [(stazione, raggio)]. retta: profilo dritto fra gli imbocchi, è quello che dice se una via passa sopra o sotto
    (il profilo raccordato fa la gobba, e Via Tissoni risultava sopra Via della Fontanassa). capi: pendenze delle strade agli
    imbocchi, da raggiungere uscendo (senza, Via Tissoni usciva in salita al 16% su una strada che scende: un trampolino)"""
    yr = ys if retta is None else retta
    ln = tu['line']; L = ln.length; hw = tu['w'] / 2 + 1.0; P = shapely.line_interpolate_point(ln, ss); tetto = np.full(len(ss), np.inf)
    for v in vie.vicine(ln, hw + 9):
        if v[5] in vie.auto and tu['hw'].startswith('motorway'): continue   # carreggiate della stessa autostrada
        d = shapely.distance(v[0], P); m = d < hw + v[1] + 1.5
        for s0, r in collegate(v): m &= np.abs(ss - s0) > r
        m &= (ss > 20) & (ss < L - 20)   # vicino agli imbocchi ci ha già pensato la rete (franco delle gallerie in quote_rete)
        if not m.any() or float(d[m].min()) > tu['w'] / 2: continue   # di fianco, non sopra
        y = Vie.quota(v, P); m &= (y - yr > 1.0) | (np.abs(y - yr) <= 1.0) & (np.minimum(ss, L - ss) > 40)   # più in basso di 1 m: è la via che passa sotto
        if visti is not None and m.any() and (y[m] - VOLTA_MIN - SOPRA - 0.1 < ys[m]).any(): visti.append((v[5], round(float(ss[m][0])), round(float(ss[m][-1])), round(float((y[m] - ys[m]).min()), 1)))
        tetto[m] = np.minimum(tetto[m], y[m] - VOLTA_MIN - SOPRA - 0.1)
    if not (tetto < ys).any(): return None
    # quanto si può scendere dai due imbocchi con la pendenza massima
    g = min(gmax, 0.16); fondo = np.maximum(ys[0] - g * ss, ys[-1] - g * (L - ss)); T = np.minimum(np.maximum(tetto, fondo), 1e6)
    n = len(ss); h = np.diff(ss); y = ys.copy(); att = np.zeros(n, bool); G = np.zeros(n - 1, bool); sg = np.zeros(n - 1)
    D2 = np.zeros((max(0, n - 2), n)); w2 = np.zeros(max(0, n - 2))
    for k in range(1, n - 1):
        q = 2.0 / (h[k - 1] * h[k] * (h[k - 1] + h[k])); D2[k - 1, k - 1:k + 2] = h[k] * q, -(h[k - 1] + h[k]) * q, h[k - 1] * q; w2[k - 1] = 2500.0 * (h[k - 1] + h[k]) / 2
    D1 = np.zeros((n - 1, n)); D1[np.arange(n - 1), np.arange(n - 1)] = -1 / h; D1[np.arange(n - 1), np.arange(1, n)] = 1 / h
    A0 = D2.T @ (w2[:, None] * D2) + np.diag(np.full(n, 0.002)); b0 = 0.002 * ys
    A0[0, 0] += 1e6; A0[-1, -1] += 1e6; b0 = b0.copy(); b0[0] += 1e6 * ys[0]; b0[-1] += 1e6 * ys[-1]
    for k, p in ((0, capi[0]), (n - 2, capi[1])):
        if p is not None and np.isfinite(p): p = float(np.clip(p, -g, g)); A0 += 2000.0 * np.outer(D1[k], D1[k]); b0 += 2000.0 * p * D1[k]
    for _ in range(40):   # un tetto acceso che tirerebbe su il tubo si spegne
        A = A0 + np.diag(np.where(att, 400.0, 0.0)); b = b0 + np.where(att, 400.0 * np.where(np.isfinite(T), T, 0), 0.0)
        if G.any(): A = A + D1.T @ (np.where(G, 60.0 * h, 0.0)[:, None] * D1); b = b + D1.T @ np.where(G, 60.0 * h * sg * g, 0.0)
        y = np.linalg.solve(A, b); a1 = y > T; d = D1 @ y; G1 = np.abs(d) > g; s1 = np.where(G1, np.sign(d), sg); G1 |= G & (np.abs(d) > 0.95 * g)
        if (a1 == att).all() and (G1 == G).all(): break
        att, G, sg = a1, G1, s1
    return y


def volte(tu, H, sample, vie, collegate):
    """tu['vh']: altezza della volta in ogni punto (None se è sempre quella normale). Vicino agli imbocchi, e dove il tubo non ci
    sta comunque sotto il terreno, resta quella normale"""
    ln = tu['line']; ss = np.asarray(tu['ss']); ys = np.asarray(tu['ys']); hw = tu['w'] / 2 + 1.0; P = shapely.line_interpolate_point(ln, np.minimum(ss, ln.length)); X, Z = shapely.get_x(P), shapely.get_y(P)
    q0, q1 = shapely.line_interpolate_point(ln, np.maximum(ss - 1, 0)), shapely.line_interpolate_point(ln, np.minimum(ss + 1, ln.length))
    tx, tz = shapely.get_x(q1) - shapely.get_x(q0), shapely.get_y(q1) - shapely.get_y(q0); l = np.hypot(tx, tz); l[l == 0] = 1; nx, nz = -tz / l, tx / l
    top = np.min([sample(H, X + nx * o, Z + nz * o) for o in np.linspace(-hw, hw, 5)], axis=0) - ys - SOPRA
    via = np.full(len(ss), np.inf)
    for v in vie.vicine(ln, hw + 6):
        m = shapely.distance(v[0], P) < hw + v[1] + 1.5
        for s0, r in collegate(v): m &= np.abs(ss - s0) > r
        y = Vie.quota(v, P); m &= y - ys > 3.0; via[m] = np.minimum(via[m], y[m] - ys[m] - SOPRA)
    vh = np.where(top >= VOLTA, VOLTA, np.where(top >= VOLTA_MIN, top, VOLTA)); vh = np.minimum(vh, np.maximum(via, 3.6))
    vh[(ss < 6) | (ss > ss[-1] - 6)] = VOLTA
    # niente scalini nella volta: il punto basso tira giù quelli accanto (30 cm per metro)
    for k in range(1, len(vh)): vh[k] = min(vh[k], vh[k - 1] + 0.3 * (ss[k] - ss[k - 1])) if ss[k - 1] >= 6 else vh[k]
    for k in range(len(vh) - 2, -1, -1): vh[k] = min(vh[k], vh[k + 1] + 0.3 * (ss[k + 1] - ss[k])) if ss[k + 1] <= ss[-1] - 6 else vh[k]
    tu['vh'] = [round(float(v), 2) for v in vh] if (vh < VOLTA - 0.02).any() else None
    return tu['vh'] is not None


def solette(BRIDGES, vie, log):
    """br['sp']: spessore della soletta sopra una via, quando 0.9 m toglierebbero altezza libera"""
    n = 0; bassi = []
    for br in BRIDGES:
        if br.get('sl'): continue
        P3 = br['pts']; ln = br['line']; hw = br['w'] / 2 + 0.8; m = np.inf; sb = [ln.project(Point(x, z)) for x, _, z in P3]; yb = [y for _, y, _ in P3]
        for v in vie.vicine(ln, hw):
            if v[5] == br['id'] or str(br['id']).split('x')[0] == str(v[5]): continue
            s, xs, zs = _campioni(v[0], 1.0); p = shapely.points(xs, zs); k = shapely.distance(ln, p) < hw
            if not k.any(): continue
            d = np.interp(shapely.line_locate_point(ln, p[k]), sb, yb) - np.interp(s[k], v[2], v[3]); d = d[d > 3.0]
            if len(d): m = min(m, float(d.min()))
        if m < LIBERA + 0.9: br['sp'] = round(max(0.45, m - LIBERA), 2); n += 1
        if m < 4.5 + 0.45: bassi.append((round(P3[0][0]), round(P3[0][2]), round(m - 0.45, 2)))
    # due impalcati affiancati alla stessa quota (doppio binario, carreggiate gemelle): stesso spessore, senza un dente in mezzo
    T = STRtree([br['line'] for br in BRIDGES]); prima = {id(br): br.get('sp') for br in BRIDGES}
    for br in BRIDGES:
        if br.get('sl') or br['line'].length < 0.1: continue
        for k in T.query(br['line'], predicate='dwithin', distance=br['w'] + 1.0):
            o = BRIDGES[int(k)]; sp = prima[id(o)]
            if o is br or sp is None or sp >= (br.get('sp') or 0.9): continue
            q = shapely.shortest_line(o['line'], br['line']).coords; yq = [float(np.interp(b['line'].project(Point(c)), [b['line'].project(Point(x, z)) for x, _, z in b['pts']], [y for _, y, _ in b['pts']])) for b, c in ((o, q[0]), (br, q[-1]))]
            if abs(yq[0] - yq[1]) < 0.35 and math.hypot(q[0][0] - q[-1][0], q[0][1] - q[-1][1]) < (o['w'] + br['w']) / 2 + 1.2: br['sp'] = sp
    log('solette assottigliate sopra una via', n, '| sotto i 4.5 m liberi comunque', len(bassi), bassi[:12])


class Pile:
    """posto libero per una pila larga 2·s dell'impalcato br: fuori dalle carreggiate vere (non solo dalla griglia di 2.5 m), dalle
    gallerie poco profonde e dagli impalcati più bassi"""
    def __init__(self, roads, walks, BRIDGES, TUNNELS, rails):
        self.V = [(r['line'], max(float(r['hw2'].max()), 1.5) + 0.35, None) for r in roads if not r['bridge']] + [(w['line'], 0.8, None) for w in walks if not w['area'] and not w['bridge']] \
            + [(rl['line'], 1.9, None) for rl in rails if not rl['bridge']] + [(b['line'], b['w'] / 2 + 1.0, b) for b in BRIDGES] + [(t['line'], t['w'] / 2 + 1.4, t) for t in TUNNELS]
        self.T = STRtree([v[0] for v in self.V])
    def ok(self, x, z, y, br, s, terra):
        p = Point(x, z)
        for k in self.T.query(p, predicate='dwithin', distance=14.0):
            ln, hw, o = self.V[int(k)]
            if o is br: continue
            d = ln.distance(p)
            if d >= hw + s: continue
            if o is None: return False
            q = o['pts']; i = min(range(len(q)), key=lambda i: (q[i][0] - x) ** 2 + (q[i][2] - z) ** 2)
            if 'ys' in o:   # galleria: la pila scende a 1 m sotto terra
                if q[i][1] + VOLTA > terra - 1.5: return False
            elif q[i][1] < y - 1.0: return False   # impalcato più basso
        return True


def rilevati(BRIDGES, feats, L, vie, walks, log):
    """br['pn']: un carattere per tratto dell'impalcato, '1' dove è un rilevato fra due muri di sostegno"""
    M = []
    for f in feats:
        g = f['geometry']
        if not g: continue
        for c in ([g['coordinates']] if g['type'] == 'LineString' else g['coordinates'] if g['type'] == 'MultiLineString' else []):
            P = [(*L(q[0], q[1]), q[2] if len(q) > 2 else 0.0) for q in c]
            if len(P) > 1 and max(p[2] for p in P) > 0: M.append((LineString([p[:2] for p in P]), P))
    if not M: return
    T = STRtree([m[0] for m in M]); WT = STRtree([w['line'] for w in walks]) if walks else None; tot = 0.0; nb = 0
    for br in BRIDGES:
        if br['hw'] != 'rail': continue
        ln = br['line']; n = max(2, int(math.ceil(ln.length / 2.5)) + 1); s = np.linspace(0, ln.length, n)
        sb = [ln.project(Point(x, z)) for x, _, z in br['pts']]; yb = [y for _, y, _ in br['pts']]; near = [M[int(k)] for k in T.query(ln, predicate='dwithin', distance=6.0)]
        if not near: continue
        V = vie.vicine(ln, 8.0); W = [walks[int(k)] for k in WT.query(ln, predicate='dwithin', distance=6.0)] if WT else []; pn = []
        for a, b in zip(s, s[1:]):
            m = (a + b) / 2; p = ln.interpolate(m); q = ln.interpolate(min(ln.length, m + 0.5)); o = ln.interpolate(max(0, m - 0.5)); tx, tz = q.x - o.x, q.y - o.y; y = float(np.interp(m, sb, yb)); lati = set()
            for l, P in near:
                if l.distance(p) > 6.0: continue
                k = l.interpolate(l.project(p)); cr = tx * (k.y - p.y) - tz * (k.x - p.x)
                if abs(tx * (k.x - p.x) + tz * (k.y - p.y)) > 2.0: continue   # il muro finisce prima
                h = min(P, key=lambda c: (c[0] - k.x) ** 2 + (c[1] - k.y) ** 2)[2]
                if h > y - 2.6: lati.add(cr > 0)
            aperto = any(v[0].distance(p) < v[1] + 2.0 and float(Vie.quota(v, p)) < y - 2.5 for v in V) or any(w['line'].distance(p) < w['w'] / 2 + 1.3 for w in W if not w['bridge'])
            pn.append('1' if len(lati) == 2 and not aperto else '0')
        for k in range(1, len(pn) - 1):   # un tratto isolato segue i vicini
            if pn[k - 1] == pn[k + 1] == '1' and pn[k] == '0' and not any(v[0].distance(ln.interpolate(s[k])) < v[1] + 4 for v in V) and not any(w['line'].distance(ln.interpolate(s[k])) < 3 for w in W): pn[k] = '1'
        if '1' not in pn: continue
        br['pts'] = [(q.x, float(np.interp(v, sb, yb)), q.y) for v in s for q in [ln.interpolate(v)]]; br['pn'] = ''.join(pn); nb += 1; tot += sum(b - a for a, b, c in zip(s, s[1:], pn) if c == '1')
    log('ferrovia su rilevato fra muri di sostegno (OSM la segna ponte): ponti', nb, 'metri', round(tot))


def sosta_ai_binari(roads, rails, larg, log):
    """niente fasce di sosta né marciapiedi generati sopra un binario a raso che corre accanto a un'altra quota: le 5 strisce
    di parcheggio "a pettine" di una via arrivavano sulla massicciata e il binario ci saliva sopra"""
    T = STRtree([rl['line'] for rl in rails if not rl['bridge']]); R = [rl for rl in rails if not rl['bridge']]; n = 0
    for r in roads:
        if r['bridge']: continue
        P = shapely.line_interpolate_point(r['line'], r['st']); xy = np.c_[shapely.get_x(P), shapely.get_y(P)]; t = np.gradient(xy, axis=0) if len(xy) > 1 else np.array([[1.0, 0.0]])
        y = np.interp(r['st'], r['prof'][0], r['prof'][1])
        for k in T.query(r['line'], predicate='dwithin', distance=float(np.max(r['hw2'])) + 9.0):
            rl = R[int(k)]; s = shapely.line_locate_point(rl['line'], P); q = shapely.line_interpolate_point(rl['line'], s); d = shapely.distance(q, P)
            dy = np.abs(np.interp(s, rl['prof'][0], rl['prof'][1]) - y); cr = t[:, 0] * (shapely.get_y(q) - xy[:, 1]) - t[:, 1] * (shapely.get_x(q) - xy[:, 0])
            for lato, sg in (('right', 1), ('left', -1)):
                sd = r['side'][lato]; pk = np.array([larg.get(v, 0.0) for v in sd['park']]); f = pk + sd['sw']
                m = (cr * sg > 0) & (dy > 0.4) & (f > 0) & (d < r['hw2'] + f + 2.5) & (s > 0.5) & (s < rl['line'].length - 0.5)
                if m.any(): n += int(m.sum()); sd['sw'][m] = 0.0; sd['park'][m] = 'none'
    log('sosta e marciapiedi tolti accanto ai binari a un\'altra quota: campioni', n)


def a_livello(rl, a, b, dk, suolo, su=1.2):
    """tratti (a, b, dk) del binario a raso dove il terreno non lo copre di oltre `su` metri"""
    s = np.linspace(a, b, max(2, int(b - a) + 1)); P = shapely.line_interpolate_point(rl['line'], s)
    ok = suolo(shapely.get_x(P), shapely.get_y(P)) - np.interp(s, rl['prof'][0], rl['prof'][1]) < su
    if ok.all(): return [(a, b, dk)]
    out, k = [], 0
    while k < len(s):
        j = k
        while j + 1 < len(s) and ok[j + 1] == ok[k]: j += 1
        if ok[k] and s[j] - s[k] > 1.5: out.append((float(s[k]), float(s[j]), dk))
        k = j + 1
    return out


def vie_sul_tetto(WAYS, NP):
    """strade di servizio con level >= 1 dentro un parcheggio multipiano (OSM: building=parking o parking=multi-storey): corrono
    sul tetto o ai piani, a terra tagliavano in due il palazzo e finivano contro il muro. Tolte da WAYS; restituisce gli id"""
    C = []
    for nd, tg in WAYS.values():
        if (tg.get('building') == 'parking' or tg.get('parking') == 'multi-storey') and len(nd) > 3 and nd[0] == nd[-1] and all(int(k) in NP for k in nd):
            p = shapely.Polygon([NP[int(k)] for k in nd]).buffer(0)
            if p.area > 50: C.append(p.buffer(1.5))
    via = []
    for w, (nd, tg) in list(WAYS.items()):
        if tg.get('highway') != 'service' or tg.get('bridge') or tg.get('level', '0')[:1] not in '123456789': continue
        q = [NP[int(k)] for k in nd if int(k) in NP]
        if len(q) > 1 and any(shapely.LineString(q).intersection(p).length > 0.5 * shapely.LineString(q).length for p in C): via.append(w); WAYS.pop(w)
    return via


def binari_coperti(WAYS, NP, lung=150.0):
    """binari segnati tunnel=yes che attraversano solo un capannone (non un monte): restano a terra, il tetto sta sopra"""
    G = {w: shapely.LineString([NP[int(k)] for k in nd if int(k) in NP]) for w, (nd, tg) in WAYS.items() if tg.get('railway') == 'rail' and tg.get('tunnel') == 'yes' and sum(int(k) in NP for k in nd) > 1}
    G = {w: g for w, g in G.items() if g.length < lung}; via = set()
    for nd, tg in WAYS.values() if G else []:
        if not tg.get('building') or len(nd) < 4 or not all(int(k) in NP for k in nd): continue
        q = [NP[int(k)] for k in nd]
        for w, g in G.items():
            if g.distance(Point(q[0])) < 200 and (p := shapely.Polygon(q).buffer(1.0)).is_valid and p.area < 700 and g.intersection(p).length > 0.6 * g.length: via.add(w)
    return via


def sui_binari(b, rails):
    """edificio stretto (sotto i 600 m2) con un binario a raso dentro per almeno due terzi della sua lunghezza"""
    P = b['P']
    if P.area > 600 or b.get('osmtags', {}) and b['osmtags'].get('building') == 'bridge': return False
    c = list(P.minimum_rotated_rectangle.exterior.coords); lungo = max(math.dist(c[0], c[1]), math.dist(c[1], c[2]))
    return any(not rl['bridge'] and rl['line'].intersects(P) and rl['line'].intersection(P).length > 0.66 * lungo for rl in rails)
