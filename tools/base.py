#!/usr/bin/env python3
"""Pipeline step 1: map base -> work/base.json (local metric coords).
Sources: Regione Liguria CTR 1:5000 II ed. 3D (WFS M2237:L8178 edificato, quota gronda in Z),
DTM Liguria 5 m (WCS M2056), OpenStreetMap API /map (roads, sidewalks, trees, parking, crossings)."""
import json, glob, math, os, sys
import xml.etree.ElementTree as ET
import numpy as np, tifffile
from shapely.geometry import Point, Polygon, LineString, MultiPolygon, mapping, shape
from shapely.ops import unary_union

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src-foto'); DS = os.path.join(ROOT, 'data-src'); OUT = os.path.join(ROOT, 'work')
MARGIN = 30.0

# ---- photo points
pts = []
for f in sorted(glob.glob(f'{SRC}/data/scatti/*.json')):
    d = json.load(open(f))
    if d['photos']:
        pts.append(dict(id=d['id'], street=d['streetName'], lat=d['coordinates']['lat'], lng=d['coordinates']['lng'], h=d['heading'],
                        photos=[dict(file=p['file'], role=p['role']) for p in d['photos']]))
for f in sorted(glob.glob(f'{SRC}/data/facciate/*.json')):
    d = json.load(open(f))
    if d['photos']:
        pts.append(dict(id=d['facadeId'], street=d['street'], lat=d['coordinates']['lat'], lng=d['coordinates']['lng'], h=None,
                        photos=[dict(file=p['file'], role=('avanti' if 'avanti' in p['file'] else 'indietro' if 'indietro' in p['file'] else 'facciata')) for p in d['photos']]))
LAT0 = round(sum(p['lat'] for p in pts) / len(pts), 6); LNG0 = round(sum(p['lng'] for p in pts) / len(pts), 6)
KX = math.cos(math.radians(LAT0)) * 111320.0; KZ = 110574.0
def L(lng, lat): return ((lng - LNG0) * KX, -(lat - LAT0) * KZ)   # x east, z south (three.js)
for p in pts: p['x'], p['z'] = [round(v, 2) for v in L(p['lng'], p['lat'])]

core = unary_union([Point(p['x'], p['z']).buffer(MARGIN, 16) for p in pts])
# also connect consecutive points of the same street so the band is continuous
bands = []
by = {}
for p in pts:
    s = p['id'].rsplit('-', 1)
    if s[1].isdigit(): by.setdefault(s[0], []).append((int(s[1]), p))
for k, arr in by.items():
    arr.sort()
    for (n1, a), (n2, b) in zip(arr, arr[1:]):
        if n2 - n1 <= 1 and math.hypot(a['x'] - b['x'], a['z'] - b['z']) < 40:
            bands.append(LineString([(a['x'], a['z']), (b['x'], b['z'])]).buffer(MARGIN, 8))
core = unary_union([core] + bands).simplify(1.0)
context = core.buffer(60, 8)

# ---- DTM
t = tifffile.TiffFile(f'{DS}/dtm.tif'); pg = t.pages[0]
tr = pg.tags['ModelTransformationTag'].value
dem = pg.asarray().astype(float); dem[dem < -1000] = np.nan
dlng, lng0, dlat, lat0 = tr[0], tr[3], tr[5], tr[7]
def dem_at(lng, lat):
    c = (lng - lng0) / dlng - 0.5; r = (lat - lat0) / dlat - 0.5
    c0, r0 = int(math.floor(c)), int(math.floor(r)); fc, fr = c - c0, r - r0
    v = dem[r0:r0 + 2, c0:c0 + 2]
    return float(v[0, 0] * (1 - fc) * (1 - fr) + v[0, 1] * fc * (1 - fr) + v[1, 0] * (1 - fc) * fr + v[1, 1] * fc * fr)
# terrain grid in local coords, 5 m, smoothed (DTM is integer metres)
minx, minz, maxx, maxz = context.bounds
GS = 5.0
gx0, gz0 = math.floor(minx / GS) * GS, math.floor(minz / GS) * GS
nx, nz = int((maxx - gx0) / GS) + 2, int((maxz - gz0) / GS) + 2
grid = np.zeros((nz, nx))
for j in range(nz):
    for i in range(nx):
        x, z = gx0 + i * GS, gz0 + j * GS
        grid[j, i] = dem_at(LNG0 + x / KX, LAT0 - z / KZ)
for _ in range(3):  # light smoothing of integer steps
    g = grid.copy(); g[1:-1, 1:-1] = (grid[1:-1, 1:-1] * 4 + grid[:-2, 1:-1] + grid[2:, 1:-1] + grid[1:-1, :-2] + grid[1:-1, 2:]) / 8; grid = g
def ground(x, z):
    i = (x - gx0) / GS; j = (z - gz0) / GS
    i0, j0 = int(max(0, min(nx - 2, math.floor(i)))), int(max(0, min(nz - 2, math.floor(j)))); fi, fj = min(1, max(0, i - i0)), min(1, max(0, j - j0))
    return float(grid[j0, i0] * (1 - fi) * (1 - fj) + grid[j0, i0 + 1] * fi * (1 - fj) + grid[j0 + 1, i0] * (1 - fi) * fj + grid[j0 + 1, i0 + 1] * fi * fj)

# ---- OSM
osm = ET.parse(f'{DS}/osm.xml').getroot()
nodes = {n.get('id'): (float(n.get('lon')), float(n.get('lat')), {t.get('k'): t.get('v') for t in n.iter('tag')}) for n in osm.iter('node')}
ways = []
for w in osm.iter('way'):
    tags = {t.get('k'): t.get('v') for t in w.iter('tag')}
    ids = [nd.get('ref') for nd in w.iter('nd')]
    ways.append((w.get('id'), tags, [L(nodes[i][0], nodes[i][1]) for i in ids if i in nodes], ids))

# ---- buildings (Liguria CTR, gronda in Z)
bl = json.load(open(f'{DS}/topo_L8178.json'))
osm_b = [(Polygon(c), tg) for _, tg, c, _ in ways if 'building' in tg and len(c) >= 4]
buildings = []
for f in bl['features']:
    g = f['geometry']; polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    for poly in polys:
        ring = poly[0]
        loc = [L(c[0], c[1]) for c in ring]
        P = Polygon(loc)
        if not P.is_valid: P = P.buffer(0)
        if P.area < 6 or not P.intersects(context): continue
        gr = float(np.median([c[2] for c in ring]))
        gmin = min(ground(x, z) for x, z in loc); gmax = max(ground(x, z) for x, z in loc)
        h = gr - gmin
        src = 'ctr-gronda'
        if not (2.2 < h < 40):
            h = 9.0; src = 'default'
        lv = None
        for OP, tg in osm_b:
            if OP.is_valid and OP.intersection(P).area > 0.5 * P.area and tg.get('building:levels'):
                lv = int(tg['building:levels'])
        ext = list(P.exterior.coords) if P.geom_type == 'Polygon' else list(max(P.geoms, key=lambda q: q.area).exterior.coords)
        buildings.append(dict(id=f['id'].split('.')[-1], uso=f['properties'].get('def_cat_uso'), ring=[[round(x, 2), round(z, 2)] for x, z in ext],
                              base=round(gmin, 2), top=round(gr, 2), h=round(h, 2), hsrc=src, osm_levels=lv,
                              detail=bool(P.distance(core) < 4), cx=round(P.centroid.x, 2), cz=round(P.centroid.y, 2), area=round(P.area, 1)))
# manufatti (small structures)
for f in json.load(open(f'{DS}/topo_L8177.json'))['features']:
    pass

# ---- roads etc
roads, footways, areas, trees, nodes_feat = [], [], [], [], []
for wid, tg, c, ids in ways:
    if len(c) < 2: continue
    ls = LineString(c)
    if not ls.intersects(context): continue
    if 'highway' in tg and tg['highway'] not in ('footway', 'steps', 'path', 'cycleway', 'pedestrian') and 'area' not in tg:
        roads.append(dict(id=wid, name=tg.get('name'), hw=tg['highway'], tags={k: v for k, v in tg.items() if k.startswith(('lanes', 'oneway', 'sidewalk', 'parking', 'width', 'surface', 'service', 'bridge', 'layer', 'lane_markings'))}, line=[[round(x, 2), round(z, 2)] for x, z in c]))
    elif 'highway' in tg:
        closed = ids[0] == ids[-1] and len(c) >= 4
        footways.append(dict(id=wid, name=tg.get('name'), hw=tg['highway'], fw=tg.get('footway'), area=closed and (tg.get('area') == 'yes' or tg['highway'] == 'pedestrian'), line=[[round(x, 2), round(z, 2)] for x, z in c]))
    elif any(k in tg for k in ('amenity', 'leisure', 'landuse', 'natural', 'area:highway', 'place')) and ids[0] == ids[-1] and len(c) >= 4:
        kind = tg.get('amenity') or tg.get('leisure') or tg.get('landuse') or tg.get('natural') or ('ah:' + tg.get('area:highway', '')) or tg.get('place')
        areas.append(dict(id=wid, kind=kind, name=tg.get('name'), tags={k: v for k, v in tg.items() if k.startswith(('parking', 'amenity', 'surface', 'leisure'))}, ring=[[round(x, 2), round(z, 2)] for x, z in c]))
    elif tg.get('barrier') in ('retaining_wall', 'wall', 'fence', 'guard_rail', 'hedge'):
        footways.append(dict(id=wid, name=None, hw='barrier:' + tg['barrier'], fw=None, area=False, line=[[round(x, 2), round(z, 2)] for x, z in c]))
for nid, (lng, lat, tg) in nodes.items():
    if not tg: continue
    x, z = L(lng, lat)
    if not context.contains(Point(x, z)): continue
    k = None
    for key in ('natural', 'highway', 'amenity', 'barrier', 'man_made', 'leisure', 'shop', 'tourism'):
        if key in tg: k = f'{key}={tg[key]}'; break
    if k: nodes_feat.append(dict(id=nid, k=k, name=tg.get('name'), x=round(x, 2), z=round(z, 2), tags={a: b for a, b in tg.items() if a in ('leaf_type', 'genus', 'species', 'crossing', 'crossing:markings', 'kerb')}))

out = dict(origin=dict(lat=LAT0, lng=LNG0, kx=KX, kz=KZ), margin=MARGIN,
           core=mapping(core), context=mapping(context),
           terrain=dict(x0=gx0, z0=gz0, step=GS, nx=nx, nz=nz, h=[[round(v, 2) for v in row] for row in grid]),
           points=pts, buildings=buildings, roads=roads, footways=footways, areas=areas, nodes=nodes_feat)
os.makedirs(OUT, exist_ok=True)
json.dump(out, open(f'{OUT}/base.json', 'w'))
print('points', len(pts), 'buildings', len(buildings), 'detail', sum(b['detail'] for b in buildings), 'roads', len(roads), 'footways', len(footways), 'areas', len(areas), 'nodes', len(nodes_feat))
import collections
print(collections.Counter(b['hsrc'] for b in buildings), 'h range', min(b['h'] for b in buildings), max(b['h'] for b in buildings))
print(collections.Counter(n['k'] for n in nodes_feat).most_common(25))
print('terrain', grid.min(), grid.max(), nx, nz)
