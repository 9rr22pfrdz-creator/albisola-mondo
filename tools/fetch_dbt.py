"""Scarica dal WFS della Regione Liguria gli strati del DB Topografico 1:5000 (edizione regionale M1237) per l'area del mondo.
Uscita: data-src/dbt/<nome>.json (GeoJSON EPSG:4326, con quota Z dove presente).

Strati:
  strade      M1237:L3152  elemento stradale (linee 3D, con sede: a raso / su ponte / in galleria e livello: sottopasso / sovrappasso)
  aree_str    M1237:L3150  area stradale (poligoni della carreggiata)
  ponti       M1237:L3173  ponte / viadotto / cavalcavia (poligoni 3D)
  ferrovia    M1237:L3157  elemento ferroviario (linee 3D)
  quote       M1237:L3190  punti quotati (al suolo, su strada, su edifici)
  misto       M1237:L3151  viabilità mista secondaria (mulattiere, sentieri, rampe)
  alberi      M1237:L3203  albero isolato (punti)
  filari      M1237:L3202  filare di alberi (linee)
  verde       M1237:L3201  verde urbano (aiuole, giardini, prati)
  manufatti   M1237:L3166  manufatto edilizio (tettoie, pensiline, scale, portici...)
  arredo      M1237:L3171  localizzazione di manufatto edilizio / arredo urbano (punti)
  pali        M1237:L3168  palo (illuminazione, linee)
  divisori    M1237:L3169  elemento divisorio (recinzioni, ringhiere, siepi)
  muri        M1237:L3170  muro o divisione in spessore
  sostegni    M1237:L3175  muro di sostegno
  servizio    M1237:L3209  area a servizio stradale (parcheggi, aree di servizio)
  ricreative  M1237:L3213  aree ricreative e servizi (giardini pubblici, campi)
  alvei       M1237:L3195  alveo dei torrenti (poligoni: greto, sponde)
  bagnate     M1237:L3181  area bagnata di corso d'acqua (poligoni dell'acqua che scorre)
  idrico      M1237:L3186  elemento idrico (linee 3D dei corsi d'acqua, anche tombinati)
  argini      M1237:L3177  argini
  opere_idr   M1237:L3178  opere idrauliche di regolazione (briglie, soglie)
  specchi     M1237:L3182  specchio d'acqua (laghetti, vasche)
  tralicci    M1237:L3167  traliccio (linea elettrica, teleferica)
  linee_el    M1237:L3204  linea elettrica ad alta tensione (linee 3D, quota dei conduttori)
  teleferica  M1237:L3163  funivia del carbone (linee 3D, quota delle funi)
  invasi      M1237:L3183  invaso artificiale
  dighe       M1237:L3176  diga
  gallerie    M1237:L3174  galleria
  scarpate    M1237:L3192  scarpata
"""
import json, os, sys, time, urllib.request
import geo

LAYERS = dict(strade='M1237:L3152', aree_str='M1237:L3150', ponti='M1237:L3173', ferrovia='M1237:L3157', quote='M1237:L3190', misto='M1237:L3151',
              alberi='M1237:L3203', filari='M1237:L3202', verde='M1237:L3201', manufatti='M1237:L3166', arredo='M1237:L3171',
              pali='M1237:L3168', divisori='M1237:L3169', muri='M1237:L3170', sostegni='M1237:L3175', servizio='M1237:L3209', ricreative='M1237:L3213',
              alvei='M1237:L3195', bagnate='M1237:L3181', idrico='M1237:L3186', argini='M1237:L3177', opere_idr='M1237:L3178', specchi='M1237:L3182',
              tralicci='M1237:L3167', linee_el='M1237:L3204', teleferica='M1237:L3163', invasi='M1237:L3183', dighe='M1237:L3176', gallerie='M1237:L3174', scarpate='M1237:L3192')
URL = 'https://geoservizi.regione.liguria.it/geoserver/wfs'
OUT = os.path.join(os.path.dirname(__file__), '..', 'data-src', 'dbt')
os.makedirs(OUT, exist_ok=True)
x0, y0, x1, y1 = geo.world_bbox()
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
