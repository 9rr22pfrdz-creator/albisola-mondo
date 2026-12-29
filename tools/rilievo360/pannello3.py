# viste dall'alto con le posizioni nuove (sfm3): per ogni punto si confrontano gli scatti che lo vedono e si tiene quello che somiglia di piu' agli altri (auto e persone spariscono)
import sys, time, pickle
import viste
from viste import *
ESITO = os.environ.get('ESITO', 'esito12'); E = pickle.load(open('sfm/%s.pkl' % ESITO, 'rb')); IK = {k: i for i, k in enumerate(E['K'])}; BASE = json.load(open('sfm/corr_base.json')); RAG = 11.; TI = json.load(open('tinta.json'))
BU = np.bincount(E['cam'], E['vivo'], len(E['K'])) >= 25; XV = E['X'][np.unique(E['tr'][E['vivo'] & E['terra']])]; F0 = {}
def fondo(i):   # piano della strada attorno allo scatto: altezza e pendenze dai punti ritrovati a terra
    if i not in F0:
        q = E['Q'][i]; d = XV - q; r = np.hypot(d[:, 0], d[:, 2]); m = (r < 13) & (r > 1) & (np.abs(d[:, 1] + HV.get(E['K'][i][0], 2.)) < .25 + r * .06); D = d[m]; x = np.array([-HV.get(E['K'][i][0], 2.), 0, 0]); A = np.stack([np.ones(len(D)), D[:, 0], D[:, 2]], 1); pr = np.diag([1 / .05 ** 2, 1 / .04 ** 2, 1 / .04 ** 2])
        for _ in range(8): e = D[:, 1] - A @ x; w = 1 / .05 ** 2 / (1 + (e / .06) ** 2) ** 2; x = x + np.linalg.solve((A * w[:, None]).T @ A + pr, (A * w[:, None]).T @ e + pr @ (np.array([-HV.get(E['K'][i][0], 2.), 0, 0]) - x))
        F0[i] = (x, int(m.sum()))
    return F0[i][0]
def altezze():   # altezza della camera per ogni video: dove si addensano i punti sotto di lei
    H = {}
    for v in sorted(set(k[0] for k in E['K'])):
        L = []
        for i, k in enumerate(E['K']):
            if k[0] == v and BU[i]: d = XV - E['Q'][i]; r = np.hypot(d[:, 0], d[:, 2]); m = (r < 9) & (d[:, 1] < -1.2) & (d[:, 1] > -3) & (r > 2); L.append(-d[m, 1])
        L = np.concatenate(L) if L else np.array([]); h, b = np.histogram(L, 90, (1.2, 3)); h = np.convolve(h, [1, 2, 3, 2, 1], 'same'); H[v] = float(b[h.argmax()] + .01) if len(L) > 60 else 2.; print(v, 'altezza', round(H[v], 2), 'punti', len(L), np.histogram(L, 18, (1.2, 3))[0].tolist())
    return H
HV = {}; HV = altezze() if __name__ == '__main__' or True else {}
def colori(i, X, Y, Z):   # colori delle direzioni (X,Y,Z) nel mondo viste dallo scatto i, con la rotazione ritrovata
    k = E['K'][i]; viste.CORR = BASE; V = np.stack([X, Y, Z], -1) @ E['R'][i]; return colora(*k, V)
AF = pickle.load(open('sfm/affida_%s.pkl' % ESITO, 'rb'))
def mosaico(x0, z0, w, h, ppm, quanti=9):
    x, z = np.meshgrid(np.arange(x0, x0 + w, 1 / ppm), np.arange(z0, z0 + h, 1 / ppm)); L = [i for i in range(len(E['K'])) if (BU[i] or AF.get(E['K'][i], 12) >= 12) and x0 - RAG < E['Q'][i, 0] < x0 + w + RAG and z0 - RAG < E['Q'][i, 2] < z0 + h + RAG]
    if not L: return None, None, 0, 0
    global ULT; st, co, du, ch = [], [], [], []
    for i in L:
        q = E['Q'][i]; X, Z = x - q[0], z - q[2]; p = fondo(i); c = POSE[E['K'][i]][3] + BASE.get('%s_%d' % E['K'][i], (0, 0, 0))[2]; F = E['R'][i] @ np.array([np.sin(c), 0, -np.cos(c)]); c = np.arctan2(F[0], -F[2]); f = X * np.sin(c) - Z * np.cos(c); s = X * np.cos(c) + Z * np.sin(c); r = np.hypot(X, Z)
        ok = (r < RAG) & ~((s > -.7) & (s < 3.9) & (f > -4.6) & (f < 4.4))
        if ok.mean() < .004: continue
        o = np.zeros(x.shape + (3,), np.uint8); jj, ii = np.where(ok); a, b, d, e = jj.min(), jj.max() + 1, ii.min(), ii.max() + 1; m = ok[a:b, d:e]; X, Z = X[a:b, d:e], Z[a:b, d:e]; C = colori(i, X, p[0] + p[1] * X + p[2] * Z, Z); t = TI['%s_%d' % E['K'][i]]; du.append(AF.get(E['K'][i], 12) >= 12); ch.append(i); o[a:b, d:e][m] = np.clip(C[m] * np.array(t[:3]), 0, 255); st.append(o); co.append(np.where(ok, r + np.abs(f) * .3 + (t[3] - 1.05) * 8 + AF.get(E['K'][i], 12), 1e9).astype(np.float32))
    if not st: return None, None, 0, 0
    co = np.stack(co); st = np.stack(st); n = min(quanti, len(st)); od = np.argsort(co, 0)[:n]; dub = np.array(du)[od]; co = np.take_along_axis(co, od, 0); st = np.take_along_axis(st, od[..., None], 0); val = co < 1e8
    # scelta a zone: su un'immagine quattro volte piu' piccola si misura quanto ogni scatto e' diverso dagli altri; vince il piu' vicino, salvo dove e' un ostacolo
    f_ = 4; hh, ww = st.shape[1] // f_, st.shape[2] // f_; pic = np.stack([cv2.resize(q, (ww, hh), interpolation=cv2.INTER_AREA) for q in st]).astype(np.float32); vp = np.stack([cv2.resize(v.astype(np.float32), (ww, hh), interpolation=cv2.INTER_AREA) > .98 for v in val]); cp = np.stack([cv2.resize(np.minimum(q, 60), (ww, hh), interpolation=cv2.INTER_AREA) for q in co])
    pic = np.stack([cv2.GaussianBlur(q, (0, 0), 1.6) for q in pic]); D = np.abs(pic[:, None] - pic[None]).sum(-1); D = np.where(vp[None] & vp[:, None], D, np.nan); D[np.arange(n), np.arange(n)] = np.nan
    import warnings; warnings.simplefilter('ignore'); T = np.sort(np.where(np.isnan(D), 1e4, D), 1); nv = vp.sum(0) - 1; q_ = np.clip(np.ceil(nv * .5).astype(int) - 1, 0, n - 1); dis = np.take_along_axis(T, q_[None, None].repeat(n, 0), 1)[:, 0]; dis = np.where(nv > 0, np.minimum(dis, 200), 0)
    ost = np.clip((dis - 45) / 45, 0, 1); ost = np.stack([cv2.dilate(q.astype(np.float32), np.ones((7, 7))) for q in ost]); U = ost * 14 + np.minimum(cp, 25) + ~vp * 1e3; lab = U.argmin(0); K5 = cv2.getStructuringElement(2, (13, 13)).astype(np.float32); K5 /= K5.sum()
    for _ in range(14): lab = (U + 9 * np.stack([1 - cv2.filter2D((lab == i).astype(np.float32), -1, K5) for i in range(n)])).argmin(0)
    pesi = np.stack([cv2.GaussianBlur(cv2.resize((lab == i).astype(np.float32), (x.shape[1], x.shape[0]), interpolation=cv2.INTER_LINEAR), (0, 0), 2.5) for i in range(n)]) * val; cnt = val.sum(0); tot = pesi.sum(0); out = np.zeros(x.shape + (3,), np.float32)
    for i in range(n): out += st[i] * (pesi[i] / np.maximum(tot, 1e-6))[..., None]
    out = out.clip(0, 255).astype(np.uint8); prv = val.argmax(0); buco = tot < 1e-3; out[buco] = np.take_along_axis(st, prv[None, ..., None], 0)[0][buco]; sc = cv2.resize(lab.astype(np.uint8), (x.shape[1], x.shape[0]), interpolation=cv2.INTER_NEAREST); ULT = np.where(cnt > 0, np.array(ch)[np.take_along_axis(od, sc[None].astype(int), 0)[0]], -1)   # da quale scatto viene ogni punto
    zd = (np.take_along_axis(dub & val, sc[None].astype(int), 0)[0]).astype(np.uint8); zd = cv2.morphologyEx(zd, cv2.MORPH_OPEN, np.ones((25, 25), np.uint8)); cv2.drawContours(out, cv2.findContours(zd, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0], -1, (0, 140, 255), 3)   # arancione: scatti dalla posizione dubbia
    out[cnt == 0] = 235; primo = st[0].copy(); primo[~val[0]] = 235
    return out, primo, float((cnt > 0).mean()), float(np.median(cnt[cnt > 0]))
if __name__ == '__main__':
    from pannello import griglia
    os.makedirs('pan3', exist_ok=True)
    for t in sys.argv[1:]:
        x0, z0 = map(int, t.split('_')); a = time.time(); o, p, c, n = mosaico(x0, z0, 24, 20, 64)
        if o is None: print(t, 'vuoto'); continue
        cv2.imwrite('pan3/%s_0.jpg' % t, griglia(o.copy(), x0, z0, 24, 20, 64), [1, 88]); cv2.imwrite('pan3/%s_1.jpg' % t, griglia(p.copy(), x0, z0, 24, 20, 64), [1, 88]); print(t, 'coperto', round(c, 2), 'scatti per punto', n, round(time.time() - a, 1), 's', flush=True)
