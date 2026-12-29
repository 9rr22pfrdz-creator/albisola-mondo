# schede delle facciate con posizioni e rotazioni di sfm: stesso foglio di schede.py, piano della facciata spostato dove sta davvero il muro
import sys, pickle, json, numpy as np
import viste
E = pickle.load(open('sfm/esito9.pkl', 'rb')); BASE = json.load(open('sfm/corr_base.json')); IK = {k: i for i, k in enumerate(E['K'])}; BU = np.bincount(E['cam'], E['vivo'], len(E['K'])) >= 25; colora0 = viste.colora
SC = json.load(open('scarti.json')); FU = {k: v[0] for k, v in SC.items() if v[2] > .22 and v[1] > 40}
try: FU.update(json.load(open('muri_veri.json')))
except FileNotFoundError: pass
def camera(n, f): i = IK[n, f]; return E['Q'][i], viste.POSE[n, f][3] + BASE.get('%s_%d' % (n, f), (0, 0, 0))[2], viste.POSE[n, f][6:9]
viste.camera = camera; viste.colora = lambda n, f, V: colora0(n, f, V @ E['R'][IK[n, f]])
import schede; from schede import *
schede.PK = PK = [k for i, k in enumerate(E['K']) if BU[i]]; schede.PP = PP = np.array([E['Q'][IK[k]][[0, 2]] for k in PK]); TI = json.load(open('tinta.json'))
def lati3(b): return [(i, a + n * FU.get('%s_%d' % (b['id'], i), 0), c + n * FU.get('%s_%d' % (b['id'], i), 0), l, u, n) for i, a, c, l, u, n in viste.lati(b)]
def quota(b, L):   # quota vera del marciapiede davanti al lato, da chi lo guarda
    return b
def foglio(id, solo=None, cart='s3'):
    b = PAL[id]; F = []
    for L in lati3(b):
        if L[3] < 3 or solo and L[0] not in solo: continue
        T = scheda(b, L)
        if not T: continue
        R = []
        for x in range(0, len(T), 2): p = T[x:x + 2]; h = max(t.shape[0] for t in p); R.append(np.hstack([cv2.copyMakeBorder(t, 0, h - t.shape[0], 0, 8, cv2.BORDER_CONSTANT, value=(255, 255, 255)) for t in p]))
        w = max(t.shape[1] for t in R); o = np.vstack([cv2.copyMakeBorder(t, 0, 8, 0, w - t.shape[1], cv2.BORDER_CONSTANT, value=(255, 255, 255)) for t in R]); k = min(1, 2000 / max(o.shape)); cv2.imwrite('%s/%s_%d.jpg' % (cart, id, L[0]), cv2.resize(o, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), [1, 88]); F.append((L[0], round(float(L[3]), 1), FU.get('%s_%d' % (id, L[0]))))
    return id, F
if __name__ == '__main__':
    os.makedirs('s3', exist_ok=True)
    for id in sys.argv[1:]: print(foglio(id))
