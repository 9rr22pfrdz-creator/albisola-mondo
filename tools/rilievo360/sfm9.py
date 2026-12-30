# passo 3: posizioni di tutti gli scatti e punti nello spazio, tutto insieme (GPS + direzioni fra coppie, poi raggi contro punti con pesi robusti)
from sfm2d import *
import time
t0 = time.time(); K = sorted(POSE); ID = {k: i for i, k in enumerate(K)}; N = len(K); C = pickle.load(open('sfm/%s.pkl' % os.environ.get('COPPIE', 'coppie_e'), 'rb')); VID = np.array([k[0] for k in K]); NF = np.array([k[1] for k in K])
G = np.array([POSE[k][1:3] for k in K], float); P0 = np.array([PB[k] for k in K]); YS = np.array([quota(*p) for p in P0]) + 2.; seg = [(i, i + 1, NF[i + 1] - NF[i]) for i in range(N - 1) if VID[i] == VID[i + 1] and NF[i + 1] - NF[i] <= 8]
a = np.array([ID[c[0]] for c in C]); b = np.array([ID[c[1]] for c in C]); psi = np.array([c[2] for c in C]); T = np.array([c[3] for c in C]); n = np.array([c[4] for c in C], float); par = np.array([c[6] for c in C])
# --- giro di ogni scatto
yaw = np.zeros(N); w = np.ones(len(C))
for it in range(90):
    cy = np.radians(.6 + 14 * .93 ** it)
    A = np.eye(N) / np.radians(8) ** 2; g = np.zeros(N); r = psi - (yaw[b] - yaw[a]); w = np.minimum(n, 200) / 60 / (1 + (r / cy) ** 2) ** 2 / np.radians(.3) ** 2; g -= yaw / np.radians(8) ** 2
    np.add.at(A, (a, a), w); np.add.at(A, (b, b), w); np.add.at(A, (a, b), -w); np.add.at(A, (b, a), -w); np.add.at(g, b, w * r); np.add.at(g, a, -w * r); yaw += np.linalg.solve(A, g)
okp = np.abs(psi - (yaw[b] - yaw[a])) < np.radians(1.5); so = (n >= 35) & (par >= 15); print('solide nel giro', (so & okp).sum(), 'su', so.sum(), 'coppie coerenti nel giro', okp.sum(), 'su', len(C), 'correzione del giro', np.degrees(np.percentile(yaw, [5, 50, 95])).round(1))
TI = np.array([c[10] for c in C]); tau = np.zeros((N, 2)); w = np.ones((len(C), 2))   # inclinazioni: la verticale del sensore, in media, e' giusta
for _ in range(30):
    for e in (0, 1):
        r = TI[:, e] - (tau[b, e] - tau[a, e]); w = okp * np.minimum(n, 200) / 60 / (1 + (r / np.radians(.6)) ** 2) / np.radians(.4) ** 2; A = np.eye(N) / np.radians(2.5) ** 2; g = -tau[:, e] / np.radians(2.5) ** 2
        np.add.at(A, (a, a), w); np.add.at(A, (b, b), w); np.add.at(A, (a, b), -w); np.add.at(A, (b, a), -w); np.add.at(g, b, w * r); np.add.at(g, a, -w * r); tau[:, e] += np.linalg.solve(A, g)
print('inclinazioni', np.degrees(np.percentile(np.hypot(*tau.T), [50, 90, 100])).round(1))
# --- posizioni: ogni coppia dice la direzione, il GPS la scala
c, s = np.cos(yaw[a]), np.sin(yaw[a]); D = np.stack([T[:, 0] * c - T[:, 2] * s, T[:, 2] * c + T[:, 0] * s], 1); D /= np.linalg.norm(D, axis=1, keepdims=True); nn = np.stack([-D[:, 1], D[:, 0]], 1); p = P0.copy(); use = okp & (par >= 10)
for it in range(130):
    ck = 5. * .955 ** it   # si comincia larghi: gli agganci buoni che contraddicono il GPS non vanno scartati subito
    A = np.zeros((2 * N, 2 * N)); g = np.zeros(2 * N); d = p[b] - p[a]; l = np.hypot(*d.T); r = -(d * nn).sum(1); verso = (d * D).sum(1) > -.3; sg = .015 * l + .04; w = use * (verso | (it < 60)) * np.minimum(n, 150) / 60 / sg ** 2 / (1 + (r / (3 * sg + ck)) ** 2) ** 2
    for e in (0, 1):
        for f in (0, 1): q = w * nn[:, e] * nn[:, f]; np.add.at(A, (2 * a + e, 2 * a + f), q); np.add.at(A, (2 * b + e, 2 * b + f), q); np.add.at(A, (2 * a + e, 2 * b + f), -q); np.add.at(A, (2 * b + e, 2 * a + f), -q)
        np.add.at(g, 2 * b + e, w * r * nn[:, e]); np.add.at(g, 2 * a + e, -w * r * nn[:, e]); rg = G[:, e] - p[:, e]; wg = 1 / 3. ** 2 / (1 + (rg / 12) ** 2); A[np.arange(N) * 2 + e, np.arange(N) * 2 + e] += wg; g[2 * np.arange(N) + e] += wg * rg
        for i, j, dn in seg:
            rr = (G[j, e] - G[i, e]) - (p[j, e] - p[i, e]); ww = 1 / (.5 * dn ** .5) ** 2 / (1 + (rr / 1.) ** 2); A[2 * i + e, 2 * i + e] += ww; A[2 * j + e, 2 * j + e] += ww; A[2 * i + e, 2 * j + e] -= ww; A[2 * j + e, 2 * i + e] -= ww; g[2 * j + e] += ww * rr; g[2 * i + e] -= ww * rr
    p += np.linalg.solve(A, g).reshape(-1, 2)
d = p[b] - p[a]; r = np.abs((d * nn).sum(1)); buona = use & ((d * D).sum(1) > -.3) & (r < .05 * np.hypot(*d.T) + .35); print('coppie coerenti nella posizione', buona.sum(), 'su', use.sum(), 'spostamento dal GPS', np.percentile(np.hypot(*(p - G).T), [50, 90, 100]).round(2), round(time.time() - t0), 's', flush=True)
if __name__ == '__main__' and 'prova' in __import__('sys').argv: pickle.dump(dict(K=K, yaw=yaw, tau=tau, p=p, C=[(c[0], c[1]) for c in C], okp=okp, buona=buona), open('sfm/grafo.pkl', 'wb')); m = (n >= 35) & (par >= 15); print('solide in accordo', (m & buona).sum(), 'su', m.sum()); raise SystemExit
# --- punti visti da piu' scatti
buona |= okp & ~use; off = np.zeros(N + 1, int); VV = []
for i, k in enumerate(K): v = punti(k)[0]; VV.append(v); off[i + 1] = off[i] + len(v)
VV = np.concatenate(VV); pa = np.arange(off[-1])
def cerca(x):
    while pa[x] != x: pa[x] = pa[pa[x]]; x = pa[x]
    return x
for q in np.argsort(-n):
    if not buona[q] or not use[q]: continue
    for x, y in zip((C[q][8] + off[a[q]]).tolist(), (C[q][9] + off[b[q]]).tolist()):
        x, y = cerca(x), cerca(y)
        if x != y: pa[y] = x
rad = np.arange(off[-1])
for _ in range(40): rad = pa[rad]
_, inv, cnt = np.unique(rad, return_inverse=True, return_counts=True); f = np.where(cnt[inv] >= 2)[0]; cam = np.searchsorted(off, f, 'right') - 1; tr = inv[f]; o = np.lexsort((cam, tr)); f, cam, tr = f[o], cam[o], tr[o]
dop = np.zeros(len(cnt), bool); u = (tr[1:] == tr[:-1]) & (cam[1:] == cam[:-1]); dop[tr[1:][u]] = True; m = ~dop[tr]; f, cam, tr = f[m], cam[m], tr[m]
ini = np.flatnonzero(np.r_[True, tr[1:] != tr[:-1]]); fin = np.r_[ini[1:], len(tr)]; conto = np.zeros(N, int); tieni = np.zeros(len(tr), bool); ln = fin - ini; rng = np.random.default_rng(5)
for q in np.lexsort((rng.random(len(ln)), -np.minimum(ln, 5))):
    cc = cam[ini[q]:fin[q]]
    if (conto[cc] < 600).any() and ln[q] <= 40: conto[cc] += 1; tieni[ini[q]:fin[q]] = True
f, cam = f[tieni], cam[tieni]; tr = np.unique(tr[tieni], return_inverse=True)[1]; M = VV[f]; NP = tr.max() + 1; print('punti', NP, 'osservazioni', len(f), 'per scatto', np.percentile(conto, [2, 10, 50]), round(time.time() - t0), 's', flush=True)
def Ry(p): c, s = np.cos(p), np.sin(p); z = np.zeros_like(c); return np.stack([np.stack([c, z, -s], -1), np.stack([z, z + 1, z], -1), np.stack([s, z, c], -1)], -2)
def exp(w):
    t = np.linalg.norm(w, axis=1)[:, None, None] + 1e-12; X = np.zeros((len(w), 3, 3)); X[:, 0, 1], X[:, 0, 2], X[:, 1, 0], X[:, 1, 2], X[:, 2, 0], X[:, 2, 1] = -w[:, 2], w[:, 1], w[:, 2], -w[:, 0], -w[:, 1], w[:, 0]; return np.eye(3) + np.sin(t) / t * X + (1 - np.cos(t)) / t ** 2 * X @ X
RR = exp(np.stack([tau[:, 0], np.zeros(N), tau[:, 1]], 1)) @ Ry(yaw); Q = np.stack([p[:, 0], YS, p[:, 1]], 1); X = np.zeros((NP, 3)); vivo = np.ones(len(f), bool)
def somma(ix, v, n): s = v.reshape(len(v), -1); return np.stack([np.bincount(ix, s[:, i], n) for i in range(s.shape[1])], 1).reshape((n,) + v.shape[1:])
def triangola(tutte=False):
    m = np.einsum('nij,nj->ni', RR[cam], M); E = np.eye(3) - m[:, :, None] * m[:, None]; w = np.ones(len(cam)) if tutte else vivo.astype(float); global X; cen = somma(tr, Q[cam], NP) / np.maximum(np.bincount(tr, minlength=NP), 1)[:, None]
    for _ in range(6): A = somma(tr, E * w[:, None, None], NP) + np.eye(3) * 1e-11; g = somma(tr, np.einsum('nij,nj->ni', E, Q[cam] - cen[tr]) * w[:, None], NP); X = cen + np.linalg.solve(A, g[..., None])[..., 0]; v = X[tr] - Q[cam]; rh = np.linalg.norm(v, axis=1); e = np.linalg.norm(v / rh[:, None] - m, axis=1); w = 1 / (1 + (e / .01) ** 2) / np.maximum(rh, 1) ** 2 * (1 if tutte else vivo)
    return e, rh, m
def scegli(sg):
    global vivo
    e, rh, m = triangola(); e = np.linalg.norm((X[tr] - Q[cam]) / rh[:, None] - m, axis=1); v = (e < sg) & (rh > 1.2) & (rh < 130); ch = np.bincount(tr, v, NP)
    md = somma(tr, m * v[:, None], NP); aper = 1 - np.linalg.norm(md, axis=1) / np.maximum(ch, 1); vivo = v & (ch[tr] >= 2) & (aper[tr] > 6e-5); return e
# lati dei palazzi del gioco che danno all'aperto
SP = []
from schede import BB, lati as lati_
def dentro_(p, r0): x, z = p; a = r0; b_ = np.roll(r0, -1, 0); m = (a[:, 1] > z) != (b_[:, 1] > z); return (m & (x < (b_[:, 0] - a[:, 0]) * (z - a[:, 1]) / np.where(m, b_[:, 1] - a[:, 1], 1) + a[:, 0])).sum() % 2 == 1
ALTR = [(k, BB[k], BB[k].min(0) - 1, BB[k].max(0) + 1) for k in PAL if PAL[k]['y1'] - PAL[k]['y0'] > 2.6]
for k, r0, _, _ in ALTR:
    for i, a_, c_, l, u, nn_ in lati_(PAL[k]):
        if l < 1.2 or np.hypot(*(P0 - (a_ + c_) / 2).T).min() > 45: continue
        q = (a_ + c_) / 2 + nn_ * .5
        if not any(j != k and (q > lo).all() and (q < hi).all() and dentro_(q, rr_) for j, rr_, lo, hi in ALTR): SP.append((*a_, *u, *nn_, l, PAL[k]['y1'] + 1))
SP = np.array(SP); MU = None; print('lati dei palazzi', len(SP), flush=True)
def muri(th, sgm):
    # ogni punto alto fra 1 e 14 m sopra la strada si lega al lato piu' vicino fra quelli rivolti a chi lo guarda
    global MU
    vp = np.bincount(tr, vivo, NP) >= 2; pc = np.zeros(NP, int); pc[tr] = cam; ix = np.flatnonzero(vp); g_ = YS[pc[ix]] - 2.; h = X[ix, 1] - g_; ix = ix[(h > 1.) & (h < 14)]; D = np.full(len(ix), 9.); Eb = np.zeros(len(ix), int)
    for h0 in range(0, len(ix), 3000):
        p_ = X[ix[h0:h0 + 3000]][:, [0, 2]]; c_ = Q[pc[ix[h0:h0 + 3000]]][:, [0, 2]]; v = p_[:, None] - SP[None, :, :2]; s_ = (v * SP[None, :, 2:4]).sum(-1); d = (v * SP[None, :, 4:6]).sum(-1); f_ = ((c_[:, None] - SP[None, :, :2]) * SP[None, :, 4:6]).sum(-1) > .5; ok = f_ & (s_ > -.6) & (s_ < SP[:, 6] + .6) & (np.abs(d) < th); q = np.where(ok, np.abs(d), 9.); e = q.argmin(1); D[h0:h0 + 3000] = np.where(q.min(1) < 9, d[np.arange(len(e)), e], 9.); Eb[h0:h0 + 3000] = e
    m = D < 8; cnt = np.bincount(Eb[m], minlength=len(SP)); MU = (ix[m], Eb[m], np.minimum(1, 40 / np.maximum(cnt[Eb[m]], 1)), sgm); return D[m]
FG, SG, RG = 40., 2., 12.   # il GPS e' l'unico che tiene ferme le deformazioni lente: qui conta come 40 osservazioni, alla fine torna leggero
def passo(sg, lam=1e-3):
    q = np.flatnonzero(vivo); ci, pi = cam[q], tr[q]; m = np.einsum('nij,nj->ni', RR[ci], M[q]); v = X[pi] - Q[ci]; rh = np.linalg.norm(v, axis=1); u = v / rh[:, None]; r = u - m; e = np.linalg.norm(r, axis=1); w = 1 / (1 + (e / sg) ** 2) / .0025 ** 2
    JX = (np.eye(3) - u[:, :, None] * u[:, None]) / rh[:, None, None]; z = np.zeros(len(q)); JW = np.stack([np.stack([z, -m[:, 2], m[:, 1]], -1), np.stack([m[:, 2], z, -m[:, 0]], -1), np.stack([-m[:, 1], m[:, 0], z], -1)], -2); JC = np.concatenate([-JX, JW], 2)
    Hc = somma(ci, np.einsum('nki,nkj,n->nij', JC, JC, w), N); gc = -somma(ci, np.einsum('nki,nk,n->ni', JC, r, w), N); Hp = somma(pi, np.einsum('nki,nkj,n->nij', JX, JX, w), NP); gp = -somma(pi, np.einsum('nki,nk,n->ni', JX, r, w), NP); 
    if MU is not None:
        ip, ie, wp, sm = MU; nr = np.stack([SP[ie, 4], np.zeros(len(ie)), SP[ie, 5]], 1); d = ((X[ip][:, [0, 2]] - SP[ie, :2]) * SP[ie, 4:6]).sum(1); wq = wp / .25 ** 2 / (1 + (d / sm) ** 2) ** 2; np.add.at(Hp, ip, wq[:, None, None] * nr[:, :, None] * nr[:, None]); np.add.at(gp, ip, -(wq * d)[:, None] * nr)
    Vi = np.linalg.inv(Hp + np.eye(3) * 1e-4 + Hp * np.eye(3) * lam); WW = np.einsum('nki,nkj,n->nij', JC, JX, w); Y = np.einsum('nij,njk->nik', WW, Vi[pi])
    S = np.zeros((N * N, 36)); st = np.flatnonzero(np.r_[True, pi[1:] != pi[:-1]]); le = np.diff(np.r_[st, len(pi)]); aa, bb = [], []
    for L in np.unique(le): s0 = st[le == L]; i, j = np.meshgrid(np.arange(L), np.arange(L), indexing='ij'); aa.append((s0[:, None] + i.ravel()).ravel()); bb.append((s0[:, None] + j.ravel()).ravel())
    aa, bb = np.concatenate(aa), np.concatenate(bb)
    for h in range(0, len(aa), 400000):
        x, y = aa[h:h + 400000], bb[h:h + 400000]; B = np.einsum('nik,njk->nij', Y[x], WW[y]).reshape(-1, 36); ky = ci[x] * N + ci[y]; uq, iv = np.unique(ky, return_inverse=True)
        for t in range(36): S[uq, t] -= np.bincount(iv, B[:, t], len(uq))
    gr = gc - somma(ci, np.einsum('nij,nj->ni', Y, gp[pi]), N); ix = np.arange(N); S[ix * N + ix] += (Hc + Hc * np.eye(6) * lam).reshape(N, 36); A = S.reshape(N, N, 6, 6).transpose(0, 2, 1, 3).reshape(6 * N, 6 * N); del S; g = gr.ravel(); di = np.arange(N) * 6
    for e_, k in ((0, 0), (1, 2)):   # GPS, robusto, e regolarita' lungo il percorso
        rg = G[:, e_] - Q[:, k]; wg = FG / SG ** 2 / (1 + (rg / RG) ** 2); A[di + k, di + k] += wg; g[di + k] += wg * rg
        for i, j, dn in seg: rr = (G[j, e_] - G[i, e_]) - (Q[j, k] - Q[i, k]); ww = 1 / (.8 * dn ** .5) ** 2 / (1 + rr ** 2); I, JJ = 6 * i + k, 6 * j + k; A[I, I] += ww; A[JJ, JJ] += ww; A[I, JJ] -= ww; A[JJ, I] -= ww; g[JJ] += ww * rr; g[I] -= ww * rr
    ry = YS - Q[:, 1]; A[di + 1, di + 1] += 1 / .3 ** 2; g[di + 1] += ry / .3 ** 2; up = RR[:, :, 1]; st_ = 1 / np.radians(2.5) ** 2; A[di + 5, di + 5] += st_; g[di + 5] += st_ * up[:, 0]; A[di + 3, di + 3] += st_; g[di + 3] -= st_ * up[:, 2]
    A[di + 4, di + 4] += 1 / np.radians(6) ** 2 + 0 * di
    for i, j, dn in seg: rr = (YS[j] - YS[i]) - (Q[j, 1] - Q[i, 1]); ww = 1 / (.08 * dn ** .5) ** 2; I, JJ = 6 * i + 1, 6 * j + 1; A[I, I] += ww; A[JJ, JJ] += ww; A[I, JJ] -= ww; A[JJ, I] -= ww; g[JJ] += ww * rr; g[I] -= ww * rr
    x = np.linalg.solve(A, g).reshape(N, 6); Q[:] += x[:, :3]; RR[:] = exp(x[:, 3:]) @ RR; X[:] += np.einsum('nij,nj->ni', Vi, gp - somma(pi, np.einsum('nji,nj->ni', WW, x[ci]), NP)); return np.degrees(np.median(e)), np.abs(x[:, :3]).max(), len(q)
if __name__ == '__main__':
    triangola(True)
    for sg, giri in ((.06, 3), (.03, 4), (.015, 4), (.009, 5), (.006, 5)):
        scegli(sg); R = [passo(sg / 3) for _ in range(giri)]; print('soglia', sg, 'errore mediano in gradi', [round(float(r[0]), 3) for r in R], 'spostamento massimo', [round(float(r[1]), 2) for r in R], 'osservazioni', R[-1][2], round(time.time() - t0), 's', flush=True)
    for giro_, (th, sm) in enumerate(((4.5, 2.), (4., 1.5), (3., 1.), (2.5, .7), (2., .5), (1.6, .4), (1.6, .35), (1.6, .35))):
        FG = (40, 25, 12, 6, 3, 2, 1, 1)[giro_]; RG = 12. if giro_ < 4 else 6.
        d = muri(th, sm); scegli(.008 if th > 2.4 else .006); R = [passo(.002) for _ in range(4)]; d = muri(th, sm); print('muri', th, 'punti', len(d), 'distanza dalle piante', np.percentile(d, [10, 25, 50, 75, 90]).round(2).tolist(), 'entro 0,3 m', round(float((np.abs(d) < .3).mean()), 2), 'errore', round(float(R[-1][0]), 3), 'spostamento', round(float(R[-1][1]), 2), round(time.time() - t0), 's', flush=True)
    e = scegli(.006); cc = np.bincount(cam, vivo, N); RT = np.stack([RR[i] @ E1['R'][I1[k]] for i, k in enumerate(K)]); pickle.dump(dict(K=K, Q=Q, R=RT, X=X, terra=(f - off[cam]) >= np.array([punti(k)[2] for k in K])[cam], cam=cam, tr=tr, vivo=vivo, M=M, f=f - off[cam]), open('sfm/esito9.pkl', 'wb')); d = np.hypot(Q[:, 0] - P0[:, 0], Q[:, 2] - P0[:, 1]); ti = np.degrees(np.arccos(np.clip(RR[:, 1, 1], -1, 1)))
    # gruppi legati fra loro da almeno 12 punti in comune
    uu = np.flatnonzero(vivo); L = {}
    for x in np.split(cam[uu], np.flatnonzero(np.diff(tr[uu])) + 1):
        for i in range(len(x)):
            for j in range(i): L[x[j], x[i]] = L.get((x[j], x[i]), 0) + 1
    g = np.arange(N)
    for _ in range(60):
        for (i, j), q in L.items():
            if q >= 12: g[i] = g[j] = min(g[i], g[j])
    print('punti per scatto', np.percentile(cc, [2, 10, 50]), 'scatti con meno di 30', int((cc < 30).sum()), 'gruppi', sorted(np.unique(g, return_counts=True)[1].tolist(), reverse=True)[:12], 'spostamento rispetto a prima', np.percentile(d, [10, 50, 90, 100]).round(2), 'inclinazione', np.percentile(ti, [50, 95]).round(2))
