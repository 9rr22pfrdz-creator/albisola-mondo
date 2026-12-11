"""Scarica dal WFS della Regione Liguria gli strati del DB Topografico 1:5000 (edizione regionale M1237) per l'area del mondo.
Uscita: data-src/dbt/<nome>.json (GeoJSON EPSG:4326, con quota Z dove presente).

Strati:
  strade      M1237:L3152  elemento stradale (linee 3D, con sede: a raso / su ponte / in galleria e livello: sottopasso / sovrappasso)
  aree_str    M1237:L3150  area stradale (poligoni della carreggiata)
  ponti       M1237:L3173  ponte / viadotto / cavalcavia (poligoni 3D)
  ferrovia    M1237:L3157  elemento ferroviario (linee 3D)
  quote       M1237:L3190  punti quotati (al suolo, su strada, su edifici)
  misto       M1237:L3151  viabilità mista secondaria (mulattiere, sentieri, rampe)
"""
import json, os, sys, time, urllib.request
import geo

LAYERS = dict(strade='M1237:L3152', aree_str='M1237:L3150', ponti='M1237:L3173', ferrovia='M1237:L3157', quote='M1237:L3190', misto='M1237:L3151')
URL = 'https://geoservizi.regione.liguria.it/geoserver/wfs'
OUT = os.path.join(os.path.dirname(__file__), '..', 'data-src', 'dbt')
os.makedirs(OUT, exist_ok=True)
x0, y0, x1, y1 = geo.BBOX
PAGE = 5000

def get(layer, start):
    q = (f'{URL}?service=WFS&version=1.1.0&request=GetFeature&typeName={layer}&maxFeatures={PAGE}&startIndex={start}'
         f'&outputFormat=application/json&srsName=EPSG:4326&bbox={x0},{y0},{x1},{y1},EPSG:4326')
    for k in range(5):
        try:
            with urllib.request.urlopen(q, timeout=180) as r: return json.load(r)
        except Exception as e:
            print('  riprovo', layer, start, e); time.sleep(3 * (k + 1))
    raise RuntimeError(layer)

for name, layer in LAYERS.items():
    if len(sys.argv) > 1 and name not in sys.argv[1:]: continue
    feats = []; start = 0
    while True:
        d = get(layer, start); f = d.get('features', []); feats += f
        print(name, layer, start, len(f))
        if len(f) < PAGE: break
        start += PAGE
    json.dump({'type': 'FeatureCollection', 'features': feats}, open(os.path.join(OUT, name + '.json'), 'w'))
    print('=>', name, len(feats))
