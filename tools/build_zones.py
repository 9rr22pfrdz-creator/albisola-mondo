#!/usr/bin/env python3
"""Nomi e confini delle zone (data/zones.json). Non serve ricostruire il mondo. Uso: python3 tools/build_zones.py

Voci: { n nome, x, z centro, r 0 comune | 1 quartiere o paese | 2 frazione, c comune, p poligoni [[x,z,x,z…],…], e [x,z] posto della
scritta se il centro è fuori dal mondo, 0 se la scritta non serve }. La regola con cui si leggono è zoneAt in js/hud.js.
- posizioni: nodi `place` di OpenStreetMap (data-src/osm), corrette e completate da tools/zone.json (con la fonte di ogni voce);
- comuni: confini amministrativi veri di OpenStreetMap; il mare va al comune con la costa più vicina;
- quartieri e frazioni: ogni punto va alla zona col rapporto distanza/raggio più basso, senza uscire dal suo comune né, a Savona,
  dalla sua circoscrizione (Regione Liguria, M514:L920), e solo dove arrivano le case (una frazione finisce dopo l'ultima casa).
  Il centro di un comune compete come gli altri: lì vale il nome del comune. A Savona i quartieri si dividono tutta la città.
I confini si scaricano una volta in data-src/confini.
Corregge anche i «luoghi» della mappa e del navigatore (places in data/meta.json) scritti in tools/zone.json: va rifatto dopo build_world.py."""
import glob, json, os, re, subprocess, sys
import xml.etree.ElementTree as ET
import numpy as np, shapely
from scipy import ndimage
from shapely.geometry import LineString, Point, Polygon, box, shape
from shapely.ops import polygonize, unary_union
sys.path.insert(0, os.path.dirname(__file__))
import geo
ROOT = os.path.join(os.path.dirname(__file__), '..'); DS = os.path.join(ROOT, 'data-src')
RANK = {'city': 0, 'town': 0, 'village': 0, 'suburb': 1, 'quarter': 1, 'neighbourhood': 2, 'hamlet': 2}
RAGGIO = {0: 600, 1: 650, 2: 330}
CITTA = 1.4           # nelle circoscrizioni di Savona un quartiere arriva fino a 1,4 raggi, se nessuno è più vicino
COMUNI = {'Savona': 43007, 'Albissola Marina': 43046, 'Albisola Superiore': 43051, 'Celle Ligure': 43071, 'Varazze': 43105, 'Quiliano': 42991, 'Stella': 43104, 'Vado Ligure': 42975}
WFS = ('https://geoservizi.regione.liguria.it/geoserver/M514/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=M514:L920'
       '&outputFormat=application/json&srsName=EPSG:4326&bbox=44.25,8.40,44.41,8.62,urn:ogc:def:crs:EPSG::4326')
CELLA = 10.0          # m, griglia su cui si dividono le zone
CASE = 45.0           # m: attorno alle case è ancora abitato
meta = json.load(open(os.path.join(ROOT, 'data/meta.json')))
X0, Z0 = meta['x0'], meta['z0']; X1 = X0 + meta['ntx'] * meta['tile']; Z1 = Z0 + meta['ntz'] * meta['tile']; MONDO = box(X0, Z0, X1, Z1)
FUORI = 400.0         # m di mare e di terra oltre il bordo: chi arriva al limite del mondo ha ancora un nome

def scarica(url, nome):
    f = os.path.join(DS, 'confini', nome); os.makedirs(os.path.dirname(f), exist_ok=True)
    if not os.path.exists(f) or os.path.getsize(f) < 500:
        subprocess.run(['curl', '-sf', '-m', '120', '-A', 'Mozilla/5.0', '-o', f, url], check=True)
    return f

# ------------------------------------------------------------------ posizioni
osm = {}
for f in sorted(glob.glob(os.path.join(DS, 'osm/*.xml'))):
    s = open(f, encoding='utf-8').read()
    # solo i nodi con le etichette: un nodo vuoto (<node …/>) non deve prestare le sue coordinate a quello dopo (gt63: prima lo faceva)
    for m in re.finditer(r'<node id="(\d+)"[^>]*?lat="([^"]+)" lon="([^"]+)"[^>]*(?<!/)>(.*?)</node>', s, re.S):
        body = m.group(4); p = re.search(r'k="place" v="([^"]+)"', body); n = re.search(r'k="name" v="([^"]+)"', body)
        if not p or not n or p.group(1) not in RANK: continue
        x, z = geo.L(float(m.group(3)), float(m.group(2)))
        osm[n.group(1).replace('&apos;', "'").replace('&quot;', '"').replace('&amp;', '&')] = {'x': round(x), 'z': round(z), 'r': RANK[p.group(1)]}
MANO = json.load(open(os.path.join(ROOT, 'tools/zone.json'))); mano = MANO['zone']
Q = {n: dict(q) for n, q in osm.items()}
for n, q in mano.items(): Q.setdefault(n, {}).update({k: v for k, v in q.items() if k != 'perche'})

# ------------------------------------------------------------------ comuni
def comune(rid):
    t = ET.parse(scarica(f'https://api.openstreetmap.org/api/0.6/relation/{rid}/full', f'comune_{rid}.xml')).getroot()
    N = {n.get('id'): geo.L(float(n.get('lon')), float(n.get('lat'))) for n in t.findall('node')}
    W = {w.get('id'): [N[q.get('ref')] for q in w.findall('nd')] for w in t.findall('way')}
    R = next(q for q in t.findall('relation') if q.get('id') == str(rid))
    centro = [N[m.get('ref')] for m in R.findall('member') if m.get('role') == 'admin_centre']
    return unary_union(list(polygonize(unary_union([LineString(W[m.get('ref')]) for m in R.findall('member') if m.get('type') == 'way' and m.get('role') in ('outer', '')])))), centro[0]
AREA = box(X0 - FUORI, Z0 - FUORI, X1 + FUORI, Z1 + FUORI)
terra, centri = {}, {}
for n, rid in COMUNI.items():
    g, centri[n] = comune(rid)
    if g.intersection(MONDO).area > 1e5: terra[n] = g.intersection(AREA)   # Vado Ligure tocca il mondo solo per un angolo di strada
# griglia: comune di ogni cella (in mare: quello con la terra più vicina)
nx, nz = int((AREA.bounds[2] - AREA.bounds[0]) / CELLA), int((AREA.bounds[3] - AREA.bounds[1]) / CELLA)
GX, GZ = np.meshgrid(AREA.bounds[0] + (np.arange(nx) + 0.5) * CELLA, AREA.bounds[1] + (np.arange(nz) + 0.5) * CELLA)
nomi = list(terra); C = np.full((nz, nx), -1, np.int16)
for i, n in enumerate(nomi): C[shapely.contains_xy(terra[n], GX, GZ)] = i
_, (jz, jx) = ndimage.distance_transform_edt(C < 0, return_indices=True); C = C[jz, jx]
def poligoni(M):
    """maschera della griglia -> poligoni (rettangoli per riga, uniti)"""
    R = []
    for j in range(nz):
        q = np.flatnonzero(np.diff(np.r_[0, M[j].astype(np.int8), 0]))
        for a, b in zip(q[::2], q[1::2]): R.append(box(AREA.bounds[0] + a * CELLA, AREA.bounds[1] + j * CELLA, AREA.bounds[0] + b * CELLA, AREA.bounds[1] + (j + 1) * CELLA))
    return unary_union(R)
com = {n: poligoni(C == i) for i, n in enumerate(nomi)}
def semplifica(D, tol):
    """semplifica insieme poligoni vicini: i confini in comune restano in comune (niente fessure)"""
    K = list(D); L = [(k, g) for k in K for g in (D[k].geoms if hasattr(D[k], 'geoms') else [D[k]]) if g.geom_type == 'Polygon' and g.area > 3000]
    G = shapely.coverage_simplify([g for _, g in L], tol); out = {}
    for (k, _), g in zip(L, G): out.setdefault(k, []).append(g)
    return out

# ------------------------------------------------------------------ quartieri e frazioni
circ = [shapely.transform(shape(f['geometry']).buffer(0), lambda a: np.array([geo.L(x, y) for x, y in a])) for f in json.load(open(scarica(WFS, 'circoscrizioni.json')))['features']]
K = np.full((nz, nx), -1, np.int16)
for i, g in enumerate(circ): K[shapely.contains_xy(g, GX, GZ)] = i
_, (jz, jx) = ndimage.distance_transform_edt(K < 0, return_indices=True); K = np.where(C == nomi.index('Savona'), K[jz, jx], -1)
cella = lambda x, z: (int(np.clip((z - AREA.bounds[1]) / CELLA, 0, nz - 1)), int(np.clip((x - AREA.bounds[0]) / CELLA, 0, nx - 1)))
case = np.zeros((nz, nx), bool)
for f in json.load(open(os.path.join(DS, 'ctr_L8178.json')))['features']:
    g = f['geometry']; r = g['coordinates'][0] if g['type'] == 'Polygon' else g['coordinates'][0][0]
    P = np.array([geo.L(p[0], p[1]) for p in r]); case[cella(*P.mean(0))] = True
    for p in P: case[cella(*p)] = True
abitato = ndimage.distance_transform_edt(~case) * CELLA < CASE
Z = {n: q for n, q in Q.items() if n not in COMUNI and AREA.contains(Point(q['x'], q['z']))}
sedi = {n: ((Q[n]['x'], Q[n]['z']) if n in Q else tuple(map(round, centri[n]))) for n in nomi}
LZ = sorted(Z); best = np.where(K >= 0, CITTA, 1.0); chi = np.full((nz, nx), -1, np.int16)
def gara(i, x, z, R, oltre=0):
    j = cella(x, z); rap = np.hypot(GX - x, GZ - z) / R; ok = (rap < best) & ((C == C[j]) | bool(oltre))
    if K[j] >= 0: ok &= K == K[j]
    best[ok] = rap[ok]; chi[ok] = i; return nomi[C[j]]
for n, (x, z) in sedi.items():
    if n != 'Savona' and MONDO.contains(Point(x, z)): gara(-1, x, z, RAGGIO[0])
for i, n in enumerate(LZ):
    q = Z[n]; q['r'] = q['r'] or 1; q['c'] = gara(i, q['x'], q['z'], q.get('R') or RAGGIO[q['r']], q.get('oltre'))
pol = {}
tondo = lambda m: (lambda k: np.hypot(*np.mgrid[-k:k + 1, -k:k + 1]) <= k)(int(m / CELLA))
for i, n in enumerate(LZ):
    q = Z[n]; R = q.get('R') or RAGGIO[q['r']]; mia = chi == i; dd = np.hypot(GX - q['x'], GZ - q['z'])
    m = mia & (abitato | (dd < R * 0.3)); m = ndimage.binary_closing(m, tondo(60)) & mia; m = ndimage.binary_opening(m, tondo(20)) | (mia & (dd < 40))
    lab, _ = ndimage.label(m); k = lab[cella(q['x'], q['z'])]; m = lab == k if k else m
    pol[n] = ndimage.binary_fill_holes(m) & mia
dentro = lambda m: (m & (GX > X0) & (GX < X1) & (GZ > Z0) & (GZ < Z1)).sum() * CELLA * CELLA
via = [n for n in LZ if dentro(pol[n]) < 2e4]   # quasi tutte fuori dal mondo
SP = semplifica({n: poligoni(pol[n]) for n in LZ if n not in via}, 26.0); SC = semplifica(com, 22.0)
anello = lambda g: [int(round(v)) for xy in list(g.exterior.coords)[:-1] for v in xy]
def scritta(x, z, G, minimo):
    if MONDO.contains(Point(x, z)): return {}
    g = unary_union(G).intersection(MONDO); g = max(getattr(g, 'geoms', [g]), key=lambda v: v.area)
    if g.area < minimo: return {'e': 0}
    e = shapely.maximum_inscribed_circle(g, 5).coords[0]; return {'e': [round(e[0]), round(e[1])]}
out = []
for n in nomi:
    x, z = sedi[n]; out.append({'n': n, 'x': x, 'z': z, 'r': 0, 'c': n, **scritta(x, z, [terra[n]], 5e5), 'p': [anello(g) for g in SC[n]]})
for n in LZ:
    if n in via: continue
    q = Z[n]; out.append({'n': n, 'x': q['x'], 'z': q['z'], 'r': q['r'], 'c': q['c'], **scritta(q['x'], q['z'], SP[n], 0), 'p': [anello(g) for g in SP[n]]})
out.sort(key=lambda q: (q['r'], q['n']))
json.dump(out, open(os.path.join(ROOT, 'data/zones.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'zone,', os.path.getsize(os.path.join(ROOT, 'data/zones.json')), 'byte; fuori dal mondo:', ', '.join(via))
for q in out: print(' ', q['n'].ljust(24), q['r'], q['c'].ljust(20), q['x'], q['z'], '%.2f km2' % (sum(Polygon(np.reshape(a, (-1, 2))).area for a in q['p']) / 1e6), sum(len(a) // 2 for a in q['p']), 'punti', 'scritta %s' % q['e'] if 'e' in q else '')

# ------------------------------------------------------------------ luoghi: sulla strada più vicina al punto giusto
net = json.load(open(os.path.join(ROOT, 'data/net.json')))
def strada(x, z):
    b = (1e9,)
    for e in net['edges']:
        if e[3] > 8 or e[7] & 2: continue   # niente autostrada né gallerie
        P = np.asarray(e[9], float).reshape(-1, 3)[:, :2]; A, D = P[:-1], P[1:] - P[:-1]
        u = np.clip((([x, z] - A) * D).sum(1) / np.maximum((D * D).sum(1), 1e-9), 0, 1); q = A + D * u[:, None]; d = np.hypot(q[:, 0] - x, q[:, 1] - z); k = int(d.argmin())
        if d[k] < b[0]: b = (d[k], q[k], D[k], net['names'][e[2]])
    return b
for p in meta['places']:
    if p['n'] not in MANO['luoghi']: continue
    w = MANO['luoghi'][p['n']]; d, q, v, nome = strada(w['x'], w['z']); m = np.hypot(p['x'] - q[0], p['z'] - q[1])
    p.update(x=round(float(q[0]), 2), z=round(float(q[1]), 2), a=round(float(np.arctan2(v[0], v[1])), 3))
    if m > 1: print('  luogo', p['n'].ljust(32), 'spostato di %d m:' % m, p['x'], p['z'], 'in', nome or 'strada senza nome', '(a %d m dal punto)' % d)
json.dump(meta, open(os.path.join(ROOT, 'data/meta.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
