"""Ricava DATI dall'ortofoto 2022 della Regione Liguria (scaricata da tools/fetch_orto.py in data-src/orto).

Nessun pixel dell'ortofoto viene pubblicato: qui se ne estraggono solo classificazioni e misure, salvate
in data-src/orto_dati/ (anch'essa fuori dal repository) e poi usate da build_world.py:

  <i>_<j>_cls.png    500 x 500 (40 cm/px): 0 niente, 1 verde basso (prati, aiuole, siepi), 2 chioma d'albero
  <i>_<j>_paint.png  1000 x 1000 (20 cm/px): intensità di segnaletica orizzontale sottile
                     R bianca, G blu (stalli a pagamento), B gialla
  <i>_<j>_trees.json [[x, z, raggio_chioma], ...] in coordinate locali del mondo

Metodo:
  vegetazione  NDVI dall'infrarosso (banda R dell'IR falso colore contro il rosso) + verde in eccesso;
               chioma = vegetazione scura (ombra propria delle chiome), verde basso = vegetazione chiara
  alberi       impacchettamento avido di dischi nella maschera chioma (raggio = distanza dal bordo, max 4.2 m)
  vernice      top-hat morfologico (strutture chiare più strette di 1.4 m: righe, zebre, stalli; le auto no)

Uso: python3 tools/orto_dati.py
"""
import json, glob, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage
import geo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'data-src', 'orto'); OUT = os.path.join(ROOT, 'data-src', 'orto_dati')
X0, Z0, NTX, NTZ = geo.world_grid()
RES = 0.2


def classify(a, ir):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    L = (r + g + b) / 3
    nd = (ir[..., 0] - r) / (ir[..., 0] + r + 1)
    gr = g - r
    veg = (nd > 0.12) | ((gr > 3) & (nd > 0.05))
    tree = veg & (L < 128) & ((nd > 0.15) | (gr > 5))
    tree = ndimage.binary_opening(ndimage.binary_closing(tree, iterations=2), iterations=3)
    low = veg & ~ndimage.binary_dilation(tree, iterations=2) & (L >= 118)
    low = ndimage.binary_opening(low, iterations=2)
    return tree, low


def paint(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    L = (r + g + b) / 3
    sat = a.max(-1) - a.min(-1)
    fp = np.ones((7, 7), bool)
    w = ndimage.white_tophat(L, footprint=fp)
    w = np.where((sat < 45) & (L > 110), w, 0)
    bl = ndimage.white_tophat(b - (r + g) / 2, footprint=fp)
    bl = np.where(b > r + 12, bl, 0)
    ye = ndimage.white_tophat((r + g) / 2 - b, footprint=fp)
    ye = np.where((r > b + 40) & (g > b + 25), ye, 0)
    return np.stack([np.clip(w * 3, 0, 255), np.clip(bl * 4, 0, 255), np.clip(ye * 4, 0, 255)], -1).astype(np.uint8)


def pack_trees(tree, ox, oz):
    """dischi non sovrapposti (con tolleranza) dentro la maschera chioma, dal più grande"""
    m = tree[::2, ::2]                      # 40 cm
    edt = ndimage.distance_transform_edt(m) * 0.4
    jj, ii = np.nonzero(m & (edt >= 0.9))
    if len(jj) == 0: return []
    rr = np.minimum(edt[jj, ii], 4.2)
    rnd = np.random.default_rng(int(abs(ox * 7 + oz))).random(len(jj)) * 0.3
    order = np.argsort(-(rr + rnd))
    cell = 4.0; grid = {}; out = []
    for k in order:
        x = ox + (ii[k] + 0.5) * 0.4; z = oz + (jj[k] + 0.5) * 0.4; r = float(rr[k])
        gx, gz = int(x // cell), int(z // cell); ok = True
        for dx in (-2, -1, 0, 1, 2):
            for dz in (-2, -1, 0, 1, 2):
                for (x2, z2, r2) in grid.get((gx + dx, gz + dz), ()):
                    if (x - x2) ** 2 + (z - z2) ** 2 < max(r2 * 0.95, (r + r2) * 0.75) ** 2: ok = False; break
                if not ok: break
            if not ok: break
        if ok:
            grid.setdefault((gx, gz), []).append((x, z, r)); out.append([round(x, 1), round(z, 1), round(r, 1)])
    return out


def one(f):
    t = os.path.basename(f)[:-8]
    i, j = (int(v) for v in t.split('_'))
    ox, oz = X0 + i * geo.TILE, Z0 + j * geo.TILE
    a = np.asarray(Image.open(f)).astype(np.float32)
    ir = np.asarray(Image.open(f.replace('_rgb.jpg', '_ir.jpg'))).astype(np.float32)
    nodata = (a.sum(-1) < 6) | (a.sum(-1) > 760)
    tree, low = classify(a, ir)
    tree &= ~nodata; low &= ~nodata
    cls = np.zeros(tree.shape, np.uint8); cls[low] = 1; cls[tree] = 2
    Image.fromarray(cls[::2, ::2]).save(os.path.join(OUT, f'{t}_cls.png'), optimize=True)
    Image.fromarray(paint(a)).save(os.path.join(OUT, f'{t}_paint.png'), optimize=True)
    tr = pack_trees(tree, ox, oz)
    json.dump(tr, open(os.path.join(OUT, f'{t}_trees.json'), 'w'), separators=(',', ':'))
    return t, len(tr), float(tree.mean()), float(low.mean())


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    fs = sorted(glob.glob(os.path.join(SRC, '*_rgb.jpg')))
    if len(sys.argv) > 1: fs = [f for f in fs if os.path.basename(f)[:-8] in sys.argv[1:]]
    tot = 0
    with ProcessPoolExecutor(4) as ex:
        for t, n, tf, lf in ex.map(one, fs):
            tot += n; print(t, 'alberi', n, 'chioma %.2f verde %.2f' % (tf, lf), flush=True)
    print('riquadri', len(fs), 'alberi', tot)
