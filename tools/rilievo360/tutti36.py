from pannello3 import *
from pannello import griglia
from multiprocessing import Pool
W_, H_, P_ = 36, 30, 1536 / 36
Z_ = np.array([(-300,392),(-235,392),(-140,368),(-25,345),(35,395),(100,520),(125,572),(165,690),(215,700),(235,860),(60,900),(-100,915),(-255,905),(-235,850),(-290,690),(-320,560)], np.float32)
def fai(t):
    cv2.setNumThreads(1); x0, z0 = map(int, t.split('_')); o, p, c, n = mosaico(x0, z0, W_, H_, P_)
    if o is None or c < .05: return t, 0, 0
    o, p = o[:1280, :1536], p[:1280, :1536]; cv2.imwrite('p36/%s_0.jpg' % t, griglia(o.copy(), x0, z0, W_, H_, P_), [1, 90]); cv2.imwrite('p36/%s_1.jpg' % t, griglia(p.copy(), x0, z0, W_, H_, P_), [1, 90]); return t, round(c, 2), n
if __name__ == '__main__':
    os.makedirs('p36', exist_ok=True); a = time.time(); T = sys.argv[1:]
    if not T: T = ['%d_%d' % (x, z) for x in range(-338, 240, 36) for z in range(332, 930, 30) if cv2.pointPolygonTest(Z_, (x + 18., z + 15.), True) > -20]
    with Pool(min(6, len(T))) as p: R = p.map(fai, T, chunksize=2)
    json.dump({t: [c, n] for t, c, n in R}, open('p36/copertura.json' if len(T) > 3 else 'p36/prova.json', 'w')); C = np.array([c for _, c, _ in R]); print('riquadri', len(R), 'coperti oltre 20%', (C > .2).sum(), 'vuoti', (C == 0).sum(), round(time.time() - a), 's')
