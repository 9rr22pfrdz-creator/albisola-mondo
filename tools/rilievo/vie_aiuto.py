#!/usr/bin/env python3
"""Aiuto per scrivere le vie a sezioni dritte (istruzioni in GUIDA_VIE.md). Le immagini sono materiale di lavoro: mai nel deposito.
  vie_aiuto.py fronti x,z x,z [...] [passo]        lungo un asse: distanza a sinistra e a destra dei fronti (carta regionale e piante dei palazzi), del cordolo ricalcato e delle auto viste
  vie_aiuto.py mappa USCITA.jpg x0 z0 larga alta scala [orto] [prima] [rete] [disegno] [assi]
        sfondo: carta regionale coi palazzi, o ortofoto; prima = ricalco di prima; rete = nodi (n) e tratti (t) del traffico; disegno = le vie scritte; assi = assi coi metri
  vie_aiuto.py cose x0 z0 larga alta                alberi, arredi, muri e scritte del ricalco di prima in quel riquadro (posizioni buone a mezzo metro: tipo e numero contano piu' del posto)
  vie_aiuto.py controlla MODULO                    difetti di misura delle vie di un file"""
import json, os, pickle, sys
import cv2, numpy as np
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path[:0] = [os.path.join(ROOT, 'tools'), os.path.join(ROOT, 'tools', 'rilievo')]
import vie_dritte
from vie_dritte import Via, pezzi, linee
ZONA = tuple(float(v) for v in os.environ.get('GT_ZONA', '-420,240,340,1000').split(',')); TMP = os.environ.get('GT_TMP') or '/tmp'   # GT_ZONA=x0,z0,x1,z1 per lavorare altrove
def base():   # piante originali dei palazzi, aree di strada della carta e ricalco di prima; in cache
    f = os.path.join(TMP, 'vie_base_%d_%s.pkl' % (os.getuid(), '_'.join('%d' % v for v in ZONA)))
    if os.path.exists(f): return pickle.load(open(f, 'rb'))
    import pianta
    B = {}; P = lambda r: Polygon(np.array(r, float).reshape(-1, 2)).buffer(0)
    for i in range(int((ZONA[0] + 6800) // 200), int((ZONA[2] + 6800) // 200) + 1):
        for j in range(int((ZONA[1] + 2800) // 200), int((ZONA[3] + 2800) // 200) + 1):
            f1 = os.path.join(ROOT, 'data', 't', f'{i}_{j}.json')
            if not os.path.exists(f1): continue
            d = json.load(open(f1)); pt = (d.get('pt') or {}).get('r') or {}
            for b in d['b']: B[b['id']] = (P(pt.get(b['id'], b['r'])), P(b['r']))
    W = lambda c: [((p[0] - 8.513) * 79738, (44.3375 - p[1]) * 111118) for p in c]; A = []
    for q in json.load(open(os.path.join(ROOT, 'data-src', 'dbt', 'aree_str.json')))['features']:
        g = q['geometry']
        if g:
            for p in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']):
                q = Polygon(W(p[0]), [W(h) for h in p[1:]]).buffer(0)
                if q.intersects(box(*ZONA)): A.append(q)
    o = dict(B=B, via=unary_union(A).buffer(.05), Q=pianta.carica(False)); pickle.dump(o, open(f, 'wb')); return o
def cordoli(Q): return unary_union([p for k, v in Q.p.items() if k[0] in 'MAI' for g in v for p in pezzi(g)])
def fronti(P, passo=4.):
    b = base(); l = LineString(P); K = cordoli(b['Q']); ca = unary_union([g for g, _ in b['B'].values()]).buffer(0); no = unary_union([g for _, g in b['B'].values()]).buffer(0); au = [(a[0], a[1]) for a in b['Q'].auto]
    def lancia(p, n, g, fuori=False, cap=22):
        q = LineString([p, p + n * cap]).intersection(g.boundary if fuori else g); return Point(p).distance(q) if not q.is_empty else float('nan')
    print('   s | carta sx    dx   | palazzi sx  dx  | cordolo ricalcato sx dx | auto (lato metri dal centro)      -- = niente entro 22 m')
    t = lambda v: '  -- ' if v != v else '%5.1f' % v
    for s in np.arange(0, l.length + .01, passo):
        p = np.array(l.interpolate(s).coords[0]); a, c = (np.array(l.interpolate(q).coords[0]) for q in (max(0, s - .5), min(l.length, s + .5))); u = (c - a) / np.hypot(*(c - a)); r = np.array([-u[1], u[0]]); A = []
        for q in au:
            w = np.subtract(q, p)
            if abs(w @ u) <= passo / 2 and abs(w @ r) < 12: A.append('%+.1f' % (w @ r))
        dentro = b['via'].contains(Point(p)); print('%5.0f |%s %s |%s %s |%s %s | %s' % (s, *(t(lancia(p, k * r, g, f)) for g, f in ((b['via'], dentro), (ca, False), (K, K.contains(Point(p)))) for k in (-1, 1)), ' '.join(A)))
def disegno(Q, I, f, s, solo=None):
    MC = {3: (90, 90, 190), 17: (80, 80, 220), 2: (170, 150, 150), 16: (150, 150, 150), 11: (110, 110, 110), 1: (90, 120, 170)}; H, W = I.shape[:2]
    def riempi(p, c, a=.65):
        q = f(p.exterior.coords); x0, y0 = np.maximum(q.min(0), 0); x1, y1 = np.minimum(q.max(0) + 1, (W, H))
        if x1 <= x0 or y1 <= y0: return
        M = np.zeros((y1 - y0, x1 - x0), np.uint8); cv2.fillPoly(M, [f(r.coords) - (x0, y0) for r in (p.exterior, *p.interiors)], 1); z = I[y0:y1, x0:x1]; z[M > 0] = (z[M > 0] * (1 - a) + np.array(c) * a).astype(np.uint8)
        for r in (p.exterior, *p.interiors): cv2.polylines(I, [f(r.coords)], 1, (30, 30, 120), 1)
    for (t, m, h), v in Q.p.items():
        for g in v:
            for p in pezzi(g): riempi(p, {'A': (60, 170, 60), 'R': (0, 140, 255), 'F': (120, 120, 250)}.get(t, MC.get(m, (200, 200, 200))))
    for c, w, tr, l in Q.righe: cv2.polylines(I, [f(l.coords)], 0, ((255, 255, 255), (255, 150, 30), (0, 220, 255))[c], 2 if not tr else 1)
    for z in Q.zeb: cv2.polylines(I, [f(z[:4])], 1, (255, 255, 255), 2)
    for m in Q.muri: cv2.polylines(I, [f(m[2].coords)], 0, (0, 60, 0) if m[0] < 5 else (40, 40, 40), 4)
    for a in Q.auto:
        L, B = (4.3, 1.75) if a[4] < 10 else (1.9, .6); u = np.array([np.sin(a[2]), np.cos(a[2])]); n = np.array([-u[1], u[0]]); c = np.array(a[:2]); q = f([c + u * L / 2 + n * B * .3, c + u * L / 2 - n * B * .3, c - u * L / 2 - n * B / 2, c - u * L / 2 + n * B / 2]); cv2.fillPoly(I, [q], (200, 160, 60)); cv2.polylines(I, [q], 1, (90, 60, 0), 1)
    for o in Q.og: p = tuple(map(int, f([o[1:3]])[0])); cv2.circle(I, p, 6 if o[0] == 'albero' else 3, (0, 120, 0) if o[0] == 'albero' else (200, 0, 200), 2)
    for o in Q.sg: p = f([o[1:3]])[0]; cv2.putText(I, '*' + o[0], (int(p[0]), int(p[1])), 0, .4, (255, 0, 255), 1)
def nuovo():
    import copy, vie_zona, pianta
    Q = pianta.carica(False); vie_dritte.applica(Q, vie_zona.VIE, vie_zona.ALTRO); return Q
def mappa(out, x0, z0, w, h, s, opz):
    b = base(); f = lambda c: np.round((np.array(c, float)[:, :2] - (x0, z0)) * s).astype(np.int32); q = box(x0, z0, x0 + w, z0 + h)
    if 'orto' in opz:
        n0, n1, m0, m1 = int((x0 + 6800) // 200), int((x0 + w + 6800) // 200), int((z0 + 2800) // 200), int((z0 + h + 2800) // 200)
        M = np.vstack([np.hstack([cv2.imread(os.path.join(ROOT, 'data-src', 'orto', f'{i}_{j}_rgb.jpg')) for i in range(n0, n1 + 1)]) for j in range(m0, m1 + 1)]); k = M.shape[0] / (200 * (m1 - m0 + 1)); a, c = int((x0 + 6800 - n0 * 200) * k), int((z0 + 2800 - m0 * 200) * k)
        I = cv2.resize(M[c:c + int(h * k), a:a + int(w * k)], (int(w * s), int(h * s)), interpolation=cv2.INTER_CUBIC)
        for i, (g, _) in b['B'].items():
            for p in pezzi(g):
                if p.intersects(q): cv2.polylines(I, [f(p.exterior.coords)], 1, (255, 0, 255), 1)
    else:
        I = np.full((int(h * s), int(w * s), 3), (225, 235, 225), np.uint8); cv2.fillPoly(I, [f(r.coords) for p in pezzi(b['via'].intersection(q)) for r in (p.exterior, *p.interiors)], (190, 230, 250))
        for i, (g, _) in b['B'].items():
            for p in pezzi(g):
                if p.intersects(q): cv2.fillPoly(I, [f(p.exterior.coords)], (200, 170, 190)); cv2.polylines(I, [f(p.exterior.coords)], 1, (120, 60, 100), 1); c = f([p.representative_point().coords[0]])[0]; s > 5 and cv2.putText(I, i.replace('229074_', ''), (int(c[0]) - 18, int(c[1])), 0, .38, (90, 30, 70), 1)
    if 'prima' in opz: disegno(b['Q'], I, f, s)
    if 'disegno' in opz: disegno(nuovo(), I, f, s)
    if 'assi' in opz:
        import vie_zona
        for d in vie_zona.VIE:
            v = Via(d); l = LineString(v.a)
            if not l.intersects(q): continue
            cv2.polylines(I, [f(v.a)], 0, (0, 0, 255), 1); c = f([l.interpolate(min(4, l.length / 2)).coords[0]])[0]; cv2.putText(I, d['n'], (int(c[0]) + 6, int(c[1]) + 12), 0, .5, (0, 0, 255), 2)
            for k in range(0, int(l.length) + 1, 10): c = tuple(map(int, f([l.interpolate(k).coords[0]])[0])); cv2.circle(I, c, 2, (0, 0, 255), -1); cv2.putText(I, str(k), (c[0] + 3, c[1] - 3), 0, .4, (0, 0, 200), 1)
    if 'rete' in opz:
        n = json.load(open(os.path.join(ROOT, 'data', 'net.json')))
        for i, e in enumerate(n['edges']):
            P = np.array(e[9], float).reshape(-1, 3)[:, :2]
            if len(P) > 1 and LineString(P).intersects(q): cv2.polylines(I, [f(P)], 0, (0, 140, 0) if e[3] > 3 else (150, 150, 0), 1); c = f([LineString(P).intersection(q).centroid.coords[0]])[0]; cv2.putText(I, 't%d' % i, tuple(map(int, c)), 0, .42, (0, 110, 0), 1)
        for i, p in enumerate(n['nodes']):
            if q.contains(Point(p[:2])): c = tuple(map(int, f([p[:2]])[0])); cv2.circle(I, c, 3, (0, 0, 0), -1); cv2.putText(I, 'n%d' % i, (c[0] + 4, c[1] + 4), 0, .4, (0, 0, 0), 1)
    g = 10 if s > 5 else 50
    for x in range(int(x0 // g * g) + g, int(x0 + w), g): p = int((x - x0) * s); cv2.line(I, (p, 0), (p, 7), (0, 0, 0), 1); cv2.putText(I, str(x), (p - 14, 19), 0, .4, (0, 0, 0), 1)
    for z in range(int(z0 // g * g) + g, int(z0 + h), g): p = int((z - z0) * s); cv2.line(I, (0, p), (7, p), (0, 0, 0), 1); cv2.putText(I, str(z), (9, p + 4), 0, .4, (0, 0, 0), 1)
    cv2.imwrite(out, I, [1, 88])
def cose(x0, z0, w, h):
    Q = base()['Q']; q = box(x0, z0, x0 + w, z0 + h)
    for o in Q.og:
        if q.contains(Point(o[1:3])): print('oggetto', o[0], *(round(float(v), 1) for v in o[1:3]), o[4] or '')
    for o in Q.sg:
        if q.contains(Point(o[1:3])): print('scritta', o[0], *(round(float(v), 1) for v in o[1:3]))
    for t, m, l in Q.muri:
        if q.intersects(l): print('muro', {v: k for k, v in vie_dritte.MURI.items()}.get(t, t), m, [tuple(round(float(v), 1) for v in c) for c in l.simplify(.3).coords])
def controlla(mod):
    import vie_zona
    b = base(); n0 = 0; V = [Via(d) for d in vie_zona.VIE if vie_zona.DI[d['n']] == mod]; ca = unary_union([g for i, (g, _) in b['B'].items() if '_k' not in i]).buffer(-.15); C = unary_union([Via(d).carreggiata() for d in vie_zona.VIE if not d.get('solo')])
    def dico(*a): nonlocal n0; n0 += 1; print('  ', *a)
    for v in V:
        if v.d.get('solo'): continue
        f, c = v.d['fs'], v.d['cs']
        for lato in 'sd':
            F, K = v.d['f' + lato], v.d['c' + lato]; X = lambda T, s: float(np.interp(s, [q[0] for q in T], [q[1] for q in T])); male = []
            for s in np.arange(F[0][0] + .5, F[-1][0] - .4, 1.):
                w = X(F, s) - X(K, s)
                if -.05 < w < .75 or w > 4.2: male.append((round(float(s)), round(w, 2)))
            if male: dico(v.n, lato, f'marciapiede sottile (<0,75) o molto largo (>4,2) in {len(male)} metri:', male[0], '...', male[-1])
            for (s0, o0), (s1, o1) in zip(K, K[1:]):
                if .3 < abs(o1 - o0) and 1.6 < s1 - s0 < 12: dico(v.n, lato, f'cordolo che va di sbieco fra s={s0} e {s1} ({o0} -> {o1}): o un gradino (<1,6 m) o una linea lunga')
        g = v.carreggiata().intersection(ca)
        if g.area > .5: dico(v.n, 'carreggiata dentro i palazzi:', round(g.area, 1), 'mq a', [tuple(round(q) for q in p.centroid.coords[0]) for p in pezzi(g)][:4])
        for s in np.arange(4, v.l - 4, 2.):
            o = [e for e in v.d.get('sosta', []) if e[2] <= s <= e[3]]; L = v.cord('s', s) + v.cord('d', s) - sum((e[5] if len(e) > 5 else {}).get('prof', dict(linea=2.0, spina=4.4, pettine=4.8, moto=2.0)[e[1]]) for e in o)
            if L < 2.7: dico(v.n, f's={s:.0f}: fra cordoli e sosta restano {L:.1f} m per passare'); break
    Q = nuovo(); D = unary_union([v.corridoio() for v in V if not v.d.get('solo')]); A = []
    for a in Q.auto:
        l, w = (4.3, 1.75) if a[4] < 10 else (1.9, .6); u = np.array([np.sin(a[2]), np.cos(a[2])]); n = np.array([-u[1], u[0]]); q = np.array(a[:2]); A.append((a, Polygon([q + u * l / 2 + n * w / 2, q + u * l / 2 - n * w / 2, q - u * l / 2 - n * w / 2, q - u * l / 2 + n * w / 2])))
    R = unary_union([p for k, v in Q.p.items() if k[0] in 'MAI' for g in v for p in pezzi(g)]).buffer(-.25); Z = unary_union([Polygon(z[:4]).convex_hull for z in Q.zeb if len(z) > 3]); vicine = [q for q in A if D.buffer(1).contains(Point(q[0][:2]))]
    for i, (a, g) in enumerate(vicine):
        if g.intersection(R).area > .25: dico('auto sul marciapiede a', round(a[0], 1), round(a[1], 1))
        if g.intersection(Z).area > .4: dico('auto sulle strisce a', round(a[0], 1), round(a[1], 1))
        if g.intersects(ca): dico('auto dentro un palazzo a', round(a[0], 1), round(a[1], 1))
        for a2, g2 in vicine[i + 1:]:
            if g.intersection(g2).area > .15: dico('auto una dentro l\'altra a', round(a[0], 1), round(a[1], 1))
    print(mod, len(V), 'vie,', round(sum(v.l for v in V)), 'm,', len(vicine), 'mezzi in sosta,', n0, 'cose da guardare')
if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: print(__doc__)
    elif a[0] == 'fronti': fronti([tuple(map(float, q.split(','))) for q in a[1:] if ',' in q], next((float(q) for q in a[1:] if ',' not in q), 4.))
    elif a[0] == 'mappa': mappa(a[1], *map(float, a[2:7]), a[7:])
    elif a[0] == 'cose': cose(*map(float, a[1:5]))
    elif a[0] == 'controlla': controlla(a[1])
