# passo 1: punti riconoscibili (SIFT) su otto viste attorno a ogni scatto, con la loro direzione nel mondo (gravita' nota, direzione provvisoria)
from viste import *
from multiprocessing import Pool
W, HH, FOV, SU = 760, 700, 58, .16; F = W / 2 / np.tan(np.radians(FOV / 2))
def fai(k):
    f = 'sfm/%s_%d.npz' % k
    if os.path.exists(f): return 0
    cv2.setNumThreads(1); c = camera(*k)[1]; B, D, R = [], [], []; s = cv2.SIFT_create(900, 3, .012, 12); cl = cv2.createCLAHE(3, (8, 8))
    for q in range(8):
        az = c + q * np.pi / 4; o, _ = vista(*k, az, FOV, W, HH, SU); p, d = s.detectAndCompute(cl.apply(cv2.cvtColor(o, cv2.COLOR_BGR2GRAY)), None)
        if d is None: continue
        xy = np.array([a.pt for a in p]); u = np.abs(xy[:, 0] - W / 2) < F * np.tan(np.radians(23.2)); xy, d = xy[u], d[u]   # senza doppioni fra viste vicine
        x = (xy[:, 0] - W / 2) / F; y = (xy[:, 1] - HH / 2) / F - SU; av = np.array([np.sin(az), 0, -np.cos(az)]); de = np.array([np.cos(az), 0, np.sin(az)])
        v = av + x[:, None] * de - y[:, None] * np.array([0, 1., 0]); B.append(v / np.linalg.norm(v, axis=1, keepdims=True)); D.append(np.sqrt(d / (d.sum(1, keepdims=True) + 1e-6)))
        R.append(o[np.clip(xy[:, 1].astype(int), 0, HH - 1), np.clip(xy[:, 0].astype(int), 0, W - 1)])
    np.savez(f, v=np.concatenate(B).astype(np.float32), d=(np.concatenate(D) * 512).clip(0, 255).astype(np.uint8), c=np.concatenate(R)); return sum(map(len, B))
if __name__ == '__main__':
    os.makedirs('sfm', exist_ok=True); json.dump(CORR, open('sfm/corr_base.json', 'w')); K = sorted(POSE)
    with Pool(7) as p: n = p.map(fai, K, chunksize=6)
    print('scatti', len(K), 'punti per scatto', np.percentile(n, [5, 50, 95]))
