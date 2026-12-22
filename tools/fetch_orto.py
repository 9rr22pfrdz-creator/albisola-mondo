"""Scarica l'ortofoto 2022 della Regione Liguria (colori M2555:L10401 e infrarosso M2639:L10400, WMS, EPSG:7791)
per i riquadri abitati del mondo e la ricampiona sulla griglia locale (20 cm/pixel, nord in alto, x = est, z = sud).

Uscita (solo per l'elaborazione, MAI pubblicata): data-src/orto/<i>_<j>_rgb.jpg e <i>_<j>_ir.jpg (1000 x 1000 px).
Dall'ortofoto si ricavano solo dati (posizioni di alberi, aiuole, righe a terra): tools/orto_dati.py.

Uso: python3 tools/fetch_orto.py [min_edifici=3]
"""
import io, json, glob, os, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from pyproj import Transformer
from scipy import ndimage
import geo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data-src', 'orto'); os.makedirs(OUT, exist_ok=True)
WMS = 'https://geoservizi.regione.liguria.it/geoserver/wms'
LAYERS = dict(rgb='M2555:L10401', ir='M2639:L10400')
RES = 0.2; N = int(geo.TILE / RES)          # 1000 px per riquadro
X0, Z0, NTX, NTZ = geo.world_grid()
to_utm = Transformer.from_crs('EPSG:4326', 'EPSG:7791', always_xy=True)
MINB = int(sys.argv[1]) if len(sys.argv) > 1 else 3

def tiles():
    out = []
    for f in glob.glob(os.path.join(ROOT, 'data', 't', '*.json')):
        d = json.load(open(f))
        if len(d['b']) >= MINB: out.append(tuple(int(v) for v in os.path.basename(f)[:-5].split('_')))
    # riquadri non ancora generati (mappa allargata): contano gli edifici del rilievo CTR
    have = {os.path.basename(f)[:-5] for f in glob.glob(os.path.join(ROOT, 'data', 't', '*.json'))}; n = {}
    for f in json.load(open(os.path.join(ROOT, 'data-src', 'ctr_L8178.json')))['features']:
        g = f['geometry']; r = g and (g['coordinates'][0] if g['type'] == 'Polygon' else g['coordinates'][0][0])
        if not r: continue
        x, z = geo.L(r[0][0], r[0][1]); k = (int((x - X0) // geo.TILE), int((z - Z0) // geo.TILE))
        if f'{k[0]}_{k[1]}' not in have: n[k] = n.get(k, 0) + 1
    out += [k for k, c in n.items() if c >= MINB and 0 <= k[0] < NTX and 0 <= k[1] < NTZ]
    return sorted(set(out))

def getmap(layer, E0, N0, E1, N1, w, h):
    q = (f'{WMS}?service=WMS&version=1.3.0&request=GetMap&layers={layer}&styles=&crs=EPSG:7791'
         f'&bbox={E0},{N0},{E1},{N1}&width={w}&height={h}&format=image/jpeg')
    for k in range(5):
        try:
            with urllib.request.urlopen(q, timeout=180) as r:
                b = r.read()
            return np.asarray(Image.open(io.BytesIO(b)).convert('RGB'))
        except Exception as e:
            print('  riprovo', layer, e); time.sleep(3 * (k + 1))
    raise RuntimeError(layer)

def one(ij):
    i, j = ij
    if all(os.path.exists(os.path.join(OUT, f'{i}_{j}_{k}.jpg')) for k in LAYERS): return
    ox, oz = X0 + i * geo.TILE, Z0 + j * geo.TILE
    # centri pixel della griglia locale -> UTM
    xs = ox + (np.arange(N) + 0.5) * RES; zs = oz + (np.arange(N) + 0.5) * RES
    X, Z = np.meshgrid(xs, zs)
    lo, la = geo.LL(X.ravel(), Z.ravel()); E, Nn = to_utm.transform(lo, la)
    E0, E1, N0, N1 = E.min() - 2, E.max() + 2, Nn.min() - 2, Nn.max() + 2
    w, h = int(round((E1 - E0) / RES)), int(round((N1 - N0) / RES))
    for k, layer in LAYERS.items():
        img = getmap(layer, E0, N0, E1, N1, w, h).astype(np.float32)
        c = (E - E0) / RES - 0.5; r = (N1 - Nn) / RES - 0.5
        ch = [ndimage.map_coordinates(img[:, :, q], [r, c], order=1, mode='nearest').reshape(N, N) for q in range(3)]
        Image.fromarray(np.clip(np.stack(ch, -1), 0, 255).astype(np.uint8)).save(os.path.join(OUT, f'{i}_{j}_{k}.jpg'), quality=92)
    print('ok', i, j, flush=True)

if __name__ == '__main__':
    T = tiles(); print('riquadri', len(T))
    with ThreadPoolExecutor(4) as ex: list(ex.map(one, T))
