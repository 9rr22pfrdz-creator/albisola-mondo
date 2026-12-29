# aggancio assoluto: il suolo ricostruito, a pezzi di 44 m, contro l'ortofoto della Regione (chiari, scuri e bordi), entro 7 m
from pannello3 import *
from schede import BB
from multiprocessing import Pool
P_ = 6; AN = [(460800, 4908510), (461010, 4908510), (461220, 4908510), (460800, 4908725), (461010, 4908725), (461220, 4908725), (460800, 4908940), (461010, 4908940), (461220, 4908940)]
def orto(x0, z0, w, h, ppm):
    x, z = np.meshgrid(np.arange(x0, x0 + w, 1 / ppm), np.arange(z0, z0 + h, 1 / ppm)); E_ = 461177.20626491884 + .9996009529512491 * x - .0059375053443885386 * z; N_ = 4909474.645605548 - .00593750534224956 * x - .9996009529301693 * z; o = np.zeros(x.shape + (3,), np.uint8)
    for i, (e, n) in enumerate(AN):
        m = (E_ > e + 1) & (E_ < e + 214) & (N_ > n + 1) & (N_ < n + 219) & (o.sum(-1) == 0)
        if m.any(): q = cv2.remap(ORT(i), ((E_ - e) * 8 - .5).astype(np.float32), ((n + 220 - N_) * 8 - .5).astype(np.float32), cv2.INTER_LINEAR); o[m] = q[m]
    return o
@lru_cache(9)
def ORT(i): return cv2.GaussianBlur(cv2.imread('orto/%d.jpg' % i), (0, 0), .8)
def tratti_(a, m):
    g = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype(np.float32); m = m.astype(np.float32); med = cv2.GaussianBlur(g * m, (0, 0), 9) / np.maximum(cv2.GaussianBlur(m, (0, 0), 9), .02); d = (g - med) * m; s = np.sqrt(cv2.GaussianBlur(d * d, (0, 0), 14) / np.maximum(cv2.GaussianBlur(m, (0, 0), 14), .02)) + 4; d = np.clip(d / s, -2.5, 2.5); k = cv2.getStructuringElement(2, (9, 9)); w = cv2.morphologyEx(cv2.GaussianBlur(g, (0, 0), .7), cv2.MORPH_TOPHAT, k); w = np.clip(w / (np.percentile(w[m > 0], 97) + 6), 0, 1.5) * m; return [d, w]
def fai(a):
    cv2.setNumThreads(1); cx, cz = a; W_ = 44; G_ = 8; o, p, c, n = mosaico(cx - W_ / 2, cz - W_ / 2, W_, W_, P_, 7)
    if o is None or c < .16: return None
    x, z = np.meshgrid(np.arange(cx - W_ / 2, cx + W_ / 2, 1 / P_), np.arange(cz - W_ / 2, cz + W_ / 2, 1 / P_)); m = ((p != 235).any(-1)).astype(np.uint8)
    for k in PAL:
        r = BB[k]
        if np.abs(r.mean(0) - a).max() < 70: cv2.fillPoly(m, [((r - [cx - W_ / 2, cz - W_ / 2]) * P_).astype(np.int32)], 0)
    if m.mean() < .1: return None
    A = tratti_(o, m); O = orto(cx - W_ / 2 - G_, cz - W_ / 2 - G_, W_ + 2 * G_, W_ + 2 * G_, P_); B = tratti_(O, np.ones(O.shape[:2])); S = 0; mm = cv2.erode(m, np.ones((5, 5))).astype(np.float32)
    for a_, b_, pw in zip(A, B, (.4, 1.)):
        a0 = (a_ - (a_ * mm).sum() / mm.sum()) * mm; num = cv2.matchTemplate(b_.astype(np.float32), a0, cv2.TM_CCORR); v = cv2.matchTemplate((b_ ** 2).astype(np.float32), mm, cv2.TM_CCORR) - cv2.matchTemplate(b_.astype(np.float32), mm, cv2.TM_CCORR) ** 2 / mm.sum(); S = S + pw * num / np.sqrt(np.maximum(v, 1) * (a0 ** 2).sum())
    j, i = np.unravel_index(S.argmax(), S.shape); pk = S[j, i]; T = S.copy(); T[max(0, j - 9):j + 10, max(0, i - 9):i + 10] = -9; return [float(cx), float(cz), round(i / P_ - G_, 2), round(j / P_ - G_, 2), round(float(pk), 3), round(float(pk - T.max()), 3), round(float((pk - S.mean()) / S.std()), 1), round(float(m.mean()), 2)]
if __name__ == '__main__':
    from schede import BB
    q = E['Q'][BU][:, [0, 2]]; c = []
    for u in q[np.lexsort(q.T)]:
        if all(np.hypot(*(u - v)) > 14 for v in c): c.append(u)
    t0 = time.time()
    with Pool(7) as p: R = [r for r in p.map(fai, [tuple(map(float, u)) for u in c], chunksize=2) if r]
    json.dump(R, open('orto_agg.json', 'w')); R = np.array(R); g = R[R[:, 5] > .06]; print('finestre', len(R), 'nette', len(g), round(time.time() - t0), 's')
    for r in g[np.argsort(-g[:, 5])][:45]: print(r.tolist())
