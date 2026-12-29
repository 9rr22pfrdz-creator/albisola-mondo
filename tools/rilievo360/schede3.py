# schede delle facciate raddrizzate, dalle posizioni agganciate al suolo e dalle piante gia' corrette coi piedi dei muri (case_zona.json, da tools/piante.py)
#   schede3.py elenco            quali lati si vedono, da quanti metri e da quanti scatti -> lati3.json
#   schede3.py K N               disegna la parte K di N dell'elenco in s3/ID_LATO.jpg     (4 parti insieme: qualche minuto)
import sys, os, json, pickle, numpy as np, cv2
import viste
ESITO = os.environ.get('ESITO', 'esito12'); E = pickle.load(open('sfm/%s.pkl' % ESITO, 'rb')); BASE = json.load(open('sfm/corr_base.json')); IK = {k: i for i, k in enumerate(E['K'])}; BU = np.bincount(E['cam'], E['vivo'], len(E['K'])) >= 25; colora0 = viste.colora
AF = pickle.load(open('sfm/affida_%s.pkl' % ESITO, 'rb'))
for k, (r, y0, y1) in json.load(open('case_zona.json')).items():
    if k in viste.PAL: viste.PAL[k].update(r=r, y0=y0, y1=y1)
def camera(n, f): i = IK[n, f]; return E['Q'][i], viste.POSE[n, f][3] + BASE.get('%s_%d' % (n, f), (0, 0, 0))[2], viste.POSE[n, f][6:9]
viste.camera = camera; viste.colora = lambda n, f, V: colora0(n, f, V @ E['R'][IK[n, f]])
import schede; from schede import *
af = lambda k: AF[k] if isinstance(AF, dict) else AF[IK[k]]
schede.PK = PK = [k for i, k in enumerate(E['K']) if BU[i] and af(k) < 12]; schede.PP = PP = np.array([E['Q'][IK[k]][[0, 2]] for k in PK])
ZONA = np.array([(-300, 392), (-235, 392), (-140, 368), (-25, 345), (35, 395), (100, 520), (125, 572), (165, 690), (215, 700), (235, 860), (60, 900), (-100, 915), (-255, 905), (-235, 850), (-290, 690), (-320, 560)], np.float32)
def foglio(id, lato, cart='s3'):
    b = PAL[id]; L = next(l for l in lati(b) if l[0] == lato); T = scheda(b, L)
    if not T: return
    R = []
    for x in range(0, len(T), 2): p = T[x:x + 2]; h = max(t.shape[0] for t in p); R.append(np.hstack([cv2.copyMakeBorder(t, 0, h - t.shape[0], 0, 8, cv2.BORDER_CONSTANT, value=(255, 255, 255)) for t in p]))
    w = max(t.shape[1] for t in R); o = np.vstack([cv2.copyMakeBorder(t, 0, 8, 0, w - t.shape[1], cv2.BORDER_CONSTANT, value=(255, 255, 255)) for t in R]); k = min(1, 1900 / max(o.shape)); cv2.imwrite('%s/%s_%d.jpg' % (cart, id, lato), cv2.resize(o, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), [1, 86])
if __name__ == '__main__':
    os.makedirs('s3', exist_ok=True)
    if sys.argv[1] == 'elenco':
        O = []
        for id, b in PAL.items():
            c = np.array(b['r']).reshape(-1, 2).mean(0)
            if b['y1'] - b['y0'] < 2.6 or cv2.pointPolygonTest(ZONA, (float(c[0]), float(c[1])), True) < -12: continue
            for L in lati(b):
                S = scatti(b, L, 2) if L[3] >= 2 else []
                if S: O.append([id, L[0], round(float(L[3]), 1), round(float(b['y1'] - b['y0']), 1), [round(float((PP[s[1]] - L[1]) @ L[5]), 1) for s in S], [s[2] for s in S], [round(float(v)) for v in c]])
        json.dump(O, open('lati3.json', 'w')); print(len(O), 'lati', len({o[0] for o in O}), 'palazzi', 'lunghi 4 m o piu', sum(o[2] >= 4 for o in O), 'entro 25 m', sum(min(o[4]) < 25 for o in O))
    else:
        K, N = map(int, sys.argv[1:3])
        for o in json.load(open('lati3.json'))[K::N]: foglio(o[0], o[1])
