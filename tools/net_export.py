"""Rete stradale per il traffico (data/net.json): incroci, tratti tra un incrocio e l'altro con forma e quota,
sensi unici, limiti, rotonde, gallerie, ponti, e i punti di controllo lungo i tratti (semafori, stop, precedenze,
attraversamenti pedonali). Si ricava dallo stato del costruttore del mondo (strade e gallerie già sistemate), così la
geometria è la stessa del mondo: build_world.py la chiama alla fine; per rifarla da sola:
  python3 tools/net_export.py     (esegue il costruttore fino alle strade, pochi minuti, e scrive solo data/net.json)
"""
import collections, json, math, os, sys
import numpy as np
from shapely.geometry import LineString
from shapely.ops import substring

FLAG = dict(roundabout=1, tunnel=2, bridge=4, private=8, dead=16, link=32, aisle=64, urban=128)
NFLAG = dict(signals=1, exit=2, mini=4)
CTL = dict(traffic_signals=1, stop=2, give_way=3, crossing=4)


def _speed(tags, hw, urban):
    v = tags.get('maxspeed', '')
    v = {'IT:urban': '50', 'IT:rural': '90', 'IT:motorway': '130', 'IT:trunk': '110'}.get(v, v)
    try:
        return int(float(str(v).split()[0]))
    except Exception:
        pass
    t = tags.get('highway', hw)
    if t == 'motorway': return 130
    if t.endswith('_link'): return 40
    if t == 'living_street': return 20
    if t == 'service': return 20
    if t == 'track': return 30
    if urban: return 50
    return 70 if hw in ('trunk', 'primary', 'secondary') else 50


def snap_ends(nodes, edges):
    """I capi dei tratti devono coincidere col loro nodo. Dove il costruttore ha ridisegnato una rotonda (anello
    regolarizzato o allargato) le strade d'accesso finivano ancora al vecchio punto, dentro l'anello: il nodo va
    sull'anello e gli accessi vengono accorciati o allungati fin lì."""
    at = collections.defaultdict(list)
    for i, e in enumerate(edges):
        at[e[0]].append((i, 0)); at[e[1]].append((i, 1))
    moved = 0
    for n_, lst in at.items():
        def end(i, w):
            p = edges[i][9]
            return (p[0], p[1], p[2]) if w == 0 else (p[-3], p[-2], p[-1])
        ring = [end(i, w) for i, w in lst if edges[i][7] & FLAG['roundabout']]
        if ring:
            t = [round(sum(q[k] for q in ring) / len(ring), 1) for k in range(3)]
            nodes[n_][0], nodes[n_][1], nodes[n_][2] = t
        t = nodes[n_][:3]
        for i, w in lst:
            x, z, _ = end(i, w)
            d = math.hypot(x - t[0], z - t[1])
            if d < 0.25: continue
            p = edges[i][9]; pts = [p[k:k + 3] for k in range(0, len(p), 3)]
            if w == 0: pts.reverse()
            keep = [q for q in pts[:-1] if math.hypot(q[0] - t[0], q[1] - t[1]) > d + 1.5] or pts[:1]
            if edges[i][0] == edges[i][1]: keep = pts[:-1]
            pts = keep + [list(t)]
            if w == 0: pts.reverse()
            # i punti di controllo restano alla stessa distanza dal capo che non si è mosso
            if w == 0 and edges[i][10]:
                def length(pp): return sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pp[:-1], pp[1:]))
                old = [p[k:k + 3] for k in range(0, len(p), 3)]; dl = length(pts) - length(old)
                c = edges[i][10]
                for k in range(0, len(c), 3): c[k] = round(max(0.0, c[k] + dl), 1)
            edges[i][9] = [v for q in pts for v in q]; moved += 1
    return moved


def con_le_quote(cs, cum, yat, tol=0.25):
    """punti (x, z, y) dell'arco: ai vertici della pianta semplificata si aggiungono quelli che servono al profilo. Un rettilineo
    di 150 m aveva solo i due capi e in mezzo la quota sbagliava di quasi 3 m: chi la usa per scegliere il livello sbagliava ponte (gt60)"""
    out = []
    def giu(s0, p0, y0, s1, p1, y1):
        n = int((s1 - s0) / 2.0)
        if n < 2: return
        m, bs = tol, None
        for i in range(1, n):
            t = i / n; d = abs(yat(s0 + (s1 - s0) * t) - (y0 + (y1 - y0) * t))
            if d > m: m, bs = d, t
        if bs is None: return
        sm = s0 + (s1 - s0) * bs; pm = (p0[0] + (p1[0] - p0[0]) * bs, p0[1] + (p1[1] - p0[1]) * bs); ym = yat(sm)
        giu(s0, p0, y0, sm, pm, ym); out.append((pm[0], pm[1], ym)); giu(sm, pm, ym, s1, p1, y1)
    for i, (p, c) in enumerate(zip(cs, cum)):
        y = yat(c)
        if i: giu(cum[i - 1], cs[i - 1], yat(cum[i - 1]), c, p, y)
        out.append((p[0], p[1], y))
    return [v for x, z, y in out for v in (round(x, 1), round(z, 1), round(y, 1))]


def export_net(g, path=None):
    roads, TUNNELS, WAYS, N = g['roads'], g['TUNNELS'], g['WAYS'], g['N']
    X0, Z0, NX, NZ, GS = g['X0'], g['Z0'], g['NX'], g['NZ'], g['GS']
    path = path or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'net.json')
    items = []
    decks = collections.defaultdict(list)   # impalcati per via: la quota dei ponti sta lì, non nel profilo della strada
    for b_ in g.get('BRIDGES', []):
        if len(b_.get('pts', ())) >= 2: decks[b_['id']].append(b_)
    def deck_prof(r):
        if not r['bridge'] or not decks.get(r['id']): return None
        ln, m_ = r['line'], r['line'].interpolate(0.5, normalized=True); b_ = min(decks[r['id']], key=lambda q: q['line'].distance(m_))
        sy = sorted((ln.project(g['Point'](x, z)), y) for x, y, z in b_['pts'])
        return np.array([q[0] for q in sy], float), np.array([q[1] for q in sy], float)
    for r in roads:
        if len(r['line'].coords) < 2 or r['line'].length < 0.5: continue
        tg = r['tags']
        prof = r['bprof'] if r['bridge'] and 'bprof' in r else r.get('prof')   # prima i ponti finivano nella rete a quota 0
        if prof is None: prof = deck_prof(r)
        items.append(dict(line=r['line'], nst=r.get('nst') or [], tags=tg, hw=r['hw'], rank=r['rank'], name=r['name'],
                          hwid=float(np.median(r['hw2'])) if 'hw2' in r else r['w'] / 2, oneway=bool(r['oneway']), urban=bool(r.get('urban')),
                          ys=(np.asarray(prof[0], float), np.asarray(prof[1], float)) if prof is not None else None,
                          fl=(FLAG['bridge'] if r['bridge'] else 0) | (FLAG['roundabout'] if tg.get('junction') == 'roundabout' or (r['oneway'] and r['nodes'][0] == r['nodes'][-1] and r['line'].length < 110) else 0)))
    # nodi d'incrocio: usati da più tratti, o capi di un tratto
    use = collections.Counter()
    for it in items:
        ids = [k for k, _ in it['nst']]
        for k in set(ids): use[k] += 1
        if ids:
            use[ids[0]] += 1; use[ids[-1]] += 1
            for k, c in collections.Counter(ids).items():
                if c > 1: use[k] += 1
    nodes, nidx = [], {}

    def node_of(k, x, z, y):
        if k not in nidx:
            tg = N[k][2] if k in N else {}
            fl = 0
            if tg.get('highway') == 'traffic_signals' or tg.get('crossing') == 'traffic_signals' and False: fl |= NFLAG['signals']
            if tg.get('highway') == 'mini_roundabout': fl |= NFLAG['mini']
            if x < X0 + 14 or z < Z0 + 14 or x > X0 + (NX - 1) * GS - 14 or z > Z0 + (NZ - 1) * GS - 14: fl |= NFLAG['exit']
            nidx[k] = len(nodes); nodes.append([round(x, 1), round(z, 1), round(y, 1), fl])
        return nidx[k]

    names, nmi = [''], {'': 0}
    edges = []
    for it in items:
        ln, nst = it['line'], it['nst']
        if len(nst) < 2: continue
        tg = it['tags']
        yat = (lambda s, it=it: float(np.interp(s, it['ys'][0], it['ys'][1]))) if it['ys'] is not None and len(it['ys'][0]) >= 2 else (lambda s: 0.0)
        cuts = [i for i, (k, s) in enumerate(nst) if i == 0 or i == len(nst) - 1 or use[k] >= 2]
        kmh = _speed(tg, it['hw'], it['urban'])
        fl0 = it['fl'] | (FLAG['private'] if tg.get('access') in ('private', 'no') or tg.get('motor_vehicle') in ('private', 'no') else 0) \
            | (FLAG['link'] if str(tg.get('highway', '')).endswith('_link') else 0) | (FLAG['aisle'] if tg.get('service') in ('parking_aisle', 'driveway') else 0) \
            | (FLAG['urban'] if it['urban'] else 0)
        try: lanes = int(float(tg.get('lanes', 0)))
        except Exception: lanes = 0
        if it['name'] not in nmi: nmi[it['name']] = len(names); names.append(it['name'])
        for ia, ib in zip(cuts[:-1], cuts[1:]):
            (ka, sa), (kb, sb) = nst[ia], nst[ib]
            if sb - sa < 0.3: continue
            seg = substring(ln, sa, sb)
            if seg.geom_type != 'LineString' or len(seg.coords) < 2: continue
            seg = seg.simplify(0.12)
            cs = list(seg.coords); cum = [0.0]
            for (x0, z0), (x1, z1) in zip(cs[:-1], cs[1:]): cum.append(cum[-1] + math.hypot(x1 - x0, z1 - z0))
            pts = con_le_quote(cs, cum, lambda c: yat(sa + c))
            a = node_of(ka, cs[0][0], cs[0][1], yat(sa)); b = node_of(kb, cs[-1][0], cs[-1][1], yat(sb))
            # punti di controllo sui nodi intermedi del tratto
            ctl = []
            for k, s in nst[ia + 1:ib]:
                t2 = N[k][2] if k in N else {}
                ty = CTL.get(t2.get('highway'))
                if not ty: continue
                d = t2.get('traffic_signals:direction') or t2.get('direction') or ''
                dr = 1 if d == 'forward' else -1 if d == 'backward' else 0
                if dr == 0 and ty != 4:
                    dr = 1 if it['oneway'] else (1 if (sb - s) < (s - sa) else -1)   # vale per chi va verso l'incrocio più vicino
                if ty == 4: dr = 0
                ctl += [round(s - sa, 1), ty, dr]
            edges.append([a, b, nmi[it['name']], it['rank'], round(it['hwid'], 1), 1 if it['oneway'] else 0, kmh, fl0, lanes, pts, ctl])
    # gallerie: tubi interi (più tratti OSM uniti), agganciati per posizione ai nodi delle strade che vi arrivano
    RANK = g['RANK']
    def near_node(x, z, y):
        best, bd = None, 7.0
        for i, n_ in enumerate(nodes):
            d = math.hypot(n_[0] - x, n_[1] - z)
            if d < bd and abs(n_[2] - y) < 4: best, bd = i, d
        if best is None:
            fl = NFLAG['exit'] if (x < X0 + 14 or z < Z0 + 14 or x > X0 + (NX - 1) * GS - 14 or z > Z0 + (NZ - 1) * GS - 14) else 0
            best = len(nodes); nodes.append([round(x, 1), round(z, 1), round(y, 1), fl])
        return best
    ntun = 0
    for t in TUNNELS:
        P = t.get('pts')
        if P is None or len(P) < 2: continue
        tg = WAYS[t['id']][1] if t['id'] in WAYS else {}
        hwb = t['hw'].replace('_link', '')
        ln = LineString([(q[0], q[2]) for q in P]); ss = [0.0]
        for q0, q1 in zip(P[:-1], P[1:]): ss.append(ss[-1] + math.hypot(q1[0] - q0[0], q1[2] - q0[2]))
        ys = [float(q[1]) for q in P]
        cs = list(ln.simplify(0.12).coords); pts = con_le_quote(cs, [ln.project(g['Point'](x, z)) for x, z in cs], lambda c: float(np.interp(c, ss, ys)))
        a = near_node(P[0][0], P[0][2], ys[0]); b = near_node(P[-1][0], P[-1][2], ys[-1])
        for n_, c_ in zip((a, b), t.get('cp', (0, 0))):
            if c_: nodes[n_][3] |= NFLAG['exit']
        nm = t.get('name') or tg.get('name') or ''
        if nm not in nmi: nmi[nm] = len(names); names.append(nm)
        try: lanes = int(float(tg.get('lanes', 0)))
        except Exception: lanes = 0
        ow = tg.get('oneway') in ('yes', '1', 'true') or t['hw'] == 'motorway' or t['hw'] == 'motorway_link' and tg.get('oneway') != 'no'   # le rampe possono essere a doppio senso
        edges.append([a, b, nmi[nm], RANK.get(hwb, 3), round(t['w'] / 2, 1), 1 if ow else 0, _speed(tg, hwb, False), FLAG['tunnel'] | (FLAG['link'] if t['hw'].endswith('_link') else 0), lanes, pts, []])
        ntun += 1
    # vicoli ciechi: tratti che portano solo a un capo morto (non al bordo del mondo) — il traffico non ci entra
    deg = collections.Counter()
    for e in edges: deg[e[0]] += 1; deg[e[1]] += 1
    alive = [True] * len(edges); changed = True
    inc = collections.defaultdict(list)
    for i, e in enumerate(edges): inc[e[0]].append(i); inc[e[1]].append(i)
    while changed:
        changed = False
        for i, e in enumerate(edges):
            if not alive[i]: continue
            for n_ in (e[0], e[1]):
                if e[0] == e[1]: continue
                if nodes[n_][3] & NFLAG['exit']: continue
                if sum(1 for j in inc[n_] if alive[j]) <= 1:
                    alive[i] = False; changed = True; break
    for i, e in enumerate(edges):
        if not alive[i]: e[7] |= FLAG['dead']
    # i vicoli ciechi non servono al traffico: fuori dal file (e i nodi rimasti soli con loro)
    edges = [e for e in edges if not e[7] & FLAG['dead']]
    used = sorted({n_ for e in edges for n_ in (e[0], e[1])}); remap = {n_: i for i, n_ in enumerate(used)}
    nodes = [nodes[n_] for n_ in used]
    for e in edges: e[0] = remap[e[0]]; e[1] = remap[e[1]]
    nsnap = snap_ends(nodes, edges)
    import limiti
    limiti.limiti(dict(nodes=nodes, edges=edges))   # limiti coerenti lungo la stessa via (gt72)
    out = dict(v=1, flags=FLAG, nflags=NFLAG, names=names, nodes=nodes, edges=edges)
    if g.get('TOLL'):   # caselli: in che corsia passa il traffico di ogni tratto vicino alla barriera
        import caselli
        out['tolls'] = caselli.net_tolls(g['TOLL'], nodes, edges)
    json.dump(out, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))
    tot = sum(1 for e in edges)
    print('rete: nodi', len(nodes), 'tratti', tot, 'senza quota', sum(1 for it in items if it['ys'] is None), 'ciechi', sum(1 for a in alive if not a), 'semafori (incroci)', sum(1 for n_ in nodes if n_[3] & 1),
          'controlli sui tratti', collections.Counter(c for e in edges for c in e[10][1::3]), 'rotonde (tratti)', sum(1 for e in edges if e[7] & 1),
          'gallerie', ntun, 'capi riportati sul nodo', nsnap, '| %.0f kB' % (os.path.getsize(path) / 1024))
    return out


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); os.chdir(os.path.join(here, '..')); sys.path.insert(0, here)
    src = open(os.path.join(here, 'build_world.py')).read()
    cut = src.index("import net_export")
    g = {'__name__': '__main__', '__file__': os.path.join(here, 'build_world.py')}
    sys.argv = ['build_world.py']
    exec(compile(src[:cut], 'build_world.py', 'exec'), g)
    export_net(g)
