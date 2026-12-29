# porta i ricalchi fatti su viste vecchie alle posizioni nuove: ogni punto segue lo scatto da cui era stato visto
# sul Mac:   ESITO=esito10 sposta_ricalco.py mappa esito12 > elenco     (legge g/g_X_Z.json, stampa la tabella degli scatti e, punto per punto, lo scatto)
# qui:       sposta_ricalco.py applica elenco cartella_dei_ricalchi
import glob, json, os, sys
def punti(o, f, livello=0):   # applica f a ogni punto [x, y] nell'ordine del file; la coppia pieno-vuoto delle righe S non e' un punto
    for i, e in enumerate(o):
        if not isinstance(e, list) or (livello == 1 and o[0] == 'S' and i == 3): continue
        if len(e) == 2 and all(isinstance(v, (int, float)) for v in e): o[i] = f(e)
        else: punti(e, f, livello + 1)
def uno(t):
    import numpy as np, cv2, pannello3 as P
    cv2.setNumThreads(1); d = json.load(open('g/g_%s.json' % t)); P.mosaico(d['x0'], d['z0'], 36, 30, 1536 / 36); U = P.ULT[:1280, :1536]; pieno = (U >= 0).astype(np.uint8); _, lb = cv2.distanceTransformWithLabels(1 - pieno, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); yy, xx = np.where(pieno); dove = np.zeros(lb.max() + 1, int); dove[lb[yy, xx]] = U[yy, xx]; L = []
    def f(p): L.append(int(dove[lb[min(1279, max(0, round(p[1]))), min(1535, max(0, round(p[0])))]])); return p
    punti(d['o'], f); o = []
    for v in L:
        if o and o[-1][0] == v: o[-1][1] += 1
        else: o.append([v, 1])
    return t + ' ' + ' '.join('%d' % v if n == 1 else '%d*%d' % (v, n) for v, n in o)
if __name__ == '__main__':
    if sys.argv[1] == 'mappa':
        import contextlib, io
        from multiprocessing import Pool
        with contextlib.redirect_stdout(io.StringIO()): import pannello3 as P
        import pickle, numpy as np
        N = pickle.load(open('sfm/%s.pkl' % sys.argv[2], 'rb')); G = N['R'] @ P.E['R'].transpose(0, 2, 1); T = sorted(os.path.basename(q)[2:-5] for q in glob.glob('g/g_*.json'))
        with Pool(6) as p: R = p.map(uno, T, chunksize=2)
        usati = sorted({int(v.split('*')[0]) for r in R for v in r.split()[1:]}); print('scatti')
        for i in usati: a, b = P.E['Q'][i], N['Q'][i]; print(i, '%.2f %.2f %.2f %.2f %.4f' % (a[0], a[2], b[0] - a[0], b[2] - a[2], np.arctan2(G[i][2, 0], G[i][0, 0])))
        print('riquadri'); print('\n'.join(r for r in R if ' altezza ' not in r))
    else:
        import math
        A, B = open(sys.argv[2]).read().split('riquadri\n'); S = {int(q[0]): list(map(float, q[1:])) for q in (r.split() for r in A.splitlines()) if len(q) == 6 and q[0].isdigit()}; k = 1536 / 36; M = []
        for r in B.splitlines():
            t, *v = r.split(); f = '%s/g_%s.json' % (sys.argv[3], t)
            if not os.path.exists(f): continue
            L = [int(a) for q in v for a, n in [(q.split('*') + [1])[:2]] for _ in range(int(n))]; d = json.load(open(f)); it = iter(L)
            def g(p):
                x, z, dx, dz, a = S[next(it)]; X, Z = d['x0'] + p[0] / k - x, d['z0'] + p[1] / k - z; c, s = math.cos(a), math.sin(a); X, Z = x + dx + c * X - s * Z, z + dz + s * X + c * Z; q = [round((X - d['x0']) * k), round((Z - d['z0']) * k)]
                for a_, m in ((0, 1536), (1, 1280)):   # chi stava sul bordo del riquadro ci resta, scorrendo lungo il bordo
                    if p[a_] in (0, m): q[a_] = p[a_]
                    elif 0 < p[a_] < m: q[a_] = min(m, max(0, q[a_]))
                M.append(math.hypot(q[0] - p[0], q[1] - p[1]) / k); return q
            punti(d['o'], g); assert next(it, None) is None, t; json.dump(d, open(f, 'w'), ensure_ascii=False, separators=(',', ':'))
        M.sort(); print('punti', len(M), 'spostati m 50/75/90/100%', *(round(M[min(len(M) - 1, int(len(M) * q))], 2) for q in (.5, .75, .9, 1)))
