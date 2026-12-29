# corregge posizione e direzione degli scatti perche' il suolo combaci. suolo2.py esito agganci uscita  (agganci: quelli di suolo1.py)
# ogni scatto ha tre incognite (est, sud, giro); gli agganci sbagliati si spengono da soli stringendo piano la tolleranza
import sys, pickle, numpy as np
def rot(r): c, s = np.cos(r), np.sin(r); return np.array([[c, -s], [s, c]])
def risolvi(Q, L, pen, fila, giri=45, fine=.3, rum=.08):
    from scipy.sparse import coo_matrix
    from scipy.sparse.linalg import splu
    N = len(Q); x = np.zeros((N, 3)); i, j = np.array([[l[0], l[1]] for l in L]).T; ma = np.array([l[2] for l in L]); mb = np.array([l[3] for l in L]) - (Q[j] - Q[i]); r = np.array([l[4] for l in L]); n = np.array([l[5] for l in L], float); br = 2.5   # br: metri per radiante, per pesare insieme giro e posto
    forza = np.clip(n / 25, .2, 3); sp = np.where(pen < 1, .8, np.where(pen < 6, 2., 5.)); sg = np.radians(np.where(pen < 1, 2., np.where(pen < 6, 5., 12.))); fi, fj = np.array(fila).T if len(fila) else (np.zeros(0, int),) * 2; k = np.arange(len(L)); w = np.ones(len(L))
    for g in range(giri):
        tol = max(fine, 3. * .92 ** g)   # sotto i 30 cm no: gli agganci buoni si spegnerebbero a catena
        th = x[:, 2]; ci, si, cj, sj = np.cos(th[i]), np.sin(th[i]), np.cos(th[j]), np.sin(th[j]); Pi = np.stack([ci * ma[:, 0] - si * ma[:, 1], si * ma[:, 0] + ci * ma[:, 1]], 1); Pj = np.stack([cj * mb[:, 0] - sj * mb[:, 1], sj * mb[:, 0] + cj * mb[:, 1]], 1)
        e = Q[i] + x[i, :2] + Pi - Q[j] - x[j, :2] - Pj; a = (th[i] + r - th[j] + np.pi) % (2 * np.pi) - np.pi; q = (e ** 2).sum(1) + (br * a) ** 2; w = (1 / (1 + q / tol ** 2)) ** 2 * forza / rum ** 2
        R, C, V, B = [], [], [], []; m = 0
        def righe(col, val, b, p):
            nonlocal m; s = np.sqrt(p); u = np.arange(m, m + len(b)); m += len(b)
            for c, v in zip(col, val): R.append(u); C.append(c); V.append(np.broadcast_to(v, len(b)) * s)
            B.append(-b * s)
        righe([3 * i, 3 * j, 3 * i + 2, 3 * j + 2], [1., -1., -Pi[:, 1], Pj[:, 1]], e[:, 0], w); righe([3 * i + 1, 3 * j + 1, 3 * i + 2, 3 * j + 2], [1., -1., Pi[:, 0], -Pj[:, 0]], e[:, 1], w); righe([3 * i + 2, 3 * j + 2], [br, -br], br * a, w)
        t = np.arange(N); righe([3 * t], [1.], x[:, 0], 1 / sp ** 2); righe([3 * t + 1], [1.], x[:, 1], 1 / sp ** 2); righe([3 * t + 2], [1.], x[:, 2], 1 / sg ** 2)
        for c, s in ((0, .5), (1, .5), (2, np.radians(2.5))):   # scatti di fila: la correzione cambia piano, salvo prove contrarie
            d = x[fi, c] - x[fj, c]; righe([3 * fi + c, 3 * fj + c], [1., -1.], d, 1 / s ** 2 / (1 + (d / (3 * s)) ** 2) ** 2)
        A = coo_matrix((np.concatenate(V), (np.concatenate(R), np.concatenate(C))), (m, 3 * N)).tocsc(); d = splu((A.T @ A).tocsc()).solve(A.T @ np.concatenate(B)).reshape(N, 3); x = x + d
        if tol <= fine and np.abs(d).max() < 1e-4: break
    return x, np.sqrt(q)
def fila(K): return [(a, a + 1) for a in range(len(K) - 1) if K[a][0] == K[a + 1][0] and K[a + 1][1] - K[a][1] <= 2]
def conferme(N, L, ok):   # quanti agganci tenuti ha ogni scatto
    gr = np.zeros(N, int)
    for l, b in zip(L, ok):
        if b: gr[l[0]] += 1; gr[l[1]] += 1
    return gr
def finta():   # prova su dati finti: strada percorsa quattro volte, scatti spostati, un aggancio su quattro sbagliato
    g = np.random.default_rng(3); V = np.array([[s * 10. + g.normal(0, 1), l * 3.] for l in range(4) for s in range(60)]); N = len(V); K = [(int(a // 60), int(a % 60)) for a in range(N)]; giro = g.normal(0, np.radians(2.5), N); sb = g.normal(0, .9, (N, 2)); Q = V + sb; L = []
    for a in range(N):
        for b in range(a + 1, N):
            if np.hypot(*(V[a] - V[b])) > 14 or g.random() > .6: continue
            p = (V[a] + V[b]) / 2 + g.normal(0, 1, 2); A = rot(-giro[a]) @ (p - V[a]) + g.normal(0, .04, 2); B = rot(-giro[b]) @ (p - V[b]) + g.normal(0, .04, 2); r = giro[b] - giro[a] + g.normal(0, .005)
            if g.random() < .25: B = B + g.normal(0, 2, 2); r += g.normal(0, .1)
            L.append((a, b, A.tolist(), (B + Q[b] - Q[a]).tolist(), r, int(g.integers(8, 60))))
    x, q = risolvi(Q, L, np.zeros(N), fila(K)); gr = conferme(N, L, q < .35); P = Q + x[:, :2]; ass = P - V; vic = [np.hypot(*(ass[a] - ass[b])) for a in range(N) for b in range(a + 1, N) if np.hypot(*(V[a] - V[b])) < 14 and min(gr[a], gr[b]) >= 3]; pr = [np.hypot(*(sb[a] - sb[b])) for a in range(N) for b in range(a + 1, N) if np.hypot(*(V[a] - V[b])) < 14]
    print('conferme per scatto', np.bincount(gr)); print('finta: scarto fra vicini 50/90% prima', np.percentile(pr, [50, 90]).round(3), 'dopo', np.percentile(vic, [50, 90]).round(3), 'giro dopo, gradi', round(float(np.degrees(np.std(x[:, 2] - giro))), 2)); assert np.percentile(vic, 90) < .15
if __name__ == '__main__':
    if sys.argv[1] == 'finta': finta(); sys.exit()
    E = pickle.load(open('sfm/%s.pkl' % sys.argv[1], 'rb')); L = pickle.load(open('sfm/%s.pkl' % sys.argv[2], 'rb')); AF = pickle.load(open('sfm/affida.pkl', 'rb')); K = E['K']; Q = E['Q'][:, [0, 2]]; pen = np.array([AF.get(k, 12) for k in K]); f = fila(K)
    # prova onesta: si nasconde un aggancio su sei, si risolve con gli altri e si guarda quanto tornano quelli nascosti
    g = np.random.default_rng(5); h = g.random(len(L)) < 1 / 6; h &= np.array([l[5] >= 15 for l in L]); x, _ = risolvi(Q, [l for l, b in zip(L, h) if not b], pen, f); S = [[], []]
    for l in (l for l, b in zip(L, h) if b):
        i, j = l[:2]; A, B = np.array(l[2]), np.array(l[3]) - (Q[j] - Q[i]); S[0].append(np.hypot(*(Q[i] + A - Q[j] - B))); S[1].append(np.hypot(*(Q[i] + x[i, :2] + rot(x[i, 2]) @ A - Q[j] - x[j, :2] - rot(x[j, 2]) @ B)))
    print('agganci', len(L), 'nascosti', int(h.sum()), 'scarto m 50/75/90% prima', np.percentile(S[0], [50, 75, 90]).round(2), 'dopo', np.percentile(S[1], [50, 75, 90]).round(2))
    x, q = risolvi(Q, L, pen, f); ok = q < .35; gr = conferme(len(K), L, ok)
    m = np.hypot(*x[:, :2].T); print('agganci tenuti', int(ok.sum()), 'spostamento m 50/90/100%', np.percentile(m, [50, 90, 100]).round(2), 'giro gradi 50/90/100%', np.percentile(np.degrees(np.abs(x[:, 2])), [50, 90, 100]).round(1), 'scatti senza conferme', int((gr == 0).sum()), 'con una sola', int((gr == 1).sum()))
    E['Q'] = E['Q'].copy(); E['Q'][:, [0, 2]] += x[:, :2]; c, s = np.cos(x[:, 2]), np.sin(x[:, 2]); G = np.zeros((len(K), 3, 3)); G[:, 0, 0] = c; G[:, 0, 2] = -s; G[:, 1, 1] = 1; G[:, 2, 0] = s; G[:, 2, 2] = c; E['R'] = G @ E['R']; pickle.dump(E, open('sfm/%s.pkl' % sys.argv[3], 'wb'))
    pickle.dump({k: 0. if n >= 3 else 4. if n else 12. for k, n in zip(K, gr)}, open('sfm/affida_%s.pkl' % sys.argv[3], 'wb'))
