# passo 2: per ogni coppia di scatti vicini, giro relativo e direzione dello spostamento (due incognite: la gravita' e' nota), con quanti punti la sostengono
from viste import *
from multiprocessing import Pool
import pickle
from functools import lru_cache
BASE = json.load(open('sfm/corr_base.json')); E1 = pickle.load(open('sfm/esito4.pkl', 'rb')); I1 = {k: i for i, k in enumerate(E1['K'])}; PB = {k: E1['Q'][i][[0, 2]] for k, i in I1.items()}
@lru_cache(40)
def punti(k):   # prima i punti attorno, poi quelli a terra; direzioni gia' girate con la posizione del giro prima
    d = np.load('sfm/%s_%d.npz' % k); g = np.load('sfm/g_%s_%d.npz' % k); return np.concatenate([d['v'], g['v']]).astype(np.float64) @ E1['R'][I1[k]].T, np.concatenate([d['d'], g['d']]).astype(np.float32) / 512, len(d['v'])
def gira(B, p): c, s = np.cos(p), np.sin(p); return np.stack([B[:, 0] * c - B[:, 2] * s, B[:, 1], B[:, 2] * c + B[:, 0] * s], 1)
def pieno(B, x):   # giro piu' piccola inclinazione attorno ai due assi orizzontali
    b = gira(B, x[0]); w = np.array([x[3], 0., x[4]]); t = np.linalg.norm(w) + 1e-12; k = w / t; return b * np.cos(t) + np.cross(k, b) * np.sin(t) + np.outer(b @ k, k) * (1 - np.cos(t))
def errore(A, B, p, th, fi, wx=0., wz=0.):
    b = pieno(B, (p, th, fi, wx, wz)); t = np.array([np.cos(th) * np.cos(fi), np.sin(fi), np.sin(th) * np.cos(fi)]); return (np.cross(A, b) @ t) / np.maximum(.08, np.linalg.norm(np.cross(t, A), axis=1))
def griglia(A, B, PS, TH, soglia):
    best = (-1, 0, 0); c, s = np.cos(TH), np.sin(TH)
    # |t x a| con t orizzontale
    na = np.sqrt(np.maximum(.0064, 1 - (A[:, :1] * c + A[:, 2:] * s) ** 2))
    for p in PS:
        N = np.cross(A, gira(B, p)); n = (np.abs(N[:, :1] * c + N[:, 2:] * s) / na < soglia).sum(0); i = int(n.argmax())
        if n[i] > best[0]: best = (int(n[i]), p, TH[i])
    return best
def stima(A, B):
    x, m = da(A, B, 0., 0.)
    if m.mean() < .42 or m.sum() < 40:   # la verticale di uno dei due puo' sbagliare di qualche grado: si riparte anche da inclinazioni diverse
        for q in range(8):
            y, k = da(A, B, .07 * np.cos(q * np.pi / 4), .07 * np.sin(q * np.pi / 4), 1.)
            if k.sum() > m.sum(): x, m = y, k
    return x, m
def da(A, B, wx, wz, dp=.5):
    B0 = B; B = pieno(B, (0, 0, 0, wx, wz)); n, p, th = griglia(A, B, np.radians(np.arange(-16, 16.1, dp)), np.radians(np.arange(0, 180, 2. if dp < .9 else 3.)), .016 if dp < .9 else .02)
    n, p, th = griglia(A, B, p + np.radians(np.arange(-.6, .61, .15)), th + np.radians(np.arange(-3, 3.1, .5)), .012); B = B0; x = np.array([p, th, 0., wx, wz]); pr = np.array([0, 0, 1 / .06 ** 2, 1 / .035 ** 2, 1 / .035 ** 2]) * 1e-5
    for sg in (.014, .014, .012, .01, .008, .006, .005, .004, .003, .0025, .002, .002, .002):
        for _ in range(2):
            e = errore(A, B, *x); w = 1 / (1 + (e / sg) ** 2) ** 2; J = np.stack([(errore(A, B, *(x + d)) - e) / 1e-5 for d in np.eye(5) * 1e-5], 1); H = (J * w[:, None]).T @ J + np.diag(pr + 1e-6); x = x - np.linalg.solve(H, (J * w[:, None]).T @ e + pr * x)
    return x, np.abs(errore(A, B, *x)) < .004
def coppia(t):
    a, b = t; va, da_, na = punti(a); vb, db, nb = punti(b); IA, IB = [], []
    for u, w, o1, o2 in ((da_[:na], db[:nb], 0, 0), (da_[na:], db[nb:], na, nb)):
        if len(u) < 5 or len(w) < 5: continue
        S = u @ w.T; i = S.argmax(1); r = np.arange(len(S)); s1 = S[r, i]; j = S.argmax(0); S[r, i] = -1; s2 = S.max(1); ok = (j[i] == r) & (2 - 2 * s1 < .72 * (2 - 2 * s2)); IA.append(r[ok] + o1); IB.append(i[ok] + o2)
    ia, ib = np.concatenate(IA), np.concatenate(IB)
    if len(ia) < 16: return None
    A, B = va[ia], vb[ib]; x, m = stima(A, B); n = int(m.sum())
    if n < 16: return None
    bb = pieno(B, x); T = np.array([np.cos(x[1]) * np.cos(x[2]), np.sin(x[2]), np.sin(x[1]) * np.cos(x[2])]); N = np.cross(A, bb); n2 = (N * N).sum(1); par = m & (n2 > .02 ** 2)
    s1 = (np.cross(T, bb) * N).sum(1) / np.maximum(n2, 1e-9); s2 = (np.cross(T, A) * N).sum(1) / np.maximum(n2, 1e-9); piu = int((par & (s1 > 0) & (s2 > 0)).sum()); meno = int((par & (s1 < 0) & (s2 < 0)).sum()); np_ = int(par.sum())
    if meno > piu: T = -T; s1, s2 = -s1, -s2
    if n < 90:   # quanti punti sosterrebbero un accordo per caso?
        q = np.random.default_rng(3).permutation(len(B)); c = griglia(A, B[q], np.radians(np.arange(-16, 16.1, 1)), np.radians(np.arange(0, 180, 4.)), .0055)[0]
        if n < 1.7 * c + 6: return None
    v = m & (~par | (s1 > 0) & (s2 > 0)); return a, b, x[0], T, n, len(A), np_, max(piu, meno), ia[v].astype(np.int32), ib[v].astype(np.int32), x[3:]
if __name__ == '__main__':
    K = sorted(POSE); P = np.array([PB[k] for k in K]); T = []
    for i, k in enumerate(K):
        d = np.hypot(*(P - P[i]).T)
        for j in range(i + 1, len(K)):
            q = K[j]; dn = q[1] - k[1] if q[0] == k[0] else 99
            if dn <= 3 and .7 < d[j] < 60 or dn > 3 and .3 < d[j] < 19: T.append((k, q))
    print('coppie da provare', len(T), flush=True)
    with Pool(6) as p: R = [x for x in p.imap(coppia, T, chunksize=24) if x]
    pickle.dump(R, open('sfm/coppie_c.pkl', 'wb')); L = set()
    for r in R: L |= {r[0], r[1]}
    f = [r for r in R if r[0][0] == r[1][0] and r[1][1] - r[0][1] <= 3]; print('riuscite', len(R), 'di fila', len(f), 'fra passaggi', len(R) - len(f), 'punti in accordo', np.percentile([r[4] for r in R], [5, 25, 50, 75, 95]), 'scatti toccati', len(L), 'su', len(K))
