# un foglio solo per palazzo (gt85): il miglior scatto raddrizzato di ogni lato che si vede, tutti alla stessa scala, piu' una o due viste d'insieme -> casa/ID.jpg
# e casa/elenco.json [id, [lati nel foglio], quanto e' vicino, centro, altezza].  Dalla cartella della zona: ../ve/bin/python ../schede_casa.py K N [ID ...]
# Costa molto meno che un foglio per lato: i lati si leggono insieme, con gli stessi piani, la stessa gronda e le stesse tinte.
import sys, os, json
import schede3
from schede3 import *
MINL = 2.8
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
    T += U; R = []; r = []; w = 0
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
