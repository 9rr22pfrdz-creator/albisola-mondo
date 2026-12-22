"""Coordinate locali e terreno.
Locale: Mercatore trasverso centrato su Albisola, x = est, z = sud (convenzione three.js), metri."""
import math, os
import numpy as np, tifffile
from pyproj import Transformer
from scipy import ndimage

LAT0, LNG0 = 44.3375, 8.513
BBOX = (8.430, 44.2832, 8.572, 44.361)         # lng0, lat0, lng1, lat1 (area del mondo: Savona col casello, Albisola, Celle Ligure)
TILE = 200.0                                    # lato riquadro (m)
GS = 2.5                                        # passo griglia altezze (m)
TPX = 512                                       # pixel della mappa superfici per riquadro
TM = f'+proj=tmerc +lat_0={LAT0} +lon_0={LNG0} +k=1 +x_0=0 +y_0=0 +ellps=WGS84 +units=m +no_defs'
_fwd = Transformer.from_crs('EPSG:4326', TM, always_xy=True)
_inv = Transformer.from_crs(TM, 'EPSG:4326', always_xy=True)
# DTM in Monte Mario (EPSG:3003): si passa da WGS84 così pyproj applica il cambio di datum (Roma40 -> WGS84).
# (Il passaggio diretto TM -> 3003 lo salta e sposta tutto di ~78 m: era l'errore del terreno.)
_wgs_to3003 = Transformer.from_crs('EPSG:4326', 'EPSG:3003', always_xy=True)
DTM_SHIFT = (3.0, 1.0)   # correzione fine (E, N in metri) misurata sulle quote degli elementi stradali 3D della Regione (tools/calib_dtm.py)
def to3003(x, z):
    lo, la = _inv.transform(np.asarray(x, float), -np.asarray(z, float))
    E, N = _wgs_to3003.transform(lo, la)
    return np.asarray(E) + DTM_SHIFT[0], np.asarray(N) + DTM_SHIFT[1]

def L(lng, lat):
    x, y = _fwd.transform(lng, lat)
    return x, -y
def LL(x, z):
    return _inv.transform(x, -z)

def world_grid():
    xs, zs = [], []
    for lo in (BBOX[0], BBOX[2]):
        for la in (BBOX[1], BBOX[3]):
            x, z = L(lo, la); xs.append(x); zs.append(z)
    x0 = math.floor(min(xs) / TILE) * TILE; z0 = math.floor(min(zs) / TILE) * TILE
    x1 = math.ceil(max(xs) / TILE) * TILE; z1 = math.ceil(max(zs) / TILE) * TILE
    return x0, z0, int(round((x1 - x0) / TILE)), int(round((z1 - z0) / TILE))

def world_bbox():
    """Rettangolo del mondo intero (i riquadri arrotondano BBOX per eccesso), per scaricare edifici e DB Topografico fino al bordo."""
    x0, z0, ntx, ntz = world_grid(); c = [LL(x, z) for x in (x0, x0 + ntx * TILE) for z in (z0, z0 + ntz * TILE)]
    return min(q[0] for q in c), min(q[1] for q in c), max(q[0] for q in c), max(q[1] for q in c)

def load_dtm(path, x0, z0, nx, nz, step):
    """Campiona il DTM (EPSG:3003, 5 m, interi) su griglia locale. Restituisce (altezze, maschera mare)."""
    t = tifffile.TiffFile(path); pg = t.pages[0]
    tr = pg.tags['ModelTransformationTag'].value
    dem = pg.asarray().astype(np.float64)
    nod = dem < -1000
    ox, sx, oy, sy = tr[3], tr[0], tr[7], tr[5]
    X, Z = np.meshgrid(x0 + np.arange(nx) * step, z0 + np.arange(nz) * step)
    E, N = to3003(X.ravel(), Z.ravel())
    c = (np.asarray(E) - ox) / sx - 0.5; r = (np.asarray(N) - oy) / sy - 0.5
    # riempi il nodata (mare) con 0 prima di interpolare, poi maschera
    d2 = np.where(nod, 0.0, dem)
    h = ndimage.map_coordinates(d2, [r, c], order=1, mode='nearest').reshape(nz, nx)
    sea = ndimage.map_coordinates(nod.astype(np.float32), [r, c], order=1, mode='nearest').reshape(nz, nx) > 0.5
    return h, sea
