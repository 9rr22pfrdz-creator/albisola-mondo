"""Il traffico sulle corsie delle vie a sezioni dritte (gt82): sposta nodi e tratti di data/net.json in mezzo alle corsie descritte in
tools/rilievo/vie_*.py (NODI, TRATTI). Nel resto della zona rilevata ogni tratto si
porta da solo in mezzo allo spazio libero fra cordoli, auto in sosta e palazzi (centra). Si riparte sempre dalla rete di prima, tenuta in
tools/rilievo/net_prima.json, quindi si può rilanciare quante volte si vuole. Va rilanciato dopo
tools/net_export.py. Da sola: python3 tools/corsie.py [--controlla]
--controlla: misura, lungo ogni tratto della zona, lo spazio fra il fianco di un'auto larga 1,8 m e il cordolo o le auto in sosta."""
import json, math, os, sys
import numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); sys.path[:0] = [os.path.join(ROOT, 'tools'), os.path.join(ROOT, 'tools', 'rilievo')]
import vie_zona
from vie_dritte import Via
F = os.path.join(ROOT, 'data', 'net.json')

def lung(p): return float(np.hypot(*np.diff(np.array(p)[:, :2], axis=0).T).sum())

PRIMA = os.path.join(ROOT, 'tools', 'rilievo', 'net_prima.json'); RETT = json.load(open(os.path.join(ROOT, 'tools', 'rilievo', 'zona.json')))['rett']   # riquadri delle zone rilevate: x0, z0, x1, z1
ZONA = (min(r[0] for r in RETT), min(r[1] for r in RETT), max(r[2] for r in RETT), max(r[3] for r in RETT))
def zona(x, z, m=0): return any(a - m < x < c + m and b - m < z < d + m for a, b, c, d in RETT)

def carica():
    net = json.load(open(F)); N, E = net['nodes'], net['edges']
    p = json.load(open(PRIMA)) if os.path.exists(PRIMA) else dict(nodi={}, tratti={}, rett=[])
    if p.get('rett') != RETT:   # zona nuova: si mette via la rete com'e' prima di toccarla; quello che c'era gia' non cambia
        J = {i for i, n in enumerate(N) if zona(*n[:2], 60)}
        for i in sorted(J): p['nodi'].setdefault(str(i), N[i])
        for i, e in enumerate(E):
            if e[0] in J or e[1] in J: p['tratti'].setdefault(str(i), e)
        p['rett'] = RETT; json.dump(p, open(PRIMA, 'w'), separators=(',', ':'))
    if 'quanti' not in p: p['quanti'] = len(E); json.dump(p, open(PRIMA, 'w'), separators=(',', ':'))
    del E[p['quanti']:]   # i tratti nuovi (NUOVI) stanno in coda: si rifanno ogni volta
    [N.__setitem__(int(i), v) for i, v in p['nodi'].items()]; [E.__setitem__(int(i), v) for i, v in p['tratti'].items()]
    return net

def rimetti(net, i, X):
    """nuova linea del tratto i: quote interpolate, segnali alla stessa quota di strada"""
    e = net['edges'][i]; P = [e[9][k:k + 3] for k in range(0, len(e[9]), 3)]; L0 = lung(P) or 1; s0 = np.r_[0, np.cumsum(np.hypot(*np.diff(np.array(P)[:, :2], axis=0).T))] / L0
    L1 = lung(X) or 1; s1 = np.r_[0, np.cumsum(np.hypot(*np.diff(np.array(X, float)[:, :2], axis=0).T))] / L1; y = np.interp(s1, s0, [p[2] for p in P])
    e[9] = [v for (x, z), h in zip(X, y) for v in (round(float(x), 1), round(float(z), 1), round(float(h), 1) if h else 0)]
    for k in range(0, len(e[10]), 3): e[10][k] = round(e[10][k] * L1 / L0, 1)

def applica():
    net = carica(); V = {d['n']: Via(d) for d in vie_zona.VIE}; N, E = net['nodes'], net['edges']
    pt = lambda q: [round(float(v), 1) for v in (V[q[0]].p(q[1], q[2]) if isinstance(q[0], str) else q)]
    for i, q in vie_zona.NODI.items():
        x, z = pt(q); assert math.hypot(x - N[i][0], z - N[i][1]) < 13, (i, N[i], x, z); N[i][0], N[i][1] = x, z
    toccati = set(vie_zona.TRATTI) | {i for i, e in enumerate(E) if e[0] in vie_zona.NODI or e[1] in vie_zona.NODI}
    for i in sorted(toccati):
        e = E[i]; n, q, c = (*vie_zona.TRATTI.get(i, (net['names'][e[2]], None)), {})[:3]; assert net['names'][e[2]] == n, (i, net['names'][e[2]], n)
        M = [e[9][k:k + 2] for k in range(3, len(e[9]) - 3, 3)] if q is None else [pt(k) for k in q]; rimetti(net, i, [N[e[0]][:2], *M, N[e[1]][:2]])
        if 'hw' in c: e[4] = c['hw']
        if 'classe' in c: e[3] = c['classe']
        if 'bandiere' in c: e[7] = c['bandiere']
        if 'limite' in c: e[6] = c['limite']
        if 'senso' in c: e[5] = c['senso']   # 1 = senso unico nel verso del tratto
    for q in vie_zona.NUOVI:   # seconda carreggiata di una via che la rete aveva a tratto unico: senso unico, in verso opposto ai tratti che costeggia
        P = []
        for i in q['indietro']: p = E[i][9]; P += [p[k:k + 3] for k in range(0, len(p), 3)][::-1]
        e = [q['da'], q['a'], *E[q['indietro'][0]][2:9], [v for t in P for v in t], []]; e[5] = 1; e[4] = q.get('hw', e[4]); E.append(e); rimetti(net, len(E) - 1, [N[e[0]][:2], *[pt(k) for k in q['punti']], N[e[1]][:2]]); vie_zona.TRATTI[len(E) - 1] = (net['names'][e[2]], None); toccati.add(len(E) - 1)
    return net, sorted(toccati)

def ostacoli():
    """cordoli, auto in sosta e palazzi scritti nei riquadri"""
    from shapely.geometry import Polygon
    A, K = [], []; T = sorted({(i, j) for a, b, c, d in RETT for i in range(int((a - 40 + 6800) // 200), int((c + 40 + 6800) // 200) + 1) for j in range(int((b - 40 + 2800) // 200), int((d + 40 + 2800) // 200) + 1)})
    for i, j in T:
        f = os.path.join(ROOT, 'data', 't', f'{i}_{j}.json')
        if not os.path.exists(f): continue
        d = json.load(open(f)); o = (i * 200 - 6800, j * 200 - 2800); pv = d.get('pv') or {}
        for m, g, h, p in pv.get('a', []):
            c = np.cumsum(np.array(p).reshape(-1, 2), 0) / 100 + o
            if isinstance(h, list): continue   # scivoli
            if h > 4: A.append(('cordolo', Polygon(c).buffer(0)))
        no = {(round(a, 1), round(b, 1)) for a, b in (pv.get('no') or {}).get('cars', [])}
        for x, z, a, c, t in [q[:5] for q in pv.get('cars', []) + [q for q in (d.get('cars') or []) + ((d.get('su') or {}).get('cars') or []) if (round(q[0], 1), round(q[1], 1)) not in no]]:
            l, w = (4.3, 1.75) if t < 10 else (2.0, .7); u = np.array([math.sin(a), math.cos(a)]); n = np.array([-u[1], u[0]]); q = np.array([x, z]); A.append(('auto', Polygon([q + u * l / 2 + n * w / 2, q + u * l / 2 - n * w / 2, q - u * l / 2 - n * w / 2, q - u * l / 2 + n * w / 2])))
        for b in d['b']:
            if '_k' not in b['id'] and len(b['r']) > 5: A.append(('palazzo', Polygon(list(zip(b['r'][::2], b['r'][1::2]))).buffer(0)))
    return A

scarto = lambda e: 0 if e[5] else min(1.95, e[4] * .5, max(.9, e[4] - 1))   # come Net.mk in js/traffic.js

def centra(net, A, fermi):
    """i tratti della zona rilevata fuori dalle vie a sezioni dritte: nodi e linee dove c'è più spazio, senza zigzag"""
    import cv2
    R = 4; x0, z0 = ZONA[0] - 40, ZONA[1] - 40; W, H = int((ZONA[2] - ZONA[0] + 80) * R), int((ZONA[3] - ZONA[1] + 80) * R); I = np.full((H, W), 255, np.uint8)
    for _, g in A:
        for p in (g.geoms if hasattr(g, 'geoms') else [g]):
            if p.geom_type == 'Polygon' and not p.is_empty: cv2.fillPoly(I, [np.round((np.array(p.exterior.coords) - (x0, z0)) * R).astype(np.int32)], 0)
    G = cv2.distanceTransform(I, cv2.DIST_L2, 5) / R
    def largo(P): P = np.asarray(P); i = np.clip(((P[..., 0] - x0) * R).astype(int), 0, W - 1); j = np.clip(((P[..., 1] - z0) * R).astype(int), 0, H - 1); return G[j, i]
    N, E = net['nodes'], net['edges']; q = zona
    Z = [i for i, e in enumerate(E) if e[3] >= 3 and i not in fermi and not e[7] & (1 | 2 | 4) and (q(*N[e[0]][:2]) or q(*N[e[1]][:2]))]; att = {}
    for i, e in enumerate(E): att.setdefault(e[0], set()).add(i); att.setdefault(e[1], set()).add(i)
    g = np.arange(-4.5, 4.51, .5); K = np.array([(a, b) for a in g for b in g if a * a + b * b <= 20.3]); mossi = 0; dentro = lambda c: np.minimum(c, 2.6)
    for n in {n for i in Z for n in E[i][:2]}:
        if n in vie_zona.NODI or not q(*N[n][:2]) or not att[n] <= set(Z) | fermi or any(m in fermi for m in att[n]) and largo(np.array(N[n][:2], float)) > .9: continue
        p = np.array(N[n][:2], float); c = p + K; v = dentro(largo(c)) - .16 * np.hypot(*K.T); k = int(np.argmax(v))
        if v[k] > dentro(largo(p)) + .15: N[n][0], N[n][1] = [round(float(u), 1) for u in c[k]]; mossi += 1
    O = np.arange(-7, 7.01, .25)
    for i in Z:
        e = E[i]; P = np.array(e[9]).reshape(-1, 3)[:, :2].copy(); P[0], P[-1] = N[e[0]][:2], N[e[1]][:2]; s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; L = s[-1]
        if L < 6: rimetti(net, i, P.tolist()); continue
        n = max(2, int(round(L / 4))); t = np.linspace(0, L, n + 1); X = np.c_[np.interp(t, s, P[:, 0]), np.interp(t, s, P[:, 1])]; u = np.gradient(X, axis=0); u /= np.hypot(*u.T)[:, None] + 1e-9; m = np.c_[-u[:, 1], u[:, 0]]
        C = X[:, None] + m[:, None] * O[None, :, None]; meglio = None
        for hw in ([e[4]] if e[5] else sorted({e[4], min(e[4], 2.8), min(e[4], 2.3), min(e[4], 1.9)}, reverse=True)):   # a doppio senso, dove la sosta stringe: corsie piu' vicine alla mezzeria
            of = scarto([*e[:4], hw, *e[5:]]); c = largo(C) if not of else np.minimum(largo(C + m[:, None] * of), largo(C - m[:, None] * of))
            costo = 30 * np.maximum(0, 1.2 - c) ** 2 + .5 * np.maximum(0, 1.9 - c) + .008 * O ** 2; D = np.full(costo.shape, 1e9); B = np.zeros(costo.shape, int); z = len(O) // 2; D[0, z] = 0; T = 1.0 * (O[:, None] - O[None]) ** 2
            for k in range(1, n + 1): M = D[k - 1][:, None] + T; B[k] = M.argmin(0); D[k] = M.min(0) + costo[k] * (min(k, n - k) * 4 > 3)
            v = D[n][z] + 4 * (e[4] - hw)
            if meglio is None or v < meglio[0] - .5: meglio = v, hw, B, D
        _, hw, B, D = meglio; e[4] = hw
        j = z; o = np.zeros(n + 1)
        for k in range(n, 0, -1): o[k] = O[j]; j = B[k][j]
        o[0] = 0; o[1:-1] = np.convolve(o, [.25, .5, .25], 'same')[1:-1]; from_ = X + m * o[:, None]
        from shapely.geometry import LineString
        rimetti(net, i, list(LineString(from_).simplify(.12).coords)); mossi += 1
    return mossi

def controlla(net, A, quali=None, soglia=0.0):
    from shapely.geometry import LineString
    from shapely.strtree import STRtree
    S = STRtree([g for _, g in A]); peggio = []
    for i, e in enumerate(net['edges']):
        if e[3] < 4 or e[7] & (8 | 64) or (quali is not None and i not in quali): continue
        p = np.array(e[9]).reshape(-1, 3)[:, :2]; l = LineString(p)
        if not zona(p[:, 0].mean(), p[:, 1].mean()): continue
        of = scarto(e); R = [l] if not of else [l.parallel_offset(of, s) for s in ('left', 'right')]
        for r in R:
            if r.is_empty: continue
            for s in np.arange(3, r.length - 3, 1.5):
                q = r.interpolate(s); b = min(((A[k][1].distance(q) - .9, A[k][0]) for k in S.query(q.buffer(3))), default=(9, ''))
                if b[0] < soglia and '--vedi' in sys.argv: k = min(S.query(q.buffer(3)), key=lambda k: A[k][1].distance(q)); print('     ', i, round(b[0], 2), (round(q.x, 1), round(q.y, 1)), A[k][0], [round(v, 1) for v in A[k][1].centroid.coords[0]], round(A[k][1].area, 1))
                if b[0] < soglia: peggio.append((round(b[0], 2), b[1], i, net['names'][e[2]], round(q.x, 1), round(q.y, 1)))
    return peggio

if __name__ == '__main__':
    net, toc = applica(); A = ostacoli(); n = centra(net, A, set(vie_zona.TRATTI))
    if '--controlla' in sys.argv:
        for titolo, q in (('vie a sezioni dritte', set(vie_zona.TRATTI)), ('tutta la zona', None)):
            P = controlla(net, A, q); per = {}
            for g, t, i, k, x, z in P: per.setdefault((i, k), []).append((g, t, x, z))
            print(titolo + ':', len(P), "punti dove un'auto del traffico tocca qualcosa"); [print('  ', *k, len(v), min(v)) for k, v in sorted(per.items(), key=lambda q: -len(q[1]))[:40]]
    else: json.dump(net, open(F, 'w'), separators=(',', ':'), ensure_ascii=False); print('corsie:', len(toc), 'tratti e', len(vie_zona.NODI), 'nodi dalle vie dritte;', n, 'altri centrati')
