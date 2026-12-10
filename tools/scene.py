#!/usr/bin/env python3
"""Pipeline step 2: photo observations (notes/obs_*.py) + base.json -> scene/<pointId>.json + site/data/world.json"""
import json, math, os, glob, random, importlib.util, colorsys
import numpy as np
from shapely.geometry import Point, Polygon, LineString, MultiPolygon, shape, mapping
from shapely.ops import unary_union, substring
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = json.load(open(f'{ROOT}/work/base.json'))
OBS = {}
for f in sorted(glob.glob(f'{ROOT}/notes/obs_*.py')):
    spec = importlib.util.spec_from_file_location('o', f); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); OBS.update(m.OBS)
rng = random.Random(42)
core = shape(B['core']); context = shape(B['context'])
PLAY = core.buffer(6)
T = B['terrain']; TH = np.array(T['h'])
def ground(x, z):
    i = (x - T['x0']) / T['step']; j = (z - T['z0']) / T['step']
    i0 = int(max(0, min(T['nx'] - 2, math.floor(i)))); j0 = int(max(0, min(T['nz'] - 2, math.floor(j))))
    fi = min(1, max(0, i - i0)); fj = min(1, max(0, j - j0))
    return float(TH[j0, i0] * (1 - fi) * (1 - fj) + TH[j0, i0 + 1] * fi * (1 - fj) + TH[j0 + 1, i0] * (1 - fi) * fj + TH[j0 + 1, i0 + 1] * fi * fj)

# manual corrections derived from reading the photos (Street View snapped to the other carriageway of Piazza dei Mille)
ROAD_REF = {**{f'piazza-dei-mille-{i}': '119869515' for i in (1, 2, 3)}, **{f'piazza-dei-mille-{i}': '707164654' for i in (4, 5, 6)}}
PARKW = dict(par=2.2, perp=5.0, ang=4.6, moto=2.0, none=0.0)
ROADW = dict(primary=8.0, secondary=7.5, tertiary=7.0, residential=6.0, unclassified=5.5, service=4.5, living_street=5.0)

roads = {r['id']: r for r in B['roads'] if r['hw'] not in ('construction', 'proposed', 'track') and not r['tags'].get('bridge')}
RL = {k: LineString(r['line']) for k, r in roads.items()}

# ---------------- per point frames
pts = {p['id']: p for p in B['points']}
frames = {}
for pid, p in pts.items():
    if pid not in OBS or OBS[pid].get('facade'): continue
    P = Point(p['x'], p['z'])
    rid = ROAD_REF.get(pid) or min(RL, key=lambda k: RL[k].distance(P))
    L = RL[rid]; s = L.project(P); Q = L.interpolate(s)
    a = L.interpolate(max(0, s - 2)); b = L.interpolate(min(L.length, s + 2))
    tx, tz = b.x - a.x, b.y - a.y; n = math.hypot(tx, tz) or 1; tx, tz = tx / n, tz / n
    hx, hz = math.sin(math.radians(p['h'])), -math.cos(math.radians(p['h']))   # heading: 0 = north = -z
    if tx * hx + tz * hz < 0: tx, tz = -tx, -tz
    if abs(tx * hx + tz * hz) < 0.5: tx, tz = hx, hz   # road not aligned with heading: trust heading
    rx, rz = -tz, tx   # right-hand side (x east, z south, y up): right of forward
    frames[pid] = dict(rid=rid, s=s, sgn=1 if (b.x - a.x) * tx + (b.y - a.y) * tz > 0 else -1, x=Q.x, z=Q.y, fx=tx, fz=tz, rx=rx, rz=rz, o=OBS[pid])
def W(fr, d, off):
    return fr['x'] + fr['fx'] * d + fr['rx'] * off, fr['z'] + fr['fz'] * d + fr['rz'] * off

# ---------------- road extents (per road sample: left/right half widths in road direction)
road_obs = {}
for pid, fr in frames.items(): road_obs.setdefault(fr['rid'], []).append((fr['s'], pid))
asph_parts = []; road_info = []
for rid, r in roads.items():
    L = RL[rid]
    if not L.intersects(context) or L.length < 1: continue
    w0 = ROADW.get(r['hw'], 6.0)
    obs = sorted(road_obs.get(rid, []))
    n = max(2, int(L.length / 2) + 1); left, right = [], []
    for i in range(n):
        s = L.length * i / (n - 1)
        hl = hr = w0 / 2
        if obs:
            # interpolate width from nearest observations
            near = min(obs, key=lambda o: abs(o[0] - s)); fr = frames[near[1]]; o = fr['o']
            hl = hr = o['w'] / 2
            if abs(near[0] - s) < 12:
                sl, sr = ('L', 'R') if fr['sgn'] > 0 else ('R', 'L')
                hl += PARKW.get(o[sl].get('park', 'none'), 0); hr += PARKW.get(o[sr].get('park', 'none'), 0)
        left.append(hl); right.append(hr)
    # smooth extents
    for arr in (left, right):
        for _ in range(3):
            arr[:] = [arr[0]] + [(arr[i - 1] + 2 * arr[i] + arr[i + 1]) / 4 for i in range(1, len(arr) - 1)] + [arr[-1]]
    lp, rp = [], []
    for i in range(n):
        s = L.length * i / (n - 1)
        a = L.interpolate(max(0, s - 1)); b = L.interpolate(min(L.length, s + 1)); c = L.interpolate(s)
        tx, tz = b.x - a.x, b.y - a.y; m = math.hypot(tx, tz) or 1; tx, tz = tx / m, tz / m
        rx, rz = -tz, tx
        lp.append((c.x - rx * left[i], c.y - rz * left[i])); rp.append((c.x + rx * right[i], c.y + rz * right[i]))
    poly = Polygon(lp + rp[::-1]).buffer(0)
    caps = Point(L.coords[0]).buffer(min(left[0], right[0])) .union(Point(L.coords[-1]).buffer(min(left[-1], right[-1])))
    asph_parts.append(poly.union(caps))
    road_info.append(dict(id=rid, name=r['name'], hw=r['hw'], L=L, left=left, right=right, oneway=r['tags'].get('oneway') == 'yes', obs=obs))
# OSM parking lots
lots = []
for a in B['areas']:
    if a['kind'] in ('parking',) and a['tags'].get('parking') in ('surface', 'street_side', None):
        P = Polygon(a['ring']).buffer(0)
        if P.intersects(core): asph_parts.append(P); lots.append(P)
asphalt = unary_union(asph_parts).buffer(0.3).buffer(-0.3).intersection(context)

# ---------------- buildings
blds = []
for b in B['buildings']:
    P = Polygon(b['ring']).buffer(0)
    if P.is_empty: continue
    if P.geom_type == 'MultiPolygon': P = max(P.geoms, key=lambda g: g.area)
    blds.append(dict(src=b, P=P, obs=[], id=b['id']))
bl_union = unary_union([b['P'] for b in blds])
# green areas (OSM)
greens = []
for a in B['areas']:
    if a['kind'] in ('garden', 'playground', 'meadow', 'grass', 'park', 'recreation_ground', 'pitch', 'village_green', 'flowerbed'):
        P = Polygon(a['ring']).buffer(0)
        if P.intersects(context): greens.append(P)

# ---------------- place features from photo observations
trees, props, cars, stalls_lines, lines, zebras, hedges, scene_out = [], [], [], [], [], [], [], {}
CARCOL = ['#e8e8e8', '#1d1d1f', '#9aa0a6', '#5b6168', '#b3202a', '#1f3f7a', '#f0f0ea', '#c9c3b2', '#2e5e3a', '#7a1f2b', '#3b78c2', '#d9d9d9', '#404448', '#e0b400', '#ffffff', '#8c8f93']
def add_car(x, z, a, kind=None):
    if not PLAY.buffer(10).contains(Point(x, z)): return
    if bl_union.distance(Point(x, z)) < 1.3: return
    for c in cars[-40:]:
        if (c[0] - x) ** 2 + (c[1] - z) ** 2 < 2.6 ** 2: return
    cars.append([round(x, 2), round(z, 2), round(a, 3), rng.randrange(len(CARCOL)), kind if kind is not None else (0 if rng.random() < .55 else 1 if rng.random() < .6 else 2)])
for pid, fr in frames.items():
    o = fr['o']; hw = o['w'] / 2; placed = dict(trees=[], props=[], cars=0, stalls=0)
    span = (-10, 10)
    for side, sg in (('L', -1), ('R', 1)):
        so = o[side]; pk = so.get('park', 'none'); pw = PARKW.get(pk, 0); curb = hw + pw
        # parking stalls + cars
        if pk in ('par', 'perp', 'ang'):
            step = dict(par=5.6, perp=2.5, ang=2.8)[pk]
            d = span[0] + rng.random() * step
            col = so.get('pc', 'white')
            while d < span[1]:
                cx, cz = W(fr, d, sg * (hw + pw / 2))
                ok = asphalt.buffer(0.5).contains(Point(cx, cz)) and bl_union.distance(Point(cx, cz)) > 1.2
                if ok:
                    ang = math.atan2(fr['fx'], fr['fz'])  # yaw so that local +z points along road
                    if pk == 'perp': ang += math.pi / 2
                    if pk == 'ang': ang += sg * 0.9
                    # stall outline (white/blue lines): two side lines per stall
                    if pk == 'par':
                        a1 = W(fr, d - step / 2, sg * hw); a2 = W(fr, d - step / 2, sg * curb)
                    else:
                        a1 = W(fr, d - step / 2, sg * hw); a2 = W(fr, d - step / 2 + (sg * 0 if pk == 'perp' else 1.2), sg * curb)
                    stalls_lines.append(dict(p=[a1, a2], c=col)); placed['stalls'] += 1
                    if rng.random() < 0.78:
                        add_car(cx, cz, ang + (math.pi if rng.random() < .5 and pk != 'par' else 0)); placed['cars'] += 1
                d += step
            # long edge line of parking lane
            if pk == 'par':
                stalls_lines.append(dict(p=[W(fr, span[0], sg * hw), W(fr, span[1], sg * hw)], c=col))
        elif pk == 'moto':
            for k in range(6):
                d = -6 + k * 1.2
                props.append([*[round(v, 2) for v in W(fr, d, sg * (hw + 1.0))], round(math.atan2(fr['fx'], fr['fz']) + math.pi / 2, 2), 'moto'])
        # trees
        green = so.get('green')
        for (d, kind) in so.get('trees', []):
            off = curb + (0.8 if not green else max(so.get('sw', 1.5), 1.5) + 1.5)
            if so.get('sw', 1.5) == 0 and pk == 'perp': off = hw + pw * 0.5 + 0.2  # trees between stalls (median)
            x, z = W(fr, d, sg * off)
            if bl_union.buffer(1.0).contains(Point(x, z)):
                x, z = W(fr, d, sg * (curb + 0.6))
            trees.append([round(x, 2), round(z, 2), kind, round(0.85 + rng.random() * 0.35, 2), pid]); placed['trees'].append(kind)
        # props
        for (kind, d) in so.get('obj', []):
            off = curb + 0.5
            x, z = W(fr, d, sg * off); ang = math.atan2(fr['fx'], fr['fz'])
            if kind in ('hedge', 'fence', 'wall', 'railing', 'hoarding'):
                ho = curb + so.get('sw', 1.5) + (0.3 if kind != 'railing' else -so.get('sw', 1.5) + 0.25)
                a1 = W(fr, d - 6, sg * ho); a2 = W(fr, d + 6, sg * ho)
                hedges.append(dict(p=[[round(v, 2) for v in a1], [round(v, 2) for v in a2]], k=kind))
            elif kind in ('flowerbed',):
                hedges.append(dict(p=[[round(v, 2) for v in W(fr, d - 8, sg * (curb + 1.4))], [round(v, 2) for v in W(fr, d + 8, sg * (curb + 1.4))]], k='flowerbed'))
            elif kind in ('playground',):
                x, z = W(fr, d, sg * (curb + 10)); props.append([round(x, 2), round(z, 2), round(ang, 2), 'playground'])
            elif kind == 'arch':
                x, z = W(fr, d, sg * (curb + so.get('sw', 2) + 0.5)); props.append([round(x, 2), round(z, 2), round(ang, 2), 'arch'])
            else:
                props.append([round(x, 2), round(z, 2), round(ang, 2), kind])
            placed['props'].append(kind)
        # assign building observations to nearest buildings on that side
        cands = []
        for bi, b in enumerate(blds):
            c = b['P'].centroid; vx, vz = c.x - fr['x'], c.y - fr['z']
            dd = vx * fr['fx'] + vz * fr['fz']; oo = (vx * fr['rx'] + vz * fr['rz']) * sg
            if oo > 0 and -14 < dd < 26 and b['P'].distance(Point(fr['x'], fr['z'])) < 22:
                ext = b['P'].distance(Point(W(fr, max(-8, min(16, dd)), 0)))
                cands.append((ext + abs(dd - 4) * 0.25, bi))
        cands.sort()
        for k, ob in enumerate(so.get('b', [])):
            if k < len(cands):
                blds[cands[k][1]]['obs'].append(dict(pid=pid, side=side, rank=k, **ob))
        placed.setdefault('buildings', []).extend(blds[c[1]]['id'] for c in cands[:len(so.get('b', []))])
    # crosswalks
    for d in o.get('x', []):
        x, z = W(fr, d, 0)
        # total width across road at this spot
        zebras.append([round(x, 2), round(z, 2), round(math.atan2(fr['fx'], fr['fz']), 3), round(o['w'] + 0.5, 1)])
    if o.get('roundabout'):
        x, z = W(fr, o['roundabout'], 0); props.append([round(x, 2), round(z, 2), 0, 'roundabout'])
    scene_out[pid] = dict(id=pid, street=pts[pid]['street'], lat=pts[pid]['lat'], lng=pts[pid]['lng'], heading=pts[pid]['h'],
                          photos=[ph['file'] for ph in pts[pid]['photos']], road_ref=fr['rid'], frame=dict(x=round(fr['x'], 2), z=round(fr['z'], 2), fx=round(fr['fx'], 3), fz=round(fr['fz'], 3)),
                          observations=o, placed=placed)
# facade-only photos
for pid in ('centro-86', 'centro-189'):
    p = pts[pid]; P = Point(p['x'], p['z'])
    bi = min(range(len(blds)), key=lambda i: blds[i]['P'].distance(P))
    blds[bi]['obs'].insert(0, dict(pid=pid, side='F', rank=-1, **OBS[pid]['b']))
    scene_out[pid] = dict(id=pid, street=p['street'], photos=[ph['file'] for ph in p['photos']], observations=OBS[pid], placed=dict(buildings=[blds[bi]['id']]))

# OSM trees (inside play area) not duplicating photo trees
for n in B['nodes']:
    if n['k'] == 'natural=tree' and PLAY.buffer(15).contains(Point(n['x'], n['z'])):
        if all((t[0] - n['x']) ** 2 + (t[1] - n['z']) ** 2 > 16 for t in trees) and not bl_union.contains(Point(n['x'], n['z'])):
            kind = 'pine' if n['tags'].get('leaf_type') == 'needleleaved' else 'holm_oak' if n['tags'].get('leaf_type') == 'broadleaved' else 'plane'
            trees.append([n['x'], n['z'], kind, round(0.9 + rng.random() * 0.3, 2), 'osm'])
# trees from orthophoto canopy (positions only) inside green areas / open ground of the play area
try:
    from roofcolor import tree_candidates
    carriage = unary_union([ri['L'].buffer(2.5) for ri in road_info])
    excl = unary_union([bl_union.buffer(1.5), carriage, asphalt.buffer(0.8)])
    region = PLAY.buffer(8)
    cand = tree_candidates(B, region, excl)
    n0 = len(trees)
    for x, z in cand:
        if all((t[0] - x) ** 2 + (t[1] - z) ** 2 > 20 for t in trees):
            kind = 'pine' if rng.random() < 0.25 else ('holm_oak' if rng.random() < 0.5 else 'plane')
            trees.append([round(x, 2), round(z, 2), kind, round(0.8 + rng.random() * 0.35, 2), 'ortho'])
    print('ortho trees', len(trees) - n0)
except Exception as e:
    print('ortho trees failed', e)
# OSM lamp posts / benches / bins
for n in B['nodes']:
    k = {'highway=street_lamp': 'lamp', 'amenity=bench': 'bench', 'amenity=waste_basket': 'bin', 'amenity=recycling': 'bin', 'amenity=fountain': 'fountain', 'amenity=drinking_water': 'fountain_small'}.get(n['k'])
    if k and PLAY.contains(Point(n['x'], n['z'])): props.append([n['x'], n['z'], 0, k])
# keep poles/bins/benches off the asphalt: push them just past the nearest asphalt edge (onto the sidewalk)
from shapely.ops import nearest_points
moved = 0; abound = asphalt.boundary
for pr in props:
    if pr[3] in ('roundabout', 'arch', 'playground', 'moto', 'bike', 'umbrella'): continue
    P = Point(pr[0], pr[1])
    if not asphalt.contains(P): continue
    q = nearest_points(abound, P)[0]; dx, dz = q.x - pr[0], q.y - pr[1]; n = math.hypot(dx, dz)
    if n < 1e-3 or n > 6: continue
    pr[0] = round(q.x + dx / n * 0.5, 2); pr[1] = round(q.y + dz / n * 0.5, 2); moved += 1
print('props moved off asphalt', moved)
# cars in OSM parking lots: perpendicular rows
for P in lots:
    if P.area < 60: continue
    mrr = P.minimum_rotated_rectangle; cs = list(mrr.exterior.coords)
    e1 = (cs[1][0] - cs[0][0], cs[1][1] - cs[0][1]); e2 = (cs[2][0] - cs[1][0], cs[2][1] - cs[1][1])
    if math.hypot(*e1) < math.hypot(*e2): e1, e2 = e2, e1
    ux, uz = e1[0] / math.hypot(*e1), e1[1] / math.hypot(*e1); vx, vz = -uz, ux
    c = P.centroid; L1 = math.hypot(*e1); L2 = math.hypot(*e2)
    rows = []
    v = -L2 / 2 + 2.6
    while v < L2 / 2 - 2.4:
        rows.append(v); v += 5.2 if len(rows) % 2 else 6.0 + 5.2 - 5.2
        if len(rows) % 2 == 0: v += 0.8
    for ri, v in enumerate(rows):
        u = -L1 / 2 + 1.4
        while u < L1 / 2 - 1.2:
            x, z = c.x + ux * u + vx * v, c.y + uz * u + vz * v
            if P.buffer(-0.8).contains(Point(x, z)):
                a1 = (x - ux * 1.25 - vx * 2.4, z - uz * 1.25 - vz * 2.4); a2 = (x - ux * 1.25 + vx * 2.4, z - uz * 1.25 + vz * 2.4)
                stalls_lines.append(dict(p=[a1, a2], c='blue'))
                if rng.random() < 0.8: add_car(x, z, math.atan2(vx, vz) + (math.pi if ri % 2 else 0))
            u += 2.5

# ---------------- road markings
for ri in road_info:
    L = ri['L']; ln = L.intersection(PLAY)
    if ln.is_empty: continue
    segs = [ln] if ln.geom_type == 'LineString' else [g for g in getattr(ln, 'geoms', []) if g.geom_type == 'LineString']
    for g in segs:
        if g.length < 4: continue
        if not ri['oneway'] and ri['hw'] in ('primary', 'secondary', 'residential', 'tertiary', 'unclassified') and ri['hw'] != 'service':
            lines.append(dict(p=[[round(x, 2), round(z, 2)] for x, z in g.coords], c='white', dash=[3, 3] if ri['hw'] != 'primary' else [4.5, 2], w=0.12))
        # edge lines (offset 0.4 inside carriageway w/2) for primary
        if ri['hw'] == 'primary':
            for sgn in (-1, 1):
                off = g.parallel_offset(3.4, 'left' if sgn < 0 else 'right')
                if not off.is_empty and off.geom_type == 'LineString':
                    lines.append(dict(p=[[round(x, 2), round(z, 2)] for x, z in off.coords], c='white', dash=None, w=0.12))

# ---------------- ground layers
greens_u = unary_union(greens).intersection(context) if greens else Polygon()
# green strips beside roads where photos show parks/hedges
side_green = []
for pid, fr in frames.items():
    o = fr['o']
    for side, sg in (('L', -1), ('R', 1)):
        so = o[side]
        if so.get('green'):
            curb = o['w'] / 2 + PARKW.get(so.get('park', 'none'), 0)
            a = W(fr, -11, sg * (curb + so.get('sw', 1.5))); b = W(fr, 11, sg * (curb + so.get('sw', 1.5)))
            c = W(fr, 11, sg * (curb + so.get('sw', 1.5) + 14)); d = W(fr, -11, sg * (curb + so.get('sw', 1.5) + 14))
            side_green.append(Polygon([a, b, c, d]))
green_all = unary_union([greens_u] + side_green).difference(asphalt.buffer(1.2)).difference(bl_union.buffer(0.5)).intersection(context)
paved_region = context
pave = paved_region.difference(asphalt).difference(bl_union).difference(green_all)

def polys(g, minarea=1.0, simp=0.15):
    out = []
    if g.is_empty: return out
    gs = [g] if g.geom_type == 'Polygon' else [x for x in getattr(g, 'geoms', []) if x.geom_type == 'Polygon']
    for p in gs:
        p = p.simplify(simp)
        if p.is_empty or p.area < minarea: continue
        if p.geom_type != 'Polygon': continue
        out.append(dict(o=[[round(x, 2), round(z, 2)] for x, z in list(p.exterior.coords)[:-1]],
                        h=[[[round(x, 2), round(z, 2)] for x, z in list(r.coords)[:-1]] for r in p.interiors if Polygon(r).area > 0.5]))
    return out

# ---------------- building attributes
PALETTE = ['#e3a98f', '#e8d49a', '#ead7bc', '#d9927a', '#efe3c6', '#e2c27a', '#dca07f', '#c98272', '#eee5d6', '#e6cf9a', '#f0e6d8', '#d79a6a']
# roof colour from reference orthophoto (used only to pick a colour; imagery itself is not published)
import sys
sys.path.insert(0, os.path.dirname(__file__))
try:
    from roofcolor import roof_colors
    RC = roof_colors(B, [b['P'] for b in blds])
except Exception as e:
    print('roof colours unavailable', e); RC = [None] * len(blds)
out_b = []
cnt_obs = 0
for i, b in enumerate(blds):
    s = b['src']; P = b['P']
    detail = P.distance(core) < 2
    ob = sorted(b['obs'], key=lambda o: o['rank'])[0] if b['obs'] else None
    if ob: cnt_obs += 1
    h = s['h']
    rnd = random.Random(int(''.join(ch for ch in s['id'] if ch.isdigit())[-6:] or 1))
    col = ob['c'] if ob else PALETTE[rnd.randrange(len(PALETTE))]
    shut = (ob.get('sh') if ob else rnd.choice(['green', 'green', 'brown'])) or 'green'
    gf = 'plain'
    if ob:
        if ob.get('arc'): gf = 'arc'
        elif ob.get('shop'): gf = 'shop'
        elif ob.get('garage'): gf = 'garage'
    else:
        gf = rnd.choice(['plain', 'shop', 'garage', 'plain'])
    rc = RC[i]
    roof = 'flat'
    if rc is not None:
        r_, g_, b_ = rc; hh, ll, ss = colorsys.rgb_to_hls(r_ / 255, g_ / 255, b_ / 255)
        if (hh < 0.08 or hh > 0.95) and ss > 0.25 and r_ > g_ + 18: roof = 'hip'
    ridge = None
    if roof == 'hip':
        k = min(3.0, math.sqrt(P.area) * 0.22)
        ins = P.buffer(-k, join_style=2)
        if ins.is_empty or ins.geom_type != 'Polygon' or ins.area < 4 or len(ins.exterior.coords) != len(P.simplify(0.3).exterior.coords): ridge = None
        if ins.geom_type == 'Polygon' and not ins.is_empty and ins.area > 3: ridge = [[round(x, 2), round(z, 2)] for x, z in list(ins.exterior.coords)[:-1]]
        else: roof = 'flat'
    out_b.append(dict(id=s['id'], r=[[round(x, 2), round(z, 2)] for x, z in list(P.simplify(0.2).exterior.coords)[:-1]], b=round(s['base'], 2), h=round(h, 2),
                      c=col, sh=0 if shut == 'green' else 1, gf=gf, gfc=(ob or {}).get('gf'), bal=1 if (ob is None and rnd.random() < .7) or (ob and ob.get('bal')) else 0,
                      awn=(ob or {}).get('awn'), roof=roof, rc='#%02x%02x%02x' % tuple(rc) if rc else '#9a8f84', ridge=ridge, d=1 if detail else 0, obs=ob['pid'] if ob else None,
                      fl=ob.get('f') if ob else None))

# facade texture crops (ground floor) for the two facade photos
try:
    from facade_crops import make as make_crops
    crops = make_crops(f'{ROOT}/site/tex')
    for pid, cinfo in crops.items():
        p = pts[pid]; P = Point(p['x'], p['z'])
        bi = min(range(len(blds)), key=lambda i: blds[i]['P'].distance(P)); ob = out_b[bi]
        r = ob['r']; area = sum(r[i][0] * r[(i + 1) % len(r)][1] - r[(i + 1) % len(r)][0] * r[i][1] for i in range(len(r))) / 2
        rr = r if area > 0 else r[::-1]
        best = None
        for i in range(len(rr)):
            (x1, z1), (x2, z2) = rr[i], rr[(i + 1) % len(rr)]; L = math.hypot(x2 - x1, z2 - z1)
            if L < 3: continue
            nx, nz = (z2 - z1) / L, -(x2 - x1) / L; mx, mz = (x1 + x2) / 2, (z1 + z2) / 2
            facing = (p['x'] - mx) * nx + (p['z'] - mz) * nz
            d = LineString([(x1, z1), (x2, z2)]).distance(P)
            if facing > -0.5 and (best is None or d < best[0]): best = (d, i)
        if best: ob['tex'] = cinfo['tex']; ob['texw'] = cinfo['w']; ob['tw'] = [round(v, 2) for v in rr[best[1]]] 
    print('facade crops', len(crops))
except Exception as e:
    print('facade crops failed', e)

# street labels for HUD/minimap
labels = []
for ri in road_info:
    g = ri['L'].intersection(core)
    if ri['name'] and not g.is_empty and g.length > 20:
        labels.append(dict(n=ri['name'], p=[[round(x, 1), round(z, 1)] for x, z in (g.coords if g.geom_type == 'LineString' else max(g.geoms, key=lambda q: q.length).coords)]))

spawn_fr = frames['piazza-dei-mille-5']
spawn = dict(x=round(spawn_fr['x'], 2), z=round(spawn_fr['z'], 2), a=round(math.atan2(spawn_fr['fx'], spawn_fr['fz']), 3))
coreP = core if core.geom_type == 'Polygon' else max(core.geoms, key=lambda g: g.area)
world = dict(v=1, origin=B['origin'], play=[[round(x, 1), round(z, 1)] for x, z in list(PLAY.simplify(0.5).exterior.coords)[:-1]] if PLAY.geom_type == 'Polygon' else None,
             core=[[round(x, 1), round(z, 1)] for x, z in list(coreP.exterior.coords)[:-1]],
             terrain=dict(x0=T['x0'], z0=T['z0'], step=T['step'], nx=T['nx'], nz=T['nz'], h=[round(v, 2) for row in T['h'] for v in row]),
             buildings=out_b, asphalt=polys(asphalt), pave=polys(pave), green=polys(green_all, 2.0),
             lines=lines + [dict(p=[[round(a, 2), round(b_, 2)] for a, b_ in s_['p']], c=s_['c'], dash=None, w=0.1) for s_ in stalls_lines],
             zebras=zebras, cars=cars, carcol=CARCOL, trees=[t[:4] for t in trees], props=props, hedges=hedges, labels=labels, spawn=spawn,
             points=[dict(id=pid, x=round(fr['x'], 1), z=round(fr['z'], 1)) for pid, fr in frames.items()])
os.makedirs(f'{ROOT}/site/data', exist_ok=True)
json.dump(world, open(f'{ROOT}/site/data/world.json', 'w'), separators=(',', ':'))
os.makedirs(f'{ROOT}/scene', exist_ok=True)
for pid, so in scene_out.items():
    json.dump(so, open(f'{ROOT}/scene/{pid}.json', 'w'), indent=1, ensure_ascii=False)
import collections
stats = dict(points=len(scene_out), photos=sum(len(s['photos']) for s in scene_out.values()), buildings=len(out_b), detail_buildings=sum(b['d'] for b in out_b),
             buildings_with_photo_obs=cnt_obs, trees=len(trees), trees_from_photos=sum(1 for t in trees if t[4] not in ('osm','ortho')), trees_from_osm=sum(1 for t in trees if t[4]=='osm'), trees_from_ortho=sum(1 for t in trees if t[4]=='ortho'), tree_kinds=dict(collections.Counter(t[2] for t in trees)),
             stalls=len(stalls_lines), cars=len(cars), props=dict(collections.Counter(p[3] for p in props)), zebras=len(zebras), hedges=len(hedges),
             asphalt_m2=round(asphalt.area), green_m2=round(green_all.area), hip_roofs=sum(1 for b in out_b if b['roof'] == 'hip'))
json.dump(stats, open(f'{ROOT}/work/stats.json', 'w'), indent=1)
print(json.dumps(stats, indent=1)); print('world.json', os.path.getsize(f'{ROOT}/site/data/world.json') // 1024, 'KB')
