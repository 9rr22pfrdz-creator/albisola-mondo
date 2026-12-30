# un foglio solo per palazzo (gt85): il miglior scatto raddrizzato di ogni lato che si vede, tutti alla stessa scala, piu' una o due viste d'insieme -> casa/ID.jpg
# e casa/elenco.json [id, [lati nel foglio], quanto e' vicino, centro, altezza].  Dalla cartella della zona: ../ve/bin/python ../schede_casa.py K N [ID ...]
# Costa molto meno che un foglio per lato: i lati si leggono insieme, con gli stessi piani, la stessa gronda e le stesse tinte.
import sys, os, json
import schede3
from schede3 import *
MINL = 2.8
def piantina(b, V, visti, w=460, h=460):   # pianta del palazzo: numero e lunghezza di ogni lato, in rosso quelli del foglio, in blu gli scatti, vicini in grigio
    r = np.array(b['r']).reshape(-1, 2); n = len(r); lo, hi = r.min(0) - 5, r.max(0) + 5; k = min(w / (hi - lo)[0], (h - 24) / (hi - lo)[1]); c = (lo + hi) / 2; P = lambda p: tuple(int(v) for v in ((np.asarray(p) - c) * k + (w / 2, h / 2 + 12)))
    o = np.full((h, w, 3), 255, np.uint8); T = lambda t, p, col, z=.42: cv2.putText(o, t, p, cv2.FONT_HERSHEY_SIMPLEX, z, col, 1, cv2.LINE_AA)
    for a in PAL.values():
        q = np.array(a['r']).reshape(-1, 2)
        if a is not b and np.abs(q.mean(0) - c).max() < 60: cv2.fillPoly(o, [np.array([P(p) for p in q])], (225, 225, 225))
    cv2.fillPoly(o, [np.array([P(p) for p in r])], (205, 225, 240)); F = {v[0][0] for v in V}; ar = sum(r[i][0] * r[(i + 1) % n][1] - r[(i + 1) % n][0] * r[i][1] for i in range(n))
    for i in range(n):
        a, z = r[i], r[(i + 1) % n]; L = float(np.hypot(*(z - a))); cv2.line(o, P(a), P(z), (0, 0, 220) if i in F else (90, 90, 90), 3 if i in F else 1, cv2.LINE_AA); cv2.circle(o, P(a), 2, (0, 0, 0), -1)
        if L > 1.2: d = (z - a) / L; m = (a + z) / 2 + np.array([-d[1], d[0]]) * (14 if ar > 0 else -14) / k; p = P(m); T('%d' % i + (':%.0f' % L if L > 2.5 else ''), (p[0] - 12, p[1] + 4), (0, 0, 200) if i in F else (60, 60, 60))
    for j in visti:
        p = P(PP[j]); 0 < p[0] < w and 24 < p[1] < h and cv2.circle(o, p, 4, (220, 90, 0), -1)
    T('pianta, nord in alto: lato:metri, rosso = nel foglio, blu = scatti', (4, 14), (0, 0, 0), .38); return o
def casa(id):
    b = PAL[id]; V = []
    for L in lati(b):
        if L[3] < MINL: continue
        S = scatti(b, L, 2)
        if not S or (S[0][0] > 2.6 and V): continue
        V.append([L, S])
    if not V: return None
    V.sort(key=lambda v: v[0][0]); H = b['y1'] - b['y0'] + 4; tot = sum((v[0][3] + 7) * (H + 1.2) for v in V); ppm = max(17, min(44, (1900 * 1500 / tot) ** .5 * .86, 1780 / (max(v[0][3] for v in V) + 7)))
    T = [orto(b, v[0], v[1][0][1], ppm) for v in V]; lung = sorted(V, key=lambda v: -v[0][3]); U = []; visti = set(v[1][0][1] for v in V)
    for v in lung[:3]:
        for j in lontano(b, v[0], visti)[:1]: visti.add(j); U.append(insieme(b, v[0], j, 620, 460))
        if len(U) >= 2: break
    if len(lung) and lung[0][0][3] > 22 and len(lung[0][1]) > 1: T.append(orto(b, lung[0][0], lung[0][1][1][1], ppm))   # i lati lunghi hanno anche il secondo scatto
    T += U; T.append(piantina(b, V, visti)); R = []; r = []; w = 0
    for t in T:   # a scaffali, larghi al massimo 1900
        if r and w + t.shape[1] + 8 > 1900: R.append(r); r = []; w = 0
        r.append(t); w += t.shape[1] + 8
    R.append(r); O = []
    for r in R: h = max(t.shape[0] for t in r); O.append(np.hstack([cv2.copyMakeBorder(t, 0, h - t.shape[0] + 6, 0, 8, cv2.BORDER_CONSTANT, value=(255, 255, 255)) for t in r]))
    w = max(o.shape[1] for o in O); o = np.vstack([cv2.copyMakeBorder(o, 0, 0, 0, w - o.shape[1], cv2.BORDER_CONSTANT, value=(255, 255, 255)) for o in O]); k = min(1, 1990 / max(o.shape)); cv2.imwrite('casa/%s.jpg' % id, cv2.resize(o, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), [1, 84])
    c = np.array(b['r']).reshape(-1, 2).mean(0); return [id, [v[0][0] for v in V], round(float(min((PP[v[1][0][1]] - v[0][1]) @ v[0][5] for v in V)), 1), [round(float(x)) for x in c], round(float(b['y1'] - b['y0']), 1), round(float(k * ppm))]
if __name__ == '__main__':
    os.makedirs('casa', exist_ok=True); K, N = int(sys.argv[1]), int(sys.argv[2]); O = []
    I = sys.argv[3:] or sorted({o[0] for o in json.load(open('lati3.json'))})
    for id in I[K::N]:
        q = casa(id)
        if q: O.append(q)
    json.dump(O, open('casa/elenco_%d.json' % K, 'w')); print(len(O), 'fogli', sum(len(o[1]) for o in O), 'lati')
