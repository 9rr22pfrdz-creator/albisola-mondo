# quanto combacia il suolo fra scatti vicini: pezze viste dall'alto orientate al mondo, punti riconoscibili, rotazione+spostamento. suolo1.py esito uscita
import sys
NOME = sys.argv[1]; USC = sys.argv[2]
import pannello3 as P3
from pannello3 import *
from multiprocessing import Pool
E = P3.E = pickle.load(open('sfm/%s.pkl' % NOME, 'rb')); K = E['K']; N = len(K); Q = E['Q'][:, [0, 2]]
P3.BU = np.bincount(E['cam'], E['vivo'], N) >= 25; P3.XV = E['X'][np.unique(E['tr'][E['vivo'] & E['terra']])]
R_ = 13.; PPM = 32; n_ = int(2 * R_ * PPM)
def rotta(i):
    c = POSE[K[i]][3] + BASE.get('%s_%d' % K[i], (0, 0, 0))[2]; F = E['R'][i] @ np.array([np.sin(c), 0, -np.cos(c)]); return np.arctan2(F[0], -F[2])
def pezza(i):
    v = np.arange(-R_, R_, 1 / PPM)[:n_]; X, Z = np.meshgrid(v, v); p = fondo(i); c = rotta(i); f = X * np.sin(c) - Z * np.cos(c); s = X * np.cos(c) + Z * np.sin(c); r = np.hypot(X, Z)
    ok = (r < R_ - .3) & ~((s > -.8) & (s < 4.0) & (f > -4.7) & (f < 4.5)); C = colori(i, X, p[0] + p[1] * X + p[2] * Z, Z); g = cv2.cvtColor(C, cv2.COLOR_BGR2GRAY); return g, ok
def punti(i):
    cv2.setNumThreads(1); f = 'suolo1/%s_%s_%d.npz' % ((NOME,) + K[i])
    if os.path.exists(f): return
    g, ok = pezza(i); g2 = cv2.createCLAHE(3, (8, 8)).apply(g); m = cv2.erode(ok.astype(np.uint8) * 255, np.ones((7, 7))); p, d = cv2.SIFT_create(3500, 3, .015).detectAndCompute(g2, m)
    k = [q for q in range(len(p)) if p[q].size > 2.2]; xy = np.array([p[q].pt for q in k], np.float32).reshape(-1, 2) / PPM - R_; an = np.array([p[q].angle for q in k], np.float32); d = np.sqrt(d[k] / np.maximum(d[k].sum(1, keepdims=True), 1e-6)).astype(np.float32) if k else np.zeros((0, 128), np.float32)
    np.savez(f, p=xy, d=d, a=an)
def leggi(i):
    if i not in M_: d = np.load('suolo1/%s_%s_%d.npz' % ((NOME,) + K[i])); M_[i] = (d['p'], d['d'], d['a'])
    return M_[i]
M_ = {}; LIM = 6.
def coppia(t):
    cv2.setNumThreads(1); i, j = t; pa, da, aa = leggi(i); pb, db, ab = leggi(j); D = Q[j] - Q[i]; pb = pb + D
    a = np.hypot(*(pa - D).T) < R_ + 2; b = np.hypot(*pb.T) < R_ + 2; pa, da, aa, pb, db, ab = pa[a], da[a], aa[a], pb[b], db[b], ab[b]
    if len(pa) < 15 or len(pb) < 15: return None
    S = da @ db.T; ds = np.hypot(pa[:, None, 0] - pb[None, :, 0], pa[:, None, 1] - pb[None, :, 1]); dan = np.abs((aa[:, None] - ab[None] + 180) % 360 - 180); S = np.where((ds < LIM) & (dan < 25), S, -1.)
    m = S.argmax(1); k = np.arange(len(pa)); v = S[k, m]; lon = np.hypot(pb[None, :, 0] - pb[m][:, None, 0], pb[None, :, 1] - pb[m][:, None, 1]) > .25; v2 = np.where(lon, S, -1).max(1); mu = S.argmax(0)[m] == k
    ok = mu & (v > .72) & (np.sqrt(np.maximum(2 - 2 * v, 0)) < .92 * np.sqrt(np.maximum(2 - 2 * np.maximum(v2, 0), 1e-6)))
    A, B = pa[k[ok]], pb[m[ok]]
    if len(A) < 8: return None
    c0 = D / 2; A = A - c0; B = B - c0; rng = np.random.default_rng(1); w = rng.integers(0, len(A), (3000, 2)); u = A[w[:, 1]] - A[w[:, 0]]; h = B[w[:, 1]] - B[w[:, 0]]; lu = np.hypot(*u.T); lv = np.hypot(*h.T); r = np.arctan2(u[:, 1], u[:, 0]) - np.arctan2(h[:, 1], h[:, 0]); r = (r + np.pi) % (2 * np.pi) - np.pi; g = (lu > 1) & (np.abs(lu / np.maximum(lv, .01) - 1) < .08) & (np.abs(r) < .3); w, r = w[g], r[g]
    if not len(w): return None
    c, s = np.cos(r), np.sin(r); T = A[w[:, 0]] - np.stack([c * B[w[:, 0], 0] - s * B[w[:, 0], 1], s * B[w[:, 0], 0] + c * B[w[:, 0], 1]], 1); ex = c[:, None] * B[None, :, 0] - s[:, None] * B[None, :, 1] + T[:, :1] - A[None, :, 0]; ez = s[:, None] * B[None, :, 0] + c[:, None] * B[None, :, 1] + T[:, 1:] - A[None, :, 1]; I = np.hypot(ex, ez) < .16; q = I.sum(1).argmax(); I = I[q]
    if I.sum() < 7: return None
    a0, b0 = A[I], B[I]; ma, mb = a0.mean(0), b0.mean(0); H = (b0 - mb).T @ (a0 - ma); r = np.arctan2(H[0, 1] - H[1, 0], H[0, 0] + H[1, 1]); Rm = np.array([[np.cos(r), -np.sin(r)], [np.sin(r), np.cos(r)]]); sp = ma - mb; e = np.hypot(*(a0 - ma - (b0 - mb) @ Rm.T).T)
    return i, j, (ma + c0).tolist(), (mb + c0).tolist(), float(r), int(I.sum()), len(A), np.ptp(a0, 0).tolist(), float(np.sqrt((e ** 2).mean())), sp.tolist()   # il punto ma (rispetto a i) e' lo stesso di mb (rispetto a i) secondo j
if __name__ == '__main__':
    os.makedirs('suolo1', exist_ok=True); a = time.time(); d = np.hypot(Q[:, None, 0] - Q[None, :, 0], Q[:, None, 1] - Q[None, :, 1]); T = [(i, j) for i in range(N) for j in range(i + 1, N) if d[i, j] < 20]; print('coppie da provare', len(T), flush=True)
    with Pool(7) as p: p.map(punti, range(N), chunksize=4); print('punti', round(time.time() - a), 's', flush=True)
    with Pool(7) as p: L = [x for x in p.map(coppia, T, chunksize=24) if x]
    pickle.dump(L, open('sfm/%s.pkl' % USC, 'wb')); print('trovate', len(L), round(time.time() - a), 's')
    for lo, hi in ((7, 10), (10, 15), (15, 25), (25, 50), (50, 9999)):
        G = [x for x in L if lo <= x[5] < hi]
        if G: s = np.array([np.hypot(*x[9]) for x in G]); f = np.array([x[5] / x[6] for x in G]); print('concordi %d-%d: coppie %d, scarto m 25/50/75/90%%' % (lo, hi, len(G)), np.percentile(s, [25, 50, 75, 90]).round(2), 'gradi 50/90%', np.percentile(np.degrees([abs(x[4]) for x in G]), [50, 90]).round(1), 'quota', round(float(np.median(f)), 2))
