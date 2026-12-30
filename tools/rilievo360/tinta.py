# guadagno per canale di ogni scatto (asfalto grigio neutro ovunque), dal suolo attorno all'auto -> tinta.json
from viste import *
from multiprocessing import Pool
v = np.arange(-8, 8, 1 / 12); X_, Z_ = np.meshgrid(v, v)
def fai(k):
    cv2.setNumThreads(1); c = camera(*k)[1]; f = X_ * np.sin(c) - Z_ * np.cos(c); s = X_ * np.cos(c) + Z_ * np.sin(c); m = (np.hypot(X_, Z_) < 8) & ~((s > -1) & (s < 4.1) & (f > -4.8) & (f < 4.7)); o = colora(*k, np.stack([X_[m], np.full(m.sum(), -2.), Z_[m]], -1)[None])[0].astype(float)
    s = o.max(1) - o.min(1); l = o.mean(1); q = o[(l > 50) & (l < 170) & (s < np.percentile(s, 60))]; c = np.median(q, 0) if len(q) > 500 else np.array([120.] * 3); return '%s_%d' % k, (c.mean() / c * min(1.35, max(.75, 125 / c.mean()))).round(3).tolist() + [float(c.max() / c.min())]
if __name__ == '__main__':
    with Pool(6) as p: json.dump(dict(p.map(fai, sorted(POSE), chunksize=6)), open('tinta.json', 'w'))
    print('tinte', len(POSE))
