import pannello3, sys, pickle
from multiprocessing import Pool
from orto_agg import *
from pannello import griglia
def fa(t):
    cv2.setNumThreads(1); x0, z0 = t; w, p = 110, 8.7; o, q, c, n = mosaico(x0, z0, w, w, p, 5)
    if o is None or c < .06: return
    r = cv2.convertScaleAbs(orto(x0, z0, w, w, p), alpha=1.2, beta=8); cv2.imwrite('aff/%d_%d.jpg' % t, np.hstack([griglia(o.copy(), x0, z0, w, w, p, 10), griglia(r.copy(), x0, z0, w, w, p, 10)]), [1, 88]); return t
if __name__ == '__main__':
    os.makedirs('aff', exist_ok=True)
    with Pool(5) as p: print([t for t in p.map(fa, [(x, z) for z in range(350, 900, 110) for x in range(-330, 220, 110)], chunksize=1) if t])
