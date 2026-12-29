# gli agganci in disaccordo o mancati si rifanno partendo dalla direzione stabilita dagli altri; nel conto valgono solo i punti lontani dall'orizzonte (quelli vanno bene con qualunque direzione)
from sfm2d import *
G_ = pickle.load(open('sfm/grafo.pkl', 'rb')); IG = {k: i for i, k in enumerate(G_['K'])}; OR = .07
def raffina(A, B, x, stretto):
    pr = np.array([1 / np.radians(3) ** 2 if stretto else 0, 0, 1 / .06 ** 2, 1 / .02 ** 2, 1 / .02 ** 2]) * 1e-5; x0 = x.copy(); x0[1:3] = 0
    for sg in (.014, .012, .01, .008, .006, .005, .004, .003, .0025, .002, .002, .002):
        for _ in range(2): e = errore(A, B, *x); w = 1 / (1 + (e / sg) ** 2) ** 2; J = np.stack([(errore(A, B, *(x + d)) - e) / 1e-5 for d in np.eye(5) * 1e-5], 1); H = (J * w[:, None]).T @ J + np.diag(pr + 1e-6); x = x - np.linalg.solve(H, (J * w[:, None]).T @ e + pr * (x - x0))
    return x
def rifai(t):
    a, b, vecchio = t; i, j = IG[a], IG[b]; ps = G_['yaw'][j] - G_['yaw'][i]; wt = G_['tau'][j] - G_['tau'][i]; va, da_, na = punti(a); vb, db, nb = punti(b); IA, IB = [], []
    for u, w, o1, o2 in ((da_[:na], db[:nb], 0, 0), (da_[na:], db[nb:], na, nb)):
        if len(u) < 5 or len(w) < 5: continue
        S = u @ w.T; k = S.argmax(1); r = np.arange(len(S)); s1 = S[r, k]; q = S.argmax(0); S[r, k] = -1; s2 = S.max(1); ok = (q[k] == r) & (2 - 2 * s1 < .72 * (2 - 2 * s2)); IA.append(r[ok] + o1); IB.append(k[ok] + o2)
    if not IA: return None
    ia, ib = np.concatenate(IA), np.concatenate(IB)
    if len(ia) < 16: return None
    A, B = va[ia], vb[ib]; f = np.abs(A[:, 1]) > OR
    if f.sum() < 14: return None
    B1 = pieno(B, (0, 0, 0, *wt)); n, p, th = griglia(A[f], B1[f], ps + np.radians(np.arange(-3, 3.1, .5)), np.radians(np.arange(0, 180, 2.)), .014); x = raffina(A, B, np.array([p, th, 0., *wt]), True); m = np.abs(errore(A, B, *x)) < .004; nf = int((m & f).sum())
    n0 = 0
    if vecchio is not None: n0 = int(((np.abs(errore(A, B, vecchio[2], np.arctan2(vecchio[3][2], vecchio[3][0]), np.arcsin(np.clip(vecchio[3][1], -1, 1)), *vecchio[10])) < .004) & f).sum())
    q = np.random.default_rng(3).permutation(len(B)); caso = griglia(A[f], B1[q][f], ps + np.radians(np.arange(-3, 3.1, 1.)), np.radians(np.arange(0, 180, 4.)), .0055)[0]
    if nf < 1.6 * caso + 6: return ('no', a, b, nf, n0, caso)
    bb = pieno(B, x); T = np.array([np.cos(x[1]) * np.cos(x[2]), np.sin(x[2]), np.sin(x[1]) * np.cos(x[2])]); N = np.cross(A, bb); n2 = (N * N).sum(1); par = m & (n2 > .02 ** 2)
    s1 = (np.cross(T, bb) * N).sum(1) / np.maximum(n2, 1e-9); s2 = (np.cross(T, A) * N).sum(1) / np.maximum(n2, 1e-9); piu = int((par & (s1 > 0) & (s2 > 0)).sum()); meno = int((par & (s1 < 0) & (s2 < 0)).sum())
    if meno > piu: T = -T; s1, s2 = -s1, -s2
    v = m & (~par | (s1 > 0) & (s2 > 0)); return 'si', (a, b, x[0], T, int(m.sum()), len(A), int(par.sum()), max(piu, meno), ia[v].astype(np.int32), ib[v].astype(np.int32), x[3:]), nf, n0
if __name__ == '__main__':
    C = pickle.load(open('sfm/coppie_e.pkl', 'rb')); fatte = {(c[0], c[1]): (c, o) for c, o in zip(C, G_['okp'] & G_['buona'])}; K = G_['K']; P = G_['p']; T = []
    for i, k in enumerate(K):
        d = np.hypot(*(P - P[i]).T)
        for j in range(i + 1, len(K)):
            q = K[j]; dn = q[1] - k[1] if q[0] == k[0] else 99
            if (k, q) in fatte: (not fatte[k, q][1]) and T.append((k, q, fatte[k, q][0]))
            elif dn <= 3 and .7 < d[j] < 45 or dn > 3 and .3 < d[j] < 15: T.append((k, q, None))
    print('da rifare', len(T), flush=True)
    with Pool(6) as p: R = [(t, r) for t, r in zip(T, p.imap(rifai, T, chunksize=24))]
    nuove = {(t[0], t[1]): r[1] for t, r in R if r and r[0] == 'si' and r[2] >= .9 * r[3]}; print('riprese', sum(1 for t, r in R if (t[0], t[1]) in nuove and t[2]), 'su', sum(1 for t in T if t[2]), 'nuove', sum(1 for t in T if (t[0], t[1]) in nuove and not t[2]))
    out = [nuove.pop((c[0], c[1]), None) or (c if o else None) for c, o in zip(C, G_['okp'])]; out = [c for c in out if c] + list(nuove.values()); print('coppie', len(out), 'solide', sum(c[4] >= 35 and c[6] >= 15 for c in out)); pickle.dump(out, open('sfm/coppie_f.pkl', 'wb'))
