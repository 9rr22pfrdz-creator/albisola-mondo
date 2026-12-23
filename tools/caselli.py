"""Caselli autostradali e carreggiate sempre libere dagli edifici (usato da build_world.py).

Regola generale, valida per qualsiasi casello segnato in OSM (nodi barrier=toll_booth):
  - la pensilina vera (OSM building=roof, edificio CTR «casello», tettoia del DB Topografico) che copre una corsia del casello
    NON è un palazzo: si toglie dagli edifici e dalle tettoie e se ne usa la pianta (posizione, verso, larghezza, profondità);
  - le corsie sono quelle di OSM (lanes delle vie che passano nei nodi), affiancate sotto la pensilina nell'ordine in cui
    arrivano le vie: 3.4 m liberi ciascuna, il resto è isola;
  - ingresso (biglietto) o uscita (carte) si ricava dal grafo: conta da che parte del casello sta l'autostrada.
"""
import collections, heapq, math
import shapely
from shapely.geometry import Point, Polygon, LineString
from shapely.ops import unary_union

FREE, MOD0, MOD1 = 3.4, 4.7, 5.8        # corsia libera; passo minimo e massimo tra le corsie
REACH = 41.0                            # entro questa distanza dalla barriera il traffico si incanala nella sua corsia


def _biggest(p):
    return p if p.geom_type == 'Polygon' else max((g for g in getattr(p, 'geoms', []) if g.geom_type == 'Polygon'), key=lambda g: g.area, default=None)


def _to_motorway(n0, nmap, skip):
    """metri di svincolo dal nodo alla prima carreggiata autostradale, senza ripassare dai caselli (in qualunque verso)"""
    dist = {n0: 0.0}; hp = [(0.0, n0)]
    while hp:
        c, n = heapq.heappop(hp)
        if c > dist.get(n, 1e9): continue
        near = nmap.get(n, ())
        if any(r['tags'].get('highway') == 'motorway' for r in near): return c
        for r in near:
            if id(r) in skip or r['tags'].get('highway') != 'motorway_link': continue
            m = r['nodes'][-1] if n == r['nodes'][0] else r['nodes'][0]; q = c + r['line'].length
            if q < dist.get(m, 1e9): dist[m] = q; heapq.heappush(hp, (q, m))
    return 1e9


def build(roads, tunnels, N, NP, BLD, roofs, log=print):
    """roofs: piante di tettoie (OSM building=roof, DB Topografico). Toglie da BLD le pensiline dei caselli.
    Ritorna (caselli, unione delle piante delle pensiline)."""
    nmap = collections.defaultdict(list)
    for r in roads:
        for n in (r['nodes'][0], r['nodes'][-1]): nmap[n].append(r)
    for t in tunnels:
        q = dict(nodes=t['nodes'], line=t['line'], tags={'highway': t['hw']})
        for n in (t['nodes'][0], t['nodes'][-1]): nmap[n].append(q)
    booths = []
    for r in roads:
        for n in r['nodes']:
            if n in N and n in NP and (N[n][2] or {}).get('barrier') == 'toll_booth':
                ln = r['line']; s = ln.project(Point(NP[n])); a = ln.interpolate(max(0, s - 2)); b = ln.interpolate(min(ln.length, s + 2))
                L = math.hypot(b.x - a.x, b.y - a.y) or 1
                try: nl = max(1, int(float(r['tags'].get('lanes', 1))))
                except ValueError: nl = 1
                booths.append(dict(n=n, r=r, x=NP[n][0], z=NP[n][1], tx=(b.x - a.x) / L, tz=(b.y - a.y) / L, nl=nl, name=(N[n][2].get('name') or '')))
    if not booths: return [], None
    skip = {id(q['r']) for q in booths}
    for q in booths: q['fw'] = _to_motorway(q['r']['nodes'][-1], nmap, skip) < _to_motorway(q['r']['nodes'][0], nmap, skip)   # l'autostrada sta in fondo alla via?
    # pensilina di ogni nodo: la pianta (tra tutte le fonti) attraversata dalla via del casello
    drop = set(); used = []
    cand = [(p, None) for p in roofs] + [(b['P'], k) for k, b in enumerate(BLD)]
    tr = shapely.STRtree([c[0] for c in cand])
    for q in booths:
        best = None; pt = Point(q['x'], q['z'])
        seg = LineString([(q['x'] - q['tx'] * 12, q['z'] - q['tz'] * 12), (q['x'] + q['tx'] * 12, q['z'] + q['tz'] * 12)])
        for k in tr.query(pt, predicate='dwithin', distance=4.0):
            p, ib = cand[int(k)]
            if seg.intersection(p).length < 3.0 or p.area < 25: continue
            if ib is not None: drop.add(ib)
            used.append(p)
            if best is None or p.area > best.area: best = p
        q['roof'] = _biggest(best) if best is not None else None
    BLD[:] = [b for k, b in enumerate(BLD) if k not in drop]
    # gruppi: stessa pensilina, oppure (senza pensilina) nodi vicini tra loro
    groups = []
    for q in booths:
        for g in groups:
            o = g[0]
            if (q['roof'] is None) != (o['roof'] is None): continue
            if q['roof'] is not None and q['roof'].intersection(o['roof']).area > 0.3 * min(q['roof'].area, o['roof'].area) or q['roof'] is None and any(math.hypot(q['x'] - v['x'], q['z'] - v['z']) < 30 for v in g):
                g.append(q); break
        else: groups.append([q])
    out = []
    for g in groups:
        ref = max(g, key=lambda q: q['nl']); fx, fz = 0.0, 0.0
        for q in g:
            s = 1 if q['tx'] * ref['tx'] + q['tz'] * ref['tz'] >= 0 else -1; fx += q['tx'] * s * q['nl']; fz += q['tz'] * s * q['nl']
        l_ = math.hypot(fx, fz); fx, fz = fx / l_, fz / l_
        roof = max((q['roof'] for q in g if q['roof'] is not None), key=lambda p: p.area, default=None)
        if roof is not None:   # verso della pensilina: il lato del rettangolo più vicino al verso di marcia
            cc = list(roof.minimum_rotated_rectangle.exterior.coords)
            e = max(((cc[k + 1][0] - cc[k][0], cc[k + 1][1] - cc[k][1]) for k in range(2)), key=lambda v: abs(v[0] * fx + v[1] * fz) / math.hypot(*v))
            l_ = math.hypot(*e) * (1 if e[0] * fx + e[1] * fz > 0 else -1); fx, fz = e[0] / l_, e[1] / l_
            c = roof.minimum_rotated_rectangle.centroid; cx, cz = c.x, c.y
            fs = [(x - cx) * fx + (z - cz) * fz for x, z in cc]; D = max(fs) - min(fs)
            rs = [(x - cx) * fz - (z - cz) * fx for x, z in cc]; W = max(rs) - min(rs)
        rx, rz = fz, -fx   # laterale del gioco: (cos a, -sin a) con (sin a, cos a) = verso
        if roof is None: cx = sum(q['x'] for q in g) / len(g); cz = sum(q['z'] for q in g) / len(g)
        ways = []
        for q in g:   # scarto laterale della via alla barriera
            f = (q['x'] - cx) * fx + (q['z'] - cz) * fz; o = (q['x'] - cx) * rx + (q['z'] - cz) * rz
            tf = q['tx'] * fx + q['tz'] * fz; tr_ = q['tx'] * rx + q['tz'] * rz
            if abs(tf) < 0.5: continue
            o -= f * tr_ / tf; d = 1 if tf > 0 else -1
            if q['r']['oneway']: ways.append((o, d, q['nl'], q))
            else:   # via a doppio senso: metà corsie per verso, ognuno alla sua destra
                h = max(1, q['nl'] // 2)
                for dd in (1, -1): ways.append((o - dd * d * 0.1, dd * d, h, q))
        if not ways: continue
        ways.sort(key=lambda w: w[0]); NL = sum(w[2] for w in ways)
        if roof is None: W, D = NL * MOD0 + 1.3, 0.0
        m = min(MOD1, max(MOD0, (W - 1.3) / NL)); cen = 0.0 if roof is not None else sum(w[0] * w[2] for w in ways) / NL
        lanes, k = [], 0
        for o, d, nl, q in ways:
            ty = 0 if q['fw'] == ((q['tx'] * fx + q['tz'] * fz) * d > 0) else 1
            for _ in range(nl): lanes.append((round(cen + (k - (NL - 1) / 2) * m, 2), d, ty)); k += 1
        nm = next((q['name'] for q in g if q['name']), '')
        half = NL * m / 2 + 0.8
        T = dict(cx=cx, cz=cz, a=math.atan2(fx, fz), fx=fx, fz=fz, rx=rx, rz=rz, W=max(W, NL * m + 1.3) if roof is not None else W, D=D, m=m, cen=cen, half=half, lanes=lanes,
                 name=nm, roof=roof is not None, isl=max(D / 2, 4.0) + 3.0 if roof is not None else 3.6, y=0.0)   # senza pensilina è una corsia sola su una rampa, spesso in curva: isole corte
        T['core'] = Polygon([at(T, cen + u * half, v * (T['isl'] + (5.0 if T['roof'] else 1.5))) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        out.append(T)
        log('  casello', nm or '?', 'corsie', NL, ['%+.1f%s%s' % (o, '>' if d > 0 else '<', 'BC'[t]) for o, d, t in lanes], 'passo %.2f' % m, 'pensilina %.1f x %.1f' % (W, D) if roof is not None else 'senza pensilina')
    log('caselli', len(out), [t['name'] for t in out], '| edifici tolti perché pensiline:', len(drop))
    return out, unary_union([p.buffer(0.5) for p in used]) if used else None


def at(T, o, f):
    return T['cx'] + T['rx'] * o + T['fx'] * f, T['cz'] + T['rz'] * o + T['fz'] * f


def local(T, x, z):
    """(scarto laterale, distanza dalla barriera lungo il verso)"""
    dx, dz = x - T['cx'], z - T['cz']; return dx * T['rx'] + dz * T['rz'], dx * T['fx'] + dz * T['fz']


def plaza(T, asphalt):
    """piazzale: il rettangolo delle isole più l'asfalto rilevato (DB Topografico) entro 45 m, solo il pezzo che lo tocca"""
    big = Polygon([at(T, T['cen'] + u * (T['half'] + 3.5), v * 45.0) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    ex = [p.intersection(big) for p in asphalt if p.intersects(big)]
    if not ex: return T['core']
    u = unary_union(ex + [T['core']]).buffer(0.3).buffer(-0.3)
    return next((g for g in (getattr(u, 'geoms', None) or [u]) if g.geom_type == 'Polygon' and g.intersects(T['core'])), T['core'])


def net_tolls(TOLL, nodes, edges, flag_tunnel=2):
    """per ogni casello, i tratti della rete entro REACH dalla barriera e la corsia (scarto laterale) che il traffico deve prendere:
    [cx, cz, angolo, [[tratto, verso (1 come i punti, 0 contrario), corsia], ...], mezza lunghezza a corsia piena, lunghezza dello spostamento]"""
    out = []
    if not TOLL: return out
    outg, inc = collections.defaultdict(list), collections.defaultdict(list)
    for i, e in enumerate(edges):
        if e[3] < 4 or e[7] & (8 | 64): continue
        outg[e[0]].append((i, 1)); inc[e[1]].append((i, 1))
        if not e[5]: outg[e[1]].append((i, 0)); inc[e[0]].append((i, 0))
    first, taken, off = [], {}, []      # prima i tratti che attraversano una barriera: ognuno appartiene al suo casello
    for T in TOLL:
        hp = []; mo = 0.0
        for i, e in enumerate(edges):
            if e[7] & flag_tunnel or e[3] < 10: continue
            P = [local(T, e[9][k], e[9][k + 1]) for k in range(0, len(e[9]), 3)]
            for (o0, f0), (o1, f1) in zip(P, P[1:]):
                if (f0 > 0) == (f1 > 0): continue
                o = o0 + (o1 - o0) * f0 / (f0 - f1)
                if abs(o - T['cen']) > T['half'] + 3: continue
                for fw in ((1,) if e[5] else (1, 0)):
                    d = 1 if (f1 > f0) == bool(fw) else -1
                    lane = min(1.9, e[4] * 0.45) if e[5] and e[8] >= 2 and e[4] >= 3.3 else 0.0 if e[5] else min(1.95, e[4] * 0.5, max(0.9, e[4] - 1.0))
                    own = [q[0] for q in T['lanes'] if q[1] == d]
                    if not own: continue
                    c = min(own, key=lambda q: abs(q - (o - d * lane)))
                    if abs(o - d * lane - c) < T['m'] * 1.5: hp.append((abs(f0) + abs(f1), i, fw, c)); mo = max(mo, abs(o - d * lane - c))
        first.append(hp); off.append(mo)
        for _, i, fw, c in hp: taken.setdefault((i, fw), T)
    for T, hp, mo in zip(TOLL, first, off):
        got = {}; hp = [(0.0, i, fw, c) for _, i, fw, c in hp]; heapq.heapify(hp)
        while hp:
            s, i, fw, c = heapq.heappop(hp)
            if (i, fw) in got or taken.get((i, fw), T) is not T: continue
            got[(i, fw)] = c; e = edges[i]
            a, b = (e[0], e[1]) if fw else (e[1], e[0]); L = LineString([(e[9][k], e[9][k + 1]) for k in range(0, len(e[9]), 3)]).length
            for n, nx in ((b, outg[b]), (a, inc[a])):
                o, f = local(T, nodes[n][0], nodes[n][1])
                if abs(f) >= REACH or abs(o - T['cen']) > T['half'] + 12: continue
                for j, w in nx:
                    if j != i: heapq.heappush(hp, (s + L / 2 + 1, j, w, c))
        out.append([round(T['cx'], 2), round(T['cz'], 2), round(T['a'], 4), [[i, fw, c] for (i, fw), c in sorted(got.items())],
                    round(T['isl'] + (3.0 if T['roof'] else 0.0), 1), 28.0 if T['roof'] else round(min(28.0, max(6.0, 5 * mo)), 1)])
    return out


# ---------------------------------------------------------------- nessun edificio sulla carreggiata
def ribbon(r, s0, s1, extra=0.0):
    """carreggiata di r tra due stazioni, con la sua larghezza vera (hw2 campione per campione)"""
    import numpy as np
    ln, st, hw = r['line'], r['st'], r['hw2']; ss = np.unique(np.clip(np.r_[np.arange(s0, s1, 1.0), s1], 0, ln.length))
    if len(ss) < 2: return Polygon()
    P = shapely.line_interpolate_point(ln, ss); h = np.interp(ss, st, hw) + extra
    return unary_union([shapely.MultiPoint([P[k], P[k + 1]]).convex_hull.buffer(float(min(h[k], h[k + 1])), cap_style='flat') for k in range(len(ss) - 1)])


def crosses(r, b, P=None):
    """la via passa davvero dentro il palazzo (portico o passaggio carrabile)? stessa regola dei passaggi: 4 m d'asse, 2 se segnato in OSM"""
    seg = r['line'].intersection(P if P is not None else b['P'])
    if seg.is_empty or seg.length < 2.0: return False
    tg = r['tags']
    return (b.get('osmtags') or {}).get('building') == 'bridge' or tg.get('tunnel') == 'building_passage' or tg.get('covered') in ('yes', 'arcade') or seg.length >= 4.0


RESTA = 0.6   # sotto questa quota di pianta un edificio attraversato da una via non si affetta: si toglie (gt60, niente palazzi mezzi tagliati)


def clip_buildings(roads, BLD, log=print):
    """ultimo controllo: la parte di un edificio che sta ancora sulla carreggiata di una via a raso si taglia via (o si toglie
    tutto l'edificio, se ne resta meno di RESTA: la via è più nuova di lui). Non tocca i corpi sospesi sopra un passaggio (lift)."""
    R = [r for r in roads if not r['bridge'] and not r['under'] and r['hw'] != 'track' and 'hw2' in r]
    tr = shapely.STRtree([r['line'] for r in R]); ncut = 0; dead = []; area = 0.0; grossi = []
    for k, b in enumerate(BLD):
        if b.get('lift') is not None: continue
        P = b['P']; X = []
        for i in tr.query(P, predicate='dwithin', distance=11.0):
            r = R[int(i)]
            if r['line'].distance(P) > float(r['hw2'].max()) - 0.05: continue
            c = [r['line'].project(Point(q)) for q in P.exterior.coords]
            for q in getattr(r['line'].intersection(P), 'geoms', None) or [r['line'].intersection(P)]:
                if not q.is_empty: c += [r['line'].project(Point(v)) for v in q.coords]
            g = ribbon(r, max(0.0, min(c) - 3), min(r['line'].length, max(c) + 3))
            if g.intersection(P).area > 0.25: X.append(g)
        if not X: continue
        X = unary_union(X); a0 = P.area; area += P.intersection(X).area
        q = _biggest(P.difference(X.buffer(0.15, join_style='mitre')))
        if q is not None: q = _biggest(q.buffer(-0.3, join_style='mitre').buffer(0.3, join_style='mitre')) if q.area > 0 else None   # niente lame sottili
        if q is None or q.area < max(8.0, RESTA * a0): dead.append(k)
        else: b['P'] = q; ncut += 1
        if a0 > 12 and (q is None or q.area < 0.85 * a0): grossi.append((round(q.area / a0, 2) if q is not None else 0, b['id'], round(a0), round(P.centroid.x), round(P.centroid.y)))
    for k in reversed(dead): del BLD[k]
    log('edifici sulla carreggiata: ritagliati', ncut, 'tolti', len(dead), 'm2 liberati', round(area)); log('  tagli oltre il 15% (quota rimasta, id, m2, x, z):', sorted(grossi))


def check(roads, BLD, CANOPY, log=print):
    """controllo finale con le larghezze vere: edifici e tettoie basse che stanno ancora sulla carreggiata di una via a raso"""
    R = [r for r in roads if not r['bridge'] and not r['under'] and r['hw'] != 'track' and 'hw2' in r and 'prof' in r]
    tr = shapely.STRtree([r['line'] for r in R]); out = []
    for P, y, nm in [(b['P'], None, b['id']) for b in BLD if b.get('lift') is None] + [(p, y, 'tettoia') for p, y in CANOPY]:
        for i in tr.query(P, predicate='dwithin', distance=11.0):
            r = R[int(i)]; s = r['line'].project(P.representative_point())
            if r['line'].distance(P) > float(r['hw2'].max()) - 0.05: continue
            if y is not None:
                import numpy as np
                if y >= float(np.interp(s, r['prof'][0], r['prof'][1])) + 4.4: continue
            e = P.length; a = ribbon(r, max(0.0, s - e), min(r['line'].length, s + e)).intersection(P).area
            if a > 1.0: out.append((round(a, 1), nm, r['name'], round(P.centroid.x), round(P.centroid.y)))
    out.sort(reverse=True); log('verifica: edifici e tettoie sulla carreggiata', len(out), out[:20])
    return out
