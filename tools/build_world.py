#!/usr/bin/env python3
"""Albisola 3D – generatore del mondo.

Unisce i dati aperti (CTR 3D Regione Liguria con quota di gronda, DTM 5 m, OpenStreetMap)
con gli "indizi" letti dalle foto (tools/indizi_foto.py: colori dei palazzi, persiane, negozi,
parcheggi, alberi, marciapiedi per lato di strada; delle foto si usano solo posizione e direzione)
e con il DB Topografico della Regione (quote 3D di strade, ponti e binari). Scrive il mondo a riquadri:

  data/meta.json          indice, origine, luoghi, profili delle vie
  data/far.json           rilievo a 20 m di tutta l'area + volumi semplici degli edifici (serve agli altri strumenti, il gioco non lo scarica)
  data/t/<i>_<j>.json     riquadro vicino: altezze 2.5 m, edifici, tetti, strisce, alberi, auto, arredo
  data/t/<i>_<j>.png      riquadro vicino: mappa superfici (R asfalto e G pavimentazione come distanza dal bordo, B prato)

Poi tools/mappa.py ricava dai riquadri la mappa (data/map/) e, per ultimo di tutti, tools/lontano.py il mondo visto da lontano (data/lontano.bin,
alberi.bin, suolo.webp, fondo.jpg, luci.png): va rifatto a ogni cambio di data/t, se no da lontano si vede un'altra versione (--prova lo controlla).
"""
import json, math, os, sys, glob, hashlib, collections, time
import numpy as np
from scipy import ndimage
import shapely
from shapely import STRtree
from shapely.geometry import Point, Polygon, LineString, MultiPolygon, MultiLineString, GeometryCollection, box
from shapely.ops import unary_union, substring, polygonize, linemerge
from PIL import Image, ImageDraw, ImageFilter
import geo, osmload, fonti_extra, livelli
import bosco as terreno_bosco   # (gt61) prato o sottobosco sotto gli alberi

T0 = time.time()
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DS = os.path.join(ROOT, 'data-src'); OUT = os.path.join(ROOT, 'data')
TILE, GS, TPX = geo.TILE, geo.GS, geo.TPX
X0, Z0, NTX, NTZ = geo.world_grid()
NX, NZ = int(NTX * TILE / GS) + 1, int(NTZ * TILE / GS) + 1
CPT = int(TILE / GS)  # celle per riquadro (80)
def log(*a): print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)

def hr(*k):
    """numero pseudo-casuale stabile in [0,1) da una chiave"""
    return int.from_bytes(hashlib.md5('|'.join(map(str, k)).encode()).digest()[:4], 'little') / 4294967296.0
def pick(lst, *k):
    return lst[int(hr(*k) * len(lst)) % len(lst)]
def wpick(pairs, *k):
    r = hr(*k) * sum(w for _, w in pairs)
    for v, w in pairs:
        r -= w
        if r <= 0: return v
    return pairs[-1][0]
def hexi(c):
    c = c.lstrip('#'); return int(c, 16)
def jitter(c, *k, amt=0.06):
    v = hexi(c); r, g, b = (v >> 16) & 255, (v >> 8) & 255, v & 255
    f = 1 + (hr(*k, 'j') - 0.5) * 2 * amt
    s = (hr(*k, 's') - 0.5) * 2 * amt * 60
    r, g, b = [max(0, min(255, int(x * f + s * (i == 0) - s * 0.5 * (i == 2)))) for i, x in enumerate((r, g, b))]
    return (r << 16) | (g << 8) | b

# ------------------------------------------------------------------ terreno
log('DTM', NX, NZ)
Hraw, SEA = geo.load_dtm(os.path.join(DS, 'dtm.tif'), X0, Z0, NX, NZ, GS)
land = ~SEA
# fondale: scende con la distanza dalla costa
dsea = ndimage.distance_transform_edt(SEA) * GS
Hraw = np.where(SEA, -0.4 - np.minimum(dsea * 0.05, 9.0), Hraw)
Hs = ndimage.gaussian_filter(Hraw, 1.5)          # ~4 m: toglie i gradini interi del DTM
Hs6 = ndimage.gaussian_filter(Hraw, 2.6)         # ~6.5 m: profilo delle strade
def gidx(x, z):
    return (np.asarray(x) - X0) / GS, (np.asarray(z) - Z0) / GS
def sample(A, x, z):
    i, j = gidx(x, z)
    return ndimage.map_coordinates(A, [np.atleast_1d(j), np.atleast_1d(i)], order=1, mode='nearest')

# ------------------------------------------------------------------ OSM
log('OSM')
N, WAYS, RELS = osmload.load(DS)
import complessi   # (gt60) centri commerciali e simili su più livelli: le vie e i corpi che si disegnano loro (dopo, sui riquadri)
complessi.togli_vie(WAYS, log)
_agg = json.load(open(os.path.join(ROOT, 'tools', 'vie_aggiunte.json')))['vie']   # passaggi veri che OSM non ha (gt60)
nid = np.array(list(N.keys())); lon = np.array([N[k][0] for k in nid]); lat = np.array([N[k][1] for k in nid])
nx_, nz_ = geo.L(lon, lat)
NP = {int(k): (float(a), float(b)) for k, a, b in zip(nid, nx_, nz_)}
WORLD = box(X0, Z0, X0 + NTX * TILE, Z0 + NTZ * TILE)
# dati OSM oltre il bordo del mondo (i riquadri scaricati sul margine sporgono): i nodi fuori si tolgono; dove una via
# esce dal mondo, il nodo appena fuori si sposta sul bordo (la strada arriva fino al bordo invece di fermarsi prima)
_WI = box(X0 + 3, Z0 + 3, X0 + (NX - 1) * GS - 3, Z0 + (NZ - 1) * GS - 3)
_wx0, _wz0, _wx1, _wz1 = _WI.bounds
_ins = lambda q: _wx0 <= q[0] <= _wx1 and _wz0 <= q[1] <= _wz1
_NP2 = {k: v for k, v in NP.items() if _ins(v)}
for _w, (_nds, _tg) in WAYS.items():
    for _a, _b in zip(_nds, _nds[1:]):
        if _a not in NP or _b not in NP: continue
        for _i, _o in ((_a, _b), (_b, _a)):
            if _i in _NP2 and _ins(NP[_i]) and not _ins(NP[_o]) and _o not in _NP2:
                _X = LineString([NP[_i], NP[_o]]).intersection(_WI.exterior)
                _pts = [_X] if _X.geom_type == 'Point' else [g for g in getattr(_X, 'geoms', []) if g.geom_type == 'Point']
                if _pts: _NP2[_o] = (_pts[0].x, _pts[0].y)
log('OSM: nodi fuori dal mondo tolti', len(NP) - len(_NP2))
NP = _NP2; N = {k: v for k, v in N.items() if int(k) in NP}
_na = livelli.vie_sul_tetto(WAYS, NP); log('vie sul tetto o ai piani di un parcheggio, fuori dalla rete a terra', _na)
_agn = {}
for a_ in _agg:   # nodi nuovi, in comune dove due vie aggiunte si toccano
    for q_ in a_['xz']:
        if tuple(q_) not in _agn: _agn[tuple(q_)] = -1 - len(_agn); NP[_agn[tuple(q_)]] = (float(q_[0]), float(q_[1]))
    WAYS[a_['id']] = ([_agn[tuple(q_)] for q_ in a_['xz']], dict(a_['tags']))

# ------------------------------------------------------------------ DB Topografico Regione Liguria (elementi stradali e ferroviari 3D)
# Fonte principale per le quote di strade, sottopassi, ponti e ferrovia (tools/fetch_dbt.py). Il DTM resta per il resto del terreno.
log('DB Topografico')
def dbt_load(name):
    pth = os.path.join(DS, 'dbt', name + '.json')
    return json.load(open(pth))['features'] if os.path.exists(pth) else []
def dbt_kind(pr):
    sede = (pr.get('def_sede') or '').lower(); liv = (pr.get('def_livello') or '').lower()
    if 'galleria' in sede: return 'galleria'
    if 'ponte' in sede: return 'ponte'
    if 'sottopasso' in liv and not liv.startswith('ne '): return 'sotto'
    return 'raso'
def dbt_polys(feats):
    out = []
    for f_ in feats:
        g_ = f_['geometry']
        if not g_: continue
        rings = [g_['coordinates']] if g_['type'] == 'Polygon' else g_['coordinates'] if g_['type'] == 'MultiPolygon' else []
        for rg in rings:
            try:
                p_ = Polygon([geo.L(q[0], q[1]) for q in rg[0]], [[geo.L(q[0], q[1]) for q in h] for h in rg[1:]])
                if not p_.is_valid: p_ = p_.buffer(0)
                if not p_.is_empty: out.append((p_, f_['properties']))
            except Exception: pass
    return out
DSEG = []   # ((x,z,y), (x,z,y), tipo, famiglia)
for nm_, fam_ in (('strade', 'road'), ('misto', 'road'), ('ferrovia', 'rail')):
    for f_ in dbt_load(nm_):
        g_ = f_['geometry']
        if not g_: continue
        parts_ = [g_['coordinates']] if g_['type'] == 'LineString' else g_['coordinates'] if g_['type'] == 'MultiLineString' else []
        k_ = dbt_kind(f_['properties'])
        for cs in parts_:
            P_ = [(*geo.L(q[0], q[1]), q[2] if len(q) > 2 else 0.0) for q in cs]
            for a_, b_ in zip(P_, P_[1:]):
                if a_[2] == 0.0 and b_[2] == 0.0: continue
                DSEG.append((a_, b_, k_, fam_))
DTREE = STRtree([LineString([(a_[0], a_[1]), (b_[0], b_[1])]) for a_, b_, _, _ in DSEG]) if DSEG else None
log('DBT segmenti', len(DSEG))
def dbt_z(x, z, tx, tz, fam, want, maxd=7.0):
    # quota dell'elemento DBT più adatto vicino a (x,z), con direzione simile (tx,tz) e livello compatibile
    if DTREE is None: return None
    best = None
    for i_ in DTREE.query(Point(x, z).buffer(maxd)):
        a_, b_, k_, fm = DSEG[i_]
        if fm != fam: continue
        if want == 'ponte' and k_ != 'ponte': continue
        if want != 'ponte' and k_ == 'ponte': continue
        if want == 'raso' and k_ == 'galleria': continue
        dx, dz = b_[0] - a_[0], b_[1] - a_[1]; Ls = math.hypot(dx, dz)
        if Ls < 0.05: continue
        if Ls > 3 and abs(dx * tx + dz * tz) / Ls < 0.8: continue
        t_ = max(0.0, min(1.0, ((x - a_[0]) * dx + (z - a_[1]) * dz) / (Ls * Ls)))
        d_ = math.hypot(x - a_[0] - dx * t_, z - a_[1] - dz * t_)
        if d_ > maxd: continue
        sc = d_ + (0 if k_ == want else 2.5)
        if best is None or sc < best[0]: best = (sc, a_[2] + (b_[2] - a_[2]) * t_, k_)
    return best
def tangent(ln, s):
    a_ = ln.interpolate(max(0, s - 1)); b_ = ln.interpolate(min(ln.length, s + 1)); tx, tz = b_.x - a_.x, b_.y - a_.y; n_ = math.hypot(tx, tz) or 1
    return tx / n_, tz / n_

def wcoords(w):
    return [NP[n] for n in WAYS[w][0] if n in NP]
def num(v, d=None):
    try: return float(str(v).replace(',', '.').split()[0])
    except Exception: return d
def poly_of_way(w):
    c = wcoords(w)
    if len(c) < 4 or WAYS[w][0][0] != WAYS[w][0][-1]: return None
    p = Polygon(c)
    if not p.is_valid: p = p.buffer(0)
    return p if not p.is_empty else None
# multipoligoni
RELPOLY = []
for rid, (mem, tg) in RELS.items():
    if tg.get('type') != 'multipolygon': continue
    outer = [LineString(wcoords(r)) for t, r, role in mem if t == 'way' and r in WAYS and role in ('outer', '') and len(wcoords(r)) >= 2]
    inner = [LineString(wcoords(r)) for t, r, role in mem if t == 'way' and r in WAYS and role == 'inner' and len(wcoords(r)) >= 2]
    try:
        po = unary_union(list(polygonize(unary_union(outer))))
        if inner: po = po.difference(unary_union(list(polygonize(unary_union(inner)))))
    except Exception:
        continue
    if not po.is_empty: RELPOLY.append((tg, po))

DRIVE_W = dict(motorway=10.0, motorway_link=6.0, trunk=8.0, trunk_link=6.0, primary=7.5, primary_link=6.0, secondary=7.0, secondary_link=6.0,
               tertiary=6.5, tertiary_link=5.5, unclassified=5.0, residential=5.5, living_street=4.5, service=3.6, track=3.0, road=5.0)
RANK = dict(motorway=10, trunk=9, primary=8, secondary=7, tertiary=6, unclassified=5, residential=5, living_street=4, service=3, track=2, road=4)
roads, walks, rails = [], [], []
import re
PED_NAME = re.compile(r'(Vico|Vicolo|Vicoletto|Carruggio|Caruggio|Carugio|Borgo|Crosa|Creuza|Crêuza|Scalinata)\b', re.I)
COVER_T = []
TUNNELS = []   # gallerie stradali: tubo con pareti e volta, impalcato interpolato tra gli imbocchi
ISLANDS = []   # isole delle rotonde: (cx, cz, raggio, nome via)
_bcop = livelli.binari_coperti(WAYS, NP); log('binari a terra sotto un capannone (in OSM gallerie)', _bcop)
for w, (nds, tg) in WAYS.items():
    hw = tg.get('highway'); c = wcoords(w)
    if len(c) < 2: continue
    tunnel = tg.get('tunnel') in ('yes', 'culvert') or tg.get('covered') == 'yes' and False
    if tunnel and hw in DRIVE_W and any(n_ in N and (N[n_][2] or {}).get('barrier') == 'toll_booth' for n_ in nds): tunnel = False   # è la pensilina di un casello, non un sottopasso
    if w in _bcop: tunnel = False
    bridge = tg.get('bridge') in ('yes', 'viaduct', 'cantilever', 'movable', 'aqueduct')
    # vicoli liguri segnati in OSM come accessi carrabili (Borgo degli Erchi ad Albisola): sono pedonali, lastricati
    if hw in ('service', 'living_street', 'track') and PED_NAME.match(tg.get('name') or ''): hw = 'pedestrian'
    if hw in DRIVE_W and tg.get('area') != 'yes':
        if tg.get('access') == 'no' and hw == 'track': continue
        under = False
        if tunnel and tg.get('access') == 'no': continue   # galleria chiusa (ex ferrovia ad Albisola): niente tubo né buchi nel terreno
        if tunnel:   # sottopassi brevi a cielo aperto (es. Corso Mazzini sotto ferrovia e A10): strada normale; gallerie vere: tubo a parte
            ln_ = LineString(c)
            tx_, tz_ = tangent(ln_, ln_.length / 2); m_ = ln_.interpolate(ln_.length / 2)
            r_ = dbt_z(m_.x, m_.y, tx_, tz_, 'road', 'sotto', 8.0)
            # copertura: quanta montagna c'è sopra il tracciato rispetto agli imbocchi (DTM senza strade)
            _hs = lambda q: float(Hs[min(NZ - 1, max(0, int(round((q[1] - Z0) / GS)))), min(NX - 1, max(0, int(round((q[0] - X0) / GS))))])
            cover_ = max(_hs(ln_.interpolate(f_, normalized=True).coords[0]) for f_ in (0.3, 0.5, 0.7)) - max(_hs(c[0]), _hs(c[-1]))
            if ln_.length > 250 or r_ is None and ln_.length > 80 or r_ is not None and r_[2] == 'galleria' or ln_.length > 60 and cover_ > 8:
                if not (ln_.length > 250 or r_ is None and ln_.length > 80 or r_ is not None and r_[2] == 'galleria'): COVER_T.append((tg.get('name', ''), round(ln_.length), round(cover_, 1)))
                if tg.get('service') == 'parking_aisle': continue   # corsia di un parcheggio coperto, col soffitto basso: non è una galleria (a Celle ne usciva un tubo di cemento alto 5 m, lungo 250, in mezzo al parcheggio) (gt60)
                wdt = DRIVE_W[hw]; ln_n = num(tg.get('lanes'))
                if ln_n and ln_n >= 2: wdt = max(wdt, ln_n * 3.0)
                TUNNELS.append(dict(id=w, line=ln_, w=wdt, name=tg.get('tunnel:name') or tg.get('name') or '', hw=hw, nodes=nds))
                continue
            under = True
        base = hw.replace('_link', '') if hw.endswith('_link') else hw
        wd = DRIVE_W[hw]
        if hw == 'service': wd = {'parking_aisle': 5.0, 'driveway': 3.0, 'alley': 3.2}.get(tg.get('service'), 3.6)
        lanes = num(tg.get('lanes'))
        if lanes and lanes >= 2 and hw not in ('service', 'track'): wd = max(wd, lanes * 3.0)
        if num(tg.get('width')): wd = min(18, max(2.5, num(tg['width'])))
        # anelli chiusi piccoli = rotonde: in OSM l'anello è spesso disegnato troppo stretto, lo allargo per far posto all'isola
        ring = nds[0] == nds[-1] and len(c) >= 6
        if ring:
            rcx = sum(q[0] for q in c[:-1]) / (len(c) - 1); rcz = sum(q[1] for q in c[:-1]) / (len(c) - 1)
            rr = sum(math.hypot(q[0] - rcx, q[1] - rcz) for q in c[:-1]) / (len(c) - 1)
            if rr < 15:
                ri = max(3.0, rr - wd / 2 - 0.3); R2 = max(rr, ri + wd / 2 + 0.3)
                if R2 > rr: c = [(rcx + (q[0] - rcx) * R2 / rr, rcz + (q[1] - rcz) * R2 / rr) for q in c]
                ISLANDS.append((rcx, rcz, ri, tg.get('name') or ''))
            else: ring = False
        dirt = hw == 'track' and tg.get('surface') not in ('asphalt', 'paved', 'concrete') or tg.get('surface') in ('unpaved', 'gravel', 'dirt', 'ground', 'compacted', 'grass', 'fine_gravel')
        roads.append(dict(id=w, nodes=nds, name=tg.get('name') or tg.get('ref') or '', hw=base, rank=RANK.get(base, 3), w=wd,
                          oneway=tg.get('oneway') in ('yes', '1', 'true') or tg.get('junction') == 'roundabout' or ring or hw == 'motorway' or hw == 'motorway_link' and tg.get('oneway') != 'no',   # le rampe possono essere a doppio senso (Albisola, Savona, Celle)
                          bridge=bridge, under=under, dirt=bool(dirt), tags=tg, line=LineString(c)))
    elif hw in ('pedestrian', 'footway', 'path', 'steps', 'cycleway', 'bridleway', 'corridor', 'platform') or (hw in DRIVE_W and tg.get('area') == 'yes'):
        if tunnel or tg.get('indoor') == 'yes' or hw == 'corridor': continue
        closed = nds[0] == nds[-1] and len(c) >= 4
        area = closed and (tg.get('area') == 'yes' or hw == 'pedestrian' and closed and tg.get('area') != 'no' and Polygon(c).area > 60)
        wd = dict(pedestrian=5.0, footway=1.8, path=1.2, steps=2.0, cycleway=2.2, bridleway=2.0, platform=3.0).get(hw, 2.0)
        if num(tg.get('width')): wd = min(15, max(0.8, num(tg['width'])))
        dirt = hw in ('path', 'bridleway') and tg.get('surface') not in ('paved', 'asphalt', 'paving_stones', 'concrete') or tg.get('surface') in ('dirt', 'ground', 'gravel', 'grass', 'unpaved', 'compacted')
        walks.append(dict(id=w, hw=hw, name=tg.get('name') or '', w=wd, area=area, bridge=bridge, dirt=bool(dirt), line=LineString(c), poly=Polygon(c).buffer(0) if area else None, surf=tg.get('surface') or ''))
    elif tg.get('railway') in ('rail', 'light_rail', 'narrow_gauge') and not tunnel:
        rails.append(dict(id=w, bridge=bridge, line=LineString(c), svc=tg.get('service')))
log('strade', len(roads), 'pedonali', len(walks), 'binari', len(rails))
# rotonde disegnate in OSM a più tratti (junction=roundabout aperti): ricompongo l'anello e metto l'isola centrale
_rb = [r for r in roads if r['tags'].get('junction') == 'roundabout' and r['nodes'][0] != r['nodes'][-1] and not r['bridge']]
_nrb = 0
if _rb:
    _mg = linemerge(MultiLineString([r['line'] for r in _rb]))
    for g in (list(_mg.geoms) if hasattr(_mg, 'geoms') else [_mg]):
        if not g.is_closed or len(g.coords) < 6: continue
        cs_ = list(g.coords)[:-1]; rcx = sum(q[0] for q in cs_) / len(cs_); rcz = sum(q[1] for q in cs_) / len(cs_)
        rr = sum(math.hypot(q[0] - rcx, q[1] - rcz) for q in cs_) / len(cs_)
        if not (5 < rr < 30) or any(math.hypot(rcx - a, rcz - b) < rr for a, b, _, _ in ISLANDS): continue
        mine = [r for r in _rb if r['line'].distance(Point(rcx, rcz)) < rr + 4]
        wd = max(r['w'] for r in mine); ri = rr - wd / 2 - 0.3
        if ri >= 2.5: ISLANDS.append((rcx, rcz, ri, mine[0]['name'])); _nrb += 1
log('rotonde a più tratti', _nrb)

# ------------------------------------------------------------------ edifici CTR (+ OSM recenti)
log('edifici')
ctr = json.load(open(os.path.join(DS, 'ctr_L8178.json')))
BLD = []
for f in ctr['features']:
    pr = f['properties']
    if pr.get('def_sotterr') == 'Sotterraneo': continue
    gm_ = f['geometry']
    if not gm_: continue
    ring = gm_['coordinates'][0] if gm_['type'] == 'Polygon' else max((pp[0] for pp in gm_['coordinates']), key=len) if gm_['type'] == 'MultiPolygon' else None
    if not ring or len(ring) < 4: continue
    xs, zs = geo.L(np.array([c[0] for c in ring]), np.array([c[1] for c in ring]))
    # cortili e pozzi di luce: i buchi della pianta restano aperti (prima si riempivano: niente cortile, passaggi murati)
    hls_ = [[geo.L(c[0], c[1]) for c in h_] for h_ in (gm_['coordinates'][1:] if gm_['type'] == 'Polygon' else [])]
    p = Polygon(list(zip(xs, zs)), [h_ for h_ in hls_ if len(h_) >= 4 and Polygon(h_).area > 6])
    if not p.is_valid: p = p.buffer(0)
    if p.geom_type == 'MultiPolygon': p = max(p.geoms, key=lambda q: q.area)
    if p.is_empty or p.area < 5: continue
    BLD.append(dict(id=pr['id'], src='ctr', P=p, gronda=float(np.median([c[2] for c in ring])), uso=pr.get('def_cat_uso') or '', tipo=pr.get('def_tipo_edil') or '',
                    cantiere=pr.get('def_stato') == 'In costruzione'))
# Il rilievo CTR è vecchio: gli edifici che lì sono ancora «In costruzione» hanno la gronda del cantiere (la torre della
# darsena di Savona alta 2 m). Se OSM ne ha la pianta finita, vale OSM: il cantiere lascia il posto.
_osmb = [poly_of_way(w) for w, (nds, tg) in WAYS.items() if 'building' in tg and tg['building'] not in ('roof', 'ruins', 'construction') and not tg.get('layer', '0').startswith('-')]
_osmb = [p for p in _osmb if p is not None and p.area >= 12]; _osmt = STRtree(_osmb)
_nc = len(BLD)
BLD = [b for b in BLD if not (b['cantiere'] and sum(_osmb[k].intersection(b['P']).area for k in _osmt.query(b['P'])) > 0.5 * b['P'].area)]
log('cantieri sostituiti da OSM', _nc - len(BLD))
# Edifici doppi: in alcune zone il CTR è spostato di 3-25 m (Via Guidobono e il Monte ad Albissola, case sparse). OSM ha la stessa
# pianta al posto giusto (le strade le girano attorno), ma con meno del 25% in comune venivano tenute tutte e due: case dentro
# case, e strade che tagliavano le case CTR. Se una pianta OSM è la copia spostata di una CTR (stessa forma e stesso
# orientamento, sovrapposte oltre il 90%) e nessuna delle due ha un'altra compagna sul posto, il CTR si sposta lì (tiene la gronda).
from shapely.affinity import translate
def _iou(a, b): i_ = a.intersection(b).area; return i_ / (a.area + b.area - i_ or 1)
_ctv = STRtree([b['P'] for b in BLD]); _cand = []
_solo = [not any(_iou(_osmb[j], b['P']) > 0.5 for j in _osmt.query(b['P'])) for b in BLD]   # CTR senza la sua pianta OSM sul posto
for p in _osmb:
    if any(_iou(p, BLD[k]['P']) > 0.5 for k in _ctv.query(p)): continue
    best = None
    for k in _ctv.query(p.buffer(26)):
        c = BLD[k]['P']
        if not _solo[k] or abs(p.area / c.area - 1) > 0.12: continue
        dx, dz = p.centroid.x - c.centroid.x, p.centroid.y - c.centroid.y
        if not 2 < math.hypot(dx, dz) < 26: continue
        q = _iou(translate(c, dx, dz), p)
        sc_ = q - 0.01 * math.hypot(dx, dz)   # tra case uguali in fila vale la più vicina
        if q > 0.9 and (best is None or sc_ > best[0]): best = (sc_, int(k), dx, dz, q)
    if best: _cand.append((best[4], *best[1:4], p.area))
_near = lambda c, r: [d for d in _cand if d is not c and math.hypot(BLD[d[1]]['P'].centroid.x - BLD[c[1]]['P'].centroid.x, BLD[d[1]]['P'].centroid.y - BLD[c[1]]['P'].centroid.y) < r and math.hypot(d[2] - c[2], d[3] - c[3]) < 5]
_move = {}
for c in sorted(_cand, key=lambda c: -c[0]):   # i capanni piccoli (rettangoli tutti uguali) valgono solo se anche i vicini sono spostati così
    if c[1] in _move or (c[4] < 40 or c[0] < 0.95) and not _near(c, 120): continue
    _move[c[1]] = (c[2], c[3])
_mc = [(BLD[k]['P'].centroid, v) for k, v in _move.items()]; _nmv = 0
for k, b in enumerate(BLD):   # case CTR della stessa zona che OSM non ha: si spostano come le vicine
    if k in _move or not _solo[k]: continue
    v_ = [v for c, v in _mc if c.distance(b['P'].centroid) < 45]
    if len(v_) >= 3 and max(math.hypot(v[0] - v_[0][0], v[1] - v_[0][1]) for v in v_) < 5:
        q = translate(b['P'], sum(v[0] for v in v_) / len(v_), sum(v[1] for v in v_) / len(v_))
        if not any(_osmb[j].intersection(q).area > 1 for j in _osmt.query(q)): _move[k] = (q.centroid.x - b['P'].centroid.x, q.centroid.y - b['P'].centroid.y); _nmv += 1
for k, b in enumerate(BLD):   # corpo attaccato a uno spostato: segue il suo palazzo
    if k in _move or not _solo[k]: continue
    v_ = [_move[int(j)] for j in _ctv.query(b['P'].buffer(0.1)) if int(j) in _move and BLD[int(j)]['P'].buffer(0.1).intersection(b['P']).length > 2]
    if v_: _move[k] = v_[0]; _nmv += 1
_ncf = 1
while _ncf:   # uno spostamento che finirebbe addosso a un altro palazzo non si fa
    _pf = [translate(b['P'], *_move[k]) if k in _move else b['P'] for k, b in enumerate(BLD)]; _pft = STRtree(_pf)
    bad_ = [k for k in _move if any(int(j) != k and _pf[int(j)].intersection(_pf[k]).area > 0.1 * min(_pf[k].area, _pf[int(j)].area) and BLD[int(j)]['P'].intersection(BLD[k]['P']).area < 1 for j in _pft.query(_pf[k]))]
    _ncf = len(bad_)
    for k in bad_: del _move[k]
for k, (dx, dz) in _move.items(): BLD[k]['prima'] = BLD[k]['P']; BLD[k]['P'] = translate(BLD[k]['P'], dx, dz)   # nell'ortofoto si cercano dov'erano: lì è OSM tutto spostato, strade comprese
log('edifici doppi CTR/OSM: piante CTR riportate al posto giusto', len(_move), 'di cui per vicinanza', _nmv)
# Il dato più nuovo vince (gt60, tools/fantasmi.py): via gli edifici che non ci sono più, piante nuove al posto delle vecchie, corpi aggiunti
import fantasmi
OSM_B, FONTI, TOLTE = fantasmi.applica(BLD, WAYS, RELPOLY, poly_of_way, roads, osmload.DATE, _WI, [p for p, pr in dbt_polys(dbt_load('manufatti')) if (pr.get('definizione') or '') in ('Baracca', 'Pensilina/tettoia', 'Serra', 'Loggiato', 'Silos', 'Tendone pressurizzato')] if os.environ.get('GT_FANTASMI') else None, log)
ctr_tree = STRtree([b['P'] for b in BLD])
n_osm = 0
for w, tg, p in FONTI.O:   # vie e multipoligoni; mai tetti, ruderi, cantieri e sotterranei
    w = w[3:]
    if 'osm' + w in OSM_B:
        p = OSM_B['osm' + w]
        if p is None: continue   # c'è già il rilievo, con la sua gronda
    if p.area < 12: continue
    ov = sum(BLD[k]['P'].intersection(p).area for k in ctr_tree.query(p))
    if ov > 0.3:   # tocca un palazzo CTR: tiene solo la parte fuori (niente facciate dentro altre facciate)
        a0_ = p.area; p = p.difference(unary_union([BLD[k]['P'] for k in ctr_tree.query(p)])).buffer(-0.3, join_style='mitre').buffer(0.3, join_style='mitre')
        if p.geom_type == 'MultiPolygon': p = max(p.geoms, key=lambda q: q.area)
        if p.is_empty or p.area < max(12, 0.35 * a0_): continue
        if p.buffer(-1.2).is_empty: continue   # una scheggia di due metri fra due piante sfalsate, spesso in mezzo alla via: non è un palazzo
    lv = num(tg.get('building:levels'))
    h = num(tg.get('height')) or (lv * 3.0 + 0.5 if lv else (3.0 if tg['building'] in ('shed', 'garage', 'garages', 'greenhouse', 'kiosk', 'hut', 'service') else 6.5))
    BLD.append(dict(id=f'osm{w}', src='osm', P=p, h=h, uso=tg['building'], tipo=tg['building'], cantiere=False, osmtags=tg))
    n_osm += 1
log('edifici', len(BLD), 'di cui da OSM', n_osm)
# caselli autostradali (tools/caselli.py): la pensilina sopra le corsie non è un palazzo
import caselli
import autostrada   # bordi, coperture e imbocchi dell'A10 letti dalle foto (tools/indizi_a10.py)
_roofs = [p for w, (nds, tg) in WAYS.items() if tg.get('building') == 'roof' for p in [poly_of_way(w)] if p is not None]
_roofs += [p for p, pr in dbt_polys(dbt_load('manufatti')) if any(k_ in (pr.get('definizione') or '').lower() for k_ in ('pensilina', 'tettoia'))]
TOLL, TROOF = caselli.build(roads, TUNNELS, N, NP, BLD, _roofs, log)

# ------------------------------------------------------------------ indizi dalle foto
log('indizi')
import indizi_foto   # indizi testuali letti dalle foto; delle foto solo posizione e direzione
HINTS = []
for pid, o in indizi_foto.OBS.items():
    la_, lo_, hd_ = indizi_foto.PUNTI[pid]
    x, z = geo.L(lo_, la_)
    HINTS.append(dict(id=pid, facade=False, x=float(x), z=float(z), h=hd_, o=o, street='', road_ref=None))
log('punti foto con indizi', len(HINTS))

# ------------------------------------------------------------------ profilo laterale delle strade (campioni ogni 2 m)
SAMP = 2.0
road_tree = STRtree([r['line'] for r in roads])
road_by_id = {r['id']: r for r in roads}
node_use = collections.Counter(n for r in roads for n in set(r['nodes']))
bld_tree = STRtree([b['P'] for b in BLD])
for r in roads:
    L = r['line'].length; n = max(2, int(L / SAMP) + 1); r['n'] = n
    r['hw2'] = np.full(n, r['w'] / 2)
    # incroci: stazioni dei nodi condivisi
    js = [r['line'].project(Point(NP[k])) for k in r['nodes'] if node_use[k] > 1 and k in NP]
    st = np.linspace(0, L, n)
    near_j = np.zeros(n, bool)
    for s in js: near_j |= np.abs(st - s) < 9
    r['near_j'] = near_j; r['st'] = st
    mid = r['line'].interpolate(0.5, normalized=True)
    nb = len(bld_tree.query(mid.buffer(45)))
    r['urban'] = nb >= 3
    tg = r['tags']
    side = {}
    for s_ in ('left', 'right'):
        sw = 0.0
        if r['urban'] and r['hw'] in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified') and not r['bridge']:
            sw = 2.0 if r['hw'] in ('primary', 'secondary') else 1.5
        t = tg.get('sidewalk') or tg.get('sidewalk:both')
        if t in ('no', 'none', 'separate'): sw = 0.0
        if t == 'both' and sw == 0: sw = 1.5
        if t in ('left', 'right'): sw = (1.5 if t == s_ else 0.0)
        if tg.get(f'sidewalk:{s_}') in ('no', 'separate'): sw = 0.0
        if tg.get(f'sidewalk:{s_}') == 'yes': sw = 1.5
        # parcheggi da OSM
        pk = None
        for key in (f'parking:{s_}', 'parking:both', f'parking:lane:{s_}', 'parking:lane:both'):
            v = tg.get(key)
            if v and v not in ('no', 'separate', 'none'):
                ori = tg.get(f'{key}:orientation') or (v if v in ('parallel', 'perpendicular', 'diagonal') else 'parallel')
                pk = {'parallel': 'par', 'perpendicular': 'perp', 'diagonal': 'ang'}.get(ori, 'par'); break
            if v in ('no', 'none'): pk = 'none'; break
        if pk is None:
            pk = 'none'
            if r['urban'] and r['hw'] in ('residential', 'unclassified', 'tertiary') and r['w'] >= 4.5:
                q = hr(r['id'], s_, 'pk')
                if (s_ == 'right' and q < 0.45) or (s_ == 'left' and q < (0.12 if r['oneway'] else 0.25)): pk = 'par'
        side[s_] = dict(sw=np.full(n, sw), park=np.array([pk] * n, dtype=object), pc=np.array(['white'] * n, dtype=object), hint=np.zeros(n, bool))
    r['side'] = side
    r['marks'] = dict(centre=r['hw'] in ('primary', 'secondary', 'tertiary') and not r['oneway'] and r['w'] >= 6,
                      edge=r['hw'] in ('primary', 'secondary', 'motorway'), yellow=False)
    r['zebra'] = []

# applica gli indizi delle foto alle strade
def nearest_road(x, z, maxd=18, prefer=None):
    P = Point(x, z); best = None
    for k in road_tree.query(P.buffer(maxd)):
        rr = roads[k]
        if rr['hw'] in ('track',): continue
        d = rr['line'].distance(P)
        if prefer and str(rr['id']) == str(prefer): d -= 6
        if best is None or d < best[0]: best = (d, rr)
    return best[1] if best else None
STREET_PROFILE = collections.defaultdict(lambda: dict(c=[], sh=[], shop=0, n=0, bal=0, trees=collections.Counter(), park=collections.Counter()))
HINT_TREES, HINT_OBJ, HINT_BLD = [], [], []   # (x,z,tipo) ; (x,z,ang,tipo) ; (road, side, s0, s1, sorted b list, fx,fz)
for h in HINTS:
    if h['facade']:
        for bid in h['bids']: HINT_BLD.append(dict(bid=bid, b=h['b'], street=h['street']))
        continue
    r = nearest_road(h['x'], h['z'], prefer=h.get('road_ref'))
    if r is None: continue
    o = h['o']; line = r['line']
    s = line.project(Point(h['x'], h['z']))
    a = line.interpolate(max(0, s - 2)); b = line.interpolate(min(line.length, s + 2))
    tx, tz = b.x - a.x, b.y - a.y; tn = math.hypot(tx, tz) or 1; tx, tz = tx / tn, tz / tn
    hx, hz = math.sin(math.radians(h['h'])), -math.cos(math.radians(h['h']))
    dirs = 1 if tx * hx + tz * hz >= 0 else -1           # verso di marcia della foto rispetto al verso della way
    # lato: 'R' della foto = destra rispetto al verso di marcia. In coordinate (x est, z sud) la destra di (fx,fz) è (-fz, fx).
    smap = {'R': 'right' if dirs > 0 else 'left', 'L': 'left' if dirs > 0 else 'right'}
    st = r['st']
    rng = (st >= s - 13) & (st <= s + 13)
    if o.get('w'): r['hw2'][rng] = o['w'] / 2
    mk = (o.get('mk') or '').lower()
    if 'centre' in mk or 'center' in mk: r['marks']['centre'] = True
    if 'edge' in mk: r['marks']['edge'] = True
    if 'yellow' in mk: r['marks']['yellow'] = True
    for dx in o.get('x', []): r['zebra'].append(min(line.length, max(0, s + dx * dirs)))
    prof = STREET_PROFILE[r['name'] or h['street']]
    for S in ('L', 'R'):
        so = o.get(S)
        if not so: continue
        sd = r['side'][smap[S]]
        sd['sw'][rng] = so.get('sw', 0); sd['park'][rng] = so.get('park', 'none'); sd['pc'][rng] = so.get('pc', 'white'); sd['hint'][rng] = True
        sd.setdefault('swc', {})
        if so.get('swc'): sd['swc'][int(s)] = so['swc']
        prof['park'][so.get('park', 'none')] += 1
        sg = 1 if S == 'R' else -1
        fx, fz = tx * dirs, tz * dirs; rx, rz = -fz, fx
        curb = r['hw2'][min(len(st) - 1, int(s / SAMP))]
        for dd, kind in so.get('trees', []):
            off = curb + (so.get('sw', 1.5) or 1.5) * (0.6 if not so.get('green') else 1.8) + (0 if so.get('park', 'none') == 'none' else 2.2)
            HINT_TREES.append((h['x'] + fx * dd + rx * sg * off, h['z'] + fz * dd + rz * sg * off, kind))
            prof['trees'][kind] += 1
        for ob in so.get('obj', []):
            kind, dd = ob[0], ob[1]
            off = curb + 0.45 + (0 if so.get('park', 'none') == 'none' else 2.2)
            if kind in ('hedge', 'wall', 'fence', 'railing', 'playground', 'arch', 'flowerbed', 'hoarding', 'gate'): off = curb + max(0.6, so.get('sw', 1.5) - 0.3) + (0 if so.get('park', 'none') == 'none' else 2.2)
            HINT_OBJ.append((h['x'] + fx * dd + rx * sg * off, h['z'] + fz * dd + rz * sg * off, math.atan2(fx, fz), kind))
        bl = so.get('b', [])
        if bl:
            HINT_BLD.append(dict(road=r, side=smap[S], s=s, dirs=dirs, b=bl, street=r['name'] or h['street']))
            for bb in bl:
                prof['c'].append(bb.get('c')); prof['sh'].append(bb.get('sh', 'green')); prof['n'] += 1
                prof['shop'] += 1 if bb.get('shop') else 0; prof['bal'] += 1 if bb.get('bal') else 0
log('profili vie da foto', {k: v['n'] for k, v in STREET_PROFILE.items()})

# ------------------------------------------------------------------ altezza delle strade: terreno raccordato
log('raccordo strade')
def tame(s, y, gmax=0.2):
    # l'asfalto non fa mai salti: via picchi e buchi (errori di quota) rispetto alla mediana su ~30 m,
    # poi pendenza limitata spostando i due lati del tratto troppo ripido l'uno verso l'altro (la media resta)
    n = len(y)
    if n < 3: return y
    ds = max(0.5, float(s[1] - s[0])); w = max(3, int(30.0 / ds) | 1)
    med = ndimage.median_filter(y, size=w, mode='nearest')
    bad = np.abs(y - med) > 1.2
    if bad.any() and (~bad).sum() >= 2: y = np.where(bad, np.interp(s, s[~bad], y[~bad]), y)
    y = y.astype(np.float64).copy(); lim = gmax * np.diff(s)
    for _ in range(200):
        d = np.diff(y); ex = np.abs(d) - lim
        if ex.max() <= 1e-3: break
        corr = np.where(ex > 0, np.sign(d) * ex * 0.5, 0.0)
        y[:-1] += corr; y[1:] -= corr
    return ndimage.gaussian_filter1d(y, 1.0, mode='nearest')
GMAX = dict(motorway=0.07, trunk=0.09, primary=0.14, secondary=0.16, tertiary=0.17, unclassified=0.22, residential=0.22, living_street=0.22, road=0.2, service=0.26, track=0.3, rail=0.035)
def road_profile(line, fam, want, maxd=7.0, gmax=0.2):
    # quote lungo l'asse: elementi 3D della Regione dove ci sono; altrove DTM lisciato corretto con lo scarto dei tratti vicini
    Lr = line.length; n = max(2, int(Lr / 2.0) + 1); s = np.linspace(0, Lr, n)
    pts = [line.interpolate(v) for v in s]; xs = np.array([q.x for q in pts]); zs = np.array([q.y for q in pts])
    ys = np.full(n, np.nan)
    for k, q in enumerate(pts):
        tx, tz = tangent(line, s[k]); r_ = dbt_z(q.x, q.y, tx, tz, fam, want, maxd)
        if r_ is not None: ys[k] = r_[1]
    base = sample(Hs6, xs, zs); ok = ~np.isnan(ys)
    if not ok.any(): return s, tame(s, base, gmax), 0.0
    res = np.interp(s, s[ok], ys[ok] - base[ok])
    dv = np.min(np.abs(s[:, None] - s[ok][None, :]), axis=1)
    y = base + res * np.exp(-dv / 40.0)
    y = ndimage.gaussian_filter1d(y, 1.2, mode='nearest')
    return s, tame(s, y, gmax), float(ok.mean())
# Strade: quote risolte tutte insieme sulla rete (tools/quote_rete.py). Prima ogni via aveva il suo profilo (rilievo dove
# c'era, altrimenti DTM) e gli incroci si raccordavano dopo: dove il DTM è sbagliato di metri (rotonda di Corso Mazzini
# sotto il Priamar: DTM a 10-15 m, strada vera a 6.3 m) nascevano montagne russe. Ora un dato in disaccordo col resto
# della rete viene scartato, il profilo è liscio anche attraverso i nodi, le rotonde stanno in piano.
from scipy.spatial import cKDTree
import quote_rete
def _nst(nds, line):
    ks = [k for k in nds if k in NP]; cs = np.array(line.coords)
    if len(ks) == len(cs): return list(zip(ks, np.r_[0.0, np.cumsum(np.hypot(*np.diff(cs, axis=0).T))]))
    return [(k, float(line.project(Point(NP[k])))) for k in ks]
# Vie collegate. Due vie che si raggiungono in pochi metri di strada sono la stessa superficie: lì non valgono né
# l'altezza libera né i cavalcavia ricavati né le carreggiate strette. "Collegate" si misura lungo la rete, non solo
# sul nodo in comune: al ponte dell'Aurelia sul Sansobbia la via che parte 3.5 m prima della testata risultava "sotto il
# ponte senza nodo comune" e l'altezza libera alzava il ponte di 9 m; al porto di Savona un sottopasso sbuca nella sua
# via tramite un mozzicone di mezzo metro.
import heapq
cvr = livelli.binari(rails, lambda rl: _nst(WAYS[rl['id']][0], rl['line']), dbt_z, tangent, lambda x, z: sample(Hs6, x, z), GMAX['rail'], log)   # binari a raso e ponti insieme (gt60)
log('quote binari dal DBT: copertura media', round(float(np.mean(cvr or [0])) * 100, 1), '%')
_G = collections.defaultdict(list)
for r in roads + TUNNELS:
    r['nst'] = _nst(r['nodes'], r['line'])
    for (k0_, s0_), (k1_, s1_) in zip(r['nst'][:-1], r['nst'][1:]):
        if k0_ != k1_: _G[k0_].append((k1_, abs(s1_ - s0_))); _G[k1_].append((k0_, abs(s1_ - s0_)))
_nn_cache = {}
def _netnear(r, R):
    """nodi raggiungibili entro R metri di strada dai nodi di r: {nodo: distanza}"""
    key = (r.get('id'), len(r.get('nodes', ())), R)
    if key in _nn_cache: return _nn_cache[key]
    dist = {k: 0.0 for k in r.get('nodes', ()) if k in NP}; heap = [(0.0, k) for k in dist]; heapq.heapify(heap)
    while heap:
        d_, k = heapq.heappop(heap)
        if d_ > dist.get(k, 1e9): continue
        for k2, w_ in _G[k]:
            nd_ = d_ + w_
            if nd_ <= R and nd_ < dist.get(k2, 1e9): dist[k2] = nd_; heapq.heappush(heap, (nd_, k2))
    _nn_cache[key] = dist; return dist
def _close_st(A, B, R=30.0):
    """stazioni di A collegate a B entro R metri di rete: [(stazione, raggio che resta)]"""
    nb = _netnear(B, R)
    return [(s_, R - nb[k]) for k, s_ in A.get('nst', ()) if k in nb] if nb else []
_NET = []; _SEAF = SEA.astype(np.float32)
for r in roads + TUNNELS:
    tun = 'rank' not in r; ln = r['line']; Lr = ln.length
    hwb = r['hw'].replace('_link', '') if tun else r['hw']
    kind = 'galleria' if tun else 'ponte' if r['bridge'] else 'sotto' if r['under'] else 'raso'
    n = max(2, int(Lr / 2.0) + 1); s_ = np.linspace(0, Lr, n)
    P_ = shapely.line_interpolate_point(ln, s_); xs = shapely.get_x(P_); zs = shapely.get_y(P_)
    yb = np.full(n, np.nan)
    if kind != 'galleria':
        for k in range(n):
            tx, tz = tangent(ln, s_[k]); r_ = dbt_z(xs[k], zs[k], tx, tz, 'road', kind, 9.0 if kind == 'ponte' else 7.0)
            if r_ is not None: yb[k] = r_[1]
    nst = r['nst']
    _NET.append(dict(ref=r, line=ln, nst=nst, kind=kind, rank=RANK.get(hwb, 3) if tun else r['rank'], gmax=GMAX.get(hwb, 0.2), hwid=r['w'] / 2,
                     rb=(not tun) and (r['tags'].get('junction') == 'roundabout' or (len(nst) >= 6 and nst[0][0] == nst[-1][0] and Lr < 100)),
                     closed=len(nst) >= 4 and nst[0][0] == nst[-1][0] and ln.is_closed, s=s_, xs=xs, zs=zs, ydbt=yb,
                     ydtm=np.where(sample(_SEAF, xs, zs) > 0.02, np.maximum(sample(Hs6, xs, zs), 1.5), sample(Hs6, xs, zs))))
# Altezza libera: nessuna strada passa a meno di 5.2 m sotto un impalcato stradale (6 m sotto la ferrovia). Vale per ogni
# via che incrocia in pianta, senza nodo comune, un ponte, e per i sottopassi (tunnel corti, layer < 0) sotto qualsiasi
# altra via o binario. È un vincolo della rete: la strada scende con le sue pendenze, anche nelle vie collegate.
# (Prima era una correzione a posteriori misurata in linea d'aria: abbassava anche i tornanti lontani 800 m lungo la via.)
_CLR = []
_NT = STRtree([w_['line'] for w_ in _NET])
_RT = STRtree([rl['line'] for rl in rails]) if rails else None
def _xpts(a_, b_):
    X_ = a_.intersection(b_)
    return [X_] if X_.geom_type == 'Point' else [g for g in getattr(X_, 'geoms', []) if g.geom_type == 'Point']
for iu, U in enumerate(_NET):
    gal_ = U['kind'] == 'galleria'   # anche le gallerie sotto le vie a cielo aperto (gt60); non quelle di servizio dentro porti e complessi, dove il livello non è un dato certo
    if U['kind'] not in ('raso', 'sotto', 'galleria') or gal_ and (U['ref']['hw'] == 'service' or U['ref']['hw'].startswith('motorway')): continue   # e non in autostrada: lì è solo il tubo a passare più sotto (livelli.sotto_le_vie), le carreggiate all'aperto non si toccano
    fr_ = livelli.VOLTA_MIN + livelli.SOPRA + 0.1 if gal_ else 5.2
    su_ = np.linspace(0, U['s'][-1], max(2, int(U['s'][-1] / 6.0) + 1)); PU_ = shapely.line_interpolate_point(U['line'], su_)
    for iv in _NT.query(U['line'], predicate='dwithin', distance=8.0):
        iv = int(iv); V = _NET[iv]
        if iv == iu or not (V['kind'] == 'ponte' and not gal_ or (U['kind'] in ('sotto', 'galleria') and V['kind'] == 'raso')) or gal_ and V['ref']['hw'].startswith('motorway'): continue
        ok_ = shapely.distance(V['line'], PU_) < V['hwid'] + 0.5
        cl_ = _close_st(U['ref'], V['ref'])
        for sk_, rd_ in cl_: ok_ &= np.abs(su_ - sk_) > rd_
        # galleria: la rete lega le quote solo vicino agli imbocchi; più dentro il tubo si abbassa da solo (livelli.sotto_le_vie). Legata
        # tutta, la strada fuori dall'imbocco di Via Tissoni si alzava di 2 m per compensare e l'auto usciva saltando (gt60)
        if gal_: ok_ &= np.minimum(su_, su_[-1] - su_) < 26.0
        for k in np.flatnonzero(ok_): _CLR.append((iu, float(su_[k]), iv, float(V['line'].project(PU_[k])), 0.0, fr_))
        for q in _xpts(U['line'], V['line']):
            sq_ = U['line'].project(q)
            if gal_ and min(sq_, U['s'][-1] - sq_) >= 26.0: continue
            if not any(abs(sq_ - sk_) <= rd_ for sk_, rd_ in cl_): _CLR.append((iu, sq_, iv, V['line'].project(q), 0.0, fr_))
    if _RT is None: continue
    for ir in _RT.query(U['line'], predicate='intersects'):
        rl = rails[int(ir)]
        if not (rl['bridge'] and not gal_ or U['kind'] in ('sotto', 'galleria')): continue
        pr_ = rl.get('deck') if rl['bridge'] else rl['prof'][:2]
        if pr_ is None: continue
        for q in _xpts(U['line'], rl['line']):
            if float(np.interp(rl['line'].project(q), pr_[0], pr_[1])) - 6.0 < 0.3: continue   # in porto: binario e strada a raso, il sottopasso sarebbe in mare
            _CLR.append((iu, U['line'].project(q), None, 0.0, float(np.interp(rl['line'].project(q), pr_[0], pr_[1])), fr_ if gal_ else 6.0))
_YS, _st = quote_rete.solve(_NET, log, clear=_CLR)
cov = []
for w_, y_ in zip(_NET, _YS):
    r = w_['ref']; c_ = float((~np.isnan(w_['ydbt'])).mean())
    if w_['kind'] == 'galleria': r['prof'] = (w_['s'], y_, c_)
    elif w_['kind'] == 'ponte': r['bprof'] = (w_['s'], y_, c_)
    else: r['prof'] = (w_['s'], y_, c_); r['raw'] = np.where(np.isnan(w_['ydbt']), w_['ydtm'], w_['ydbt']); cov.append(c_)
del _NET, _YS
log('quote strade: rete risolta', _st, '| copertura media del rilievo', round(float(np.mean(cov)) * 100, 1), '%')
# mozziconi "all'aperto" fra due gallerie in fila con la montagna sopra (le gallerie diventano poi un tubo solo): servivano alla rete
# per legare le quote, non sono una carreggiata. Restavano 13 m di autostrada sul prato e il terreno spianato lì apriva una buca in
# Via Turiggia (gt60)
_cg = [Point(q) for t_ in TUNNELS for q in (t_['line'].coords[0], t_['line'].coords[-1])]; _cgt = STRtree(_cg)
def _fra_gallerie(r):
    if r['bridge'] or r['line'].length > 45: return False
    c_ = r['line'].coords; q_ = [Point(c_[0]), Point(c_[-1])]
    if any(not len(_cgt.query(q, predicate='dwithin', distance=0.6)) for q in q_): return False
    m_ = r['line'].interpolate(0.5, normalized=True); return float(sample(Hs, m_.x, m_.y)[0]) > min(float(sample(Hs, q.x, q.y)[0]) for q in q_) - 3
_nfg = len(roads); roads = [r for r in roads if not _fra_gallerie(r)]; road_tree = STRtree([r['line'] for r in roads])
log('mozziconi fra due gallerie sotto la montagna tolti', _nfg - len(roads))
# tratti a raso corti tra due testate di ponte (viadotti Arma e Loria in A10: 30 m "a raso" nel dato, ma sotto c'è il
# fondovalle): se i dati grezzi stanno almeno 2 m sotto la retta tra le due testate, il tratto è ponte anche lui
_BEP, _BEY = [], []
for r in roads:
    if r['bridge'] and 'bprof' in r:
        _BEP += [r['line'].coords[0], r['line'].coords[-1]]; _BEY += [float(r['bprof'][1][0]), float(r['bprof'][1][-1])]
from scipy.spatial import cKDTree
_BKD = cKDTree(np.array(_BEP)) if _BEP else None
_nlink = 0
for r in roads:
    if _BKD is None or r['bridge'] or r['under'] or r['line'].length > 150: continue
    a_, b_ = r['line'].coords[0], r['line'].coords[-1]
    da_, ka_ = _BKD.query(a_); db_, kb_ = _BKD.query(b_)
    if da_ > 0.6 or db_ > 0.6: continue
    sp_ = r['prof'][0]; lin_ = _BEY[ka_] + (_BEY[kb_] - _BEY[ka_]) * sp_ / max(r['line'].length, 0.01)
    if float(np.max(lin_ - r['raw'])) < 2.0: continue
    r['bridge'] = True; r['bprof'] = r['prof']; _nlink += 1
log('tratti a raso tra due ponti diventati ponte', _nlink)
# Cavalcavia mancanti nei dati. Regola: dove l'ASSE di una via a raso (o un binario) entra in pianta nella carreggiata
# di un'altra (a raso o ponte), con almeno 4 m di dislivello e lontano dai nodi comuni, quella sopra è un impalcato per
# tutto il tratto sovrapposto (+ 3 m per parte) e sotto il terreno resta quello della via bassa. Vale per l'incrocio in
# un punto (strada sopra un sottopasso) e per i tratti sovrapposti (piazza sopra una strada coperta, via sopra l'imbocco
# di una galleria). Se l'asse resta fuori dalla carreggiata bassa le due vie sono affiancate con un muro in mezzo:
# niente impalcato, ci pensa la regola delle carreggiate strette qui sotto.
CROSS_BR = []
_GL = [r for r in roads if not r['bridge']] + [dict(rl, w=4.0, hw='rail', nodes=[], name='') for rl in rails if not rl['bridge']]
_GD = _GL + [dict(r, prof=r['bprof']) for r in roads if r['bridge'] and 'bprof' in r]   # chi può stare sotto: anche i ponti
_GLT = STRtree([r['line'] for r in _GD])
def _over(U, D):
    """tratti di U (stazioni) che passano sopra la carreggiata di D"""
    Lu = U['line'].length; thr = D['w'] / 2 + 2.5
    if Lu < 2: return []
    su = np.linspace(0, Lu, max(2, int(Lu) + 1)); P_ = shapely.line_interpolate_point(U['line'], su)
    dd = shapely.distance(D['line'], P_); near = dd < thr
    if not near.any(): return []
    yu = np.interp(su, U['prof'][0], U['prof'][1]); yd = np.interp(shapely.line_locate_point(D['line'], P_), D['prof'][0], D['prof'][1])
    hit = near & (yu - yd >= 4.0)
    for sk_, rd_ in _close_st(U, D): hit &= np.abs(su - sk_) > rd_   # vie collegate lì vicino: stessa superficie
    out = []; k = 0; n = len(su)
    while k < n:
        if not hit[k]: k += 1; continue
        j = k
        while j + 1 < n and (hit[j + 1] or (j + 6 < n and hit[j + 1:j + 7].any())): j += 1
        while not hit[j]: j -= 1
        if float(dd[k:j + 1].min()) < D['w'] / 2: out.append((max(0.0, su[k] - 3.0), min(Lu, su[j] + 3.0)))
        k = j + 1
    return out
for ia, A in enumerate(_GL):
    for ib in _GLT.query(A['line'], predicate='dwithin', distance=max(A['w'], 10.0) / 2 + 2.5):
        ib = int(ib)
        if ib == ia: continue
        B = _GD[ib]
        if A['hw'] == 'rail' and B['hw'] == 'rail': continue
        if B['line'].distance(A['line']) > B['w'] / 2 + 2.5: continue
        U = A; D = B
        for s0, s1 in _over(U, D):
            if s1 - s0 < 4: continue
            if any(a_ <= s0 + 1 and b_ >= s1 - 1 for a_, b_ in U.get('skip', ())): continue
            U.setdefault('skip', []).append((s0, s1))
            seg = substring(U['line'], s0, s1)
            n_ = max(2, int((s1 - s0) / 2) + 1)
            pts = [(seg.interpolate(f_, normalized=True).x, float(np.interp(s0 + (s1 - s0) * f_, U['prof'][0], U['prof'][1])), seg.interpolate(f_, normalized=True).y) for f_ in np.linspace(0, 1, n_)]
            CROSS_BR.append(dict(id=f"{U['id']}x{len(CROSS_BR)}", hw=U['hw'], w=U['w'], pts=pts, name=U.get('name', ''), line=LineString([(x_, z_) for x_, _, z_ in pts])))
_rid = {r['id']: r for r in rails}
for r in _GL:
    if r['hw'] == 'rail' and r.get('skip'): _rid[r['id']]['skip'] = r['skip']
log('cavalcavia ricavati dagli incroci senza nodo comune', len(CROSS_BR))
# Due carreggiate a quote diverse non possono occupare lo stesso suolo (carreggiate sfalsate dell'autostrada, tornanti
# stretti, rampe affiancate, via sopra un muro di sostegno). Dove i bordi sono più vicini di quanto serve alla griglia
# per fare il gradino (0.6 m con 1 m di dislivello, fino a 3.6 m da 4 m in su), oltre 10 m dai nodi comuni e fuori dalle
# campate dei cavalcavia, si stringe prima la via meno importante e poi l'altra (fino al 60 % della larghezza, mai
# sotto 1.5 m di semilarghezza; a pari rango in proporzione); lì niente sosta né marciapiede. Così l'asfalto non sale sul muro e non cade nella
# scarpata dell'altra. Sotto i 4 m tra gli assi con più di 4 m di dislivello la griglia di 2.5 m non basta: resta un
# bordo inclinato (limite noto, due stradine di servizio a Savona).
_AG = [r for r in roads if not r['bridge']]; _AGT = STRtree([r['line'] for r in _AG]); _nshr = 0
def _runs(arr):
    out = []; s0_ = 0
    for k in range(1, len(arr) + 1):
        if k == len(arr) or arr[k] != arr[s0_]: out.append((s0_, k - 1, arr[s0_])); s0_ = k
    return out
_new_hw = {}
def _inskip(r, s_):
    m_ = np.zeros(len(s_), bool)
    for a_, b_ in r.get('skip', ()): m_ |= (s_ >= a_ - 1.0) & (s_ <= b_ + 1.0)
    return m_
for ia, A in enumerate(_AG):
    PA_ = shapely.line_interpolate_point(A['line'], A['st']); ya_ = np.interp(A['st'], A['prof'][0], A['prof'][1]); hw_ = A['hw2'].copy(); A['hw2_l'] = A['hw2'].copy()
    ska_ = _inskip(A, A['st'])
    for ib in _AGT.query(A['line'], predicate='dwithin', distance=float(A['hw2'].max()) + 9.5):
        ib = int(ib)
        if ib == ia: continue
        B = _AG[ib]; dd = shapely.distance(B['line'], PA_); sb_ = shapely.line_locate_point(B['line'], PA_)
        hb_ = np.interp(sb_, B['st'], B['hw2']); yb_ = np.interp(sb_, B['prof'][0], B['prof'][1])
        dy_ = np.abs(ya_ - yb_); gap_ = np.clip(0.6 + (dy_ - 1.0), 0.6, 3.6)
        need_ = A['hw2'] + hb_ + gap_ - dd
        m_ = (need_ > 0) & (dy_ > 1.0) & ~ska_ & ~_inskip(B, sb_)
        for sk_, rd_ in _close_st(A, B, 10.0): m_ &= np.abs(A['st'] - sk_) > rd_   # nei primi 10 m di strada dal collegamento: stessa superficie
        if m_.any():   # dove le due vie si incrociano in pianta una passa sopra l'altra (ponte, sottopasso): lì i muri sono le spalle
            for q in _xpts(A['line'], B['line']): m_ &= np.abs(A['st'] - A['line'].project(q)) > 25.0
        if not m_.any(): continue
        # ognuna può scendere fino al 60 % della sua larghezza (mai sotto 1.5 m di semilarghezza); se nemmeno così le due
        # carreggiate stanno affiancate (asse dell'una dentro l'altra: quote incoerenti, non un muro) non si tocca niente
        mna_ = np.minimum(A['hw2'], np.maximum(1.5, 0.6 * A['hw2'])); mnb_ = np.minimum(hb_, np.maximum(1.5, 0.6 * hb_))
        m_ &= dd >= mna_ + mnb_
        if not m_.any(): continue
        # cede prima la via meno importante, poi l'altra; a pari rango in proporzione
        if A['rank'] < B['rank']: cut_ = np.minimum(need_, A['hw2'] - mna_)
        elif A['rank'] > B['rank']: cut_ = np.clip(need_ - (hb_ - mnb_), 0.0, A['hw2'] - mna_)
        else: cut_ = np.minimum(need_ * A['hw2'] / (A['hw2'] + hb_), A['hw2'] - mna_)
        hw_[m_] = np.minimum(hw_[m_], (A['hw2'] - cut_)[m_])
    if len(A['st']) > 32:   # la via contro se stessa: i due rami di un tornante
        C_ = np.c_[shapely.get_x(PA_), shapely.get_y(PA_)]; pr_ = cKDTree(C_).query_pairs(2 * float(A['hw2'].max()) + 3.6, output_type='ndarray')
        if len(pr_):
            pr_ = pr_[np.abs(A['st'][pr_[:, 0]] - A['st'][pr_[:, 1]]) > 30.0]
            pr_ = np.r_[pr_, pr_[:, ::-1]] if len(pr_) else pr_
        if len(pr_):
            k_, l_ = pr_[:, 0], pr_[:, 1]; dd = np.hypot(*(C_[k_] - C_[l_]).T); dy_ = np.abs(ya_[k_] - ya_[l_]); gap_ = np.clip(0.6 + (dy_ - 1.0), 0.6, 3.6)
            mn_ = np.minimum(A['hw2'], np.maximum(1.5, 0.6 * A['hw2']))
            m_ = (dd < A['hw2'][k_] + A['hw2'][l_] + gap_) & (dy_ > 1.0) & ~ska_[k_] & ~ska_[l_] & (dd >= mn_[k_] + mn_[l_])
            if m_.any():
                new_ = np.maximum(mn_[k_], (dd - gap_) * A['hw2'][k_] / (A['hw2'][k_] + A['hw2'][l_]))
                np.minimum.at(hw_, k_[m_], new_[m_])
    # palazzi a filo strada: la carreggiata si ferma a 30 cm dal muro (mai sotto 1.5 m di semilarghezza, 2.6 sulle vie
    # principali: quel che resta sopra lo taglia caselli.clip_buildings). I passaggi sotto i palazzi non contano.
    if A['hw'] != 'track' and not A['under']:
        mn_ = np.minimum(A['hw2'], 1.5 if A['rank'] <= 5 else 2.6)
        for k in bld_tree.query(A['line'], predicate='dwithin', distance=float(A['hw2'].max()) + 0.3):
            if caselli.crosses(A, BLD[int(k)]): continue
            lm_ = np.maximum(shapely.distance(BLD[int(k)]['P'], PA_) - 0.3, mn_); hw_ = np.minimum(hw_, lm_); A['hw2_l'] = np.minimum(A['hw2_l'], lm_)   # hw2_l: larghezza che ci starebbe tra i muri, senza le strettoie per le quote
    if (hw_ < A['hw2'] - 0.05).any(): _new_hw[ia] = hw_
for ia, hw_ in _new_hw.items():
    A = _AG[ia]; _nshr += int((hw_ < A['hw2'] - 0.05).sum())
    # il restringimento entra ed esce in modo graduale (0.25 m di semilarghezza ogni 2 m): niente denti nel bordo
    for _ in range(40):
        hn_ = np.minimum(hw_, np.minimum(np.r_[hw_[1:], hw_[-1]], np.r_[hw_[0], hw_[:-1]]) + 0.25)
        if np.allclose(hn_, hw_): break
        hw_ = hn_
    ch_ = hw_ < A['hw2'] - 0.05
    A['hw2'] = np.minimum(A['hw2'], hw_)
    for sd_ in A['side'].values(): sd_['sw'][ch_] = 0.0; sd_['park'][ch_] = 'none'
    # dove la carreggiata è stretta di oltre 25 cm niente righe (quelle di margine starebbero fuori dall'asfalto)
    A['narrow'] = unary_union([substring(A['line'], max(0.0, A['st'][a_] - 1.0), min(A['line'].length, A['st'][b_] + 1.0)).buffer(A['w'] / 2 + 1.5, cap_style='flat')
                               for a_, b_, v_ in _runs(list(hw_ < A['w'] / 2 - 0.25)) if v_ and A['st'][b_] + 1.0 > A['st'][a_] - 1.0 + 0.5])
log('carreggiate strette perché affiancate a un\'altra a quota diversa: campioni', _nshr)
mask = np.zeros((NZ, NX), bool); hwpx = np.zeros((NZ, NX), np.float32); rk = np.zeros((NZ, NX), np.int16); hpx = np.zeros((NZ, NX), np.float32)
def raster_line(line, half, rank, prof=None, skip=()):
    L = line.length; n = max(2, int(L / 0.8) + 1)
    for t in range(n):
        sd = t * L / (n - 1)
        if any(a_ <= sd <= b_ for a_, b_ in skip): continue   # campata di cavalcavia: il terreno resta quello della strada sotto
        p = line.interpolate(sd)
        i, j = int(round((p.x - X0) / GS)), int(round((p.y - Z0) / GS))
        if 0 <= i < NX and 0 <= j < NZ and rank >= rk[j, i]:
            mask[j, i] = True; hwpx[j, i] = max(hwpx[j, i] if rank == rk[j, i] else 0, half); rk[j, i] = rank
for rl in rails:   # massicciata (rango 0: le strade la sovrascrivono)
    if not rl['bridge']: raster_line(rl['line'], 3.2, 0, rl['prof'], rl.get('skip', ()))
for r in sorted([r for r in roads if not r['bridge']], key=lambda r: r['rank']):
    sw = max(r['side']['left']['sw'].max(), r['side']['right']['sw'].max())
    raster_line(r['line'], r['w'] / 2 + sw + 0.5, r['rank'] + (20 if r['under'] else 0), r['prof'], r.get('skip', ()))
# ciclabili e vie pedonali: griglia a parte. Prima entravano nella stessa griglia delle strade con la quota del DTM e,
# dove corrono attaccate alla carreggiata (ciclabile sull'ex ferrovia lungo l'Aurelia), metà asfalto prendeva la loro
# quota: gobbe. Regola: la carreggiata comanda sempre, il percorso pedonale si adatta solo fuori dall'asfalto.
WMASK = np.zeros((NZ, NX), bool); WHALF = np.zeros((NZ, NX), np.float32)
for wk in walks:
    if wk['bridge'] or wk['hw'] in ('path', 'steps', 'footway', 'bridleway'): continue
    if wk['area']: continue
    L_ = wk['line'].length; hw_ = wk['w'] / 2 + 0.3
    for v in np.linspace(0, L_, max(2, int(L_ / 0.8) + 1)):
        p = wk['line'].interpolate(v); i, j = int(round((p.x - X0) / GS)), int(round((p.y - Z0) / GS))
        if 0 <= i < NX and 0 <= j < NZ: WMASK[j, i] = True; WHALF[j, i] = max(WHALF[j, i], hw_)
dist, (ji, ii) = ndimage.distance_transform_edt(~mask, return_indices=True)
dist *= GS
half = hwpx[ji, ii]
del ji, ii, hpx
# Carreggiata sul terreno. Prima: quota del pixel d'asse più vicino (griglia di 2.5 m) e fascia piana fino al
# marciapiede, poi 5 m di raccordo verso il DTM. Difetti: l'asse "a scatti" spostava la fascia piana fino a 1.8 m (asfalto
# che sale sulla parete o cade nella scarpata), le fasce di sosta restavano fuori dal piano, dove il DTM è sfasato
# rispetto alla strada nascevano muri di terra accanto all'asfalto.
# Regola: per ogni vertice della griglia distanza ESATTA dall'asse e quota del profilo nel punto proiettato;
#  - è in piano ogni vertice dentro carreggiata + sosta + marciapiede + 0.5 m e ogni vertice di una cella toccata
#    dall'asfalto (così l'asfalto non poggia mai su un triangolo inclinato);
#  - sull'asfalto comanda la via di rango più alto (le altre vi arrivano già raccordate), nel margine la più vicina;
#  - lo scarto strada - DTM si propaga al terreno vicino (media pesata entro ~10 m, sfuma a 30 m): se il DTM è sbagliato
#    di metri tutta la zona segue la strada invece di lasciarla in una trincea o su un argine;
#  - il raccordo oltre il piano è lungo almeno 5 m e si allunga col dislivello (fino a 14 m).
log('carreggiate: piano esatto')
_KEY = np.full((NZ, NX), -1, np.int16); _WS = np.zeros((NZ, NX), np.float32); _HS = np.zeros((NZ, NX), np.float32); _WU = np.zeros((NZ, NX), np.float32)
_DF = np.full((NZ, NX), 9.0, np.float32); _CA = np.full((NZ - 1, NX - 1), 9.0, np.float32)
_REACH = 3.6; _KBIN = 2 + int((_REACH - 1.8) * 25)
def _lay(line, st, Ak, Fk, prof, rank, under, skip, flat=(False, False), rail=False, core=24.0):
    L = line.length; Am = float(np.max(Ak)); R_ = Am + _REACH; mg = R_ + 1.0
    if L < 0.05: return
    nch = max(1, int(math.ceil(L / core)))
    for c in range(nch):
        c0, c1 = c * L / nch, (c + 1) * L / nch
        e0, e1 = max(0.0, c0 - mg), min(L, c1 + mg)
        ext = substring(line, e0, e1) if (e0 > 0 or e1 < L) else line
        if ext.geom_type != 'LineString' or ext.length < 1e-6: continue
        x0b, z0b, x1b, z1b = ext.bounds
        i0, i1 = max(0, int(math.floor((x0b - R_ - X0) / GS))), min(NX - 1, int(math.ceil((x1b + R_ - X0) / GS)))
        j0, j1 = max(0, int(math.floor((z0b - R_ - Z0) / GS))), min(NZ - 1, int(math.ceil((z1b + R_ - Z0) / GS)))
        if i1 - i0 < 1 or j1 - j0 < 1: continue
        for cen in (0, 1):   # 0: vertici; 1: centri delle celle (solo per sapere quali celle tocca l'asfalto)
            gi, gj = np.meshgrid(np.arange(i0, i1 + 1 - cen), np.arange(j0, j1 + 1 - cen))
            gi = gi.ravel(); gj = gj.ravel()
            pts = shapely.points(X0 + (gi + 0.5 * cen) * GS, Z0 + (gj + 0.5 * cen) * GS)
            d = shapely.distance(ext, pts); m = d <= (Am + 1.8 if cen else R_)
            if not m.any(): continue
            pts = pts[m]; d = d[m]; jj = gj[m]; ii = gi[m]
            sl = shapely.line_locate_point(ext, pts) + e0
            keep = np.ones(len(sl), bool)
            if c > 0: keep &= sl >= c0 - 1e-6
            if c < nch - 1: keep &= sl < c1 - 1e-6
            if flat[0]: keep &= sl > 1e-6        # testa di ponte: il piano finisce dove comincia l'impalcato, senza
            if flat[1]: keep &= sl < L - 1e-6    # la mezzaluna che invadeva la strada che passa lì sotto
            for a_, b_ in skip:
                a2_ = a_ + 2.6 if a_ > 0.5 else -1.0; b2_ = b_ - 2.6 if b_ < L - 0.5 else L + 1.0
                if b2_ - a2_ > 1.8: keep &= ~((sl >= a2_) & (sl <= b2_))
            if not keep.any(): continue
            d = d[keep]; jj = jj[keep]; ii = ii[keep]; sl = sl[keep]
            da = (d - np.interp(sl, st, Ak)).astype(np.float32)
            if cen:
                _CA[jj, ii] = np.minimum(_CA[jj, ii], da); continue
            _DF[jj, ii] = np.minimum(_DF[jj, ii], (d - np.interp(sl, st, Fk)).astype(np.float32))
            h = np.interp(sl, prof[0], prof[1]).astype(np.float32); on = da <= 0
            if rail: key = np.where(on, _KBIN, 0).astype(np.int16)   # massicciata: cede a qualsiasi carreggiata e al margine che le serve (celle toccate dall'asfalto), non al resto del margine: il binario accanto alla via saliva e scendeva sul suo ciglio (gt60)
            else: key = np.where(on, 100 + rank + (20 if under else 0), (lambda m_: m_ + (m_ >= _KBIN))(2 + np.clip((_REACH - da) * 25.0, 0, 88).astype(np.int16))).astype(np.int16)   # margine: vince il bordo più vicino
            w = np.where(on, 0.3 - da, 0.05 + np.maximum(0.0, 1 - da / _REACH)).astype(np.float32)
            cur = _KEY[jj, ii]; gt = key > cur; eq = key == cur
            _KEY[jj[gt], ii[gt]] = key[gt]; _WS[jj[gt], ii[gt]] = w[gt]; _HS[jj[gt], ii[gt]] = w[gt] * h[gt]; _WU[jj[gt], ii[gt]] = w[gt] * under
            _WS[jj[eq], ii[eq]] += w[eq]; _HS[jj[eq], ii[eq]] += w[eq] * h[eq]; _WU[jj[eq], ii[eq]] += w[eq] * under
_BHK = cKDTree(np.array([c_ for q in roads + rails if q['bridge'] for c_ in (q['line'].coords[0], q['line'].coords[-1])] or [(1e9, 1e9)]))
def _heads(ln): return (_BHK.query(ln.coords[0])[0] < 0.6, _BHK.query(ln.coords[-1])[0] < 0.6)
# massicciata: sotto qualsiasi strada, margini compresi. Dove il binario è in trincea, su un muro o esce da una galleria
# a 10 m di dislivello dalla via accanto (Via Santuario, Celle) si prendeva il bordo della carreggiata.
for rl in rails:
    if not rl['bridge']:
        _lay(rl['line'], np.array([0.0, rl['line'].length]), np.array([2.0, 2.0]), np.array([3.2, 3.2]), rl['prof'], 0, False, rl.get('skip', ()), _heads(rl['line']), True)
_PKW = dict(par=2.2, perp=5.0, ang=4.6, moto=2.0)
livelli.sosta_ai_binari(roads, rails, _PKW, log)
for r in roads:
    if r['bridge']: continue
    pw_ = np.zeros(r['n']); sw_ = np.zeros(r['n'])
    for sd_ in r['side'].values():
        pk_ = np.array([_PKW.get(p_, 0.0) for p_ in sd_['park']]); pk_[r['near_j']] = 0.0
        pw_ = np.maximum(pw_, pk_); sw_ = np.maximum(sw_, sd_['sw'])
    Ak_ = r['hw2'] + pw_
    _lay(r['line'], r['st'], Ak_, Ak_ + sw_ + 0.5, r['prof'], r['rank'], r['under'], r.get('skip', ()), _heads(r['line']))
_touch = _CA <= 1.77
ROADFLAT = _DF <= 0
ROADFLAT[:-1, :-1] |= _touch; ROADFLAT[1:, :-1] |= _touch; ROADFLAT[:-1, 1:] |= _touch; ROADFLAT[1:, 1:] |= _touch
ROADFLAT &= _WS > 0
_Hflat = np.where(ROADFLAT, _HS / np.maximum(_WS, 1e-9), 0.0).astype(np.float32)
# Marciapiedi (tools/marciapiedi.py): quello di una strada segue la quota della strada, il versante comincia dopo. Vale per i
# marciapiedi generati, per quelli disegnati a parte in OSM e per quelli del rilievo; l'asfalto e la massicciata comandano.
import marciapiedi
for wk in walks:
    tg_ = WAYS[wk['id']][1]; wk['fw'] = tg_.get('footway'); wk['livello'] = str(tg_.get('layer', '0')) not in ('0', '') or tg_.get('covered') == 'yes'
MARC = marciapiedi.Marciapiedi(X0, Z0, GS, NX, NZ, roads, walks, {w['id']: WAYS[w['id']][0] for w in walks}, NP, dbt_load, geo.L, log)
MARC.accosta(lambda x_, z_: sample(Hs, x_, z_))
_core = (_KEY >= 100) | (_KEY == _KBIN)
_core[:-1, :-1] |= _touch; _core[1:, :-1] |= _touch; _core[:-1, 1:] |= _touch; _core[1:, 1:] |= _touch
_swm, _swh, _swu = MARC.piano(_core & ROADFLAT, SEA)
_Hflat = np.where(_swm, _swh, _Hflat); ROADFLAT |= _swm
_WS = np.where(_swm, 1.0, _WS).astype(np.float32); _WU = np.where(_swm, _swu, _WU).astype(np.float32)
del _core, _swm, _swh, _swu
_dout, (_sj, _si) = ndimage.distance_transform_edt(~ROADFLAT, return_indices=True); _dout = (_dout * GS).astype(np.float32)
Hroad = _Hflat[_sj, _si]   # quota della carreggiata più vicina
_src = ROADFLAT & (_WU < 0.5 * _WS)   # i sottopassi scavati non trascinano giù il terreno attorno
_num = ndimage.gaussian_filter(np.where(_src, _Hflat - Hs, 0.0).astype(np.float32), 10.0 / GS, truncate=4.0)
_den = ndimage.gaussian_filter(_src.astype(np.float32), 10.0 / GS, truncate=4.0)
_g = np.clip(_dout / 30.0, 0, 1); _g = 1 - _g * _g * (3 - 2 * _g)
DTMFIX = np.where(_den > 1e-5, _num / np.maximum(_den, 1e-5), 0.0) * _g   # correzione del DTM vicino alle strade
del _num, _den, _g, _KEY, _HS, _CA, _DF, _touch
_T = Hs + DTMFIX
_B = np.clip(2.0 * np.abs(_T - Hroad), 5.0, 14.0)
t = np.clip(_dout / _B, 0, 1); t = t * t * (3 - 2 * t)
H = np.where(ROADFLAT, _Hflat, Hroad * (1 - t) + _T * t)
H = np.where(SEA & (_dout > 5), Hs, H)
ROAD_D = np.where(ROADFLAT, 0.0, 1.0).astype(np.float32); ROAD_HALF = np.broadcast_to(np.float32(0.5), (NZ, NX)); ROAD_H = Hroad   # per gli imbocchi delle gallerie
log('carreggiate: vertici in piano', int(ROADFLAT.sum()), 'correzione DTM media (m) vicino alle strade', round(float(np.abs(DTMFIX[_dout < 15]).mean()), 2))
del _T, _B, _WS, _WU, _sj, _si
H = MARC.liberi(H, ROADFLAT, _dout, sample, DTMFIX)
if WMASK.any():
    dw_, (wj_, wi_) = ndimage.distance_transform_edt(~WMASK, return_indices=True); dw_ *= GS
    hw_ = WHALF[wj_, wi_]
    # per collocare alberi e oggetti contano anche i percorsi pedonali (come prima)
    use_ = (dw_ - hw_) < (dist - half)
    dist = np.where(use_, dw_, dist); half = np.where(use_, hw_, half)
    del dw_, wj_, wi_, use_
H = H.astype(np.float64)

# ------------------------------------------------------------------ fiumi e rii
# Alvei: OSM (acqua di fiume, riverbank, multipoligoni) + DBT "area bagnata"; rii: linee OSM + mezzerie DBT a cielo aperto.
# Mai sulla carreggiata a raso. Nei torrenti larghi il letto è scavato e l'acqua scende verso il mare (quota per cella).
log('fiumi')
RIV_P = []
def is_river_area(tg): return tg.get('waterway') == 'riverbank' or tg.get('natural') == 'water' and tg.get('water') in ('river', 'stream', 'canal', 'oxbow', 'stream_pool', 'rapids')
for w, (nds, tg) in WAYS.items():
    if is_river_area(tg):
        p = poly_of_way(w)
        if p is not None: RIV_P.append(p)
for tg, p in RELPOLY:
    if is_river_area(tg): RIV_P.append(p)
for p, pr in dbt_polys(dbt_load('bagnate')): RIV_P.append(p)
RIV_L = []   # (linea, larghezza, nome)
for w, (nds, tg) in WAYS.items():
    ww = tg.get('waterway')
    if ww not in ('river', 'stream', 'canal', 'ditch', 'drain'): continue
    if tg.get('tunnel') in ('yes', 'culvert', 'flooded') or tg.get('covered') == 'yes' or str(tg.get('layer', '0')).startswith('-') or tg.get('location') == 'underground': continue
    c = wcoords(w)
    if len(c) < 2: continue
    wd = num(tg.get('width')) or dict(river=9.0, stream=2.4, canal=3.0, ditch=1.2, drain=1.4)[ww]
    RIV_L.append((LineString(c), min(wd, 25.0), tg.get('name') or ''))
_osm_riv = unary_union([l_ for l_, _, _ in RIV_L]) if RIV_L else None
n_dbt = 0
for f_ in dbt_load('idrico'):
    pr = f_['properties']; g_ = f_['geometry']
    if not g_ or pr.get('def_tipo') != 'Mezzeria' or 'sottopasso' in (pr.get('def_livello') or '').lower() and not (pr.get('def_livello') or '').lower().startswith('n'): continue
    lines_ = [g_['coordinates']] if g_['type'] == 'LineString' else g_['coordinates'] if g_['type'] == 'MultiLineString' else []
    for cs in lines_:
        ln_ = LineString([geo.L(q[0], q[1]) for q in cs])
        if ln_.length < 3: continue
        if _osm_riv is not None:
            ln_ = ln_.difference(_osm_riv.buffer(6.0))
            if ln_.is_empty: continue
        for part in (ln_.geoms if hasattr(ln_, 'geoms') else [ln_]):
            if part.geom_type == 'LineString' and part.length >= 3: RIV_L.append((part, 2.0, pr.get('nome') or '')); n_dbt += 1
# carreggiate a raso: l'acqua non ci passa mai sopra (lì il rio è tombinato o passa sotto un ponticello)
_rd_cut = unary_union([r['line'].buffer(r['w'] / 2 + 1.0, cap_style='flat') for r in roads if not r['bridge'] and not r['under']])
RIVER = unary_union(RIV_P + [l_.buffer(w_ / 2, cap_style='round', quad_segs=3) for l_, w_, _ in RIV_L])
RIVER = RIVER.difference(_rd_cut).intersection(box(X0, Z0, X0 + NX * GS, Z0 + NZ * GS))
RIVER_WIDE = unary_union(RIV_P).buffer(0) if RIV_P else Polygon()
log('fiumi: alvei', len(RIV_P), 'linee', len(RIV_L), '(DBT in più', n_dbt, ') area', int(RIVER.area), 'm2')
# griglia: celle d'alveo largo -> quota dell'acqua = minimo locale del terreno, lisciata; letto scavato sotto
gx_, gz_ = np.meshgrid(X0 + np.arange(NX) * GS, Z0 + np.arange(NZ) * GS)   # vertici della griglia delle quote
RM = np.zeros((NZ, NX), bool)
if not RIVER_WIDE.is_empty:
    x0r, z0r, x1r, z1r = RIVER_WIDE.bounds
    i0, i1 = max(0, int((x0r - X0) / GS) - 1), min(NX, int((x1r - X0) / GS) + 2); j0, j1 = max(0, int((z0r - Z0) / GS) - 1), min(NZ, int((z1r - Z0) / GS) + 2)
    RM[j0:j1, i0:i1] = shapely.contains_xy(RIVER_WIDE, gx_[j0:j1, i0:i1], gz_[j0:j1, i0:i1])
RM &= ~SEA
Hm = ndimage.minimum_filter(np.where(RM, Hs, 1e4), size=7)
wgt = ndimage.gaussian_filter(RM.astype(np.float32), 2.0); WLg = ndimage.gaussian_filter(np.where(RM, Hm, 0.0), 2.0) / np.maximum(wgt, 1e-3)
WLg = np.where(RM, np.minimum(WLg, Hm + 0.4), WLg) + 0.2
WLg = np.maximum(WLg, 0.05)   # mai sotto il livello del mare
inner = ndimage.binary_erosion(RM, iterations=1) & ~ROADFLAT
H = np.where(inner, np.minimum(H, WLg - 0.6), H)
RM_ok = ndimage.binary_dilation(RM, iterations=3)
log('fiumi: celle d alveo', int(RM.sum()), 'scavate', int(inner.sum()))
def water_y(x, z):
    x = np.atleast_1d(x); z = np.atleast_1d(z)
    i = np.clip(((x - X0) / GS).astype(int), 0, NX - 1); j = np.clip(((z - Z0) / GS).astype(int), 0, NZ - 1)
    return np.where(RM_ok[j, i], sample(WLg, x, z), sample(H, x, z) + 0.09)
def Hat(x, z): return sample(H, x, z)
def flatten_area(poly, src, blend=4.0, maxdz=3.0, maxres=2.2, maxslope=0.08):
    """Piazzale in piano: piano ai minimi quadrati sulle quote src dentro il poligono, raccordato ai bordi (strade escluse)."""
    global H
    x0_, z0_, x1_, z1_ = poly.bounds
    i0, i1 = max(0, int((x0_ - blend - X0) / GS)), min(NX, int((x1_ + blend - X0) / GS) + 2)
    j0, j1 = max(0, int((z0_ - blend - Z0) / GS)), min(NZ, int((z1_ + blend - Z0) / GS) + 2)
    if i1 - i0 < 2 or j1 - j0 < 2: return False
    gx, gz = gx_[j0:j1, i0:i1], gz_[j0:j1, i0:i1]
    ins = shapely.contains_xy(poly, gx, gz)
    if ins.sum() < 6: return False
    S = src[j0:j1, i0:i1]
    A = np.c_[np.ones(ins.sum()), gx[ins] - poly.centroid.x, gz[ins] - poly.centroid.y]; b = S[ins]; keep = np.ones(len(b), bool)
    for _ in range(3):
        c, *_r = np.linalg.lstsq(A[keep], b[keep], rcond=None)
        res = np.abs(A @ c - b); keep = res < max(0.8, np.percentile(res, 75) * 1.5)
        if keep.sum() < 6: return False
    if float(np.sqrt(np.mean((A[keep] @ c - b[keep]) ** 2))) > maxres: return False
    sl = math.hypot(c[1], c[2])
    if sl > maxslope: c[1] *= maxslope / sl; c[2] *= maxslope / sl
    plane = c[0] + c[1] * (gx - poly.centroid.x) + c[2] * (gz - poly.centroid.y)
    Hc = H[j0:j1, i0:i1]
    plane = np.clip(plane, Hc - maxdz, Hc + maxdz)
    d = shapely.distance(poly, shapely.points(gx.ravel(), gz.ravel())).reshape(gx.shape)
    t = np.clip(d / blend, 0, 1); t = t * t * (3 - 2 * t)
    road = ROADFLAT[j0:j1, i0:i1]
    H[j0:j1, i0:i1] = np.where(road | (d > blend), Hc, plane * (1 - t) + Hc * t)
    return True
def Hat1(x, z): return float(sample(H, x, z)[0])

# ponti: impalcato interpolato tra gli estremi
BRIDGES = []
for r in roads + [dict(id=w['id'], line=w['line'], w=w['w'], bridge=w['bridge'], hw=w['hw'], name=w['name']) for w in walks if w['bridge'] and not w['area']] + \
         [dict(id=rl['id'], line=rl['line'], w=4.0, bridge=rl['bridge'], hw='rail', name='', **({'bprof': rl['deck']} if rl['bridge'] else {})) for rl in rails]:
    if not r['bridge']: continue
    ln = r['line']; a, b = ln.coords[0], ln.coords[-1]
    if 'bprof' in r:   # ponte stradale: impalcato dal profilo della rete (prosegue liscio le strade che arrivano alle testate)
        cs_ = np.array(ln.coords); sv_ = np.r_[0.0, np.cumsum(np.hypot(*np.diff(cs_, axis=0).T))]
        sv_ = np.unique(np.round(np.r_[sv_, np.linspace(0, ln.length, max(2, int(ln.length / 4.0) + 1))], 3))
        P_ = shapely.line_interpolate_point(ln, sv_)
        BRIDGES.append(dict(id=r['id'], hw=r['hw'], w=r['w'], name=r.get('name', ''), line=ln,
                            pts=[(float(x), float(y), float(z)) for x, y, z in zip(shapely.get_x(P_), np.interp(sv_, r['bprof'][0], r['bprof'][1]), shapely.get_y(P_))]))
        continue
    ha, hb = Hat1(*a), Hat1(*b)
    s_, y_, cv_ = road_profile(ln, 'road', 'ponte', 9.0, gmax=GMAX.get(r['hw'], 0.2))
    if cv_ >= 0.4:   # impalcato dalle quote della Regione
        pts = [(x, float(np.interp(ln.project(Point(x, z)), s_, y_)), z) for x, z in ln.coords]
    else:            # altrimenti interpolato tra gli estremi
        pts = [(x, ha + (hb - ha) * ln.project(Point(x, z)) / max(ln.length, 0.01), z) for x, z in ln.coords]   # (x, y, z)
    # mai sotto il terreno di oltre 0
    BRIDGES.append(dict(id=r['id'], hw=r['hw'], w=r['w'], pts=pts, name=r.get('name', ''), line=ln))
# testate: l'impalcato parte alla quota della strada a raso che arriva al nodo (prima scalini fino a 3 m, es. Via San Lorenzo)
_GRD = [r for r in roads if not r['bridge'] and not r['under'] and 'prof' in r]; _GRT = STRtree([r['line'] for r in _GRD])
_nbe = 0
for br in BRIDGES:
    if br['hw'] == 'rail': continue
    ln = br['line']; Lb = ln.length
    for at_end in (0, 1):
        P_ = Point(ln.coords[-1] if at_end else ln.coords[0])
        cand = [_GRD[k] for k in _GRT.query(P_.buffer(0.4)) if _GRD[k]['line'].distance(P_) < 0.3]
        if not cand: continue
        top_ = max(q['rank'] for q in cand)
        yg = float(np.mean([np.interp(q['line'].project(P_), q['prof'][0], q['prof'][1]) for q in cand if q['rank'] == top_]))
        y0_ = br['pts'][-1][1] if at_end else br['pts'][0][1]; off = yg - y0_
        if abs(off) < 0.2 or abs(off) > 6: continue
        Lf = max(6.0, min(30.0, 0.45 * Lb))
        if len(br['pts']) < Lb / 3:   # infittisce l'impalcato perché il raccordo sia graduale
            ss = [ln.project(Point(x, z)) for x, _, z in br['pts']]; ys_ = [y for _, y, _ in br['pts']]
            br['pts'] = [(q.x, float(np.interp(v, ss, ys_)), q.y) for v in np.linspace(0, Lb, max(2, int(Lb / 2.5) + 1)) for q in [ln.interpolate(v)]]
        br['pts'] = [(x, y + off * (lambda f: f * f * (3 - 2 * f))(max(0.0, 1 - (Lb - ln.project(Point(x, z)) if at_end else ln.project(Point(x, z))) / Lf)), z) for x, y, z in br['pts']]
        _nbe += 1
log('testate dei ponti raccordate alla strada', _nbe)
BRIDGES += CROSS_BR
log('ponti', len(BRIDGES), 'di cui cavalcavia ricavati', len(CROSS_BR))
from scipy.spatial import cKDTree
# (2) passerelle pedonali sopra una strada: l'impalcato passa almeno 5.2 m sopra la carreggiata (prima scendeva in
# linea retta verso le scale e chiudeva la strada: Via Matteotti, passerella sopra l'A10 a Albisola). Rampe ripide = scale.
_GRD2 = [r for r in roads if not r['bridge'] and 'prof' in r]; _GRT2 = STRtree([r['line'] for r in _GRD2])
_nfb = 0
for br in BRIDGES:
    if br['hw'] in DRIVE_W or br['hw'] == 'rail': continue
    ln = br['line']; Lb = ln.length
    if Lb < 3: continue
    ss_ = [ln.project(Point(x, z)) for x, _, z in br['pts']]; ys0_ = [y for _, y, _ in br['pts']]
    need = []
    for k in _GRT2.query(ln):
        rr = _GRD2[int(k)]; X_ = ln.intersection(rr['line'])
        for q in ([X_] if X_.geom_type == 'Point' else [g for g in getattr(X_, 'geoms', []) if g.geom_type == 'Point']):
            sb = ln.project(q); yb = float(np.interp(sb, ss_, ys0_)); yr = float(np.interp(rr['line'].project(q), rr['prof'][0], rr['prof'][1]))
            if yb < yr - 1.0 or yb >= yr + 5.2: continue
            tb_ = tangent(ln, sb); tr_ = tangent(rr['line'], rr['line'].project(q)); sn = max(0.35, abs(tb_[0] * tr_[1] - tb_[1] * tr_[0]))
            need.append((sb, yr + 5.2, (rr['w'] / 2 + 1.5) / sn))
    if not need: continue
    sv = np.linspace(0, Lb, max(2, int(Lb / 1.0) + 1)); yv = np.interp(sv, ss_, ys0_)
    for sb, yn, hs in need: yv = np.maximum(yv, yn - 0.9 * np.maximum(0, np.abs(sv - sb) - hs))
    br['pts'] = [(q.x, float(y), q.y) for v, y in zip(sv, yv) for q in [ln.interpolate(v)]]; _nfb += 1
log('passerelle alzate sopra le strade', _nfb)
# (2b) ponti e passerelle sull'acqua navigabile (gt56). Prima l'impalcato era la retta tra le quote del terreno alle due
# testate: sull'acqua il "terreno" è il fondale, quindi il Ponte Pertini nella darsena di Savona stava a 0.4-1.0 m e i ponti
# della Marina di Varazze sott'acqua, e i parapetti facevano da sbarramento per le barche. Regole:
#  - navigabile = acqua collegata al mare aperto sulla griglia delle quote, moli esclusi;
#  - le passerelle che si toccano sono una rete sola: quota nota dove arrivano a terra (o sul piano di un molo), in mezzo si
#    distribuisce lungo la rete invece di leggere il fondale;
#  - su ogni specchio navigabile che attraversano, nel punto più largo, un canale di NAV_CAN metri con NAV_LUCE sotto la soletta;
#    ai lati si scende a NAV_P al massimo; se alla testata si è ancora in alto, la rampa prosegue a terra lungo il percorso
#    pedonale che continua il ponte, finché incontra il suolo;
#  - la stessa rete rispetta anche la luce sulle strade che scavalca (LUCE_STR, la regola delle passerelle qui sopra, che qui
#    andava persa: a Celle la passerella del lungomare passava a 2.5 m da Via dei Cordari). La salita resta dolce dove c'è
#    spazio; verso una testata vicina diventa una scala, fino a SCALA_P; se nemmeno così ci si arriva, il massimo possibile.
NAV_LUCE, NAV_SOL, NAV_P, NAV_CAN = 3.6, 0.4, 0.095, 10.0
LUCE_STR, SCALA_P = 5.2, 0.6
import heapq
_PIER_P = []   # moli e pennelli con la quota del loro piano (js/world.js, buildWater)
for w, (nds, tg) in WAYS.items():
    if tg.get('man_made') not in ('pier', 'groyne', 'breakwater'): continue
    c = wcoords(w)
    if len(c) < 2: continue
    p = poly_of_way(w) if nds[0] == nds[-1] and len(c) >= 4 else LineString(c).buffer(4.0 if tg['man_made'] != 'pier' else 2.5, cap_style='round')
    if p is not None: _PIER_P.append((p, 1.3 if tg['man_made'] == 'pier' else 0.9))
# vie e percorsi disegnati sul mare fuori dai moli (banchine nuove che il DTM non ha, Marina di Varazze): banchina sotto
QUAYS = []
_pu = STRtree([p for p, _ in _PIER_P]) if _PIER_P else None
for q in [r for r in roads if not r['bridge'] and not r['under']] + [wk for wk in walks if not wk['bridge']]:
    if WAYS.get(q['id'], ((), {}))[1].get('leisure') == 'slipway': continue
    ln = q['line']; n = max(2, int(ln.length / 2.0) + 1); sv = np.linspace(0, ln.length, n); P_ = shapely.line_interpolate_point(ln, sv); xs, zs = shapely.get_x(P_), shapely.get_y(P_)
    wet_ = (sample(_SEAF, xs, zs) > 0.5) & (sample(H, xs, zs) < 0.0)
    if not wet_.any(): continue
    k = 0
    while k < n:
        if not wet_[k]: k += 1; continue
        j = k
        while j + 1 < n and wet_[j + 1]: j += 1
        if sv[j] - sv[k] >= 12:
            g = substring(ln, max(0, sv[k] - 1), min(ln.length, sv[j] + 1)).buffer(q['w'] / 2 + 0.6, cap_style='flat')
            for c_ in (_pu.query(g) if _pu is not None else []): g = g.difference(_PIER_P[int(c_)][0])
            for p in (g.geoms if hasattr(g, 'geoms') else [g]):
                if p.geom_type == 'Polygon' and p.area > 6: QUAYS.append(Polygon(p.exterior))
        k = j + 1
_PIER_P += [(p, 1.3) for p in QUAYS]
log('banchine sotto i percorsi disegnati sul mare', len(QUAYS))
_PRT = STRtree([p for p, _ in _PIER_P]) if _PIER_P else None
def _floor(x, z, r=0.3):
    """suolo che si calpesta: terreno o piano del molo"""
    y = Hat1(x, z)
    if _PRT is not None:
        for k in _PRT.query(Point(x, z), predicate='dwithin', distance=r): y = max(y, _PIER_P[int(k)][1])
    return y
_NAVG = (H < -0.3) & (H > -60)
if _PIER_P:
    _pim = Image.new('1', (NX, NZ)); _pdr = ImageDraw.Draw(_pim)
    for p, _ in _PIER_P:
        for g in (p.geoms if hasattr(p, 'geoms') else [p]): _pdr.polygon([((x - X0) / GS, (z - Z0) / GS) for x, z in g.exterior.coords], fill=1)
    _NAVG &= ~np.array(_pim)
_nl, _nn = ndimage.label(_NAVG); _open = np.bincount(_nl[SEA & (dsea > 250)].ravel(), minlength=_nn + 1); _open[0] = 0
_NAVG = (_nl == int(_open.argmax())) if _open.max() > 0 else np.zeros_like(_NAVG)
_NAVD = ndimage.distance_transform_edt(_NAVG) * GS
def _navd(x, z): return float(sample(_NAVD, x, z)[0])
_FB = [br for br in BRIDGES if br['hw'] not in DRIVE_W and br['hw'] != 'rail' and br['line'].length >= 2 and 'x' not in str(br['id'])]
_gk = lambda c: (round(c[0], 1), round(c[1], 1))
_gn, _ga, _gb = {}, [], []   # vertici condivisi, adiacenze, campioni per ponte
def _gnode(c, new=False):
    k = _gk(c)
    if not new and k in _gn: return _gn[k]
    _ga.append([]); i = len(_ga) - 1
    if not new: _gn[k] = i
    return i
_gp = {}
for br in _FB:
    cs = list(br['line'].coords); sm = []; s0 = 0.0
    for q0, q1 in zip(cs[:-1], cs[1:]):
        L = math.hypot(q1[0] - q0[0], q1[1] - q0[1]); n = max(1, int(math.ceil(L)))
        for q in range(n): sm.append((s0 + L * q / n, _gnode(q0) if q == 0 else _gnode(q0, True), q0[0] + (q1[0] - q0[0]) * q / n, q0[1] + (q1[1] - q0[1]) * q / n))
        s0 += L
    sm.append((s0, _gnode(cs[-1]), cs[-1][0], cs[-1][1])); _gb.append(sm)
    for a_, b_ in zip(sm[:-1], sm[1:]):
        d_ = max(0.01, b_[0] - a_[0]); _ga[a_[1]].append((b_[1], d_)); _ga[b_[1]].append((a_[1], d_)); _gp[a_[1]] = a_[2:]; _gp[b_[1]] = b_[2:]
_comp = [-1] * len(_ga); _nc = 0
for i in range(len(_ga)):
    if _comp[i] >= 0: continue
    st = [i]; _comp[i] = _nc
    while st:
        u = st.pop()
        for v, _ in _ga[u]:
            if _comp[v] < 0: _comp[v] = _nc; st.append(v)
    _nc += 1
def _nspans(sm):
    """tratti (indici dei campioni) sull'acqua navigabile, lunghi almeno 5 m"""
    on = [_navd(x, z) > 0.8 for _, _, x, z in sm]; out = []; k = 0
    while k < len(sm):
        if not on[k]: k += 1; continue
        j = k
        while j + 1 < len(sm) and on[j + 1]: j += 1
        if sm[j][0] - sm[k][0] >= 5: out.append((k, j))
        k = j + 1
    return out
_spn = [_nspans(sm) for sm in _gb]
def _cuts(sm, a, b):
    """il tratto divide l'acqua? Si toglie dalla griglia il suo corridoio e si guarda se le due sponde restano collegate"""
    ln = LineString([q[2:] for q in sm[a:b + 1]]); x0, z0, x1, z1 = ln.bounds; M = _NAVG.copy()
    i0, i1, j0, j1 = int((x0 - 8 - X0) / GS), int((x1 + 8 - X0) / GS) + 2, int((z0 - 8 - Z0) / GS), int((z1 + 8 - Z0) / GS) + 2
    dd = shapely.distance(ln, shapely.points(gx_[j0:j1, i0:i1].ravel(), gz_[j0:j1, i0:i1].ravel())).reshape(j1 - j0, i1 - i0); M[j0:j1, i0:i1] &= dd > 2.6
    lb, _ = ndimage.label(M); c = (a + b) // 2; p, q = sm[max(a, c - 1)], sm[min(b, c + 1)]; L = math.hypot(q[2] - p[2], q[3] - p[3]) or 1; nx, nz = -(q[3] - p[3]) / L, (q[2] - p[2]) / L; side = []
    for sg in (1, -1):
        v = [lb[int(round((sm[c][3] + nz * sg * d - Z0) / GS)), int(round((sm[c][2] + nx * sg * d - X0) / GS))] for d in (5, 7, 9, 12)]; side.append({int(k) for k in v if k})
    return bool(side[0] and side[1] and not side[0] & side[1])
_spc = [[_cuts(sm, a, b) for a, b in sp] for sm, sp in zip(_gb, _spn)]   # quelli da alzare: chiudono una rotta
_WLK = [wk for wk in walks if not wk['bridge']]; _WLT = STRtree([wk['line'] for wk in _WLK]) if _WLK else None
_BT = STRtree([b['P'] for b in BLD])
def _onsea(sm):
    xs, zs = np.array([q[2] for q in sm]), np.array([q[3] for q in sm]); return int(((sample(_SEAF, xs, zs) > 0.5) & (sample(H, xs, zs) < -0.1)).sum()) >= 3
_nav_done = {_comp[sm[0][1]] for sm, sp in zip(_gb, _spn) if sp or _onsea(sm)}   # anche fuori rotta: il fondale non è una testata
def _onward(x, z, hx, hz):
    """il percorso che continua da (x, z) nella direzione (hx, hz): coordinate, o None"""
    best = None; P_ = Point(x, z)
    for k in (_WLT.query(P_, predicate='dwithin', distance=0.5) if _WLT is not None else []):
        wk = _WLK[int(k)]; ln = wk['line']; s = ln.project(P_)
        if wk['hw'] == 'steps' or wk['area'] and ln.length > 2000: continue
        for sg in (1, -1):
            rem = ln.length - s if sg > 0 else s
            if rem < 2: continue
            q = ln.interpolate(s + sg * min(rem, 5)); d = math.hypot(q.x - x, q.y - z)
            if d < 1: continue
            c = ((q.x - x) * hx + (q.y - z) * hz) / d
            if c > 0.8 and (best is None or c > best[0]):
                sb = substring(ln, s, ln.length) if sg > 0 else substring(ln, 0, s)
                best = (c, list(sb.coords) if sg > 0 else list(sb.coords)[::-1])
    return best and best[1]
def _free_ramp(x, z, hw):
    P_ = Point(x, z)
    if len(_BT.query(P_, predicate='dwithin', distance=hw)): return False
    return not any(_GRD2[int(k)]['line'].distance(P_) < _GRD2[int(k)]['w'] / 2 + 0.8 for k in _GRT2.query(P_, predicate='dwithin', distance=12.0))
def _ramp(x, z, hx, hz, yT, hw):
    """rampa a terra dalla testata (x, z) alta yT: punti (x, y, z) fino al suolo. Prova il percorso, poi dritto; la pendenza
    resta NAV_P, e cresce solo se lo spazio non basta (si sceglie allora il tracciato più lungo)"""
    trys = []
    for follow in (True, False):
        pts = [(x, z)]; cx, cz, dx, dz = x, z, hx, hz; stop = False; Lt = 0.0
        while Lt < 60 and not stop:
            ow = _onward(cx, cz, dx, dz) if follow else None
            seg = ow if ow else [(cx, cz), (cx + dx * 5, cz + dz * 5)]
            for q0, q1 in zip(seg[:-1], seg[1:]):
                L = math.hypot(q1[0] - q0[0], q1[1] - q0[1])
                if L < 0.05: continue
                n = max(1, int(round(L)))
                for q in range(1, n + 1):
                    px, pz = q0[0] + (q1[0] - q0[0]) * q / n, q0[1] + (q1[1] - q0[1]) * q / n
                    if not _free_ramp(px, pz, hw) or _floor(px, pz) < 0.15: stop = True; break
                    pts.append((px, pz)); Lt += L / n
                dx, dz = (q1[0] - q0[0]) / L, (q1[1] - q0[1]) / L; cx, cz = q1
                if stop or Lt >= 60: break
        ss = [0.0]
        for a_, b_ in zip(pts[:-1], pts[1:]): ss.append(ss[-1] + math.hypot(b_[0] - a_[0], b_[1] - a_[1]))
        fl = [_floor(*p) for p in pts]
        e = next((k for k in range(1, len(pts)) if yT - NAV_P * ss[k] <= fl[k] + 0.03), None)
        if e is not None: return [(p[0], max(f, yT - NAV_P * s), p[1]) for p, s, f in zip(pts[:e + 1], ss, fl)], NAV_P
        trys.append((ss[-1], pts, ss, fl))
    L, pts, ss, fl = max(trys, key=lambda t: t[0])
    if L < 1: return [], 9.9
    g = (yT - fl[-1]) / L
    return [(p[0], max(f, yT - g * s), p[1]) for p, s, f in zip(pts, ss, fl)], g
def simp3(P, tol):
    """come LineString.simplify ma in 3D: quello di shapely guarda solo la pianta e su un ponte dritto butta via le rampe"""
    P = [tuple(map(float, q)) for q in P]; keep = {0, len(P) - 1}; st = [(0, len(P) - 1)]
    while st:
        a, b = st.pop()
        if b - a < 2: continue
        A, B = np.array(P[a]), np.array(P[b]); Q = np.array(P[a + 1:b]); d = B - A; t = np.clip((Q - A) @ d / max(float(d @ d), 1e-9), 0, 1)
        r = np.linalg.norm(Q - A - t[:, None] * d, axis=1); k = int(r.argmax())
        if r[k] > tol: k += a + 1; keep.add(k); st += [(a, k), (k, b)]
    return [P[k] for k in sorted(keep)]
def _scavalca(ln, vicino=1.0):
    """carreggiate a raso e ponti carrabili che la linea scavalca o sottopassa: [(ascissa, quota della strada, mezza larghezza in pianta, via)].
    Non conta la strada su cui la linea comincia o finisce."""
    out = []; a_, b_ = Point(ln.coords[0]), Point(ln.coords[-1])
    vie = [(q['line'], q['prof'][0], q['prof'][1], q['w'], q['id']) for q in (_GRD2[int(k)] for k in _GRT2.query(ln, predicate='intersects'))]
    vie += [(b['line'], [b['line'].project(Point(x, z)) for x, _, z in b['pts']], [y for _, y, _ in b['pts']], b['w'], b['id']) for b in BRIDGES if b['hw'] in DRIVE_W and b['line'].intersects(ln)]
    for l2, sp, yp, w, idv in vie:
        for q in _xpts(ln, l2):
            if min(q.distance(a_), q.distance(b_)) < vicino: continue
            sb, sr = ln.project(q), l2.project(q); t1, t2 = tangent(ln, sb), tangent(l2, sr)
            out.append((sb, float(np.interp(sr, sp, yp)), (w / 2 + 1.5) / max(0.35, abs(t1[0] * t2[1] - t1[1] * t2[0])), idv))
    return out
def _lungo(i0):
    """distanze lungo la rete delle passerelle dal vertice i0"""
    hp = [(0.0, i0)]; ds = {}
    while hp:
        d0, i = heapq.heappop(hp)
        if i in ds: continue
        ds[i] = d0
        for v, d in _ga[i]:
            if v not in ds: heapq.heappush(hp, (d0 + d, v))
    return ds
_nnav = 0; _nramp = 0
for ic in sorted(_nav_done):
    ib = [k for k, sm in enumerate(_gb) if _comp[sm[0][1]] == ic]; nd = sorted({q[1] for k in ib for q in _gb[k]})
    # quote note: dove la rete tocca una strada, un percorso non ponte o la fine di un ramo
    fix = {}
    for i in nd:
        x, z = _gp[i]; P_ = Point(x, z)
        if len(_ga[i]) == 1 or _gk((x, z)) in _gn and _gn[_gk((x, z))] == i and ((_WLT is not None and len(_WLT.query(P_, predicate='dwithin', distance=0.2))) or len(_GRT2.query(P_, predicate='dwithin', distance=0.2))):
            r_ = [_GRD2[int(k)] for k in _GRT2.query(P_, predicate='dwithin', distance=0.2)]
            fix[i] = float(np.mean([np.interp(q['line'].project(P_), q['prof'][0], q['prof'][1]) for q in r_])) if r_ else max(_floor(x, z), 0.3)
    # base: quota distribuita lungo la rete (media pesata dei vicini), poi i canali con le loro discese
    ix = {i: k for k, i in enumerate(nd)}; A_ = np.zeros((len(nd), len(nd))); b_ = np.zeros(len(nd))
    for i in nd:
        k = ix[i]
        if i in fix: A_[k, k] = 1; b_[k] = fix[i]; continue
        for v, d in _ga[i]: A_[k, k] += 1 / d; A_[k, ix[v]] -= 1 / d
    Y = dict(zip(nd, np.linalg.lstsq(A_, b_, rcond=None)[0]))
    # strade scavalcate: quota minima dei campioni sopra ogni carreggiata, e quanto si può salire da ogni testata
    str_ = {}
    for k in ib:
        for sb, yr, hs, idv in _scavalca(_FB[k]['line']):
            if float(np.interp(sb, [q[0] for q in _gb[k]], [Y[q[1]] for q in _gb[k]])) < yr - 1.0: continue   # passa sotto
            for q in _gb[k]:
                if abs(q[0] - sb) <= hs: str_[q[1]] = max(str_.get(q[1], -99), yr + LUCE_STR)
    alta = len(nd) > 100 and (len(str_) > 0 or len(fix) > 1 and max(fix.values()) - min(fix.values()) > 2)   # passerella sopraelevata
    cap = {i: 1e9 for i in nd}
    if str_ or alta:
        for f, yf in fix.items():
            ds = _lungo(f); g = min(SCALA_P, max([NAV_P] + [(y - yf) / max(ds[i], 0.01) for i, y in str_.items() if i in ds]))
            for i, d in ds.items(): cap[i] = min(cap[i], yf + g * d)
    if alta and fix:   # si sale subito (le rampe a chiocciola sono in fondo), poi in piano
        lvl = max(list(fix.values()) + list(str_.values()))
        for i in nd: Y[i] = min(lvl, cap[i])
    elif str_:         # altrimenti si sale solo quanto serve sopra la strada
        hp = [(-y, i) for i, y in str_.items()]; heapq.heapify(hp); up = {}
        while hp:
            y, i = heapq.heappop(hp)
            if i in up: continue
            up[i] = -y
            for v, d in _ga[i]:
                if v not in up: heapq.heappush(hp, (y + NAV_P * d, v))
        for i in nd: Y[i] = max(Y[i], min(up.get(i, -99), cap[i]))
    top = {}
    for k in ib:
        sm = _gb[k]; wins = []
        for (a, b), cut_ in zip(_spn[k], _spc[k]):
            if not cut_: continue   # le barche girano attorno
            m = max(range(a, b + 1), key=lambda q: (round(_navd(sm[q][2], sm[q][3]), 1), -abs(q - (a + b) / 2)))
            sa, sb = sm[a][0], sm[b][0]; c = min(max(sm[m][0], sa + NAV_CAN / 2), sb - NAV_CAN / 2) if sb - sa > NAV_CAN else (sa + sb) / 2
            wins.append((max(c - NAV_CAN / 2, 0.0), min(c + NAV_CAN / 2, sm[-1][0])))
            for q in sm:
                if wins[-1][0] - 0.6 <= q[0] <= wins[-1][1] + 0.6: top[q[1]] = NAV_LUCE + NAV_SOL
        _FB[k]['nav'] = wins
    hp = [(-y, i) for i, y in top.items()]; heapq.heapify(hp); seen = {}
    while hp:
        y, i = heapq.heappop(hp)
        if i in seen: continue
        seen[i] = -y
        for v, d in _ga[i]:
            if v not in seen: heapq.heappush(hp, (y + NAV_P * d, v))
    for i in nd: Y[i] = max(Y[i], seen.get(i, -99))
    if str_: log('  strade scavalcate: luce', round(min(float(Y[i]) - y for i, y in str_.items()) + LUCE_STR, 2), 'm, voluta', LUCE_STR, '| passerelle', [_FB[k]['id'] for k in ib])
    # impalcati, larghezza e rampe a terra
    for k in ib:
        br = _FB[k]; sm = _gb[k]; P3 = [(x, float(Y[i]), z) for _, i, x, z in sm]; off = 0.0
        if WAYS.get(br['id'], ((), {}))[1].get('bridge') == 'movable': br['w'] = max(br['w'], 3.2)   # ci passa anche un'auto
        for at_end in (1, 0):
            i = sm[-1 if at_end else 0][1]
            if i not in fix or Y[i] - fix[i] < 0.12: continue
            Q = P3 if at_end else P3[::-1]; a_, e_ = Q[max(0, len(Q) - 4)], Q[-1]; L = math.hypot(e_[0] - a_[0], e_[2] - a_[2]) or 1
            R3, g = _ramp(e_[0], e_[2], (e_[0] - a_[0]) / L, (e_[2] - a_[2]) / L, float(Y[i]), br['w'] / 2 + 0.6)
            if g > NAV_P + 1e-6: log('  ATTENZIONE rampa ripida', br['id'], br.get('name') or '', 'pendenza', round(g, 3), 'da', [round(v, 1) for v in e_])
            if len(R3) < 2: continue
            _nramp += 1; Lr = sum(math.hypot(q[0] - p[0], q[2] - p[2]) for p, q in zip(R3[:-1], R3[1:]))
            log('  rampa', br['id'], br.get('name') or '', 'lunga', round(Lr, 1), 'm da quota', round(R3[0][1], 2), 'a', round(R3[-1][1], 2))
            if at_end: P3 = P3 + R3[1:]
            else: P3 = R3[:0:-1] + P3; off = Lr
        br['nav'] = [(a + off, b + off) for a, b in br['nav']]
        P4 = simp3(P3, 0.02); out = [P4[0]]   # vertici al massimo ogni 4 m: ogni riquadro toccato riceve il ponte
        for p, q in zip(P4[:-1], P4[1:]):
            n = max(1, int(math.ceil(math.hypot(q[0] - p[0], q[2] - p[2]) / 4.0))); out += [tuple(p[c] + (q[c] - p[c]) * t / n for c in range(3)) for t in range(1, n + 1)]
        br['pts'] = out; br['line'] = LineString([(x, z) for x, _, z in out]); br['sl'] = NAV_SOL; _nnav += 1
        log('  ponte sull\'acqua navigabile', br['id'], br.get('name') or '', 'lungo', round(br['line'].length, 1), 'quota da', round(min(y for _, y, _ in out), 2), 'a', round(max(y for _, y, _ in out), 2), 'canali', len(br['nav']))
for br in BRIDGES:   # quelli carrabili e ferroviari hanno la quota dalla rete: qui si segnala soltanto
    if br['hw'] not in DRIVE_W and br['hw'] != 'rail' or 'x' in str(br['id']): continue
    low = [y for x, y, z in br['pts'] if _navd(x, z) > 2.5 and y - 0.9 < NAV_LUCE]
    if low: log('  ATTENZIONE ponte', br['hw'], br['id'], br.get('name') or '', 'basso sull\'acqua navigabile: impalcato', round(min(low), 2))
log('ponti sull\'acqua navigabile: rifatti', _nnav, 'di cui chiudevano una rotta', sum(1 for c_ in _spc if any(c_)), 'rampe a terra', _nramp)
# (3) il terreno non spunta mai sopra un impalcato (prima: viadotto Rio Sanda in A10, il monte davanti alla galleria
# saliva sopra il ponte e faceva da trampolino). Sotto l'impalcato il terreno scende a 0.4 m sotto il piano stradale,
# ai lati una scarpata 1:1 (trincea). Le testate (2 m) restano come sono: lì il terreno è la strada che arriva.
_ncut_t = 0
for br in BRIDGES:
    ln = LineString([(x, z) for x, _, z in br['pts']]) if len(br['pts']) >= 2 else None
    if ln is None or ln.length < 5: continue
    Lb = ln.length; ss_ = np.array([ln.project(Point(x, z)) for x, _, z in br['pts']]); ys_ = np.array([y for _, y, _ in br['pts']])
    hwd = br['w'] / 2 + (0.6 if br['hw'] == 'rail' else 0.8); R_ = hwd + 6.0
    x0b, z0b, x1b, z1b = ln.bounds
    i0, i1 = max(0, int((x0b - R_ - X0) / GS)), min(NX - 1, int((x1b + R_ - X0) / GS) + 1)
    j0, j1 = max(0, int((z0b - R_ - Z0) / GS)), min(NZ - 1, int((z1b + R_ - Z0) / GS) + 1)
    if i1 <= i0 or j1 <= j0: continue
    gx, gz = np.meshgrid(X0 + np.arange(i0, i1 + 1) * GS, Z0 + np.arange(j0, j1 + 1) * GS)
    pts_ = shapely.points(gx.ravel(), gz.ravel())
    dd = shapely.distance(ln, pts_).reshape(gx.shape); sp = shapely.line_locate_point(ln, pts_).reshape(gx.shape)
    yd = np.interp(sp, ss_, ys_)
    sub = H[j0:j1 + 1, i0:i1 + 1]
    lim = np.where(dd <= hwd + 0.3, yd - 0.4, yd - 0.4 + (dd - hwd - 0.3) * 1.0)
    m_ = (dd < R_) & (sp > 2.0) & (sp < Lb - 2.0) & (sub > yd + 0.1) & (sub > lim) & ~(ROADFLAT[j0:j1 + 1, i0:i1 + 1] & (dd > hwd + 0.3))   # la carreggiata a raso accanto al ponte resta com'è
    if m_.any():
        sub[m_] = lim[m_]; _ncut_t += int(m_.sum())
log('celle di terreno abbassate sotto gli impalcati', _ncut_t)
# (4) sottopassi: la strada che passa sotto un ponte sta nel suo piano per tutta la carreggiata più una cella. Prima, vicino
# alla spalla, i vertici della griglia erano della strada di sopra e nel sottopasso restava un dosso di traverso (Via Nostra
# Signora del Monte sotto la ferrovia: 4.5 m). Si scava solo dove l'asfalto non è già in piano; la strada di sopra, se perde
# il suolo, continua su un impalcato (regola 5). Lì la carreggiata torna larga quanto ci sta: la strettoia serviva al muro.
def _suolo(x, z):
    """quota del terreno sui triangoli della mesh (diagonale b-c, come groundAt in js/world.js)"""
    i, j = np.clip((np.asarray(x, float) - X0) / GS, 0, NX - 1.001), np.clip((np.asarray(z, float) - Z0) / GS, 0, NZ - 1.001); a = i.astype(int); b = j.astype(int); u, v = i - a, j - b
    A, B, C, D = H[b, a], H[b, a + 1], H[b + 1, a], H[b + 1, a + 1]
    return np.where(u + v <= 1, A + (B - A) * u + (C - A) * v, D + (C - D) * (1 - u) + (B - D) * (1 - v))
def _tracce(r, sv, off):
    """punti ai lati dell'asse: off = matrice (tracce, stazioni) degli scostamenti a destra"""
    ln = r['line']; P_ = shapely.line_interpolate_point(ln, sv); a_ = shapely.line_interpolate_point(ln, np.clip(sv - 0.5, 0, ln.length)); b_ = shapely.line_interpolate_point(ln, np.clip(sv + 0.5, 0, ln.length))
    tx = shapely.get_x(b_) - shapely.get_x(a_); tz = shapely.get_y(b_) - shapely.get_y(a_); n = np.hypot(tx, tz) + 1e-9
    return shapely.get_x(P_) - tz / n * off, shapely.get_y(P_) + tx / n * off
_TR5 = np.array([-0.95, -0.5, 0.0, 0.5, 0.95])[:, None]
def _scarto(r, sv, tr=_TR5, hw=None):
    """terreno meno profilo sulle tracce della carreggiata"""
    h = np.interp(sv, r['st'], r['hw2']) if hw is None else hw; x, z = _tracce(r, sv, tr * h)
    return _suolo(x, z) - np.interp(sv, r['prof'][0], r['prof'][1])
_RASO = [r for r in roads if not r['bridge'] and 'prof' in r and r['line'].length > 0.5]; _RAT = STRtree([r['line'] for r in _RASO])
_BSS = [(np.array([br['line'].project(Point(x, z)) for x, _, z in br['pts']]), np.array([y for _, y, _ in br['pts']])) for br in BRIDGES]
_BDT = STRtree([br['line'] for br in BRIDGES]); _scav = []; _nsc = 0
for r in _RASO:
    ks = _BDT.query(r['line'], predicate='dwithin', distance=12.0)
    if not len(ks): continue
    Lr = r['line'].length; sv = np.linspace(0, Lr, max(2, int(Lr) + 1)); P_ = shapely.line_interpolate_point(r['line'], sv); yr = np.interp(sv, r['prof'][0], r['prof'][1]); hl_ = np.interp(sv, r['st'], r['hw2_l']); sotto = np.zeros(len(sv), bool)
    for k in ks:
        br = BRIDGES[int(k)]; d_ = shapely.distance(br['line'], P_); yb = np.interp(shapely.line_locate_point(br['line'], P_), *_BSS[int(k)]); sotto |= (d_ < br['w'] / 2 + 0.8 + hl_) & (yb - yr > 2.5)
    if not sotto.any(): continue
    sotto = ndimage.binary_dilation(sotto, iterations=4); dosso = _scarto(r, sv).max(axis=0)
    sotto = ndimage.binary_dilation(sotto & (dosso > 0.15), iterations=4) & sotto   # solo dove il suolo sporge, con 4 m di margine
    for a_, b_, v_ in _runs(list(sotto)):
        if not v_ or b_ == a_: continue
        q = slice(a_, b_ + 1)
        if float(dosso[q].max()) < 0.4: continue
        sb = substring(r['line'], sv[a_], sv[b_]); R_ = float(hl_[q].max()) + GS * 1.42; x0b, z0b, x1b, z1b = sb.bounds
        i0, i1 = max(0, int((x0b - R_ - X0) / GS)), min(NX - 1, int((x1b + R_ - X0) / GS) + 1); j0, j1 = max(0, int((z0b - R_ - Z0) / GS)), min(NZ - 1, int((z1b + R_ - Z0) / GS) + 1)
        gx, gz = np.meshgrid(X0 + np.arange(i0, i1 + 1) * GS, Z0 + np.arange(j0, j1 + 1) * GS); pt_ = shapely.points(gx, gz)
        dd = shapely.distance(sb, pt_); sl = shapely.line_locate_point(r['line'], pt_); yv = np.interp(sl, r['prof'][0], r['prof'][1]); sub = H[j0:j1 + 1, i0:i1 + 1]; hv = np.interp(sl, sv, hl_)
        m_ = (dd <= hv + GS * 1.42) & (sub > yv + 0.02) & ~(ROADFLAT[j0:j1 + 1, i0:i1 + 1] & (dd > hv + 0.3) & (sub < yv + 2.0))   # la strada accanto che non passa sopra resta com'è
        m_ &= ~(((sl <= 0.01) | (sl >= Lr - 0.01)) & ROADFLAT[j0:j1 + 1, i0:i1 + 1] & (dd > 0.5) & (sub < yv + 1.5))   # oltre il capo comanda la via che prosegue
        if not m_.any(): continue
        sub[m_] = yv[m_]; ROADFLAT[j0:j1 + 1, i0:i1 + 1] |= m_; _nsc += int(m_.sum()); _scav.append((r, sv[a_], sv[b_], sb.buffer(R_ + GS)))
        k_ = (r['st'] >= sv[a_]) & (r['st'] <= sv[b_]); r['hw2'][k_] = np.maximum(r['hw2'][k_], r['hw2_l'][k_])
        log('  sottopasso scavato', r['id'], r['name'], 'da', round(sv[a_]), 'a', round(sv[b_]), 'm, vertici', int(m_.sum()), 'attorno a', round(sb.centroid.x), round(sb.centroid.y))
log('sottopassi: tratti scavati', len(_scav), 'vertici', _nsc)
# (5) testate: l'impalcato comincia dove il terreno regge davvero la strada. La griglia è di 2.5 m: tra l'ultimo vertice in
# piano e la testata, dove sotto c'è un'altra strada o la valle, il suolo cade anche di 8 m negli ultimi 1-2.5 m di asfalto
# e l'auto ci finiva dentro (A10 a -5627,5350; Via Crispi a -3590,1822). Regola: da ogni testata si torna indietro sulla
# strada finché il suolo regge, e l'impalcato prosegue fin lì alla quota della strada; se le strade che arrivano sono più di
# una, le altre hanno un pezzo loro. Lo stesso per le strade che hanno perso il suolo sopra un sottopasso scavato.
_TR3 = np.array([-0.6, 0.0, 0.6])[:, None]; _npz = 0; _nal = 0; _allm = 0.0
def _regge(r, s0, sg, mx=16.0):
    """quanti metri mancano, da s0 nel verso sg, prima che il suolo regga la strada"""
    Lm = min(mx, r['line'].length - s0 if sg > 0 else s0)
    if Lm < 0.3: return 0.0
    q = np.arange(0.0, Lm + 1e-6, 0.25); v = -_scarto(r, s0 + sg * q, _TR3).min(axis=0) > 0.12
    if not v[:7].any(): return 0.0
    e = int(np.flatnonzero(v)[0])
    while e + 1 < len(q) and v[e + 1:e + 5].any(): e += 1 + int(np.flatnonzero(v[e + 1:e + 5])[0])
    return float(min(Lm, q[e] + 0.4))
def _tratto(r, s0, s1):
    """punti (x, y, z) della strada da s0 a s1, ogni 2 m"""
    sv = np.linspace(s0, s1, max(2, int(math.ceil(abs(s1 - s0) / 2.0)) + 1)); x, z = _tracce(r, sv, 0.0); return [(float(a), float(b), float(c)) for a, b, c in zip(x, np.interp(sv, r['prof'][0], r['prof'][1]), z)]
def _pezzo(r, s0, s1, w=None):
    global _npz
    _npz += 1; pts = _tratto(r, s0, s1); BRIDGES.append(dict(id=f"{r['id']}x{len(BRIDGES)}", hw=r['hw'], w=round(w or r['w'], 2), name=r['name'], pts=pts, line=LineString([(x, z) for x, _, z in pts]))); r.setdefault('skip', []).append((min(s0, s1), max(s0, s1)))
# anche i binari: senza impalcato massicciata e rotaie scendevano nello scavo e attraversavano la strada di sotto
_BNR = [dict(id=rl['id'], line=rl['line'], w=4.0, hw='rail', name='', st=np.array([0.0, rl['line'].length]), hw2=np.array([2.0, 2.0]), prof=rl['prof'], skip=rl.setdefault('skip', [])) for rl in rails if not rl['bridge'] and rl['line'].length > 0.5]
_BNT = STRtree([r['line'] for r in _BNR])
for br in list(BRIDGES):
    if br['hw'] not in DRIVE_W and br['hw'] != 'rail': continue
    RS_, RT_ = (_BNR, _BNT) if br['hw'] == 'rail' else (_RASO, _RAT)
    for at_end in (0, 1):
        Q = br['pts'] if at_end else br['pts'][::-1]; e_ = Q[-1]; a_ = next((q for q in Q[-2::-1] if math.hypot(q[0] - e_[0], q[2] - e_[2]) > 0.5), None)
        if a_ is None: continue
        d_ = math.hypot(e_[0] - a_[0], e_[2] - a_[2]); ox, oz = (e_[0] - a_[0]) / d_, (e_[2] - a_[2]) / d_; PE = Point(e_[0], e_[2]); arr = []
        for k in RT_.query(PE, predicate='dwithin', distance=0.6):
            r = RS_[int(k)]; s0 = r['line'].project(PE)
            if abs(float(np.interp(s0, r['prof'][0], r['prof'][1])) - e_[1]) > 0.8: continue
            for sg in (1, -1):
                q = r['line'].interpolate(min(r['line'].length, max(0.0, s0 + sg * 2.0))); L_ = math.hypot(q.x - e_[0], q.y - e_[2])
                if L_ < 0.3: continue
                dot = ((q.x - e_[0]) * ox + (q.y - e_[2]) * oz) / L_
                if dot < 0 and str(br['id']).split('x')[0] == str(r['id']): continue   # la campata stessa
                if any(a - 0.1 <= s0 + sg * 0.5 <= b + 0.1 for a, b in r.get('skip', ())): continue
                m = _regge(r, s0, sg)
                if m > 0.3: arr.append((dot, m, r, s0, sg))
        arr.sort(key=lambda t: -t[0])
        for n_, (dot, m, r, s0, sg) in enumerate(arr):
            _allm += m
            if n_ == 0 and dot > 0.6 and r['w'] <= br['w'] + 0.6:
                T_ = _tratto(r, s0, s0 + sg * m)[1:]; br['pts'] = br['pts'] + T_ if at_end else T_[::-1] + br['pts']; br['line'] = LineString([(x, z) for x, _, z in br['pts']]); _nal += 1
                br.setdefault('ext', [0.0, 0.0])[at_end] = m; r.setdefault('skip', []).append((min(s0, s0 + sg * m), max(s0, s0 + sg * m)))
            elif m > 0.9: _pezzo(r, s0, s0 + sg * m)   # sotto i 90 cm basta il prolungamento della testata nel gioco (surfaceAt)
for rs_, _, _, g_ in _scav:
    for r in [_RASO[int(k)] for k in _RAT.query(g_, predicate='intersects')] + [_BNR[int(k)] for k in _BNT.query(g_, predicate='intersects')]:
        Lr = r['line'].length; sv = np.arange(0.0, Lr, 0.25); v = -_scarto(r, sv, _TR3).min(axis=0) > 0.25
        P_ = shapely.line_interpolate_point(r['line'], sv); v &= shapely.distance(g_, P_) < 1.0
        # solo chi sta sopra: per la via che si innesta quasi alla stessa quota l'impalcato farebbe uno scalino in fondo (Via Repusseno, 1 m)
        v &= np.interp(sv, r['prof'][0], r['prof'][1]) - np.interp(shapely.line_locate_point(rs_['line'], P_), rs_['prof'][0], rs_['prof'][1]) > 2.0
        for a, b in r.get('skip', ()): v &= ~((sv >= a - 0.3) & (sv <= b + 0.3))
        if v.any(): v = ndimage.binary_closing(np.r_[np.zeros(14, bool), v, np.zeros(14, bool)], iterations=12)[14:-14]   # buchi vicini: un pezzo solo
        for a, b, on in _runs(list(v)):
            if on and b > a: _pezzo(r, max(0.0, sv[a] - 0.5), min(Lr, sv[b] + 0.6))
log('testate: impalcati allungati finché il suolo regge la strada', _nal, 'pezzi nuovi', _npz, 'metri', round(_allm))
# (6) asfalto liscio (gt60, tools/liscia.py): ultima mano alle quote sotto le ruote; chi sta sopra un'altra via e perde il suolo ha un impalcato
import liscia
ROADFLAT |= liscia.vertici(_RASO, H, X0, Z0, GS, log); _nps = _npz; _mps = 0.0; liscia.innesti(_RASO)
_vr, _vc = np.divmod(np.arange(NX * NZ), NX); _hr = H.ravel().copy()   # i soli ponti della mappa: sui pezzi ricavati (id con la x) il suolo accanto è un'altra via alla stessa quota
log('suolo che spuntava da un impalcato: vertici abbassati', liscia.sotto_ponti([(br['pts'], br['w']) for br in BRIDGES if br['hw'] in DRIVE_W and 'x' not in str(br['id'])], X0 + _vc * GS, Z0 + _vr * GS, _hr)); H[:] = _hr.reshape(NZ, NX); del _vr, _vc, _hr
for r in _RASO:
    if r['under'] or r['line'].length < 2: continue
    sv = np.linspace(0, r['line'].length, max(2, int(r['line'].length * 2) + 1))
    for a, b in liscia.persi(r, sv, -_scarto(r, sv).min(axis=0), .5): _pezzo(r, a, b, 0.6 + 2 * float(np.interp(np.linspace(a, b, 9), r['st'], r['hw2']).min())); _mps += b - a
log('vie sopra un\'altra via rimaste senza suolo: impalcati', _npz - _nps, 'metri', round(_mps))
def controllo_strade(soglia=1.0):
    """scarti oltre la soglia tra il piano su cui si guida (terreno, o impalcato alla stessa quota) e il profilo, sull'asse e ai due
    lati: dosso = il suolo sporge, vuoto = manca. Nel registro uno per uno quelli entro 8 m da un ponte, gli altri in totale."""
    BT = STRtree([br['line'] for br in BRIDGES]); tot = collections.Counter(); el = []
    for r in roads:
        if r['bridge'] or 'prof' not in r or r['line'].length < 1: continue
        ln = r['line']; sv = np.arange(0.0, ln.length, 0.5); P_ = shapely.line_interpolate_point(ln, sv); y = np.interp(sv, r['prof'][0], r['prof'][1]); tr = np.array([-0.8, 0.0, 0.8])[:, None]; h = np.interp(sv, r['st'], r['hw2'])
        x, z = _tracce(r, sv, tr * np.where(tr < 0, np.interp(sv, r['st'], r['hws']['left']), np.interp(sv, r['st'], r['hws']['right'])) if 'hws' in r else tr * h); g = _suolo(x, z) - y
        dentro = (x.min(0) > X0 + 8) & (x.max(0) < X0 + (NX - 4) * GS) & (z.min(0) > Z0 + 8) & (z.max(0) < Z0 + (NZ - 4) * GS); up, dn = np.where(dentro, g.max(0), 0), np.where(dentro, -g.min(0), 0)
        if max(up.max(), dn.max()) < soglia: continue
        for k in BT.query(ln, predicate='dwithin', distance=8.0):
            br = BRIDGES[int(k)]
            if br['hw'] not in DRIVE_W: continue
            sb = shapely.line_locate_point(br['line'], P_); yb = np.interp(sb, [br['line'].project(Point(a, c)) for a, _, c in br['pts']], [b for _, b, _ in br['pts']])
            dn = np.where((shapely.distance(br['line'], P_) < 1.8) & (np.abs(yb - y) < 0.6), 0, dn)   # lì si passa sull'impalcato
        for nome, v in (('dosso', up), ('vuoto', dn)):
            for a, b, on in _runs(list(ndimage.binary_closing(np.r_[False, False, v > soglia, False, False], iterations=2)[2:-2])):
                if not on: continue
                k = a + int(v[a:b + 1].argmax()); tot[nome] += 1; tot[nome + ' m'] += (b - a + 1) * 0.5
                if len(BT.query(P_[k], predicate='dwithin', distance=8.0)): tot[nome + ' ai ponti'] += 1; el.append((round(float(v[k]), 1), nome, r['id'], r['name'] or r['hw'], round(float(shapely.get_x(P_[k])), 1), round(float(shapely.get_y(P_[k])), 1)))
    log(f'controllo: scarti oltre {soglia} m tra suolo e profilo delle strade', dict(tot))
    for q in sorted(el, reverse=True): log('  ATTENZIONE scarto vicino a un ponte', *q)
# gallerie: i tratti OSM consecutivi diventano UNA galleria (prima ogni giunto interno prendeva la quota del monte:
# gobbe e cunette); la carreggiata è una retta in pendenza costante tra le quote delle strade che arrivano agli imbocchi
from shapely.ops import linemerge
from scipy.spatial import cKDTree
def _chain_tunnels(TU):
    """unisce i tratti che proseguono uno nell'altro (stesso nodo, solo loro due, deviazione < 60°);
    mai due canne a senso unico affiancate (che si toccano agli estremi tornando indietro)"""
    if not TU: return []
    key = lambda c: (round(c[0], 1), round(c[1], 1))
    inc = {}
    for i, t in enumerate(TU):
        cs = list(t['line'].coords); inc.setdefault(key(cs[0]), []).append((i, 0)); inc.setdefault(key(cs[-1]), []).append((i, 1))
    def outdir(i, end):   # direzione uscendo dal nodo lungo il tratto i
        cs = list(t_line[i].coords); a_, b_ = (cs[0], cs[1]) if end == 0 else (cs[-1], cs[-2])
        dx, dz = b_[0] - a_[0], b_[1] - a_[1]; L_ = math.hypot(dx, dz) or 1; return dx / L_, dz / L_
    t_line = [t['line'] for t in TU]
    link = {}
    for k, lst in inc.items():
        if len(lst) != 2 or lst[0][0] == lst[1][0]: continue
        (i, ei), (j, ej) = lst; di, dj = outdir(i, ei), outdir(j, ej)
        if di[0] * dj[0] + di[1] * dj[1] > -0.5: continue   # proseguire = direzioni uscenti quasi opposte
        link[(i, ei)] = (j, ej); link[(j, ej)] = (i, ei)
    seen, out = set(), []
    for s0 in range(len(TU)):
        if s0 in seen: continue
        # risale fino a un capo della catena
        i, e = s0, 0; guard = 0
        while (i, e) in link and guard < len(TU):
            j, ej = link[(i, e)]; i, e = j, 1 - ej; guard += 1
            if i == s0: break
        # ora (i, e) è il capo libero: percorre la catena
        coords, mem, cur, ent = [], [], i, e
        while cur not in seen:
            seen.add(cur); mem.append(TU[cur]); cs = list(t_line[cur].coords)
            if ent == 1: cs = cs[::-1]
            coords += cs if not coords else cs[1:]
            nxt = link.get((cur, 1 - ent))
            if not nxt: break
            cur, ent = nxt
        big = max(mem, key=lambda t: t['line'].length)
        out.append(dict(id=big['id'], line=LineString(coords), w=max(t['w'] for t in mem), hw=big['hw'],
                        name=next((t['name'] for t in sorted(mem, key=lambda t: -t['line'].length) if t['name']), '')))
    return out
_n0 = len(TUNNELS); TUNNELS = _chain_tunnels(TUNNELS)
log('gallerie: tratti OSM', _n0, '-> gallerie intere', len(TUNNELS), '| riconosciute dalla montagna sopra:', COVER_T)
# gallerie in fila separate da pochi metri "all'aperto" ma con la montagna sopra (dati OSM spezzati): un tubo solo
def _hs1(x, z): return float(Hs[min(NZ - 1, max(0, int(round((z - Z0) / GS)))), min(NX - 1, max(0, int(round((x - X0) / GS))))])
def _enddir(ln, at_end):
    cs = list(ln.coords); a_, b_ = (cs[-2], cs[-1]) if at_end else (cs[1], cs[0])
    dx, dz = b_[0] - a_[0], b_[1] - a_[1]; L_ = math.hypot(dx, dz) or 1; return dx / L_, dz / L_   # verso l'esterno
_ngap = 0
for _ in range(10):
    done_ = False
    for ia, A in enumerate(TUNNELS):
        for ib, B in enumerate(TUNNELS):
            if ia == ib: continue
            ea, sb = A['line'].coords[-1], B['line'].coords[0]
            gx, gz = sb[0] - ea[0], sb[1] - ea[1]; gl = math.hypot(gx, gz)
            if gl < 0.5 or gl > 45: continue
            da, db = _enddir(A['line'], True), _enddir(B['line'], False)
            if (gx * da[0] + gz * da[1]) / gl < 0.8 or -(gx * db[0] + gz * db[1]) / gl < 0.8: continue
            top = max(_hs1(ea[0] + gx * f_, ea[1] + gz * f_) for f_ in (0.25, 0.5, 0.75))
            if top < min(_hs1(*ea), _hs1(*sb)) - 3: continue   # in mezzo c'è una valle (viadotto vero): restano due gallerie
            A['line'] = LineString(list(A['line'].coords) + list(B['line'].coords)); A['w'] = max(A['w'], B['w'])
            A['name'] = A['name'] or B['name']; TUNNELS.pop(ib); _ngap += 1; done_ = True; break
        if done_: break
    if not done_: break
log('gallerie unite attraverso brevi tratti sotto la montagna', _ngap)
# quote delle estremità delle strade a raso e dei ponti, per agganciare gli imbocchi
_EP, _EY = [], []
for r in roads:
    if r.get('bridge'): continue
    s_, y_ = r['prof'][0], r['prof'][1]
    if len(y_) < 2: continue
    _EP += [r['line'].coords[0], r['line'].coords[-1]]; _EY += [float(y_[0]), float(y_[-1])]
for br in BRIDGES:
    if br['hw'] == 'rail': continue
    _EP += [(br['pts'][0][0], br['pts'][0][2]), (br['pts'][-1][0], br['pts'][-1][2])]; _EY += [br['pts'][0][1], br['pts'][-1][1]]
_EKD = cKDTree(np.array(_EP)) if _EP else None
def portal_y(pt):
    if _EKD is not None:
        d, k = _EKD.query(pt, k=4, distance_upper_bound=4.0)
        ys = [_EY[kk] for dd, kk in zip(np.atleast_1d(d), np.atleast_1d(k)) if np.isfinite(dd)]
        if ys: return float(np.median(ys)), True
    return Hat1(*pt), False
# (gt60) all'imbocco conta la strada che prosegue nella direzione del tubo: la sua quota e la sua pendenza (prima la mediana
# dei capi vicini, e un cambio di pendenza secco sulla soglia)
_ED = []
def _capo(P3):   # verso e pendenza entrando nella via dal suo capo, sui primi 8 m
    s_ = 0.0
    for q0, q1 in zip(P3[:-1], P3[1:]):
        s_ += math.hypot(q1[0] - q0[0], q1[2] - q0[2])
        if s_ >= 8: break
    d_ = math.hypot(q1[0] - P3[0][0], q1[2] - P3[0][2]) or 1.0; return ((q1[0] - P3[0][0]) / d_, (q1[2] - P3[0][2]) / d_, (q1[1] - P3[0][1]) / max(s_, .1))
for r in roads:
    if r.get('bridge') or len(r['prof'][1]) < 2: continue
    P3 = _tratto(r, 0.0, r['line'].length); _ED += [_capo(P3), _capo(P3[::-1])]
for br in BRIDGES:
    if br['hw'] != 'rail': _ED += [_capo(br['pts']), _capo(br['pts'][::-1])]
def imbocco_y(ln, at_end):
    (ox, oz), pt = _enddir(ln, at_end), ln.coords[-1 if at_end else 0]
    if _EKD is not None:
        best = None
        for d, k in zip(*(np.atleast_1d(v) for v in _EKD.query(pt, k=8, distance_upper_bound=4.0))):
            if not np.isfinite(d): continue
            c_ = _ED[k][0] * ox + _ED[k][1] * oz
            if c_ > 0.7 and (best is None or d - c_ < best[0]): best = (d - c_, k)
        if best: return _EY[best[1]], True, _ED[best[1]][2] * (1 if at_end else -1)   # pendenza nel verso delle ascisse del tubo
    return (*portal_y(pt), float('nan'))
# vie a cielo aperto con la quota: chi le incrocia sotto (gallerie) o sopra (solette) deve lasciarle libere (tools/livelli.py)
_VIE = livelli.Vie([(r['line'], float(r['w']) / 2, r['prof'][0], r['prof'][1], set(r['nodes']), r['id']) for r in roads if not r['bridge'] and 'prof' in r] + [(rl['line'], 2.0, rl['prof'][0], rl['prof'][1], set(), rl['id']) for rl in rails if not rl['bridge']], [r['id'] for r in roads if r['hw'].startswith('motorway')])
def _tcoll(tu, v):   # stazioni della galleria vicine a un punto dove la via v si stacca dalla stessa rete
    ln = tu['line']; out = []
    for at_, q in ((0.0, ln.coords[0]), (ln.length, ln.coords[-1])):
        if v[0].distance(Point(q)) < 12.0 and abs(float(livelli.Vie.quota(v, Point(q))) - portal_y(q)[0]) < 2.0: out.append((at_, 30.0))
    return out
_nconn = 0; _ngiu = []
for tu in TUNNELS:
    ln = tu['line']; L = ln.length; n = max(2, int(L / 4.0) + 1); ss = np.linspace(0, L, n)
    pts_ = [ln.interpolate(v) for v in ss]
    (ha, ca, ga_), (hb, cb, gb_) = imbocco_y(ln, False), imbocco_y(ln, True); _nconn += ca + cb; ha0_, hb0_ = ha, hb
    gmax = GMAX.get(tu['hw'].replace('_link', ''), 0.12)
    if abs(hb - ha) > 1.5 * gmax * L:   # pendenza impossibile (dati sbagliati a un imbocco): si limita
        mid = (ha + hb) / 2; hspan_ = 1.5 * gmax * L / 2
        if ca != cb:   # un solo imbocco agganciato a una strada: quello resta dov'è, cede l'altro (di solito fuori dal mondo)
            up_ = 2 * hspan_ if hb > ha else -2 * hspan_
            if ca: hb = ha + up_
            else: ha = hb - up_
        else: ha, hb = (mid - hspan_, mid + hspan_) if hb > ha else (mid + hspan_, mid - hspan_)
    ys = liscia.profilo_galleria(ss, ha, hb, ga_ if ha == ha0_ else float('nan'), gb_ if hb == hb0_ else float('nan'), 33.0 if tu['hw'].startswith(('motorway', 'trunk')) else 20.0)
    giu_ = None if tu['hw'] == 'service' else livelli.sotto_le_vie(tu, ss, ys, _VIE, gmax, lambda v, tu=tu: _tcoll(tu, v), retta=ha + (hb - ha) * ss / max(L, 0.01), capi=(ga_ if ha == ha0_ else None, gb_ if hb == hb0_ else None))
    if giu_ is not None and os.environ.get('GT_GALL'): print(tu['name'], [(round(q.x), round(q.y), round(float(a), 1), round(float(b), 1)) for q, a, b in zip(pts_, ys, giu_)], flush=True)
    if giu_ is not None: _ngiu.append((tu['name'] or tu['hw'], round(float((giu_ - ys).min()), 1))); ys = giu_
    tu['pts'] = [(q.x, float(y), q.y) for q, y in zip(pts_, ys)]; tu['ss'] = ss; tu['ys'] = ys
log('gallerie: imbocchi agganciati a una strada o a un ponte', _nconn, 'su', 2 * len(TUNNELS), '| abbassate sotto una via', _ngiu)
# gallerie che escono dal mondo: si tagliano al bordo e lì il tubo è chiuso da un muro di fondo (cp)
_bx0, _bz0, _bx1, _bz1 = X0 + 6, Z0 + 6, X0 + (NX - 1) * GS - 6, Z0 + (NZ - 1) * GS - 6
_keep = []
for tu in TUNNELS:
    P_ = np.array([(q[0], q[2]) for q in tu['pts']]); m_ = (P_[:, 0] > _bx0) & (P_[:, 0] < _bx1) & (P_[:, 1] > _bz0) & (P_[:, 1] < _bz1)
    tu['cp'] = [0, 0]
    if m_.all(): _keep.append(tu); continue
    idx = np.flatnonzero(m_)
    if len(idx) < 3: continue
    i0, i1 = idx[0], idx[-1]
    tu['cp'] = [int(i0 > 0), int(i1 < len(m_) - 1)]
    tu['pts'] = tu['pts'][i0:i1 + 1]; tu['ys'] = tu['ys'][i0:i1 + 1]; tu['ss'] = tu['ss'][i0:i1 + 1] - tu['ss'][i0]
    tu['line'] = LineString([(q[0], q[2]) for q in tu['pts']]); _keep.append(tu)
log('gallerie tagliate al bordo del mondo', sum(1 for t in _keep if any(t['cp'])), 'tolte', len(TUNNELS) - len(_keep))
TUNNELS = _keep
# pareti del tubo: mai dentro un'altra carreggiata alla stessa quota (canne affiancate a senso unico come Corso Svizzera,
# strade che si staccano agli imbocchi). Dove la parete cadrebbe su un'altra strada si toglie: il tubo resta aperto verso di lei
_TL = [tu['line'] for tu in TUNNELS]; _TT = STRtree(_TL) if _TL else None
_GR = [r for r in roads if not r.get('bridge')]; _GT = STRtree([r['line'] for r in _GR]) if _GR else None
_nwall = _ncut = 0
for ti_, tu in enumerate(TUNNELS):
    hwt = tu['w'] / 2 + 1.0; ln = tu['line']; flags = {1: [], -1: []}
    for q, y, s_ in zip(tu['pts'], tu['ys'], tu['ss']):
        tx, tz = tangent(ln, min(s_, ln.length - 0.01)); nx, nz = -tz, tx
        for sg in (1, -1):
            wx, wz = q[0] + nx * hwt * sg, q[2] + nz * hwt * sg; P_ = Point(wx, wz); blocked = False
            if _TT is not None:
                for k in _TT.query(P_.buffer(12)):
                    k = int(k)
                    if k == ti_: continue
                    o = TUNNELS[k]
                    if o['line'].distance(P_) < o['w'] / 2 + 0.4 and abs(float(np.interp(o['line'].project(P_), o['ss'], o['ys'])) - y) < 3.0: blocked = True; break
            if not blocked and _GT is not None:
                for k in _GT.query(P_.buffer(12)):
                    r = _GR[int(k)]
                    if r['line'].distance(P_) < r['w'] / 2 + 0.3 and abs(float(np.interp(r['line'].project(P_), r['prof'][0], r['prof'][1])) - y) < 2.5: blocked = True; break
            flags[sg].append(0 if blocked else 1); _nwall += 1; _ncut += blocked
    tu['wl'] = ''.join(map(str, flags[1])); tu['wr'] = ''.join(map(str, flags[-1]))
log('gallerie: punti di parete', _nwall, 'tolti perché su un\'altra carreggiata', _ncut)
# celle di terreno da aprire: dove il terreno taglierebbe il tubo (imbocchi, gallerie artificiali poco coperte)
HOLE = np.zeros((NZ, NX), bool); _nvh = 0
for tu in TUNNELS:
    _nvh += livelli.volte(tu, H, sample, _VIE, lambda v, tu=tu: _tcoll(tu, v)); _vh = tu['vh'] or [livelli.VOLTA] * len(tu['ss'])
    hwt = tu['w'] / 2 + 1.0; ln = tu['line']
    x0t, z0t, x1t, z1t = ln.buffer(hwt + GS * 1.5).bounds
    i0, i1 = max(0, int((x0t - X0) / GS)), min(NX - 1, int((x1t - X0) / GS) + 1); j0, j1 = max(0, int((z0t - Z0) / GS)), min(NZ - 1, int((z1t - Z0) / GS) + 1)
    for j in range(j0, j1):
        for i in range(i0, i1):
            # una cella si apre se uno dei suoi vertici sta sopra il tubo e il terreno lì non copre la volta; mai un buco in una
            # strada che passa sopra, nemmeno se ne tocca solo il bordo (gt60: da Via Turiggia si cadeva nella galleria)
            apri = False
            for (vx, vz) in ((X0 + i * GS, Z0 + j * GS), (X0 + (i + 1) * GS, Z0 + j * GS), (X0 + i * GS, Z0 + (j + 1) * GS), (X0 + (i + 1) * GS, Z0 + (j + 1) * GS), (X0 + (i + .5) * GS, Z0 + (j + .5) * GS)):
                pt = Point(vx, vz); d_ = ln.distance(pt); sd_ = ln.project(pt); yd = float(np.interp(sd_, tu['ss'], tu['ys']))
                jj_, ii_ = min(NZ - 1, int(round((vz - Z0) / GS))), min(NX - 1, int(round((vx - X0) / GS)))
                if ROAD_D[jj_, ii_] < ROAD_HALF[jj_, ii_] and ROAD_H[jj_, ii_] > yd + 2.5: apri = False; break
                if d_ <= hwt + 0.6 and H[jj_, ii_] < yd + float(np.interp(sd_, tu['ss'], _vh)) + 0.35: apri = True
            if apri: HOLE[j, i] = True
log('gallerie', len(TUNNELS), 'celle di terreno aperte agli imbocchi', int(HOLE.sum()), 'con la volta abbassata', _nvh)

# ------------------------------------------------------------------ poligoni delle superfici
# rete stradale per il traffico (data/net.json): stessa geometria delle strade appena sistemate
import net_export
net_export.export_net(globals())

log('superfici')
ASPH, PAVE, GREEN, DIRT = [], [], [], []
SIDEWALK_RED = []
SW_STRIPS = []   # marciapiedi lungo le strade: (strada, lato, s0, s1, distanza del cordolo dall'asse, larghezza)
def side_band(line, s0, s1, d0, d1, sgn):
    """fascia parallela alla linea tra le distanze d0 e d1 dal lato sgn (+1 destra della way, -1 sinistra)"""
    if s1 - s0 < 0.5 or d1 - d0 < 0.05: return None
    sub = substring(line, s0, s1)
    if sub.length < 0.5: return None
    off = sub.offset_curve(-sgn * (d0 + d1) / 2, join_style='mitre', mitre_limit=3)
    if off.is_empty: return None
    return off.buffer((d1 - d0) / 2, cap_style='flat', join_style='mitre', mitre_limit=3)
def runs(arr):
    out = []; s = 0
    for k in range(1, len(arr) + 1):
        if k == len(arr) or arr[k] != arr[s]: out.append((s, k - 1, arr[s])); s = k
    return out
PARKBANDS = []   # (road, side, s0, s1, kind, color, d0, d1)
# L'asfalto si disegna solo dove il terreno è davvero il piano della strada. Ultimo controllo, dopo tutte le regole del
# terreno: su ogni lato, a ogni campione, si cerca fin dove (dal bordo verso l'asse) il terreno costruito sta entro 0.6 m
# dal profilo; oltre non si dipinge asfalto (prima saliva per 1-2 m sulla parete o scendeva nella scarpata: due vie a
# quote diverse troppo vicine per la griglia, un fiume, l'imbocco di una galleria...). Se è l'asse stesso a non essere sul
# suo piano non è un bordo da rifilare e non si tocca. Lì niente sosta né marciapiede, e niente righe di margine.
_TRIMF = (1.0, 0.85, 0.7, 0.55)
_ntrim = 0
for r in roads:
    if r['bridge']: continue
    ln = r['line']; st = r['st']; hw2 = r['hw2']; L_ = ln.length
    P_ = shapely.line_interpolate_point(ln, st); x_ = shapely.get_x(P_); z_ = shapely.get_y(P_)
    Pa_ = shapely.line_interpolate_point(ln, np.clip(st - 0.5, 0, L_)); Pb_ = shapely.line_interpolate_point(ln, np.clip(st + 0.5, 0, L_))
    tx_ = shapely.get_x(Pb_) - shapely.get_x(Pa_); tz_ = shapely.get_y(Pb_) - shapely.get_y(Pa_); tn_ = np.hypot(tx_, tz_) + 1e-9; tx_ /= tn_; tz_ /= tn_
    yp_ = np.interp(st, r['prof'][0], r['prof'][1])
    free_ = np.abs(sample(H, x_, z_) - yp_) <= 0.6
    for a_, b_ in r.get('skip', ()): free_ &= ~((st >= a_ - 3.0) & (st <= b_ + 3.0))
    r['hws'] = {}
    for sname, sgn in (('right', 1), ('left', -1)):
        best_ = np.full(len(st), _TRIMF[-1]); alive_ = np.ones(len(st), bool)
        for f_ in _TRIMF[::-1]:   # dall'asse verso il bordo, finché il terreno resta sul piano
            alive_ &= np.abs(sample(H, x_ - tz_ * sgn * hw2 * f_, z_ + tx_ * sgn * hw2 * f_) - yp_) <= 0.6
            best_ = np.where(alive_, f_, best_)
        hs_ = np.where(free_, best_, 1.0) * hw2
        tr_ = hs_ < hw2 - 0.05
        if tr_.any():
            hs_ = np.minimum(hs_, np.minimum(np.r_[hs_[1:], hs_[-1]], np.r_[hs_[0], hs_[:-1]]))   # un campione di margine per parte
            for _ in range(40):   # il rifilo entra ed esce in modo graduale
                hn_ = np.minimum(hs_, np.minimum(np.r_[hs_[1:], hs_[-1]], np.r_[hs_[0], hs_[:-1]]) + 0.25)
                if np.allclose(hn_, hs_): break
                hs_ = hn_
            tr_ = hs_ < hw2 - 0.05; _ntrim += int(tr_.sum())
            sd_ = r['side'][sname]; sd_['sw'][tr_] = 0.0; sd_['park'][tr_] = 'none'
        r['hws'][sname] = hs_
    cut_ = (r['hws']['right'] < r['w'] / 2 - 0.25) | (r['hws']['left'] < r['w'] / 2 - 0.25)
    if cut_.any():
        g_ = unary_union([substring(ln, max(0.0, st[a_] - 1.0), min(L_, st[b_] + 1.0)).buffer(r['w'] / 2 + 1.5, cap_style='flat') for a_, b_, v_ in _runs(list(cut_)) if v_ and st[b_] - st[a_] + 2.0 > 0.5])
        r['narrow'] = g_ if r.get('narrow') is None else unary_union([r['narrow'], g_])
log('bordi d\'asfalto rifilati perché il terreno sotto non è la strada: campioni', _ntrim)
MARC.rifila(lambda x_, z_: sample(H, x_, z_)); _stac = MARC.staccati(lambda x_, z_: sample(H, x_, z_))
for r in roads:
    ln = r['line']; st = r['st']
    if r['bridge']: continue
    hw2 = r['hw2']; hR_, hL_ = r['hws']['right'], r['hws']['left']
    if float(np.ptp(hw2)) < 0.05 and float((hw2 - hR_).max()) < 0.05 and float((hw2 - hL_).max()) < 0.05:   # carreggiata a larghezza costante
        (DIRT if r['dirt'] else ASPH).append(ln.buffer(float(hw2[0]), cap_style='round', join_style='round', quad_segs=4))
    else:
        # larghezza variabile (strettoie, bordi rifilati, larghezze lette dalle foto): il bordo si sposta in modo continuo,
        # un lato per volta. Prima ogni tratto a larghezza costante era un nastro a sé con le teste tonde: gradini e denti.
        cs_ = np.array(ln.coords); sv_ = np.r_[0.0, np.cumsum(np.hypot(*np.diff(cs_, axis=0).T))]
        ss_ = np.unique(np.round(np.r_[st, sv_, np.arange(0.0, ln.length, 1.0), ln.length], 3))
        P_ = shapely.line_interpolate_point(ln, ss_); xs_ = shapely.get_x(P_); zs_ = shapely.get_y(P_)
        hr_ = np.interp(ss_, st, hR_); hl_ = np.interp(ss_, st, hL_)
        parts_ = list(shapely.buffer(P_, np.minimum(hr_, hl_), quad_segs=4)); pn_ = None
        for k in range(len(ss_) - 1):
            dx_, dz_ = xs_[k + 1] - xs_[k], zs_[k + 1] - zs_[k]; d_ = math.hypot(dx_, dz_)
            if d_ < 1e-6: continue
            nx_, nz_ = -dz_ / d_, dx_ / d_   # verso destra
            parts_.append(Polygon([(xs_[k] + nx_ * hr_[k], zs_[k] + nz_ * hr_[k]), (xs_[k + 1] + nx_ * hr_[k + 1], zs_[k + 1] + nz_ * hr_[k + 1]),
                                   (xs_[k + 1] - nx_ * hl_[k + 1], zs_[k + 1] - nz_ * hl_[k + 1]), (xs_[k] - nx_ * hl_[k], zs_[k] - nz_ * hl_[k])]))
            if pn_ is not None and abs(pn_[0] * nx_ + pn_[1] * nz_) < 0.9999:   # spicchi sul lato esterno delle curve
                for h_, sg_ in ((hr_[k], 1), (hl_[k], -1)):
                    parts_.append(Polygon([(xs_[k], zs_[k]), (xs_[k] + sg_ * pn_[0] * h_, zs_[k] + sg_ * pn_[1] * h_), (xs_[k] + sg_ * nx_ * h_, zs_[k] + sg_ * nz_ * h_)]))
            pn_ = (nx_, nz_)
        (DIRT if r['dirt'] else ASPH).append(unary_union([g_ for g_ in parts_ if g_.is_valid and g_.area > 1e-6]))
    for sname, sgn in (('right', 1), ('left', -1)):
        sd = r['side'][sname]
        park = sd['park'].copy(); park[r['near_j']] = 'none'
        pw = np.array([dict(par=2.2, perp=5.0, ang=4.6, moto=2.0).get(p, 0.0) for p in park])
        key = [(round(hw2[k], 1), round(pw[k], 1), round(float(sd['sw'][k]), 1), park[k], sd['pc'][k]) for k in range(len(st))]
        for a, b, (hv, pv, swv, pk, pc) in runs(key):
            s0, s1 = st[a] - (1 if a > 0 else 0), st[b] + (1 if b < len(st) - 1 else 0)
            s0, s1 = max(0, s0), min(ln.length, s1)
            if pv > 0:
                g = side_band(ln, s0, s1, hv - 0.1, hv + pv, sgn)
                if g is not None: ASPH.append(g); PARKBANDS.append((r, sname, s0, s1, pk, pc, hv, hv + pv))
            if swv > 0:
                g = side_band(ln, s0, s1, hv + pv - 0.1, hv + pv + swv, sgn)
                if g is not None: PAVE.append(g); SW_STRIPS.append((r, sgn, s0, s1, hv + pv, swv))
for wk in walks:
    if wk['bridge']: continue
    if wk['area'] and wk['poly'] is not None:
        (DIRT if wk['dirt'] else PAVE).append(wk['poly'])
    else:
        g_ = wk['line'].buffer(wk['w'] / 2, cap_style='round', quad_segs=3); (DIRT if wk['dirt'] else PAVE).append(g_.difference(_stac[wk['id']]) if wk['id'] in _stac else g_)
AREAS = []   # (kind, poly, tags)
for w, (nds, tg) in WAYS.items():
    if 'building' in tg or 'highway' in tg and tg.get('area') != 'yes': continue
    keys = ('amenity', 'leisure', 'landuse', 'natural', 'place', 'man_made', 'area:highway', 'waterway', 'water', 'railway', 'tourism', 'parking')
    if not any(k in tg for k in keys): continue
    p = poly_of_way(w)
    if p is None: continue
    AREAS.append((tg, p, w))
for tg, p in RELPOLY: AREAS.append((tg, p, 0))
for tg, p, w in AREAS:
    am, le, lu, na = tg.get('amenity'), tg.get('leisure'), tg.get('landuse'), tg.get('natural')
    ahw = tg.get('area:highway')
    if am == 'parking' and tg.get('parking') not in ('underground', 'multi-storey') or ahw and ahw not in ('pedestrian', 'footway', 'platform') or lu == 'railway' and False:
        ASPH.append(p)
    elif tg.get('place') == 'square' or tg.get('highway') == 'pedestrian' or ahw in ('pedestrian', 'footway', 'platform') or am in ('marketplace',) or tg.get('man_made') == 'pier' or le == 'slipway':
        PAVE.append(p)
    elif le in ('park', 'garden', 'pitch', 'playground', 'dog_park', 'golf_course') or lu in ('grass', 'meadow', 'village_green', 'recreation_ground') or am == 'grave_yard':
        if le == 'pitch' and tg.get('surface') in ('asphalt', 'concrete', 'paving_stones', 'tartan', 'clay'): PAVE.append(p)
        else: GREEN.append(p)
# DB Topografico: marciapiedi/sagrati/piazze, giardini, parcheggi rilevati
MANUF = dbt_polys(dbt_load('manufatti'))
asph_t = STRtree([g for g in ASPH if g.is_valid and not g.is_empty])
def minus_asph(p):
    near_ = [asph_t.geometries[k] for k in asph_t.query(p)]
    return p.difference(unary_union(near_)) if near_ else p
ndp = 0
for p, pr in MANUF:
    if 'marciapiede' in (pr.get('definizione') or '').lower():
        q = minus_asph(p)
        if not q.is_empty and q.area > 2: PAVE.append(q); ndp += 1
for p, pr in dbt_polys(dbt_load('verde')): GREEN.append(minus_asph(p))
osm_park = [p for tg, p, w in AREAS if tg.get('amenity') == 'parking']
opt_ = STRtree(osm_park) if osm_park else None
for p, pr in dbt_polys(dbt_load('servizio')):
    if 'parcheggio' not in (pr.get('definizione') or '').lower() or p.area < 120: continue
    if opt_ is not None and any(opt_.geometries[k].intersection(p).area > 0.3 * p.area for k in opt_.query(p)): continue
    ASPH.append(p); AREAS.append(({'amenity': 'parking'}, p, 'dbt' + pr.get('id', '')))
log('DBT marciapiedi/piazze', ndp)
_nf = 0
for tg, p, w in AREAS:   # parcheggi a raso: piazzale in piano (DTM rumoroso tra muri e auto)
    if tg.get('amenity') != 'parking' or tg.get('parking') in ('underground', 'multi-storey', 'rooftop') or not (120 <= p.area <= 30000): continue
    if p.geom_type != 'Polygon': continue
    _nf += flatten_area(p, H)
log('parcheggi spianati', _nf)
# buche segnalate in gioco (es. Via Aurelia Ponente, trincea della vecchia ferrovia accanto alla strada): riempite
# fino alla quota mediana del bordo, raccordate
for fx_, fz_, fr_ in [(1158.0, 576.0, 9.0)]:
    i0_, i1_ = int((fx_ - fr_ - 8 - X0) / GS), int((fx_ + fr_ + 8 - X0) / GS) + 1
    j0_, j1_ = int((fz_ - fr_ - 8 - Z0) / GS), int((fz_ + fr_ + 8 - Z0) / GS) + 1
    gx, gz = gx_[j0_:j1_, i0_:i1_], gz_[j0_:j1_, i0_:i1_]; dd = np.hypot(gx - fx_, gz - fz_)
    Hc = H[j0_:j1_, i0_:i1_]; rim = Hc[(dd > fr_) & (dd < fr_ + 6)]
    lvl = float(np.median(rim)); t_ = np.clip((dd - fr_) / 5.0, 0, 1)
    H[j0_:j1_, i0_:i1_] = np.maximum(Hc, lvl * (1 - t_) + Hc * t_)
    log('buca riempita', fx_, fz_, 'quota', round(lvl, 1))
_taglia = MARC.ripidi(H); _scale = unary_union([w['line'].buffer(w['w'] / 2 + 0.3) for w in walks if w['hw'] == 'steps'])
shapely.prepare(_scale); _ap = sum(g.area for g in PAVE)
PAVE = [g if g.is_empty or _scale.contains(g) else _taglia(g) for g in PAVE]
log('pavimentazione tolta dalle pareti (m2)', round(_ap - sum(g.area for g in PAVE)))
# isole delle rotonde: prato con cordolo al posto dell'asfalto
for cx, cz, ri, nm in ISLANDS:
    disc = Point(cx, cz).buffer(ri, quad_segs=8); inner = Point(cx, cz).buffer(ri - 0.4, quad_segs=8)
    for L_ in (ASPH, PAVE, DIRT):
        for i_, g in enumerate(L_):
            if g.intersects(disc): L_[i_] = g.difference(disc)
    PAVE.append(disc.difference(inner)); GREEN.append(inner)
log('poligoni', len(ASPH), len(PAVE), len(GREEN), len(DIRT), 'rotonde', len(ISLANDS))
controllo_strade()
if os.environ.get('GT_DUMP'):   # controllo delle strade (tools/rough.py): terreno e carreggiate così come escono da qui
    import pickle
    np.save(os.environ['GT_DUMP'] + '_H.npy', H.astype(np.float32)); pickle.dump([dict(id=br['id'], hw=br['hw'], w=br['w'], pts=br['pts']) for br in BRIDGES] + [dict(id=t_['id'], tu=1, w=t_['w'], pts=t_['pts'], cp=t_['cp'], n=t_['name']) for t_ in TUNNELS], open(os.environ['GT_DUMP'] + '_vie.pkl', 'wb'))
    pickle.dump(dict(x0=X0, z0=Z0, gs=GS,
        roads=[dict(id=r['id'], hw=r['hw'], w=r['w'], rank=r['rank'], bridge=r['bridge'], under=r['under'], name=r['name'], xy=list(r['line'].coords),
                    prof=(np.asarray(r['prof'][0]), np.asarray(r['prof'][1])) if 'prof' in r else None, hw2=np.asarray(r['hw2']), hwR=np.asarray(r['hws']['right']) if 'hws' in r else None, hwL=np.asarray(r['hws']['left']) if 'hws' in r else None, skip=list(r.get('skip', ())),
                    rb=r['tags'].get('junction') == 'roundabout', dirt=r['dirt']) for r in roads],
        bridges=[dict(id=b['id'], hw=b['hw'], w=b['w'], pts=list(b['pts'])) for b in BRIDGES],
        tunnels=[dict(id=t_['id'], w=t_['w'], xy=list(t_['line'].coords)) for t_ in TUNNELS]), open(os.environ['GT_DUMP'] + '_roads.pkl', 'wb'))
    log('controllo strade: dati scritti in', os.environ['GT_DUMP'])
    if os.environ.get('GT_STOP'): sys.exit(0)

# ------------------------------------------------------------------ copertura del suolo (griglia 2.5 m) per il colore di base
log('copertura suolo')
# classi: 0 urbano, 1 bosco, 2 macchia, 3 coltivi/uliveti, 4 sabbia, 5 roccia, 6 sterrato, 7 serre, 8 greto/ghiaia, 9 prato rurale
LC = np.full((NZ, NX), 9, np.uint8)
def rasterize_into(arr, geoms, val, scale=1):
    img = Image.fromarray(arr)
    dr = ImageDraw.Draw(img)
    def draw(g):
        if g.is_empty: return
        if g.geom_type in ('MultiPolygon', 'GeometryCollection'):
            for q in g.geoms: draw(q)
            return
        if g.geom_type != 'Polygon': return
        ext = [((x - X0) / GS, (z - Z0) / GS) for x, z in g.exterior.coords]
        if len(ext) >= 3: dr.polygon(ext, fill=val)
    for g in geoms: draw(g)
    return np.array(img)
bt = [b['P'] for b in BLD]
urban_mask = np.zeros((NZ, NX), bool)
um = rasterize_into(np.zeros((NZ, NX), np.uint8), bt, 1)
urban_mask = ndimage.binary_dilation(um > 0, iterations=int(22 / GS))
urban_mask = ndimage.binary_closing(urban_mask, iterations=6)
LC[urban_mask] = 0
for tg, p, w in AREAS:
    lu, na, le = tg.get('landuse'), tg.get('natural'), tg.get('leisure')
    v = None
    if lu in ('forest',) or na == 'wood': v = 1
    elif na in ('scrub', 'heath'): v = 2
    elif lu in ('orchard', 'farmland', 'vineyard', 'allotments', 'farmyard'): v = 3
    elif na in ('beach', 'sand') or le == 'beach_resort': v = 4
    elif na in ('bare_rock', 'scree', 'cliff', 'rock') or lu == 'quarry': v = 5
    elif lu == 'greenhouse_horticulture': v = 7
    elif lu in ('construction', 'brownfield', 'industrial'): v = 6
    elif lu == 'cemetery': v = 0
    if v is not None: LC = rasterize_into(LC, [p], v)
# colline non mappate: oltre i 25 m di quota e lontano dall'abitato -> bosco/macchia a chiazze
noise = ndimage.gaussian_filter(np.random.default_rng(7).random((NZ, NX)), 12)
noise = (noise - noise.min()) / (noise.max() - noise.min() + 1e-9)
slope = np.hypot(*np.gradient(Hs, GS))
rural = (LC == 9) & land & ~urban_mask
LC[rural & (noise > 0.42)] = 1
LC[rural & (noise <= 0.42) & (noise > 0.3)] = 2
LC[rural & (slope > 1.1)] = 5
# ortofoto 2022 (solo dati derivati, tools/orto_dati.py): dove c'è, la copertura vegetale è misurata, non inventata
OD = os.path.join(DS, 'orto_dati')
ORTO_CLS = {}
for f_ in glob.glob(os.path.join(OD, '*_cls.png')):
    i_, j_ = (int(v) for v in os.path.basename(f_)[:-8].split('_'))
    ORTO_CLS[(i_, j_)] = np.asarray(Image.open(f_))
def orto_cov(x, z): return (int((x - X0) // TILE), int((z - Z0) // TILE)) in ORTO_CLS
CPT = int(TILE / GS)
for (i_, j_), C_ in ORTO_CLS.items():
    can = np.asarray(Image.fromarray((C_ == 2).astype(np.uint8) * 255).resize((CPT, CPT), Image.BOX)) / 255.0
    can = np.maximum(can, np.asarray(Image.fromarray(terreno_bosco.fitto(ORTO_CLS, i_, j_, TILE)).resize((CPT, CPT), Image.BOX)) * 0.95)   # nel bosco fitto le radure di un passo restano sottobosco (gt61)
    sl = (slice(j_ * CPT, (j_ + 1) * CPT), slice(i_ * CPT, (i_ + 1) * CPT))
    cur = LC[sl]
    new = np.where(can > 0.45, 1, np.where(can > 0.2, 2, np.where(cur == 5, 5, 9)))
    LC[sl] = np.where(np.isin(cur, (1, 2, 5, 9)), new, cur)
# al confine coi riquadri senza ortofoto la vegetazione misurata prosegue ancora un po', con un margine irregolare: se no restava il
# taglio dritto del riquadro fra il bosco vero e quello supposto (gt61)
if ORTO_CLS:
    mis_ = np.zeros((NZ, NX), bool)
    for i_, j_ in ORTO_CLS: mis_[j_ * CPT:(j_ + 1) * CPT, i_ * CPT:(i_ + 1) * CPT] = True
    ds_, (jv_, iv_) = ndimage.distance_transform_edt(~mis_, return_indices=True)
    vic_ = LC[jv_, iv_]; pr_ = ~mis_ & (ds_ * GS < np.clip((noise - 0.3) * 250, 0, 80)) & np.isin(LC, (1, 2, 9)) & np.isin(vic_, (1, 2, 9))
    LC[pr_] = vic_[pr_]; del mis_, ds_, jv_, iv_, vic_, pr_
log('ortofoto: riquadri con copertura misurata', len(ORTO_CLS))
LC[SEA] = 4
log('copertura', np.bincount(LC.ravel(), minlength=10))

# ------------------------------------------------------------------ edifici: stile, indizi, tetti
# portici e passaggi carrabili sotto i palazzi (Piazza Mameli, Via Nazario Sauro, Via Niella, Via Montenotte):
# dove una strada a raso attraversa un palazzo, la parte sopra la carreggiata diventa un corpo sospeso alto 4.5 m sopra
# la strada (si passa sotto), il resto del palazzo resta com'è. Vale per i passaggi segnati in OSM (tunnel=building_passage,
# covered, building=bridge) e per ogni strada il cui asse attraversa davvero un palazzo (almeno 4 m dentro).
def _polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [q for q in getattr(g, 'geoms', []) if q.geom_type == 'Polygon']
def _lines(g):
    if g.is_empty: return []
    if g.geom_type in ('LineString', 'LinearRing'): return [g]
    return [q for q in getattr(g, 'geoms', []) if q.geom_type == 'LineString']
# ATTRAVERSAMENTI: ogni via percorribile a livello strada che entra in un palazzo. Si ragiona sul percorso intero, non sulla
# singola via OSM né sul singolo palazzo: i tratti interni che si toccano formano un attraversamento, con le sue bocche (dove
# esce all'aperto). Così il passaggio segnato (building_passage) si apre anche nel mezzo metro di palazzo prima della bocca e
# nella casa accanto che il segno non copre: era la causa dei passaggi murati (Via Pia, Archivolto Savonese, Via Quarda).
#  - segnato in OSM: si apre sempre;
#  - non segnato, a piedi, con due bocche almeno: vicolo che il CTR ha coperto (Vico dei Crema): passaggio voltato;
#  - non segnato che corre a meno di un metro dalla facciata: la pianta si arretra, il vicolo resta a cielo aperto;
#  - case isolate, vie private, ponti, sotterranei, piani alti: il disegno è impreciso o non è a terra, non si tocca niente.
_UB = STRtree([b['P'] for b in BLD])
def _tagp(tg): return tg.get('tunnel') == 'building_passage' or tg.get('covered') in ('yes', 'arcade', 'colonnade')
def _aterra(tg, ln):
    if tg.get('indoor') == 'yes' or tg.get('level') not in (None, '', '0') or tg.get('area') == 'yes': return False
    ly = num(str(tg.get('layer', '0')).split(';')[0], 0)
    if ly > 0: return tg.get('tunnel') == 'building_passage'
    if ly == 0: return True
    if tg.get('tunnel') != 'building_passage': return False
    # layer negativo su un passaggio: vale se il terreno lì non fa una gobba (il passaggio è a livello della via, non interrato)
    q = [float(sample(H, *ln.interpolate(f, normalized=True).coords[0])[0]) for f in (0.0, 0.5, 1.0)]
    return abs(q[1] - (q[0] + q[2]) / 2) < 1.5
_seg = []   # tratti dentro i palazzi: (linea, via, 'w' a piedi | 'r' carrabile, segnato, palazzi)
for lst_, ty_ in ((walks, 'w'), (roads, 'r')):
    for r in lst_:
        if r['bridge'] or r.get('area') or r.get('under') or r['hw'] == 'track': continue
        tg = WAYS[r['id']][1]
        if not _aterra(tg, r['line']): continue
        ks = _UB.query(r['line'], predicate='intersects')
        if not len(ks): continue
        # chiude le fessure tra palazzi accostati (fino a 40 cm): lì non si sta all'aperto
        U_ = unary_union([BLD[int(k)]['P'].buffer(0.2, join_style='mitre') for k in ks]).buffer(-0.2, join_style='mitre')
        for g in _lines(r['line'].intersection(U_)):
            if g.length > 0.05: _seg.append((g, r, ty_, _tagp(tg), U_))
_uf = list(range(len(_seg)))
def _find(a):
    while _uf[a] != a: _uf[a] = _uf[_uf[a]]; a = _uf[a]
    return a
_ends = collections.defaultdict(list)
for i_, (g, *_r) in enumerate(_seg):
    for q in (g.coords[0], g.coords[-1]): _ends[(round(q[0], 1), round(q[1], 1))].append(i_)
for L_ in _ends.values():
    for i_ in L_[1:]: _uf[_find(i_)] = _find(L_[0])
_comp = collections.defaultdict(list)
for i_ in range(len(_seg)): _comp[_find(i_)].append(_seg[i_])
WALK_W = dict(pedestrian=3.4, footway=2.6, cycleway=2.6, steps=2.4, path=2.2, platform=2.4)
CROSS = []      # passaggi da aprire: (corridoio, linea, segnato)
SET_BACK = []   # strisce da togliere alle facciate
ROAD_IN = set() # vie carrabili i cui tratti interni si aprono anche se corti (continuano un passaggio)
_cst = collections.Counter()
for C_ in _comp.values():
    tag_ = any(s[3] for s in C_); ped = [s for s in C_ if s[2] == 'w']; Lc = sum(s[0].length for s in C_)
    for s in C_:
        if s[2] == 'r' and tag_: ROAD_IN.add(s[1]['id'])
    if not ped: continue
    U_ = unary_union([s[4] for s in C_]); bd = U_.boundary
    en = collections.Counter((round(q[0], 1), round(q[1], 1)) for s in C_ for q in (s[0].coords[0], s[0].coords[-1]))
    mouths = [q for q, n_ in en.items() if n_ == 1 and bd.distance(Point(q)) < 0.15]
    nb_ = {int(k) for k in _UB.query(unary_union([s[0] for s in C_]), predicate='intersects')}; ar_ = sum(BLD[k]['P'].area for k in nb_)
    if not tag_:
        if any(WAYS[s[1]['id']][1].get('access') in ('private', 'no', 'customers') for s in ped): _cst['privati'] += 1; continue
        if len(mouths) < 2: _cst['ciechi'] += 1; continue
        named = any(s[1]['name'] for s in ped)
        dep = max(bd.distance(s[0].interpolate(f)) for s in C_ for f in np.arange(0, s[0].length + 0.4, 0.5))
        if dep < 1.0 and Lc >= 3 * dep:   # corre lungo la facciata
            SET_BACK.append(unary_union([s[0].buffer(1.0, cap_style='square') for s in ped])); _cst['arretrati'] += 1; continue
        if all(s[1]['hw'] == 'path' for s in ped) or ar_ < 300 and not named or Lc > 60 and not named: _cst['isolati o interni'] += 1; continue
    for g in _lines(linemerge(MultiLineString([s[0] for s in ped])) if len(ped) > 1 else ped[0][0]):
        wd_ = min(num(WAYS[s[1]['id']][1].get('width')) or WALK_W.get(s[1]['hw'], 2.4) for s in ped)
        CROSS.append((g.buffer(max(2.0, min(wd_, 8.0)) / 2, cap_style='square', join_style='mitre', mitre_limit=2), g, tag_))
    _cst['segnati' if tag_ else 'vicoli coperti'] += 1
log('attraversamenti a piedi sotto i palazzi', dict(_cst), 'corridoi', len(CROSS))
if SET_BACK:
    _sbt = STRtree(SET_BACK); _nsb = 0
    for b in BLD:
        ks = _sbt.query(b['P'], predicate='intersects')
        if not len(ks): continue
        q = b['P'].difference(unary_union([SET_BACK[int(k)] for k in ks])).buffer(-0.25, join_style='mitre').buffer(0.25, join_style='mitre')
        ps_ = _polys(q)
        if ps_ and max(p.area for p in ps_) > 0.6 * b['P'].area: b['P'] = max(ps_, key=lambda p: p.area); _nsb += 1
    log('facciate arretrate per lasciare il vicolo', _nsb)

_PR = [r for r in roads if not r['bridge'] and 'prof' in r and r['hw'] != 'track']
# anche le gallerie che corrono quasi in superficie: il tubo passa sotto il palazzo, i muri del palazzo non lo tagliano (gt60)
_PR += [dict(id=t_['id'], line=t_['line'], w=t_['w'] + 1.2, prof=(t_['ss'], t_['ys']), tags={'covered': 'yes'}, bridge=False, tun=1) for t_ in TUNNELS]
_PT = STRtree([r['line'] for r in _PR])
# facciate che entrano nella carreggiata (gt60): CTR e OSM non combaciano al metro e lo spigolo di una casa finiva nella corsia.
# La strada conserva la sua mezza larghezza (fino a 2.9 m dall'asse), la casa cede la striscia; se l'asse la attraversa davvero ci pensano i passaggi qui sotto
_nfc = 0; _PF = _PR + [r for r in roads if not r['bridge'] and r['hw'] == 'track']; _PFT = STRtree([r['line'] for r in _PF])
for b in BLD:
    P = b['P']; st_ = []
    for k in _PFT.query(P, predicate='dwithin', distance=2.9):
        r = _PF[int(k)]
        if r.get('tun'): continue
        s_ = r['line'].intersection(P)   # l'asse che entra di poco (piante sfasate di un metro o due) non è un passaggio sotto casa
        if s_.length >= 4.0 and max(P.exterior.distance(Point(q_)) for g_ in _lines(s_) for q_ in g_.segmentize(0.5).coords) >= 1.6: continue
        t_ = r['tags']
        if t_.get('tunnel') == 'building_passage' or t_.get('covered') in ('yes', 'arcade') or r['id'] in ROAD_IN: continue
        st_.append(r['line'].buffer(min(float(r['w']) / 2 + 0.2, 2.9), cap_style='flat'))
    if not st_: continue
    q = P.difference(unary_union(st_))
    if P.area - q.area < 0.3 or q.area < 0.6 * P.area: continue
    ps_ = _polys(q.buffer(-0.25, join_style='mitre').buffer(0.25, join_style='mitre').simplify(0.05))
    if ps_ and max(p.area for p in ps_) > 0.55 * P.area: b['A0'] = P.area; b['P'] = max(ps_, key=lambda p: p.area); _nfc += 1   # A0: lo stile resta quello dell'impronta intera
log('facciate arretrate dalla carreggiata', _nfc)
# capannoni bassi col binario dentro per tutta la lunghezza (gt60): sono tettoie sopra lo scarico, non palazzi piantati sulla linea
SU_BINARI = [b for b in BLD if livelli.sui_binari(b, rails)]; _ids = {id(b) for b in SU_BINARI}; BLD = [b for b in BLD if id(b) not in _ids]
log('edifici sui binari diventati tettoie', [b['id'] for b in SU_BINARI])
_npass = _nlift = 0; _newb = []
for b in BLD:
    P = b['P']; cors = []; ytop_ = -1e9; alt_ = 4.5
    isbr = (b.get('osmtags') or {}).get('building') == 'bridge'
    for k in _PT.query(P):
        r = _PR[int(k)]; seg = r['line'].intersection(P)
        tg = r['tags']
        tagged = isbr or tg.get('tunnel') == 'building_passage' or tg.get('covered') in ('yes', 'arcade') or r['id'] in ROAD_IN
        if seg.is_empty or seg.length < (0.05 if tagged else 4.0): continue
        segs = _lines(seg)
        if r.get('tun'):   # il palazzo sta sopra il monte che copre la galleria: niente da aprire
            pie_ = min(float(sample(H, *q_)[0]) for q_ in P.exterior.segmentize(2.5).coords)   # il palazzo sul pendio ha il piede a valle, anche sotto la volta
            segs = [g for g in segs if pie_ - float(np.interp(r['line'].project(g.centroid), *r['prof'])) < livelli.VOLTA + 0.3 or min(float(sample(H, *g.interpolate(f_, normalized=True).coords[0])[0]) - float(np.interp(r['line'].project(g.interpolate(f_, normalized=True)), *r['prof'])) for f_ in (0.0, 0.25, 0.5, 0.75, 1.0)) < 4.5]
            if not segs: continue
            alt_ = livelli.VOLTA + 0.3
        # il corridoio segue solo il tratto che attraversa (più 3 m oltre ogni bocca), non tutta la via: prima la carreggiata
        # che passava accanto allo stesso palazzo ne svuotava una striscia; ai nodi interni il giunto è pieno (niente cunei)
        nr_ = r['line'].intersection(unary_union([g.buffer(3.0) for g in segs]))
        cors.append(nr_.buffer(r['w'] / 2 + 0.6, cap_style='square', join_style='mitre', mitre_limit=2))
        for g in segs:
            for v in np.linspace(0, g.length, max(2, int(g.length / 1.0) + 1)):
                q = g.interpolate(v); ytop_ = max(ytop_, float(np.interp(r['line'].project(q), r['prof'][0], r['prof'][1])))
    if not cors: continue
    C_ = unary_union(cors); arch = P.intersection(C_)
    if arch.is_empty or arch.area < 4: continue
    # altezza libera 4.5 m; meno (fino a 3.4) se il palazzo è basso: sopra il passaggio resta almeno un metro di muro
    lift = ytop_ + alt_
    if b['src'] == 'ctr': lift = max(ytop_ + (3.4 if alt_ == 4.5 else alt_), min(lift, b['gronda'] - 1.0))
    if isbr or P.difference(C_).area < 0.25 * P.area:   # tutto il palazzo sta sopra la strada: si alza tutto
        b['lift'] = lift; _nlift += 1; continue
    core = P.difference(C_)
    cps = [g for g in _polys(core) if g.area >= 6]
    if not cps: b['lift'] = lift; _nlift += 1; continue
    aps = [g for g in _polys(P.difference(unary_union(cps)).buffer(-0.02, join_style='mitre').buffer(0.02, join_style='mitre')) if g.area >= 1]   # le schegge vanno col passaggio, non nel nulla
    b['P'] = max(cps, key=lambda g: g.area)
    for n_, g in enumerate([g for g in cps if g is not b['P']] + aps):
        nb_ = dict(b); nb_['id'] = f"{b['id']}_p{n_}"; nb_['P'] = g
        if any(g is a_ for a_ in aps): nb_['lift'] = lift
        nb_['sub'] = b   # stesso palazzo: stessi colori e stesse persiane del corpo principale
        _newb.append(nb_)
    _npass += 1
BLD += _newb
log('portici/passaggi sotto i palazzi: palazzi tagliati', _npass, 'alzati interi', _nlift, 'pezzi nuovi', len(_newb))
caselli.clip_buildings(roads, BLD, log)

# ------------------------------------------------------------------ portici veri
# Dove la carta segna un portico (aree stradali DBT di classe "portico"; in OSM i percorsi covered=arcade/colonnade e i
# passaggi pedonali tunnel=building_passage) il piano terra si apre davvero. Il palazzo si divide in un corpo pieno (il muro
# di fondo, con le vetrine e le insegne) e in un corpo sospeso sopra il portico, che il gioco appoggia su pilastri e archi
# lungo i lati aperti. La regola è la stessa per ogni palazzo; se la forma non regge (striscia troppo stretta, pezzo chiuso
# dentro l'isolato) il palazzo resta com'era, con gli archi solo disegnati.
ARC = [p for p, pr in dbt_polys(dbt_load('aree_str')) if 'portico' in (pr.get('def_class_funz') or '').lower()]
_pri = [Polygon(g.exterior) for tg, po in RELPOLY if tg.get('name') == 'Fortezza del Priamar' for g in (po.geoms if po.geom_type == 'MultiPolygon' else [po])]   # col pieno: i palazzi sono i buchi del multipoligono
# torri difensive e civiche segnate in OSM (Torretta, Corsi, Riario...): fusto di pietra bruna, coronamento sporgente, merli
TOWER_P = []
for w_, (nds_, tg) in WAYS.items():
    nm_ = ((tg.get('name') or '') + ' ' + (tg.get('alt_name') or '')).lower()
    if tg.get('tower:type') == 'bell_tower' or tg.get('historic') == 'archaeological_site' or len(nds_) < 4 or nds_[0] != nds_[-1]: continue
    if tg.get('tower:type') == 'defensive' or ((tg.get('building') or tg.get('man_made') == 'tower') and any(k_ in nm_.split() for k_ in ('torre', 'torretta', 'turris'))):
        po_ = poly_of_way(w_)
        if po_ is not None and 12 < po_.area < 400: TOWER_P.append((po_, w_, tg))
_towt = STRtree([q[0] for q in TOWER_P]) if TOWER_P else None
def _semplici(g):
    """pianta coi buchi -> pezzi senza buchi: un taglio attraverso ogni cortile (il taglio resta dentro il pieno, non si vede)"""
    out, st = [], [g]
    while st:
        q = st.pop()
        if not q.interiors: out.append(q); continue
        c = Polygon(max(q.interiors, key=lambda i_: Polygon(i_).area)).centroid; x0_, z0_, x1_, z1_ = q.bounds
        v_ = (box(x0_ - 1, z0_ - 1, c.x, z1_ + 1), box(c.x, z0_ - 1, x1_ + 1, z1_ + 1)); o_ = (box(x0_ - 1, z0_ - 1, x1_ + 1, c.y), box(x0_ - 1, c.y, x1_ + 1, z1_ + 1))
        lv = q.intersection(LineString([(c.x, z0_ - 1), (c.x, z1_ + 1)])).length; lo_ = q.intersection(LineString([(x0_ - 1, c.y), (x1_ + 1, c.y)])).length
        st += [p for h_ in (v_ if lv <= lo_ else o_) for p in _polys(q.intersection(h_)) if p.area > 0.5]
    return sorted(out, key=lambda p: -p.area)
def _opening(g, d): return g.buffer(-d, join_style='mitre', mitre_limit=3).buffer(d, join_style='mitre', mitre_limit=3)
def _inrad(g):
    lo, hi = 0.0, 14.0
    for _ in range(11):
        m_ = (lo + hi) / 2
        if g.buffer(-m_).is_empty: hi = m_
        else: lo = m_
    return lo
POR_REG = [(p, 'a', False) for p in ARC]   # (poligono, 'a' portico lungo la via | 'p' passaggio pedonale sotto il palazzo, passaggio segnato)
POR_REG += [(g, 'p', tag_) for g, _, tag_ in CROSS]
for w_, (nds_, tg) in WAYS.items():
    cov_ = tg.get('covered'); arc_ = cov_ in ('arcade', 'colonnade')
    if not (arc_ or cov_ == 'yes' or tg.get('tunnel') == 'building_passage'): continue
    c_ = wcoords(w_)
    if len(c_) < 2: continue
    if arc_ and len(c_) >= 4 and c_[0] == c_[-1] and (tg.get('building:part') or tg.get('building')):
        POR_REG.append((Polygon(c_).buffer(0), 'a', False)); continue
    hw_ = tg.get('highway')
    if hw_ not in ('footway', 'pedestrian', 'path') or not arc_: continue   # i passaggi (building_passage, covered=yes) arrivano da CROSS
    if (num(tg.get('layer')) or 0) < 0 or tg.get('indoor') == 'yes': continue   # sottopassi interrati e corridoi interni: non sono a livello strada
    wd_ = num(tg.get('width')) or (3.6 if arc_ else dict(pedestrian=3.4, footway=2.6, path=2.2)[hw_])
    POR_REG.append((LineString(c_).buffer(max(2.0, min(wd_, 12.0)) / 2, cap_style='flat', join_style='mitre', mitre_limit=2), 'a', False))
_prt = STRtree([g for g, _, _ in POR_REG])
_PASSL = [g for _, g, _ in CROSS] + [LineString(wcoords(w_)) for w_, (n_, tg) in WAYS.items() if tg.get('highway') in ('footway', 'pedestrian', 'path') and tg.get('covered') in ('arcade', 'colonnade') and len(wcoords(w_)) > 1]   # percorsi coperti: niente lampioni o cartelli davanti alla bocca (gt60)
_ncarve = _nwhole = 0; _newb = []; _why = collections.Counter()
for b in BLD:
    if b.get('lift') is not None: continue
    P = b['P']
    # chiese, torri, fortezze e baracche: niente portici, ma un passaggio segnato (o un vicolo) si apre anche lì
    noarc = 'Chiesa' in b['tipo'] or 'culto' in b['uso'] or 'Campanile' in b['tipo'] or b['tipo'] in ('church', 'greenhouse', 'shed', 'garage', 'garages', 'hut', 'kiosk', 'service') \
        or any(po.contains(P.centroid) for po in _pri) or (_towt is not None and any(TOWER_P[int(k)][0].intersects(P) for k in _towt.query(P)))
    rp_ = []; ra_ = []
    for k in _prt.query(P):
        g, ty, tg_ = POR_REG[int(k)]
        if noarc and not (ty == 'p' and tg_): continue
        q = g.intersection(P)
        if ty == 'a' and q.area >= 4: ra_.append(q)
        elif ty == 'p' and q.area > 0.05: rp_.append(q)
    if not ra_ and not rp_: continue
    Ra_ = _opening(unary_union(ra_), 0.45) if ra_ else Polygon()
    if Ra_.area < 6:
        if ra_ and not rp_: _why['piccolo'] += 1
        Ra_ = Polygon()
    Rp_ = unary_union(rp_) if rp_ else Polygon()
    if Ra_.is_empty and Rp_.is_empty: continue
    pcs_ = []
    core_a = _opening(P.difference(Ra_), 1.3) if not Ra_.is_empty else P   # muri sottili rimasti tra portico e strada: li prende il portico
    if not Ra_.is_empty:
        for g in _polys(_opening(P.difference(core_a), 0.6).difference(Rp_.buffer(0.01) if not Rp_.is_empty and Rp_.intersection(Ra_).area < 0.3 * Rp_.area else Polygon())):   # le schegge lungo il perimetro tornano al palazzo
            if g.area < 6 or g.intersection(Ra_).area < 0.5 * g.area: continue
            g = g.simplify(0.05)
            if g.geom_type != 'Polygon' or not g.is_valid: continue
            g = Polygon(g.exterior)
            if g.exterior.intersection(P.boundary.buffer(0.05)).length < 1.2: _why['chiuso dentro'] += 1; continue   # non arriva a nessuna facciata: non ci si entrerebbe
            d_ = 2 * _inrad(g)
            if d_ < 1.7: _why['stretto'] += 1; continue
            pcs_.append((g, d_, 'a'))
    if not Rp_.is_empty:   # passaggi: qualunque misura, anche mezzo metro di muro davanti alla bocca o tra due palazzi
        done_ = unary_union([g for g, _, _ in pcs_]) if pcs_ else Polygon()
        rest_ = P.difference(done_); core_p = _opening(rest_.difference(Rp_), 0.4)
        for g in _polys(rest_.difference(core_p).intersection(Rp_.buffer(0.9, join_style='mitre')).buffer(-0.02, join_style='mitre').buffer(0.02, join_style='mitre')):
            if g.intersection(Rp_).area < 0.4 * g.area or g.area < 0.3: continue
            g = g.simplify(0.03)
            if g.geom_type != 'Polygon' or not g.is_valid: continue
            for q in _semplici(g):   # davanti alla bocca una casetta bassa sporge di mezzo metro: non è un arco, è il disegno impreciso (gt60)
                d_ = 2 * _inrad(q); pcs_.append((q, d_, 'p' if d_ > 1.0 or b['src'] != 'ctr' or b['gronda'] - float(sample(H, *q.centroid.coords[0])[0]) > 4.8 else 'x'))
    if not pcs_: continue
    # corpo pieno = impronta meno i portici; l'apertura toglie le schegge sottili che la sottrazione lascia lungo i bordi
    # dei portici (chiuderebbero le testate con un muro di pochi centimetri)
    core = _opening(P.difference(unary_union([g for g, _, _ in pcs_])), 0.25)
    cps_ = sorted([q for g in (h.simplify(0.03) for h in _polys(core)) if g.geom_type == 'Polygon' and g.is_valid and g.area >= 4 for q in _semplici(g)], key=lambda g: -g.area)
    if not cps_ or sum(g.area for g in cps_) < 0.12 * P.area:   # il palazzo è tutto portico (loggia, voltone): resta intero, sospeso
        b['P'] = Polygon(P.exterior); b['por'] = dict(par=None, typ='a' if not Ra_.is_empty else 'p', depth=2 * _inrad(P)); _nwhole += 1; continue
    # i pezzetti di pieno troppo piccoli per restare da soli passano al corpo sospeso accanto (prima sparivano: un buco fino al tetto)
    for lost in _polys(P.difference(unary_union([g for g, _, _ in pcs_] + cps_)).buffer(-0.05, join_style='mitre').buffer(0.05, join_style='mitre')):
        if lost.area < 0.4: continue
        k_ = max(range(len(pcs_)), key=lambda i_: pcs_[i_][0].buffer(0.06).intersection(lost).area)
        u_ = pcs_[k_][0].buffer(0.06, join_style='mitre').union(lost).buffer(-0.06, join_style='mitre') if pcs_[k_][0].distance(lost) < 0.1 else None
        if u_ is not None and u_.geom_type == 'Polygon' and not u_.interiors: pcs_[k_] = (u_.simplify(0.03), pcs_[k_][1], pcs_[k_][2])
    if b.get('P0') is None: b['P0'] = P
    b['P'] = Polygon(cps_[0].exterior)   # impronta intera: il tetto resta uno solo
    for n_, g in enumerate(cps_[1:]):
        nb_ = dict(b); nb_['id'] = f"{b['id']}_q{n_}"; nb_['P'] = Polygon(g.exterior); nb_['sub'] = b.get('sub') or b; nb_['psub'] = 1; nb_.pop('P0', None); _newb.append(nb_)
    for n_, (g, d_, ty) in enumerate(pcs_):
        if ty == 'x': continue
        nb_ = dict(b); nb_['id'] = f"{b['id']}_k{n_}"; nb_['P'] = g; nb_.pop('P0', None); nb_['por'] = dict(par=b, typ=ty, depth=d_); _newb.append(nb_)
    _ncarve += 1
BLD += _newb
_newb = []; _ncort = 0
for b in BLD:   # palazzi col cortile: pezzi senza buchi, un tetto solo sull'impronta intera
    if not b['P'].interiors: continue
    ps_ = _semplici(b['P'])
    if b.get('lift') is not None or b.get('por') or b.get('sub') is not None: b['P'] = Polygon(b['P'].exterior); continue
    if b.get('P0') is None: b['P0'] = b['P']
    b['P'] = ps_[0]; _ncort += 1
    for n_, g in enumerate(ps_[1:]):
        nb_ = dict(b); nb_['id'] = f"{b['id']}_h{n_}"; nb_['P'] = g; nb_['sub'] = b; nb_['psub'] = 1; nb_.pop('P0', None); _newb.append(nb_)
BLD += _newb
log('palazzi col cortile aperto', _ncort)
# L'indice spaziale si rifà adesso che l'elenco dei palazzi è definitivo: tagli, pezzi nuovi e palazzi tolti cambiano forme e
# posizioni in BLD, e con l'indice di prima ogni ricerca trovava il palazzo sbagliato (in gt56 sparirono così quasi 300 negozi).
# Da qui in poi BLD non si tocca più: _stesso() ferma tutto se succede.
bld_tree = STRtree([b['P'] for b in BLD]); _BLD_ID = [id(b) for b in BLD]
def _stesso(dove):
    if len(BLD) != len(_BLD_ID) or any(id(b) != k for b, k in zip(BLD, _BLD_ID)): raise SystemExit(f'{dove}: elenco dei palazzi cambiato dopo l\'indice spaziale')
def _corpo(b): return (b['por']['par'] if b.get('por') else None) or b.get('sub') or b   # corpo principale del palazzo a cui appartiene il pezzo
def _sospeso(b): return b.get('por') is not None or b.get('lift') is not None              # sopra un portico o un passaggio: niente piano terra
# lati di ogni portico: 1 aperto (pilastri e archi), 2 muro di fondo dello stesso palazzo (niente: lo disegna il corpo pieno),
# 0 cieco (c'è un altro palazzo a meno di un metro), 3 continua nel portico del palazzo accanto
POR_B = [b for b in BLD if b.get('por')]
_solb = [b for b in BLD if b.get('lift') is None and not b.get('por')]; _solt = STRtree([b['P'] for b in _solb])
_piet = STRtree([b['P'] for b in POR_B]) if POR_B else None
def _root(b):
    while True:
        p_ = (b['por']['par'] if b.get('por') else None) or b.get('sub')
        if p_ is None: return b
        b = p_
# varchi: dove una via a piedi taglia un lato del portico, il lato è aperto e nessun pilastro sta sul percorso
def _lungo(ln, d=0.6):   # la via allungata di poco ai capi: il nodo che cade proprio sulla facciata conta come attraversamento
    c = list(ln.coords); f = lambda a, b: (a[0] + (a[0] - b[0]) * d / (math.hypot(a[0] - b[0], a[1] - b[1]) or 1), a[1] + (a[1] - b[1]) * d / (math.hypot(a[0] - b[0], a[1] - b[1]) or 1))
    return LineString([f(c[0], c[1])] + c + [f(c[-1], c[-2])])
_WL = [_lungo(w['line']) for w in walks if not w['area'] and not w['bridge'] and _aterra(WAYS[w['id']][1], w['line'])]; _WLT = STRtree(_WL); _WLW = [min(1.2, max(0.75, w['w'] / 2)) for w in walks if not w['area'] and not w['bridge'] and _aterra(WAYS[w['id']][1], w['line'])]
def _varchi(b):
    out = []; P = b['P']; ring = list(P.exterior.coords)[:-1]
    for k in _WLT.query(P, predicate='intersects'):
        ln = _WL[int(k)]
        if ln.intersection(P).length < 0.3: continue
        for q_ in range(len(ring)):
            a, c = ring[q_], ring[(q_ + 1) % len(ring)]; L = math.hypot(c[0] - a[0], c[1] - a[1])
            if L < 0.05: continue
            x_ = ln.intersection(LineString([a, c]))
            for p in ([x_] if x_.geom_type == 'Point' else [g for g in getattr(x_, 'geoms', []) if g.geom_type == 'Point']):
                if p.is_empty: continue
                s = math.hypot(p.x - a[0], p.y - a[1]); sl = ln.project(p); ok = False
                for d_ in (-0.7, 0.7):   # fuori dal portico, 70 cm più in là lungo la via, non c'è un muro
                    if not 0 <= sl + d_ <= ln.length: continue
                    o_ = ln.interpolate(sl + d_)
                    if not P.contains(o_) and not any(_solb[int(i)]['P'].contains(o_) for i in _solt.query(o_)): ok = True
                if ok or not 1.3 < sl < ln.length - 1.3: out.append((q_, s, _WLW[int(k)]))
    return out
_ecl = collections.Counter(); _nvar = 0
for b in POR_B:
    P = b['P']; ring = list(P.exterior.coords)[:-1]; cl = []; me = _root(b)
    for k in range(len(ring)):
        (x1, z1), (x2, z2) = ring[k], ring[(k + 1) % len(ring)]; L = math.hypot(x2 - x1, z2 - z1)
        if L < 0.05: cl.append(2); continue
        nxv, nzv = (z2 - z1) / L, -(x2 - x1) / L
        if P.contains(Point((x1 + x2) / 2 + nxv * 0.2, (z1 + z2) / 2 + nzv * 0.2)): nxv, nzv = -nxv, -nzv
        vt = collections.Counter()
        for t in (0.2, 0.5, 0.8):
            px, pz = x1 + (x2 - x1) * t, z1 + (z2 - z1) * t; res = 1
            for d_ in (0.3, 1.1, 2.2):   # 5: a due metri c'è il muro di un altro palazzo, è lo stesso passaggio: niente fila di pilastri in mezzo (gt60)
                q = Point(px + nxv * d_, pz + nzv * d_); hit = [_solb[int(i)] for i in _solt.query(q) if _solb[int(i)]['P'].contains(q)]
                if hit and d_ < 2:
                    res = 2 if d_ < 0.5 and any(_root(h) is me for h in hit) else 0 if not any(_root(h) is me for h in hit) or d_ < 0.5 else res
                    break
                if d_ == 2.2 and res == 1 and any(_root(h) is not me for h in hit) and not len(_WLT.query(LineString([(px + nxv * 0.2, pz + nzv * 0.2), (q.x, q.y)]), predicate='intersects')): res = 5   # (non un vicolo vero)
                if d_ < 0.5 and any(POR_B[int(i)] is not b and POR_B[int(i)]['P'].contains(q) for i in _piet.query(q)): res = 3; break
            vt[res] += 1
        c_ = vt.most_common(1)[0][0]; cl.append(c_); _ecl[c_] += L
    b['por']['va'] = va_ = []
    for q_, s, w_ in _varchi(b):
        if cl[q_] == 0: cl[q_] = 1; _nvar += 1
        if cl[q_] in (1, 3): va_.append((q_, s, w_))
    b['por']['ecl'] = cl
log('portici veri: palazzi aperti', _ncarve, 'logge intere', _nwhole, 'corpi sospesi', len(POR_B), '| lati (m) aperti', round(_ecl[1]), 'di fondo', round(_ecl[2]), 'ciechi', round(_ecl[0]), 'di giunzione', round(_ecl[3]), '| scartati', dict(_why), '| lati ciechi riaperti sul percorso', _nvar)
log('stile edifici')
fonti_extra.prepara_edifici(BLD, WAYS, RELPOLY, poly_of_way, Hat, num, log)
PAL = dict(
    storico=['#e0b25e', '#e2a98a', '#d8957a', '#c97a5a', '#e6cf9a', '#efd9a0', '#d68f72', '#e7a98f', '#dca07f', '#c98272', '#e9c27a', '#f0c9a0', '#d9a066', '#c46a4f'],
    condo=['#ecdcc0', '#e8d8b8', '#e9dcc4', '#efe4cf', '#e0c8a8', '#dfc9a8', '#ead8b8', '#d7c3a5', '#e6e0d4', '#d9d4c8', '#efe0b8', '#e8cfa6', '#cfc6b6', '#f0ead8'],
    villa=['#efd9a0', '#e2a98a', '#ecdcc0', '#e6cf9a', '#f0c9a0', '#e8d8b8', '#d8957a', '#efe4cf', '#e9c27a'],
)
SHUT = dict(green=0x3f6b46, brown=0x6e4b35, grey=0x7d8387, white=0xe8e6df, blue=0x3c5f7d, red=0x8c3a2e, teal=0x3f7f78)
GFC = dict(stone=0xb8ad9a, slate=0x6b6e70, brick=0xa65a42, teal=0x4f8f8a, grey=0x9a9a96, white=0xe7e3da, green=0x5b7d5a, red=0x9c4a3a)
SIGN = [0x2b5c9e, 0xb3332e, 0x2f7d4f, 0xd9a520, 0x444444, 0x7a2f8a, 0xe06a1b, 0x1f8a9e]
# famiglie piani alti: 0 persiane, 1 persiane+balconi, 2 tapparelle, 3 tapparelle+balconi lunghi, 4 chiesa (lesene, finestre alte), 5 industriale, 6 serra
# famiglie piano terra: 0 abitazione (portone, finestre con inferriate), 1 negozi, 2 garage, 3 portici, 4 bar con tenda, 5 cieco/zoccolo, 6 industriale
_nalz = 0
for b in BLD:
    P = b['P']; c = P.centroid
    A0_ = b['P0'].area if b.get('P0') is not None else b.get('A0') or P.area   # palazzo con portico: conta l'impronta intera
    # terreno lungo tutto il perimetro (ogni 1.5 m, poco fuori dal muro), non solo ai vertici: coi soli vertici la facciata di un
    # palazzo lungo restava sospesa sopra una conca o una strada più bassa e ci si passava sotto
    xs, zs = np.concatenate([np.array(q_.segmentize(1.5).coords) for q_ in (P.exterior, *(o_.exterior for o_ in _polys(P.buffer(0.5, join_style='mitre'))))]).T
    g = Hat(xs, zs); base = float(g.min()); top_g = float(g.max())
    if b['src'] == 'ctr':
        h = b['gronda'] - base
        if h < 2.4: h = max(3.0, b['gronda'] - float(g.mean()) + 3.0) if b['gronda'] > base else 3.0
        h = min(h, 70.0)
    else:
        h = b['h'] + (top_g - base) * 0.6
    # case sul pendio: a monte il terreno (DTM a 5 m) può superare la gronda, e chi arriva da lì cammina dentro il tetto.
    # La gronda sta almeno 60 cm sopra il terreno di monte (alzata al massimo di 4 m), così il muro si vede e ferma.
    if b.get('sub') is None and not (b.get('por') and b['por']['par'] is not None):
        _al = min(float(np.percentile(g, 97)) + 0.6 - (base + h), 4.0)
        if _al > 0: h += _al; _nalz += 1
    b['base'] = round(base, 2); b['eave'] = round(base + h, 2); b['h'] = h
    if b.get('lift') is not None:   # corpo sospeso sopra un passaggio carrabile: alto come il suo palazzo (prima sporgeva di 3 m)
        b['base'] = round(max(base, b['lift']), 2); b['eave'] = round(max(base + h, b['base'] + 0.8), 2); b['h'] = b['eave'] - b['base']
    nb = len({id(_corpo(BLD[k_])) for k_ in bld_tree.query(P.buffer(0.8))} | {id(_corpo(b))})
    b['attached'] = nb > 1
    par_ = (b['por']['par'] if b.get('por') else None) or b.get('sub')
    if b.get('lift') is not None and b.get('sub') is not None: b['eave'] = round(max(b['sub']['eave'], b['base'] + 0.8), 2); b['h'] = b['eave'] - b['base']
    if par_ is not None and 'kind' in par_:   # corpo dello stesso palazzo (sopra un portico o un passaggio): stesso stile
        for k_ in ('kind', 'col', 'gfc', 'sh', 'uf', 'fh', 'rkind', 'rcol'): b[k_] = par_[k_]
        if b.get('lift') is None: b['eave'] = par_['eave']; b['h'] = b['eave'] - b['base']
        b['edges'] = None; b['hinted'] = False; b['shop_roads'] = set(); continue
    key = b['id']
    uso, tipo = b['uso'], b['tipo']
    if 'Chiesa' in tipo or 'culto' in uso or tipo == 'church' or b.get('culto') and not b.get('civile'): kind = 'chiesa'
    elif 'Campanile' in tipo: kind = 'campanile'
    elif not b.get('civile') and ('Industriale' in uso or tipo in ('industrial', 'warehouse') or (A0_ > 1500 and h < 12)): kind = 'industria'   # l'uso dichiarato in OSM vince sulla forma
    elif tipo in ('greenhouse',): kind = 'serra'
    elif A0_ < 30 and h < 4.5 or tipo in ('shed', 'garage', 'garages', 'hut', 'kiosk', 'service'): kind = 'baracca'
    elif A0_ < 190 and h < 10.5 and not b['attached']: kind = 'villa'
    elif b['attached'] and A0_ < 650 and hr(key, 'arch') < 0.75: kind = 'storico'
    else: kind = 'condo'
    b['kind'] = kind
    pal = PAL.get(kind, PAL['condo'])
    b['col'] = jitter(pick(pal, key, 'c'), key)
    b['gfc'] = None
    shn = wpick([('green', 6), ('brown', 3), ('grey', 0.5)], key, 'sh') if kind in ('storico', 'villa') else wpick([('green', 3), ('brown', 2), ('grey', 1), ('white', 0.6)], key, 'sh')
    b['sh'] = SHUT[shn]
    if kind == 'storico': uf = 0 if hr(key, 'uf') < 0.7 else 1
    elif kind == 'villa': uf = 0 if hr(key, 'uf') < 0.65 else 1
    elif kind == 'condo': uf = wpick([(2, 3), (3, 4), (1, 2), (0, 1)], key, 'uf')
    elif kind == 'chiesa' or kind == 'campanile': uf = 4
    elif kind == 'industria': uf = 5
    elif kind == 'serra': uf = 6
    else: uf = 5
    # grattacieli recenti (più nuovi del rilievo CTR, oltre 55 m): facciata continua di vetro con le solette a vista
    if b['src'] == 'osm' and h > 55: kind = b['kind'] = 'vetro'; uf = 8; b['col'] = '#e9e7e1'
    b['uf'] = uf
    nfl = max(1, int(round((h - 0.6) / 3.05)))
    if kind in ('chiesa', 'campanile', 'industria', 'serra', 'baracca'): nfl = max(1, int(round(h / 4.5)))
    b['fh'] = round(h / nfl, 3) if kind not in ('chiesa', 'campanile') else round(h, 3)
    # tetto
    if kind in ('industria', 'serra', 'vetro') or A0_ > 1100: rkind = 'flat'
    elif kind == 'condo': rkind = 'flat' if hr(key, 'rk') < 0.35 else 'hip'
    elif kind == 'baracca': rkind = 'flat' if hr(key, 'rk') < 0.5 else 'hip'
    else: rkind = 'hip'
    b['rkind'] = rkind
    if rkind == 'flat':
        b['rcol'] = jitter(pick(['#b9b4aa', '#a8a49c', '#c4beb2', '#9d9890'], key, 'rc'), key, 'r')
        if kind == 'serra': b['rcol'] = 0xdfe6e4
    else:
        b['rcol'] = jitter('#5d6064', key, 'r', amt=0.08) if hr(key, 'roof') < (0.6 if kind == 'storico' else 0.4) else jitter(pick(['#b5654a', '#a85a40', '#c0714f', '#9e5a46'], key, 'rc'), key, 'r')
    if kind in ('chiesa', 'campanile'): b['rcol'] = jitter('#a85a40', key, 'r')
    b['edges'] = None; b['hinted'] = False
    b['shop_roads'] = set()

log('gronde alzate sopra il terreno a monte', _nalz)
# monumenti segnalati in gioco: Torretta (Torre Leon Pancaldo) più alta e merlata; Fortezza del Priamar in mattoni bruni, merlata
LANDMARK_B = []
for b in BLD:
    P = b['P']; key = b['id']
    tw_ = next((TOWER_P[int(k)] for k in _towt.query(P) if P.intersection(TOWER_P[int(k)][0]).area > 0.4 * min(P.area, TOWER_P[int(k)][0].area)), None) if _towt is not None else None
    if tw_ is not None:
        # torre: fusto bruno senza finestre fino al camminamento; coronamento sporgente e merli li aggiunge il gioco.
        # La Torretta di Savona (23 m in tutto) ha in più il torrino in cima e le due edicole mariane.
        h = max(b['h'], 12.0); b['tower'] = 1
        if b['src'] == 'osm' and not num((b.get('osmtags') or {}).get('height')): h = max(h, 20.0)   # torre senza altezza in OSM: non un moncone
        if tw_[1] == 91675869: h = 19.3; b['tower'] = 2
        b['eave'] = round(b['base'] + h, 2); b['h'] = h
        b['kind'] = 'torre'; b['col'] = jitter(pick(['#8f7258', '#967a60', '#866b53'], key, 'tw') if b['tower'] == 1 else '#927458', key, amt=0.02); b['gfc'] = None
        b['uf'] = 7; b['rkind'] = 'flat'; b['rcol'] = 0x8a7d6c; b['fh'] = round(h / max(1, round(h / 4.5)), 3)
        LANDMARK_B.append(b)
    elif _pri and any(po.contains(P.centroid) or P.intersection(po).area > 0.5 * P.area for po in _pri):
        b['kind'] = 'fortezza'; b['col'] = jitter('#9a6646', key, amt=0.04); b['uf'] = 7; b['rkind'] = 'flat'; b['rcol'] = 0x8c7258
        LANDMARK_B.append(b)
_tea = poly_of_way(203048551) if 203048551 in WAYS else None   # Teatro Chiabrera (Piazza Diaz): facciata ocra con lesene
if _tea is not None:
    for bi in bld_tree.query(_tea):
        b = BLD[bi]
        if _corpo(b) is b and b['P'].intersection(_tea).area > 0.4 * min(b['P'].area, _tea.area):
            b['kind'] = 'teatro'; b['col'] = jitter('#e3c58c', b['id'], amt=0.02); b['uf'] = 4; b['rkind'] = 'flat'; b['rcol'] = 0xa9a294; b['fh'] = round(b['h'], 3); LANDMARK_B.append(b)
log('monumenti ridisegnati', collections.Counter(b['kind'] for b in LANDMARK_B))
fonti_extra.luoghi(BLD, LANDMARK_B, hexi, log); FT_CIME = fonti_extra.cime(BLD, log)

# collega i palazzi alle strade: per ogni lato del perimetro, la strada su cui affaccia
log('affacci')
walk_tree = STRtree([w['line'] for w in walks])
for bi, b in enumerate(BLD):
    P = b['P']
    ring = list(P.exterior.coords)[:-1]
    if P.exterior.is_ccw is False: pass
    edges = []
    for k in range(len(ring)):
        (x1, z1), (x2, z2) = ring[k], ring[(k + 1) % len(ring)]
        L = math.hypot(x2 - x1, z2 - z1)
        mx, mz = (x1 + x2) / 2, (z1 + z2) / 2
        nxv, nzv = (z2 - z1) / (L or 1), -(x2 - x1) / (L or 1)
        if P.contains(Point(mx + nxv * 0.3, mz + nzv * 0.3)): nxv, nzv = -nxv, -nzv
        e = dict(L=L, n=(nxv, nzv), m=(mx, mz), road=None, side=None, s=None, d=None, gf=0, sign=0)
        if L >= 2.0:
            pt = Point(mx + nxv * 0.5, mz + nzv * 0.5)
            best = None
            for kk in road_tree.query(pt.buffer(16)):
                rr = roads[kk]
                if rr['hw'] in ('track',) or rr['bridge']: continue
                s = rr['line'].project(pt); q = rr['line'].interpolate(s)
                dx, dz = q.x - mx, q.y - mz; d = math.hypot(dx, dz)
                if d > 16 or d < 0.5: continue
                if (dx * nxv + dz * nzv) / d < 0.55: continue
                score = d - rr['rank'] * 0.3
                if best is None or score < best[0]:
                    # lato della strada (rispetto al verso della way) su cui si trova il palazzo
                    a = rr['line'].interpolate(max(0, s - 1)); bb = rr['line'].interpolate(min(rr['line'].length, s + 1))
                    tx, tz = bb.x - a.x, bb.y - a.y
                    cr = tx * (mz - q.y) - tz * (mx - q.x)
                    best = (score, rr, 'right' if cr > 0 else 'left', s, d)
            if best is None:
                for kk in walk_tree.query(pt.buffer(10)):
                    ww = walks[kk]
                    if ww['hw'] not in ('pedestrian', 'footway') or ww['area']: continue
                    d = ww['line'].distance(pt)
                    if d < 8: best = (d, None, None, None, d); e['ped'] = True; break
            if best is not None:
                e['road'], e['side'], e['s'], e['d'] = best[1], best[2], best[3], best[4]
        edges.append(e)
    b['edges'] = edges
    b['streets'] = collections.Counter(e['road']['name'] for e in edges if e['road'] is not None and e['road']['name'])
    b['street'] = b['streets'].most_common(1)[0][0] if b['streets'] else ''

# piano terra di default
for b in BLD:
    key = b['id']; kind = b['kind']
    for k, e in enumerate(b['edges']):
        front = e['road'] is not None or e.get('ped')
        if kind in ('industria',): e['gf'] = 6
        elif kind in ('chiesa', 'campanile', 'serra', 'baracca'): e['gf'] = 5
        elif not front: e['gf'] = 0
        else:
            rr = e['road']
            main = rr is not None and rr['rank'] >= 6
            if kind == 'storico': e['gf'] = wpick([(1, 0.55 if main else 0.25), (0, 0.6), (2, 0.15)], key, k, 'gf')
            elif kind == 'condo': e['gf'] = wpick([(1, 0.45 if main else 0.12), (0, 0.5), (2, 0.4)], key, k, 'gf')
            else: e['gf'] = wpick([(0, 0.8), (2, 0.2)], key, k, 'gf')
        if e['gf'] == 1: e['sign'] = pick(SIGN, key, k, 'sg')

# negozi OSM -> lato del palazzo più vicino
SHOPKEYS = ('shop', 'amenity', 'office', 'craft', 'tourism')
AMEN_SHOP = {'restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'ice_cream', 'pharmacy', 'bank', 'post_office', 'pizzeria', 'clinic', 'dentist', 'doctors', 'veterinary', 'bureau_de_change', 'betting'}
# attività con l'insegna ma senza vetrina: il piano terra del palazzo resta com'è
AMEN_SIGN = {'cinema', 'theatre', 'library', 'driving_school'}
TOUR_SIGN = {'hotel', 'guest_house', 'hostel', 'museum'}
nshop = 0
SHOP_SRC = [(NP[k_], tg) for k_, (lo_, la_, tg) in N.items() if tg]
for w_, (nds_, tg) in WAYS.items():   # negozi mappati come area o come edificio
    if not tg or not any(k in tg for k in SHOPKEYS): continue
    c_ = wcoords(w_)
    if len(c_) >= 3: SHOP_SRC.append((tuple(np.mean(np.array(c_), 0)), tg))
def seg_t(x, z, ax, az, bx, bz):
    dx, dz = bx - ax, bz - az; L2 = dx * dx + dz * dz or 1
    t = max(0.0, min(1.0, ((x - ax) * dx + (z - az) * dz) / L2))
    return t, math.hypot(x - ax - dx * t, z - az - dz * t)
AGG_R, AUTO_R = 16.0, 45.0
AUTO_K = {'car_repair', 'tyres', 'car', 'motorcycle', 'motorcycle_repair'}
_corpi_shp = [b['P'] for b in BLD]
def _vicini(pt, R):
    return [(float(_corpi_shp[k].distance(pt)), int(k)) for k in bld_tree.query(pt.buffer(R)) if not _sospeso(BLD[k])]
def _sepolto(b, x, z, e):
    q = Point(x + e['n'][0] * 0.5, z + e['n'][1] * 0.5)
    return any(BLD[k] is not b and not _sospeso(BLD[k]) and _corpi_shp[k].contains(q) for k in bld_tree.query(q))
_stesso('negozi'); PERSI = []
for (x, z), tg in SHOP_SRC:
    sk = tg.get('shop') or tg.get('office') or tg.get('craft') or (tg.get('amenity') if tg.get('amenity') in AMEN_SHOP else None)
    only_sign = False
    if not sk:
        sk = tg.get('amenity') if tg.get('amenity') in AMEN_SIGN else tg.get('tourism') if tg.get('tourism') in TOUR_SIGN else None
        only_sign = True
        if sk and not tg.get('name'): continue
    if not sk or sk in ('vacant', 'no'): continue
    sk = sk.split(';')[0]
    if sk == 'restaurant' and 'pizza' in (tg.get('cuisine') or ''): sk = 'pizzeria'
    pt = Point(x, z); best = None
    # di solito il lato più vicino entro 16 m; il negozio in mezzo a un edificio grande (centro commerciale) va sul lato più vicino
    # di quell'edificio; officine e concessionari segnati in mezzo a un piazzale anche entro 45 m
    for R_, dentro_ in ((AGG_R, False), (90.0, True), (AUTO_R, False)):
        if best is not None or R_ == AUTO_R and sk not in AUTO_K: break
        for bi in bld_tree.query(pt if dentro_ else pt.buffer(R_)):
            b = BLD[bi]; ring = list(b['P'].exterior.coords)[:-1]
            if _sospeso(b) or dentro_ and not b['P'].contains(pt): continue   # sopra un portico: il negozio sta sul muro di fondo
            for k, e in enumerate(b['edges']):
                if e['L'] < 2.5: continue
                (ax, az), (bx, bz) = ring[k], ring[(k + 1) % len(ring)]
                t, d = seg_t(x, z, ax, az, bx, bz)
                front = e['road'] is not None or e.get('ped')
                sc = d + (0 if front else 7) + 2.5 * len(e.get('shops', [])) / max(1, e['L'] / 5)
                if d >= R_ or best is not None and sc >= best[0]: continue
                if _sepolto(b, ax + (bx - ax) * t, az + (bz - az) * t, e): sc += 12   # muro in comune o dentro un altro palazzo: l'insegna non si vedrebbe
                if best is None or sc < best[0]: best = (sc, b, k, t)
    if best:
        _, b, k, t = best; e = b['edges'][k]
        bar = sk in ('restaurant', 'cafe', 'bar', 'pub', 'ice_cream', 'pizzeria', 'fast_food')
        if not only_sign: e['gf'] = 4 if bar else 1
        col = {'pharmacy': 0x2e9e48, 'bank': 0x1f4e8c, 'bakery': 0xb8742c, 'hairdresser': 0x9a3c7a, 'supermarket': 0xd9532c, 'tobacco': 0x2b3a67, 'newsagent': 0x2b3a67}.get(sk, pick(SIGN + [0xb3332e, 0x2f7d4f], tg.get('name', ''), sk))
        if bar: col = pick([0x2f6d4f, 0xb3332e, 0x2b5c9e, 0xd9c7a0, 0x8a5a2b, 0xe0e0d8], tg.get('name', ''), 'awn')
        if not only_sign: e['sign'] = col
        # nome vero se c'è; senza nome resta vuoto e l'insegna porta la parola del mestiere (la sceglie il gioco dal tipo)
        nm = ' '.join((tg.get('name') or tg.get('brand') or '').split())
        sh_ = e.setdefault('shops', [])
        if any(q_[0] == nm[:40] and q_[3].rstrip('!') == sk and abs(t - q_[1]) * e['L'] < 25 for q_ in sh_) and nm: continue   # lo stesso negozio mappato due volte (punto e area)
        # il posto è già di un altro negozio: ci si sposta lungo il lato, a passi di mezzo metro (prima il secondo spariva)
        t = next((v for o in range(0, 41) for v in (t + o * 0.5 / e['L'], t - o * 0.5 / e['L']) if 0 <= v <= 1 and all(abs(v - q_[1]) * e['L'] >= 1.5 for q_ in sh_)), None)
        if t is None: PERSI.append((nm or sk, round(x), round(z))); continue
        sh_.append((nm[:40], t, col, sk + ('!' if only_sign else '')))
        if not only_sign: e['shopname'] = nm or sk
        nshop += 1
    elif _vicini(pt, 8.0): PERSI.append((tg.get('name') or sk, round(x), round(z)))
log('negozi OSM agganciati', nshop, 'con un palazzo accanto ma senza lato', len(PERSI))
for q_ in PERSI: log('  negozio senza lato:', *q_)
if len(PERSI) > 0.02 * max(1, nshop): raise SystemExit('troppi negozi persi: qualcosa non va nell\'aggancio ai palazzi')

# indizi foto -> palazzi
bid_map = {b['id']: b for b in BLD}
def apply_b(b, bb, street=None, only_road=None):
    key = b['id']; b['hinted'] = True
    if bb.get('c'): b['col'] = jitter(bb['c'], key, amt=0.02)
    if bb.get('f'):
        f = int(bb['f'])
        if b['h'] / f > 2.4: b['fh'] = round(b['h'] / f, 3)
    if bb.get('sh') in SHUT: b['sh'] = SHUT[bb['sh']]
    if bb.get('sh') in ('none',): b['uf'] = 2
    if bb.get('bal') is True: b['uf'] = 1 if b['uf'] in (0, 1) else 3
    elif bb.get('bal') is False: b['uf'] = 0 if b['uf'] in (0, 1) else 2
    if bb.get('gf') in GFC: b['gfc'] = GFC[bb['gf']]
    for k, e in enumerate(b['edges']):
        if e['road'] is None: continue
        if only_road is not None and e['road'] is not only_road: continue
        if bb.get('arc'): e['gf'] = 3
        elif bb.get('awn'): e['gf'] = 4; e['sign'] = SHUT.get(bb['awn'], 0x2f6d4f)
        elif bb.get('shop'): e['gf'] = 1; e['sign'] = hexi(bb['stripe']) if bb.get('stripe') else (e['sign'] or pick(SIGN, key, k, 'sg'))
        elif bb.get('garage'): e['gf'] = 2
        elif bb.get('shop') is False or 'shop' not in bb: e['gf'] = 0 if e['gf'] in (1, 4) else e['gf']
        if bb.get('shopname'): e['shopname'] = bb['shopname']
nh = 0
for hb in HINT_BLD:
    if 'bid' in hb:
        if hb['bid'] in bid_map: apply_b(bid_map[hb['bid']], hb['b']); nh += 1
        continue
    r, side, s, dirs = hb['road'], hb['side'], hb['s'], hb['dirs']
    cands = []
    # candidati: palazzi con un lato su questa strada e su questo lato, entro -12..+26 m nel verso della foto
    for bi in bld_tree.query(r['line'].interpolate(s).buffer(40)):
        b = BLD[bi]
        if _corpo(b) is not b: continue   # i pezzi prendono i colori dal corpo principale
        for e in b['edges']:
            if e['road'] is r and e['side'] == side:
                ds = (e['s'] - s) * dirs
                if -14 < ds < 28: cands.append((abs(ds - 5), ds, b)); break
    cands.sort(key=lambda c: c[0])
    bl = hb['b']
    if not cands: continue
    # ordina per distanza dal punto (prima il più vicino davanti), assegna in ordine
    for k, (_, ds, b) in enumerate(cands[:max(len(bl), 2)]):
        apply_b(b, bl[min(k, len(bl) - 1)], only_road=r); nh += 1
log('palazzi con indizi diretti', nh)
# profilo di via: i palazzi non osservati delle vie fotografate prendono colori/persiane dalla stessa via
nprof = 0
for b in BLD:
    if b['hinted'] or not b['street']: continue
    pr = STREET_PROFILE.get(b['street'])
    if not pr or pr['n'] < 2: continue
    key = b['id']
    cols = [c for c in pr['c'] if c]
    if cols: b['col'] = jitter(pick(cols, key, 'pc'), key, amt=0.05)
    shs = [s for s in pr['sh'] if s in SHUT]
    if shs: b['sh'] = SHUT[pick(shs, key, 'psh')]
    if pr['bal'] / pr['n'] > 0.6 and b['uf'] in (0, 2): b['uf'] += 1
    rate = pr['shop'] / pr['n']
    for k, e in enumerate(b['edges']):
        if e['road'] is not None and e['road']['name'] == b['street'] and e['gf'] in (0, 1) and not e.get('shopname'):
            e['gf'] = 1 if hr(key, k, 'prs') < rate else 0
            if e['gf'] == 1 and not e['sign']: e['sign'] = pick(SIGN, key, k, 'sg')
    nprof += 1
log('palazzi col profilo della via', nprof)
# portici: aree DBT "Sottopasso pedonale/portico" -> i lati dei palazzi che corrono lungo il portico hanno gli archi
narc = 0
def _has_por(b): return b.get('P0') is not None or b.get('por') is not None or b.get('sub') is not None   # palazzo col portico vero: niente archi disegnati
for pa in ARC:
    pb = pa.buffer(1.2)
    for bi in bld_tree.query(pb):
        b = BLD[bi]; ring = list(b['P'].exterior.coords)[:-1]
        if _has_por(b): continue
        for k, e in enumerate(b['edges']):
            if e['L'] < 2.0: continue
            (x1, z1), (x2, z2) = ring[k], ring[(k + 1) % len(ring)]
            if sum(pb.contains(Point(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t)) for t in (0.15, 0.5, 0.85)) >= 2:
                e['gf'] = 3; narc += 1
log('portici DBT', len(ARC), 'lati con archi', narc)
# Via Paleocapa (segnalazione): portici su entrambi i lati fino a Piazza Mameli
npal = 0
for b in BLD:
    if _has_por(b): continue
    for e in b['edges'] or []:
        if e['road'] is not None and 'Paleocapa' in (e['road'].get('name') or '') and e['L'] >= 2.0 and e['d'] is not None and e['d'] < 14: e['gf'] = 3; npal += 1
for b in LANDMARK_B:   # teatro: archi al piano terra sul lato della piazza
    if b['kind'] == 'teatro':
        for e in b['edges'] or []:
            if e['L'] >= 4 and (e['road'] is not None or e.get('ped')): e['gf'] = 3
log('portici di Via Paleocapa', npal)
FT_TIMP = fonti_extra.timpani(LANDMARK_B, WAYS, poly_of_way, log)

_SUBS = collections.defaultdict(list)
for b in BLD:
    if b.get('sub') is not None: _SUBS[id(b['sub'])].append(b)
# portici veri: quota del soffitto, stile, e il muro di fondo con le vetrine.
# Il soffitto sta a un piano intero (o due) sopra il piede del palazzo, così le file di finestre del corpo sospeso continuano
# quelle del resto. Due piani dove il portico è profondo e il palazzo alto (i portici ottocenteschi di Via Paleocapa, Piazza
# Mameli, Corso Tardy e Benech: archi a tutto sesto su pilastri grossi e volte a crociera); un piano negli altri: archi
# ribassati nei palazzi vecchi, pilastri e travi in quelli moderni. I passaggi pedonali sono corridoi con un arco per imbocco.
_npor = collections.Counter(); _nback = 0
for b in BLD:
    par_ = (b['por']['par'] if b.get('por') else None) or b.get('sub')
    if par_ is not None:   # dopo indizi e profili di via: i corpi dello stesso palazzo restano uguali
        for k_ in ('col', 'gfc', 'sh', 'uf', 'fh', 'hinted', 'street', 'kind', 'rkind', 'rcol'): b[k_] = par_[k_]
        if b.get('lift') is None: b['eave'] = par_['eave']; b['h'] = b['eave'] - b['base']
for b in POR_B:
    po = b['por']; ref = po['par'] or b; P = b['P']; fh = ref['fh']
    ring = list(P.exterior.coords)[:-1]
    pts_ = [P.exterior.interpolate(v) for v in np.arange(0, P.exterior.length, 1.5)]
    gref = float(np.mean(Hat(np.array([q.x for q in pts_]), np.array([q.y for q in pts_]))))
    htot = ref['eave'] - gref
    k_ = 2 if (po['typ'] == 'a' and po['depth'] >= 4.0 and htot >= 4.4 * fh and 2.8 <= fh <= 3.7) else 1
    Hc = k_ * fh if fh <= 5.6 else 4.4
    if htot - Hc < 2.2: Hc = max(2.3, htot - 0.7)   # palazzo basso: sopra il portico resta solo la soletta del tetto
    # soffitto ad almeno 3 m sul punto più alto del pavimento (il terreno sotto può salire): mai sotto la testa di chi passa
    gi_ = [q for q in (P.representative_point(), *pts_)]
    Hc = max(Hc, float(Hat(np.array([q.x for q in gi_]), np.array([q.y for q in gi_])).max()) - gref + 3.0)
    po['k'] = k_; po['H'] = Hc; po['g'] = gref
    po['sty'] = 3 if po['typ'] == 'p' else 0 if k_ == 2 else 1 if (ref['kind'] in ('storico', 'villa', 'teatro') or hr(ref['id'], 'pst') < 0.3) else 2
    b['base'] = round(gref + Hc, 2); b['eave'] = round(max(ref['eave'], b['base'] + 0.6), 2); b['h'] = b['eave'] - b['base']; b['lift'] = b['base']
    _npor[po['sty']] += 1
    if po['par'] is None: continue
    # muro di fondo: i lati del corpo pieno (e dei suoi pezzi) che corrono lungo questo portico
    shapely.prepare(P)
    for bb in [po['par']] + _SUBS.get(id(po['par']), []):
        if bb.get('lift') is not None or not bb['edges']: continue
        rg = list(bb['P'].exterior.coords)[:-1]
        for q_, e in enumerate(bb['edges']):
            if e['L'] < 0.6: continue
            (x1, z1), (x2, z2) = rg[q_], rg[(q_ + 1) % len(rg)]; nxv, nzv = e['n']
            if sum(P.contains(Point(x1 + (x2 - x1) * t + nxv * 0.3, z1 + (z2 - z1) * t + nzv * 0.3)) for t in (0.2, 0.5, 0.8)) < 2: continue
            e['por'] = b['base']; _nback += 1   # quota assoluta del soffitto
            if po['typ'] == 'a' and e['L'] >= 2.0:
                if e['gf'] not in (1, 4): e['gf'] = 1
                if not e['sign']: e['sign'] = pick(SIGN, bb['id'], q_, 'sg')
            elif not e.get('shops'): e['gf'] = 5
log('portici veri: monumentali', _npor[0], 'ad archi bassi', _npor[1], 'a travi', _npor[2], 'passaggi', _npor[3], '| lati di fondo con vetrine', _nback)

# ------------------------------------------------------------------ tetti (triangoli)
def tri_poly(p):
    """triangoli (lista di 3 punti 2D) di un poligono con buchi"""
    out = []
    try:
        tr = shapely.constrained_delaunay_triangles(p)
        for t in tr.geoms:
            c = list(t.exterior.coords)[:3]; out.append(c)
    except Exception:
        pass
    return out
def roof_mesh(b):
    P0_ = b['P0'] if b.get('P0') is not None else b['P']   # palazzo col portico: il tetto copre anche il corpo sospeso
    P = P0_.simplify(0.25, preserve_topology=True)
    if P.geom_type != 'Polygon' or P.area < 2: P = P0_
    eave = b['eave']; V = []
    if b['rkind'] == 'flat':
        for t in tri_poly(P):
            V += [(x, eave + 0.02, z, x, z) for x, z in t]
        return V, 0
    # padiglione: anello di gronda sporgente + anelli interni rialzati
    O = P.buffer(0.35, join_style='mitre', mitre_limit=2.5)
    if O.geom_type != 'Polygon': O = P
    lo, hi = 0.0, 30.0
    for _ in range(14):
        mid = (lo + hi) / 2
        if P.buffer(-mid, join_style='mitre', mitre_limit=2.5).is_empty: hi = mid
        else: lo = mid
    d = lo * 0.93
    if b['kind'] == 'campanile': d = lo * 0.999
    pitch = 0.42 if b['kind'] != 'campanile' else 1.3
    if d < 0.3:
        for t in tri_poly(P): V += [(x, eave + 0.02, z, x, z) for x, z in t]
        return V, 0
    d = min(d, 9.0)
    I = P.buffer(-d, join_style='mitre', mitre_limit=2.5)
    ridge = eave + (d + 0.35) * pitch
    if I.is_empty:
        for t in tri_poly(P): V += [(x, eave + 0.02, z, x, z) for x, z in t]
        return V, 0
    Ig = list(I.geoms) if I.geom_type == 'MultiPolygon' else [I]
    Ig = [g.simplify(0.05) for g in Ig if g.area > 0.05]
    inner_pts = set()
    for g in Ig:
        for x, z in g.exterior.coords: inner_pts.add((round(x, 3), round(z, 3)))
    band = O
    for g in Ig: band = band.difference(g)
    def hgt(x, z):
        # quota: interpolata con la distanza dal bordo esterno
        dd = O.boundary.distance(Point(x, z))
        return eave - 0.05 + min(dd, d + 0.35) * pitch
    segs = [(oc[k], oc[k + 1]) for oc in (list(i_.coords) for i_ in (O.exterior, *O.interiors)) for k in range(len(oc) - 1)]
    slope_k = math.sqrt(1 + pitch * pitch)
    bandb = band.buffer(0.01)
    for t in tri_poly(band) if band.geom_type == 'Polygon' else [tt for g in band.geoms for tt in tri_poly(g)]:
        cx, cz = sum(p[0] for p in t) / 3, sum(p[1] for p in t) / 3
        if not bandb.contains(Point(cx, cz)): continue
        # falda: il lato di gronda più vicino orienta le file di tegole
        best = None
        for (ax, az), (bx, bz) in segs:
            ex, ez = bx - ax, bz - az; el = math.hypot(ex, ez) or 1
            tt = max(0, min(1, ((cx - ax) * ex + (cz - az) * ez) / (el * el)))
            dd = math.hypot(cx - ax - ex * tt, cz - az - ez * tt)
            if best is None or dd < best[0]: best = (dd, ax, az, ex / el, ez / el)
        _, ax, az, ux, uz = best
        V += [(x, hgt(x, z), z, (x - ax) * ux + (z - az) * uz, abs((x - ax) * -uz + (z - az) * ux) * slope_k) for x, z in t]
    for g in Ig:
        for t in tri_poly(g): V += [(x, ridge, z, x, z) for x, z in t]
    return V, 1

# ------------------------------------------------------------------ alberi, auto, arredo
log('vegetazione e oggetti')
TREE_T = dict(plane=0, linden=0, oak=0, broadleaf=0, pine=1, palm=2, cedar=3, cypress=3, conifer=3, holm_oak=4, shrub=5, olive=6, oleander=7)
TREES = []  # x, z, tipo, scala
for k_, (lo_, la_, tg) in N.items():
    if tg.get('natural') == 'tree':
        x, z = NP[k_]
        g = (tg.get('genus') or '').lower(); sp = (tg.get('species') or '').lower(); lt = tg.get('leaf_type')
        t = 'broadleaf'
        if 'pinus' in g or 'pinus' in sp: t = 'pine'
        elif 'phoenix' in g or 'washingtonia' in g or 'palm' in sp or 'trachycarpus' in g or 'arecaceae' in (tg.get('taxon:family') or '').lower(): t = 'palm'
        elif 'cupressus' in g or 'cedrus' in g: t = 'cedar'
        elif 'quercus ilex' in sp: t = 'holm_oak'
        elif 'olea' in g: t = 'olive'
        elif lt == 'needleleaved': t = 'pine'
        TREES.append((x, z, TREE_T[t], 0.8 + hr(k_, 'ts') * 0.5))
for x, z, kind in HINT_TREES: TREES.append((x, z, TREE_T.get(kind, 0), 0.85 + hr(x, z) * 0.4))
# alberi rilevati dal DB Topografico (punti) e chiome misurate sull'ortofoto (centro e raggio)
from scipy.spatial import cKDTree
TREE_R = {0: 2.6, 1: 3.2, 2: 2.4, 3: 1.1, 4: 2.6, 5: 1.0, 6: 1.6, 7: 1.0}   # raggio della chioma a scala 1 (models.js)
ndbt = 0
kd_ = cKDTree([(t[0], t[1]) for t in TREES]) if TREES else None
for f_ in dbt_load('alberi'):
    g_ = f_['geometry']
    if not g_ or g_['type'] != 'Point': continue
    x, z = geo.L(*g_['coordinates'][:2])
    if kd_ is not None and kd_.query((x, z), distance_upper_bound=3.0)[0] < 3.0: continue
    TREES.append((x, z, wpick([(0, 6), (4, 2), (2, 1)], x, z, 'dbt'), 0.85 + hr(x, z, 'ds') * 0.35)); ndbt += 1
OTREES = []
for f_ in glob.glob(os.path.join(OD, '*_trees.json')):
    OTREES += json.load(open(f_))
nort = nres = 0
if OTREES:
    kd_ = cKDTree([(t[0], t[1]) for t in TREES]); seen = set()
    pave_t_ = STRtree([g for g in PAVE + ASPH if g.is_valid and not g.is_empty])
    def in_any(t_, lst, pt): return any(lst[k].contains(pt) for k in t_.query(pt))
    pave_l_ = list(pave_t_.geometries); bld_l_ = [b['P'] for b in BLD]
    for x, z, r in OTREES:
        pt_ = Point(x, z)
        if in_any(bld_tree, bld_l_, pt_): continue          # chioma sopra un tetto: non è un albero a terra
        if r < 1.3 and in_any(pave_t_, pave_l_, pt_): continue   # macchie scure su marciapiedi e piazze: ombre, non cespugli
        d_, k_ = kd_.query((x, z), distance_upper_bound=max(2.2, r * 0.9))
        if d_ < 1e9:
            if k_ in seen: continue
            seen.add(k_); t_ = TREES[k_]   # albero già noto: la chioma misurata ne dà la grandezza
            if t_[2] not in (2, 3): TREES[k_] = (t_[0], t_[1], t_[2], float(np.clip(r / TREE_R[t_[2]], 0.6, 1.7))); nres += 1
            continue
        lc_ = LC[min(NZ - 1, max(0, int(round((z - Z0) / GS)))), min(NX - 1, max(0, int(round((x - X0) / GS))))]
        if r < 1.3:
            if lc_ != 0: continue           # cespugli fuori città: già nel colore del suolo
            ty = 5
        elif lc_ == 0: ty = wpick([(0, 6), (4, 2), (1, 1 if r > 3 else 0), (2, 1 if r < 2.6 else 0), (6, 0.6)], x, z, 'ot')
        elif lc_ == 1: ty = wpick([(1, 5), (4, 4), (0, 2)], x, z, 'ot')
        elif lc_ == 2: ty = wpick([(4, 3), (6, 1), (1, 1), (0, 1)], x, z, 'ot')
        elif lc_ == 3: ty = 6
        else: ty = wpick([(0, 3), (6, 2), (4, 2), (1, 1)], x, z, 'ot')
        sc_ = 1.0
        if lc_ != 0:   # bosco fitto: meno alberi ma più grandi (stessa copertura, metà dei triangoli per l'iPhone)
            if r < 2.4 or hr(x, z, 'th') > 0.6: continue
            sc_ = 1.2
        TREES.append((x, z, ty, float(np.clip(r * sc_ / TREE_R[ty], 0.55, 1.8)))); nort += 1
log('alberi DBT', ndbt, 'chiome ortofoto nuove', nort, 'misurate su alberi noti', nres)
HINT_XY = {(round(x, 2), round(z, 2)) for x, z, _ in HINT_TREES}
def in_island(x, z, m=0.0):
    return any(math.hypot(x - cx, z - cz) < ri + m for cx, cz, ri, _ in ISLANDS)
TREES = [t for t in TREES if not in_island(t[0], t[1], 0.2)]
ISLAND_PLANTS = []
for cx, cz, ri, nm in ISLANDS:
    if 'Conradi' in nm:   # Via dei Conradi: aiuola fiorita senza alberi, palo dei lampioni al centro (dalle foto)
        for k in range(5):
            a = k * 1.257 + 0.3; d = ri * 0.55
            ISLAND_PLANTS.append((cx + math.cos(a) * d, cz + math.sin(a) * d, 7 if k % 2 else 5, 0.45 + 0.1 * hr(cx, k)))
    else:                  # altre rotonde: aiuola con arbusti e oleandri bassi
        for k in range(max(2, int(ri * 1.3))):
            a = k * 2.4 + hr(cx, k) * 0.6; d = ri * (0.25 + 0.4 * hr(cz, k))
            ISLAND_PLANTS.append((cx + math.cos(a) * d, cz + math.sin(a) * d, 7 if k % 2 else 5, 0.6 + 0.25 * hr(k, cx)))
for w, (nds, tg) in WAYS.items():
    if tg.get('natural') == 'tree_row':
        if len(wcoords(w)) < 2: continue   # filare tutto fuori dal mondo
        ln = LineString(wcoords(w)); n = int(ln.length / 8)
        for i in range(n + 1):
            p = ln.interpolate(i * 8); TREES.append((p.x, p.y, 0 if hr(w, 'tr') < 0.6 else 2, 0.9 + hr(w, i) * 0.3))
# riempimenti: parchi, boschi, uliveti, colline
hard = unary_union([g for g in ASPH + PAVE + DIRT if g.is_valid] + [b['P'].buffer(1.0) for b in BLD])
hard_tree = STRtree(list(hard.geoms) if hasattr(hard, 'geoms') else [hard])
def free(x, z):
    pt = Point(x, z)
    return not any(hard_tree.geometries[k].contains(pt) for k in hard_tree.query(pt))
rng = np.random.default_rng(11)
for tg, p, w in AREAS:
    le, lu, na = tg.get('leisure'), tg.get('landuse'), tg.get('natural')
    if le in ('park', 'garden'): dens, mix = 1 / 160, [(0, 4), (1, 2), (2, 1), (5, 3), (4, 1)]
    elif lu == 'orchard': dens, mix = 1 / 45, [(6, 10)]
    else: continue
    if p.area > 400000: continue
    n = int(p.area * dens); x0_, z0_, x1_, z1_ = p.bounds
    tries = 0
    while n > 0 and tries < n * 6 + 20:
        tries += 1
        x, z = rng.uniform(x0_, x1_), rng.uniform(z0_, z1_)
        if p.contains(Point(x, z)) and free(x, z) and not orto_cov(x, z):
            TREES.append((x, z, wpick(mix, x, z), 0.75 + rng.random() * 0.5)); n -= 1
# colline: griglia 9 m con probabilità per classe di copertura
gstep = 9.0
xs = np.arange(X0, X0 + NTX * TILE, gstep); zs = np.arange(Z0, Z0 + NTZ * TILE, gstep)
GX, GZ = np.meshgrid(xs, zs); GX = GX + rng.uniform(-3.5, 3.5, GX.shape); GZ = GZ + rng.uniform(-3.5, 3.5, GZ.shape)
ii_ = np.clip(((GX - X0) / GS).astype(int), 0, NX - 1); jj_ = np.clip(((GZ - Z0) / GS).astype(int), 0, NZ - 1)
lc = LC[jj_, ii_]; dd_ = dist[jj_, ii_] - half[jj_, ii_]
prob = np.select([lc == 1, lc == 2, lc == 3, lc == 9], [0.85, 0.45, 0.25, 0.18], 0.0)
prob = np.where(dd_ < 3.0, 0, prob)
ti_ = ((GX - X0) // TILE).astype(int); tj_ = ((GZ - Z0) // TILE).astype(int)
cov_ = np.zeros(GX.shape, bool)
for (i_, j_) in ORTO_CLS: cov_ |= (ti_ == i_) & (tj_ == j_)
prob = np.where(cov_, 0, prob)   # dove c'è l'ortofoto gli alberi sono quelli misurati
sel = rng.random(GX.shape) < prob
cnt = 0
for x, z, c in zip(GX[sel], GZ[sel], lc[sel]):
    if c == 1: t = wpick([(1, 5), (4, 4), (0, 2), (3, 1)], x, z)
    elif c == 2: t = wpick([(5, 6), (4, 2), (1, 1)], x, z)
    elif c == 3: t = 6
    else: t = wpick([(0, 3), (5, 3), (6, 2), (1, 1)], x, z)
    TREES.append((float(x), float(z), t, 0.8 + hr(x, z, 's') * 0.6)); cnt += 1
log('alberi', len(TREES), 'di collina', cnt)

# auto parcheggiate e strisce dei parcheggi
CARS = []   # x, z, ang, colore, tipo
DECALS = []  # linee: (colore, larghezza, tratteggio, pausa, [(x,z),...])
for rl in rails:   # binari: massicciata, traversine, rotaie (anche sui ponti)
    if rl['line'].length < 2: continue
    # 1 = sull'impalcato, 0 = a terra (anche sotto un altro ponte). Il binario a raso che scavalca una strada ha un impalcato
    # suo in quel tratto (skip): lì massicciata e rotaie stanno sopra, non sulla strada di sotto
    Lb = rl['line'].length; cp_ = [] if rl['bridge'] else sorted((max(0.0, float(a)), min(Lb, float(b))) for a, b in rl.get('skip', ()) if min(Lb, b) - max(0.0, a) > 0.3)
    pz_, s_ = [], 0.0
    for a, b in cp_:
        if a - s_ > 0.3: pz_.append((s_, a, 0))
        if b - max(a, s_) > 0.3: pz_.append((max(a, s_), b, 1))
        s_ = max(s_, b)
    if Lb - s_ > 0.3: pz_.append((s_, Lb, 1 if rl['bridge'] else 0))
    # a terra il binario si vede solo dove il suolo è alla sua quota: l'ultimo tratto prima di una galleria (OSM la fa cominciare
    # qualche metro dentro il monte) si arrampicava sul versante (gt60)
    pz_ = [q for p_ in pz_ for q in ([p_] if p_[2] else livelli.a_livello(rl, *p_, lambda x, z: sample(H, x, z)))]
    for a, b, dk in pz_:
        ln = substring(rl['line'], a, b)
        DECALS.append((3, 3.0, 0, 0, list(ln.coords), dk))
        DECALS.append((4, 2.5, 0.26, 0.34, list(ln.coords), dk))
        for o in (-0.72, 0.72):
            g_ = ln.offset_curve(o)
            if g_.geom_type == 'LineString' and len(g_.coords) >= 2: DECALS.append((5, 0.09, 0, 0, list(g_.coords), dk))
# strade lastricate (surface=sett/cobblestone, es. Via Paleocapa): cubetti di porfido su tutta la carreggiata, sosta compresa.
# Non sono strisce sopra l'asfalto: nella mappa delle superfici il canale B va a zero dove l'asfalto (o la pavimentazione
# delle vie pedonali) è lastricato, e il terreno lo disegna a cubetti.
_SETT_S = ('sett', 'cobblestone', 'unhewn_cobblestone')
SETT = [r['line'].buffer(float(np.max(r['hw2'])) + 3.2, cap_style='flat') for r in roads if r['tags'].get('surface') in _SETT_S and not r['bridge'] and r['line'].length >= 3]
SETTP = [wk['poly'].buffer(0.6) if wk['area'] and wk['poly'] is not None else wk['line'].buffer(wk['w'] / 2 + 0.8, cap_style='flat') for wk in walks if wk.get('surf') in _SETT_S and not wk['dirt']]
log('strade lastricate', len(SETT), 'vie pedonali lastricate', len(SETTP))
ZEBRAS = []  # x, z, ang, larghezza carreggiata
CARCOL = [0xe8e8e8, 0x2a2c30, 0x9a9da1, 0xc4c8cc, 0x3a6aa0, 0xb02a2a, 0xf4f4ee, 0x6d7d55, 0xd8c49a, 0x4a86c0, 0xe0642a, 0xb4b4b4, 0x7a3a3a, 0xf0f0f0, 0xdedede, 0x8e9296, 0xf2f2f2, 0x4c4f54]
LINEC = dict(white=0, blue=1, yellow=2)
for (r, sname, s0, s1, pk, pc, d0, d1) in PARKBANDS:
    if pk not in ('par', 'perp', 'ang'): continue
    ln = r['line']; sgn = 1 if sname == 'right' else -1
    step = dict(par=5.6, perp=2.5, ang=2.9)[pk]
    n = int((s1 - s0) / step)
    if n < 1: continue
    col = LINEC.get(pc, 0)
    for i in range(n + 1):
        s = s0 + i * step
        p = ln.interpolate(s); a = ln.interpolate(max(0, s - 0.5)); b2 = ln.interpolate(min(ln.length, s + 0.5))
        tx, tz = b2.x - a.x, b2.y - a.y; tn = math.hypot(tx, tz) or 1; tx, tz = tx / tn, tz / tn
        rx, rz = -tz * sgn, tx * sgn   # verso il lato
        # linea trasversale del posto
        if pk == 'par': DECALS.append((col, 0.12, 0, 0, [(p.x + rx * d0, p.y + rz * d0), (p.x + rx * (d0 + 2.0), p.y + rz * (d0 + 2.0))]))
        elif pk == 'perp': DECALS.append((col, 0.12, 0, 0, [(p.x + rx * d0, p.y + rz * d0), (p.x + rx * d1, p.y + rz * d1)]))
        else:
            DECALS.append((col, 0.12, 0, 0, [(p.x + rx * d0, p.y + rz * d0), (p.x + rx * d1 + tx * 2.4, p.y + rz * d1 + tz * 2.4)]))
        if i < n and hr(r['id'], sname, i, 'car') < 0.72:
            sm = s + step / 2; q = ln.interpolate(sm)
            if pk == 'par':
                off = d0 + 1.05; ang = math.atan2(tx, tz) + (0 if hr(r['id'], i, 'dir') < 0.85 or r['oneway'] else math.pi)
                if r['oneway'] or sgn > 0: ang = math.atan2(tx, tz)
                else: ang = math.atan2(-tx, -tz)
            elif pk == 'perp':
                off = d0 + 2.4; ang = math.atan2(rx, rz) + (math.pi if hr(r['id'], i, 'pd') < 0.5 else 0)
            else:
                off = d0 + 2.2; ang = math.atan2(rx + tx * 0.7, rz + tz * 0.7)
            CARS.append((q.x + rx * off, q.y + rz * off, ang, pick(CARCOL, r['id'], sname, i, 'cc'), int(hr(r['id'], i, 'ct') * 4)))
    if pk == 'par':
        a_ = side_band(ln, s0, s1, d0 + 2.0, d0 + 2.12, sgn)
        sub = substring(ln, s0, s1).offset_curve(-sgn * (d0 + 2.06))
        if not sub.is_empty and sub.geom_type == 'LineString': DECALS.append((col, 0.12, 0, 0, list(sub.coords)))
# parcheggi in area
for tg, p, w in AREAS:
    if tg.get('amenity') != 'parking' or tg.get('parking') in ('underground', 'multi-storey') or p.area < 120 or p.area > 30000: continue
    mrr = p.minimum_rotated_rectangle; cc = list(mrr.exterior.coords)
    e1 = (cc[1][0] - cc[0][0], cc[1][1] - cc[0][1]); e2 = (cc[2][0] - cc[1][0], cc[2][1] - cc[1][1])
    ax = e1 if math.hypot(*e1) >= math.hypot(*e2) else e2; an = math.hypot(*ax); ux, uz = ax[0] / an, ax[1] / an; vx, vz = -uz, ux
    cx, cz = mrr.centroid.x, mrr.centroid.y
    Lu = max(math.hypot(*e1), math.hypot(*e2)); Lv = min(math.hypot(*e1), math.hypot(*e2))
    inner = p.buffer(-0.8)
    nrow = max(1, int(Lv // 11))
    for ri in range(nrow * 2):
        vo = -Lv / 2 + (ri // 2) * 11 + (2.7 if ri % 2 == 0 else 8.3)
        ang = math.atan2(vx, vz) + (0 if ri % 2 == 0 else math.pi)
        for k in range(int(Lu // 2.5)):
            uo = -Lu / 2 + 1.25 + k * 2.5
            x, z = cx + ux * uo + vx * vo, cz + uz * uo + vz * vo
            if not inner.contains(Point(x + vx * 2.3, z + vz * 2.3)) or not inner.contains(Point(x - vx * 2.3, z - vz * 2.3)): continue
            DECALS.append((0, 0.1, 0, 0, [(x - ux * 1.25 - vx * 2.4, z - uz * 1.25 - vz * 2.4), (x - ux * 1.25 + vx * 2.4, z - uz * 1.25 + vz * 2.4)]))
            if hr(w, ri, k) < 0.68: CARS.append((x, z, ang, pick(CARCOL, w, ri, k), int(hr(w, ri, k, 't') * 4)))
log('auto', len(CARS))
# segnaletica orizzontale (regole del Codice della strada, uguali dappertutto): mezzeria tratteggiata sulle strade a doppio
# senso, righe continue di margine, corsie e corsia d'emergenza in autostrada, righe anche sui ponti; le righe si
# interrompono dove entrano le altre strade. Dall'ortofoto restano solo le strisce pedonali e le linee d'arresto.
import orto_righe
_nds_any = collections.defaultdict(list)
for _r in roads:
    for _n in (_r['nodes'][0], _r['nodes'][-1]): _nds_any[_n].append(_r)
    for _n in _r['nodes'][1:-1]: _nds_any[_n].append(_r)
nmis = [0, 0, 0, 0]
CROSS_KD = cKDTree([NP[k_] for k_, (lo_, la_, tg) in N.items() if tg.get('highway') == 'crossing' and tg.get('crossing') not in ('unmarked', 'no')] or [(1e9, 1e9)])
MARK_HW = ('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential')
_cut_cache = {}
def _cut_for(r, min_rank):
    """carreggiate delle altre strade (tappi piatti) che interrompono le righe di r"""
    key = (r['id'], min_rank)
    if key in _cut_cache: return _cut_cache[key]
    gs = []
    for k in road_tree.query(r['line'].buffer(r['w'] / 2 + 12)):
        o = roads[k]
        if o is r or o['hw'] in ('track',) or o['bridge'] != r['bridge'] or o['under'] != r['under'] or o['rank'] < min_rank: continue
        if o['hw'] == 'service' and o['tags'].get('service') in ('driveway', 'parking_aisle', None) and min_rank > 3: continue
        gs.append(o['line'].buffer(o['w'] / 2 + 0.4, cap_style='flat'))
    u = unary_union(gs) if gs else None
    _cut_cache[key] = u; return u
def _emit(r, g_, ci, w, dl, gl, dk, cut):
    if g_ is None or g_.is_empty: return
    if cut is not None: g_ = g_.difference(cut)
    if r.get('narrow') is not None and not dk: g_ = g_.difference(r['narrow'])
    for gg in (getattr(g_, 'geoms', None) or [g_]):
        if gg.geom_type != 'LineString' or len(gg.coords) < 2 or gg.length < 1.0: continue
        if r.get('skip') and not dk:   # sulle campate dei cavalcavia ricavati le righe vanno sull'impalcato
            sp_ = unary_union([substring(r['line'], a_, b_).buffer(r['w'] / 2 + 1.0, cap_style='flat') for a_, b_ in r['skip']])
            for part, dk_ in ((gg.difference(sp_), 0), (gg.intersection(sp_), 1)):
                for g2 in (getattr(part, 'geoms', None) or [part]):
                    if g2.geom_type == 'LineString' and len(g2.coords) >= 2 and g2.length > 0.5: DECALS.append((ci, w, dl, gl, list(g2.coords), dk_))
        else: DECALS.append((ci, w, dl, gl, list(gg.coords), dk))
        nmis[1] += 1
def _off(ln, o):
    if abs(o) < 0.02: return ln
    g_ = ln.offset_curve(o, join_style='round')
    if g_.is_empty: return None
    if g_.geom_type == 'MultiLineString': g_ = max(g_.geoms, key=lambda q: q.length)
    return g_ if g_.geom_type == 'LineString' else None
for r in roads:
    if r['dirt']: continue
    ln = r['line']; hw2 = float(np.median(r['hw2']))
    dk = 1 if r['bridge'] else 0   # sui ponti le righe vanno sull'impalcato
    hwt = r['tags'].get('highway', '')
    res = orto_righe.analyze(ln, hw2) if not dk and hw2 >= 1.8 and r['hw'] not in ('track', 'path', 'footway') else None
    if res and res['cov'] >= 0.6:
        nmis[0] += 1
        for s in res['zebra']:
            p = ln.interpolate(s)
            if any(abs(s - s2) < 6 for s2 in r['zebra']) or CROSS_KD.query((p.x, p.y))[0] < 7: continue
            r['zebra'].append(s); nmis[2] += 1
    minor = r['hw'] in ('residential', 'unclassified') and r['w'] < 6.0   # stradine di campagna e vie strette tra i palazzi: niente righe
    if r['hw'] in MARK_HW and not minor and hw2 >= 2.4 and r['tags'].get('junction') != 'roundabout':
        extra = not r['urban'] or r['hw'] in ('motorway', 'trunk')
        dash = (4.5, 7.5) if extra else (3.0, 4.5)
        lw = 0.15 if r['hw'] in ('motorway', 'trunk') else 0.12
        cut_all = _cut_for(r, 4); cut_big = _cut_for(r, r['rank'])
        if r['hw'] == 'motorway' and hwt == 'motorway':   # carreggiata autostradale: margini, corsie da 3.75 m, emergenza a destra
            nl = int(num(r['tags'].get('lanes')) or 2); lane = 3.75
            left = -hw2 + 0.4; right = min(hw2 - 0.3, left + nl * lane)
            if hw2 * 2 - (right - left) < 2.0: lane = (hw2 * 2 - 0.8) / nl; right = left + nl * lane
            for o in (left, right): _emit(r, _off(ln, -o), 0, 0.25, 0, 0, dk, cut_all)   # offset_curve: + = sinistra
            for k in range(1, nl): _emit(r, _off(ln, -(left + k * lane)), 0, 0.15, 4.5, 7.5, dk, cut_all)
            nmis[3] += 1
        else:
            if not r['oneway']: _emit(r, ln, 0, lw, *dash, dk, cut_big)   # mezzeria solo sul doppio senso
            for sgn in (1, -1): _emit(r, _off(ln, sgn * (hw2 - 0.3)), 0, lw, 0, 0, dk, cut_all)   # righe di margine
    if r['marks']['yellow']:
        for sgn in (1, -1): _emit(r, _off(ln, sgn * (hw2 - 0.2)), 2, 0.12, 0, 0, dk, None)
    if dk: continue
    # dare precedenza: dove una strada minore sbocca su una più importante, triangolini... qui la riga tratteggiata larga
    for end in (0, -1):
        nd = r['nodes'][end]
        if node_use[nd] < 2 or r['hw'] not in MARK_HW or r['hw'] == 'motorway' or hw2 < 2.2 or minor: continue
        big = [o for o in _nds_any.get(nd, []) if o is not r and o['rank'] > r['rank'] and not o['bridge']]
        if not big: continue
        if r['oneway'] and end == 0: continue   # si esce solo dalla fine di un senso unico
        ob = max(big, key=lambda o: o['rank']); d_ = float(np.median(ob['hw2'])) + 1.2
        s = d_ if end == 0 else ln.length - d_
        if s < 2 or s > ln.length - 2: continue
        p = ln.interpolate(s); tx, tz = tangent(ln, s); nx_, nz_ = -tz, tx   # n = destra nel verso della via
        e_ = hw2 - 0.3
        a_, b_ = (-e_, e_) if r['oneway'] else ((-e_, 0.0) if end == 0 else (0.0, e_))   # la corsia di chi arriva all'incrocio
        DECALS.append((0, 0.4, 0.5, 0.3, [(p.x + nx_ * a_, p.y + nz_ * a_), (p.x + nx_ * b_, p.y + nz_ * b_)], 0))
    for s in r['zebra']:
        p = ln.interpolate(s); a = ln.interpolate(max(0, s - 1)); b2 = ln.interpolate(min(ln.length, s + 1))
        ZEBRAS.append((p.x, p.y, math.atan2(b2.x - a.x, b2.y - a.y), hw2 * 2))
for k_, (lo_, la_, tg) in N.items():
    if tg.get('highway') == 'crossing' or tg.get('railway') == 'crossing' and False:
        if tg.get('crossing') in ('unmarked', 'no') or tg.get('crossing:markings') == 'no': continue
        x, z = NP[k_]; pt = Point(x, z); best = None
        for kk in road_tree.query(pt.buffer(2)):
            rr = roads[kk]
            if rr['hw'] in ('track', 'service') and rr['tags'].get('service') != 'parking_aisle': continue
            d = rr['line'].distance(pt)
            if d < 1.5 and (best is None or d < best[0]): best = (d, rr)
        if best:
            rr = best[1]; s = rr['line'].project(pt)
            a = rr['line'].interpolate(max(0, s - 1)); b2 = rr['line'].interpolate(min(rr['line'].length, s + 1))
            ZEBRAS.append((x, z, math.atan2(b2.x - a.x, b2.y - a.y), float(np.median(rr['hw2'])) * 2))
    if tg.get('highway') == 'stop': pass
log('strisce', len(DECALS), 'pedonali', len(ZEBRAS), 'ortofoto: strade misurate', nmis[0], 'righe', nmis[1], 'zebre nuove', nmis[2], 'carreggiate autostradali', nmis[3])

# arredo: lampioni lungo le strade urbane, oggetti OSM, oggetti delle foto
PROPS = []  # x, z, ang, tipo
PROP_T = ['lamp', 'bench', 'bin', 'sign_stop', 'sign_yield', 'sign_crossing', 'sign_noentry', 'sign_parking', 'sign_oneway', 'sign_noparking',
          'bollard', 'bus_stop', 'traffic_signals', 'hedge', 'fence', 'railing', 'bike', 'moto', 'umbrella', 'flowerbed', 'wall', 'meter', 'playground', 'arch', 'barrier', 'gate', 'hoarding', 'recycling', 'fountain', 'flagpole', 'lamp_tall']
PI = {k: i for i, k in enumerate(PROP_T)}
for r in roads:
    if not r['urban'] or r['bridge'] or r['hw'] in ('service', 'track', 'motorway'): continue
    ln = r['line']; n = int(ln.length / 30)
    for i in range(n):
        s = 15 + i * 30
        if s > ln.length - 5: break
        sname = 'right' if i % 2 == 0 or r['oneway'] else 'left'; sgn = 1 if sname == 'right' else -1
        k = min(r['n'] - 1, int(s / SAMP)); sd = r['side'][sname]
        pw = dict(par=2.2, perp=5.0, ang=4.6, moto=2.0).get(sd['park'][k], 0) if not r['near_j'][k] else 0
        off = r['hw2'][k] + pw + max(0.4, min(0.6, float(sd['sw'][k]) - 0.3)) if sd['sw'][k] > 0 else r['hw2'][k] + pw + 0.5
        p = ln.interpolate(s); a = ln.interpolate(s - 0.5); b2 = ln.interpolate(s + 0.5)
        tx, tz = b2.x - a.x, b2.y - a.y; tn = math.hypot(tx, tz) or 1; tx, tz = tx / tn, tz / tn
        rx, rz = -tz * sgn, tx * sgn
        PROPS.append((p.x + rx * off, p.y + rz * off, math.atan2(-rx, -rz), PI['lamp']))
for k_, (lo_, la_, tg) in N.items():
    if not tg: continue
    x, z = NP[k_]; k = None
    hwy, am, ba = tg.get('highway'), tg.get('amenity'), tg.get('barrier')
    if hwy == 'stop': k = 'sign_stop'
    elif hwy == 'give_way': k = 'sign_yield'
    elif hwy == 'bus_stop': k = 'bus_stop'
    elif hwy == 'traffic_signals': k = 'traffic_signals'
    elif hwy == 'street_lamp': k = 'lamp'
    elif am == 'bench': k = 'bench'
    elif am in ('waste_basket', 'waste_disposal'): k = 'bin'
    elif am == 'recycling': k = 'recycling'
    elif am == 'fountain': k = 'fountain'
    elif ba == 'bollard': k = 'bollard'
    elif tg.get('man_made') == 'flagpole': k = 'flagpole'
    if k: PROPS.append((x, z, hr(k_) * 6.28, PI[k]))
for x, z, a, kind in HINT_OBJ:
    if kind in PI: PROPS.append((x, z, a, PI[kind]))
ISLAND_PROPS = [(cx, cz, 0.0, PI['lamp_tall']) for cx, cz, ri, nm in ISLANDS if 'Conradi' in nm]
# ombrelloni negli stabilimenti balneari
UMB = []
for tg, p, w in AREAS:
    if tg.get('leisure') != 'beach_resort' or p.area > 60000: continue
    col = pick([0xd8432f, 0x2f6db5, 0x2f8f5b, 0xe8b020, 0xf2f2f2, 0x1f4e8c, 0xe86f9a, 0xf07a1a], w, 'u')
    x0_, z0_, x1_, z1_ = p.bounds
    for x in np.arange(x0_ + 2, x1_, 4.5):
        for z in np.arange(z0_ + 2, z1_, 5.0):
            if p.buffer(-1.5).contains(Point(x, z)) and not SEA[min(NZ - 1, int((z - Z0) / GS)), min(NX - 1, int((x - X0) / GS))]:
                UMB.append((float(x), float(z), col))
log('arredo', len(PROPS), 'ombrelloni', len(UMB))

# acqua: piscine, specchi d'acqua, fiumi
WATER = []  # (poly, quota)
for tg, p, w in AREAS:
    if is_river_area(tg): continue   # fiumi: superficie in pendenza, a parte (RIVER)
    if tg.get('leisure') == 'swimming_pool' or tg.get('natural') == 'water' or tg.get('waterway') == 'riverbank' or tg.get('landuse') in ('reservoir', 'basin'):
        if p.area < 4: continue
        xs, zs = np.array(p.exterior.coords).T if p.geom_type == 'Polygon' else np.array(max(p.geoms, key=lambda q: q.area).exterior.coords).T
        hq = float(Hat(xs, zs).min()) + (0.15 if tg.get('leisure') == 'swimming_pool' else 0.3)
        WATER.append((p, hq, 1 if tg.get('leisure') == 'swimming_pool' else 0))
# moli e pennelli
PIERS = []
for w, (nds, tg) in WAYS.items():
    if tg.get('man_made') in ('pier', 'groyne', 'breakwater'):
        c = wcoords(w)
        if len(c) < 2: continue
        p = poly_of_way(w) if nds[0] == nds[-1] and len(c) >= 4 else LineString(c).buffer(4.0 if tg['man_made'] != 'pier' else 2.5, cap_style='round')
        if p is not None: PIERS.append((p, tg['man_made']))
for p, pr in MANUF:   # vasche e piscine del DBT non già in OSM
    if 'vasca' not in (pr.get('definizione') or '').lower() or p.area < 6: continue
    if any(w_[0].intersects(p) for w_ in WATER): continue
    xs, zs = np.array(p.exterior.coords).T if p.geom_type == 'Polygon' else np.array(max(p.geoms, key=lambda q: q.area).exterior.coords).T
    WATER.append((p, float(Hat(xs, zs).min()) + 0.15, 1))
PIERS += [(p, 'pier') for p in QUAYS]
log('acqua', len(WATER), 'moli', len(PIERS))

# muri di cinta, recinzioni e siepi: DBT (divisori, filari) + OSM (barrier) + siepi viste sull'ortofoto.
# Mai in carreggiata, sui binari o dentro i palazzi. Il tipo e l'altezza dipendono da cosa c'è ai due lati (ortofoto).
WALLS = []   # (tipo 0 muro / 1 recinzione / 2 siepe / 3 muretto con ringhiera, altezza, [(x,z),...], spessore)
hard_road = unary_union([g.buffer(0.25) for g in ASPH + DIRT if g.is_valid and not g.is_empty] + [rl['line'].buffer(2.2) for rl in rails]
                        + [r['line'].buffer(max(1.5, float(np.median(r['hw2'])) + 0.2)) for r in roads if not r['bridge']])
hr_t = STRtree(livelli.a_pezzi(hard_road))   # tutta la rete è un poligono solo: tagliare ogni muro con quello intero costava venti minuti (gt60)
# impalcati, un pezzo per tratto con la sua quota: un muro che sta a filo del piano (testate, viadotti sul rilevato) lo attraverserebbe (gt60)
_IMP = [(LineString([(q0_[0], q0_[2]), (q1_[0], q1_[2])]).buffer(br['w'] / 2 - 0.1, cap_style=2), (q0_[1] + q1_[1]) / 2, br['id']) for br in BRIDGES if br['hw'] != 'rail'
        for q0_, q1_ in zip(br['pts'][:-1], br['pts'][1:]) if math.hypot(q1_[0] - q0_[0], q1_[2] - q0_[2]) > 0.05]
_IMT = STRtree([q[0] for q in _IMP])
def _impalcati(ln, salvo=()):
    out = []
    for k in _IMT.query(ln, predicate='intersects'):
        g_, y_, i_ = _IMP[int(k)]; m_ = ln.intersection(g_).centroid
        if i_ not in salvo and float(sample(H, m_.x, m_.y)[0]) > y_ - 1.6: out.append(g_)
    return out
def clip_wall(ln):
    near_ = [hr_t.geometries[k] for k in hr_t.query(ln)] + _impalcati(ln)
    g_ = ln.difference(unary_union(near_)) if near_ else ln
    parts = [g_] if g_.geom_type == 'LineString' else [q for q in getattr(g_, 'geoms', []) if q.geom_type == 'LineString']
    return [q for q in parts if q.length >= 1.0]
def ocls(x, z):
    """classe ortofoto nel punto: -1 fuori copertura, 0 niente, 1 verde basso, 2 chioma"""
    i_, j_ = int((x - X0) // TILE), int((z - Z0) // TILE); C_ = ORTO_CLS.get((i_, j_))
    if C_ is None: return -1
    return int(C_[min(499, max(0, int((z - Z0 - j_ * TILE) / 0.4))), min(499, max(0, int((x - X0 - i_ * TILE) / 0.4)))])
def green_profile(ln, offs):
    """frazione di verde lungo la linea a varie distanze laterali (None se senza ortofoto)"""
    n = max(2, int(ln.length / 0.8)); res = []
    for o in offs:
        g_ = ln if o == 0 else ln.offset_curve(o)
        if g_.is_empty or g_.geom_type != 'LineString': res.append(None); continue
        v = [ocls(*g_.interpolate(k / (n - 1), normalized=True).coords[0]) for k in range(n)]
        v = [q for q in v if q >= 0]
        res.append(sum(1 for q in v if q > 0) / len(v) if len(v) >= max(2, n // 2) else None)
    return res
def near_road_parallel(ln):
    """True se il muro corre lungo il bordo di una strada (entro 3.5 m dal bordo, parallelo)"""
    m = ln.interpolate(0.5, normalized=True); a = ln.interpolate(0.3, normalized=True); b = ln.interpolate(0.7, normalized=True)
    tx, tz = b.x - a.x, b.y - a.y; tn = math.hypot(tx, tz) or 1
    for k in road_tree.query(m.buffer(14)):
        rr = roads[k]
        if rr['bridge']: continue
        d = rr['line'].distance(m) - float(np.median(rr['hw2']))
        if d > 3.5: continue
        s = rr['line'].project(m); p1 = rr['line'].interpolate(max(0, s - 1)); p2 = rr['line'].interpolate(min(rr['line'].length, s + 1))
        ux, uz = p2.x - p1.x, p2.y - p1.y; un = math.hypot(ux, uz) or 1
        if abs(tx * ux + tz * uz) / (tn * un) > 0.85: return True
    return False
def add_wall(k_, ln_, src):
    for q in clip_wall(ln_):
        if q.length < 1.5: continue
        on, gl, gr = green_profile(q, (0, 1.4, -1.4))
        key = q.coords[0][0]
        if k_ == 2:
            WALLS.append((2, 1.2 + hr(key, 'hh') * 0.6, list(q.coords), 0.8 + hr(key, 'hw') * 0.5)); continue
        if on is not None and on >= 0.6:   # sopra il muro dall'alto si vede verde: muretto con siepe o piante sopra
            WALLS.append((4, 1.5 + hr(key, 'hh') * 0.6, list(q.coords), 0.9)); continue
        if k_ == 1:
            WALLS.append((1, 1.4 + hr(key, 'fh') * 0.5, list(q.coords), 0.05)); continue
        if near_road_parallel(q):   # sul bordo strada: muretto basso con ringhiera, come quasi ovunque in Liguria
            WALLS.append((3, 0.55 + hr(key, 'rh') * 0.35, list(q.coords), 0.3)); continue
        if gl is None or gr is None: h_ = 1.0 + hr(key, 'wh') * 0.6
        elif gl > 0.35 and gr > 0.35: h_ = 0.5 + hr(key, 'wh') * 0.4      # verde ai due lati: bordo di aiuola/terrazza
        elif gl > 0.35 or gr > 0.35: h_ = 1.3 + hr(key, 'wh') * 0.6       # giardino da un lato: muro di cinta
        else: h_ = 0.6 + hr(key, 'wh') * 0.5                               # pavimentato ai due lati: muretto basso
        WALLS.append((0, h_, list(q.coords), 0.3))
_tl = [p.buffer(1.2) for p in TOLTE]; TOLTE_T = STRtree(_tl) if _tl else None; NTM = 0
for nm_, kind_ in (('divisori', None), ('filari', 2)):
    for f_ in dbt_load(nm_):
        g_ = f_['geometry']
        if not g_: continue
        cs_ = [g_['coordinates']] if g_['type'] == 'LineString' else g_['coordinates'] if g_['type'] == 'MultiLineString' else []
        de = (f_['properties'].get('definizione') or '').lower()
        k_ = kind_ if kind_ is not None else (0 if 'muro' in de else 1)
        for c_ in cs_:
            ln_ = LineString([geo.L(q[0], q[1]) for q in c_])
            if TOLTE_T is not None:   # muri e recinzioni dell'edificio che non c'è più: se ne vanno con lui (gt60)
                v_ = [TOLTE_T.geometries[k] for k in TOLTE_T.query(ln_)]
                if v_: ln_ = ln_.difference(unary_union(v_)); NTM += ln_.is_empty
            for q_ in getattr(ln_, 'geoms', [ln_]):
                if q_.length >= 1.5: add_wall(k_, q_, 'dbt')
log('muri del DBT tolti con l\'edificio', NTM)
# OSM barrier, se non già nel DBT
wl_t = STRtree([LineString(w[2]).buffer(1.5) for w in WALLS]) if WALLS else None
nosm = 0
for w_, (nds_, tg) in WAYS.items():
    ba = tg.get('barrier')
    if ba not in ('wall', 'fence', 'hedge', 'retaining_wall', 'guard_rail', 'handrail'): continue
    c_ = wcoords(w_)
    if len(c_) < 2: continue
    ln_ = LineString(c_)
    if wl_t is not None:
        cov = unary_union([wl_t.geometries[k] for k in wl_t.query(ln_)]) if len(wl_t.query(ln_)) else None
        if cov is not None and ln_.intersection(cov).length > 0.6 * ln_.length: continue
    add_wall({'wall': 0, 'retaining_wall': 0, 'fence': 1, 'guard_rail': 1, 'handrail': 1, 'hedge': 2}[ba], ln_, 'osm'); nosm += 1
# siepi viste dall'ortofoto: strisce verdi strette e allungate in città (dove i rilievi non le hanno)
nhed = 0; HEDGE_POLY = []
wl_t = STRtree([LineString(w[2]).buffer(1.5) for w in WALLS]) if WALLS else None
for (i_, j_), C_ in ORTO_CLS.items():
    ox_, oz_ = X0 + i_ * TILE, Z0 + j_ * TILE
    lcb = LC[j_ * CPT:(j_ + 1) * CPT, i_ * CPT:(i_ + 1) * CPT]
    if not (lcb == 0).any(): continue
    g_ = ndimage.binary_opening(C_ > 0, iterations=1)
    edt = ndimage.distance_transform_edt(g_) * 0.4
    lab, nl = ndimage.label(g_)
    for li, sl in enumerate(ndimage.find_objects(lab), 1):
        if sl is None: continue
        m_ = lab[sl] == li; npx = int(m_.sum())
        if npx < 25 or npx > 2500: continue
        if edt[sl][m_].max() > 1.5: continue                       # troppo largo: aiuola o gruppo di alberi
        jj, ii = np.nonzero(m_)
        xs = ox_ + (ii + sl[1].start + 0.5) * 0.4; zs = oz_ + (jj + sl[0].start + 0.5) * 0.4
        cx_, cz_ = float(xs.mean()), float(zs.mean())
        if LC[min(NZ - 1, int((cz_ - Z0) / GS)), min(NX - 1, int((cx_ - X0) / GS))] != 0: continue
        mrr = shapely.MultiPoint(np.c_[xs, zs]).minimum_rotated_rectangle
        if mrr.geom_type != 'Polygon': continue
        cc = list(mrr.exterior.coords)
        e1 = (cc[1][0] - cc[0][0], cc[1][1] - cc[0][1]); e2 = (cc[2][0] - cc[1][0], cc[2][1] - cc[1][1])
        L1, L2 = math.hypot(*e1), math.hypot(*e2)
        if L1 < L2: e1, e2, L1, L2 = e2, e1, L2, L1
        if L1 < 4 or L1 / max(L2, 0.4) < 3.5: continue
        ux, uz = e1[0] / L1, e1[1] / L1
        ln_ = LineString([(cx_ - ux * L1 / 2, cz_ - uz * L1 / 2), (cx_ + ux * L1 / 2, cz_ + uz * L1 / 2)])
        if wl_t is not None:
            qq = wl_t.query(ln_)
            if len(qq) and ln_.intersection(unary_union([wl_t.geometries[k] for k in qq])).length > 0.5 * ln_.length: continue
        if any(bld_tree.geometries[k].intersects(ln_.buffer(0.3)) for k in bld_tree.query(ln_)): continue
        wd = float(np.clip(npx * 0.16 / L1, 0.6, 2.2))
        for q in clip_wall(ln_):
            if q.length < 3: continue
            WALLS.append((2, 1.3 + hr(cx_, 'oh') * 0.5, list(q.coords), wd)); HEDGE_POLY.append(q.buffer(wd / 2 + 0.4)); nhed += 1
# gli "alberelli" che l'ortofoto vedeva dentro una siepe sono la siepe stessa
if HEDGE_POLY:
    hp_t = STRtree(HEDGE_POLY); n0_ = len(TREES)
    TREES = [t for t in TREES if t[3] * TREE_R.get(t[2], 2.6) >= 2.0 or not any(HEDGE_POLY[k].contains(Point(t[0], t[1])) for k in hp_t.query(Point(t[0], t[1])))]
    log('alberelli assorbiti dalle siepi', n0_ - len(TREES))
WALLS = [w for w in WALLS if LineString(w[2]).length >= 1.5]
log('muri/recinzioni/siepi', len(WALLS), 'per tipo', collections.Counter(w[0] for w in WALLS), 'OSM', nosm, 'siepi da ortofoto', nhed)

# ------------------------------------------------------------------ segnalazioni fatte in gioco
# Muri "bloccanti" (5° campo = 1): non si sfondano, come i palazzi. Tipo 6 = sbarra bianco-rossa abbassata.
def free_parts(ln_, skip_ids=(), gap=0.3):
    """pezzi della linea fuori dalle carreggiate (tranne skip_ids) e dai palazzi"""
    cut = [roads[k]['line'].buffer(roads[k]['w'] / 2 + gap) for k in road_tree.query(ln_.buffer(12)) if roads[k]['id'] not in skip_ids and not roads[k]['bridge']] + _impalcati(ln_, skip_ids)
    cut += [bld_tree.geometries[k] for k in bld_tree.query(ln_)]
    g_ = ln_.difference(unary_union(cut)) if cut else ln_
    return [q for q in ([g_] if g_.geom_type == 'LineString' else getattr(g_, 'geoms', [])) if q.geom_type == 'LineString' and q.length >= 0.8]
def gate_at(r, s):
    """sbarra abbassata attraverso la strada r al metro s, con muretto e ringhiera ai due lati"""
    tx, tz = tangent(r['line'], s); q = r['line'].interpolate(s); nx_, nz_ = -tz, tx; hw_ = r['w'] / 2 + 0.25
    WALLS.append((6, 1.0, [(q.x - nx_ * hw_, q.y - nz_ * hw_), (q.x + nx_ * hw_, q.y + nz_ * hw_)], 0.1, 1))
    for sg in (-1, 1):
        ln_ = LineString([(q.x + sg * nx_ * (hw_ + 0.3), q.y + sg * nz_ * (hw_ + 0.3)), (q.x + sg * nx_ * (hw_ + 3.8), q.y + sg * nz_ * (hw_ + 3.8))])
        for pc in free_parts(ln_, (r['id'],)): WALLS.append((3, 0.6, list(pc.coords), 0.3, 1))
# (a) strade private (es. tra Via Nino Bixio e Via dei Conradi): sbarra 4 m dentro, a ogni imbocco da una strada pubblica
pub_nodes = collections.Counter(n_ for r in roads if r['tags'].get('access') not in ('private', 'no') for n_ in r['nodes'])
ngate = 0
for r in roads:
    if r['tags'].get('access') not in ('private', 'no') or r['hw'] not in ('unclassified', 'residential', 'living_street', 'tertiary') or r['bridge'] or r['under']: continue
    L_ = r['line'].length
    if L_ < 12: continue
    for end in (0, -1):
        if pub_nodes.get(r['nodes'][end]): gate_at(r, 4.0 if end == 0 else L_ - 4.0); ngate += 1
# (b) parcheggi privati (es. Via dei Seirullo): muretto con ringhiera tutto intorno, sbarra dove entra una strada
npk = 0
for wid_, (nds_, tg) in WAYS.items():
    if tg.get('amenity') != 'parking' or tg.get('access') not in ('private', 'no') or tg.get('parking', 'surface') != 'surface': continue
    if nds_[0] != nds_[-1] or len(nds_) < 4: continue
    ring_ = LineString(wcoords(wid_))
    for pc in free_parts(ring_, gap=0.6): WALLS.append((3, 0.7, list(pc.coords), 0.3, 1))
    for k in road_tree.query(ring_):
        r = roads[k]
        if r['bridge'] or not r['line'].intersects(ring_): continue
        X_ = r['line'].intersection(ring_)
        for pt in ([X_] if X_.geom_type == 'Point' else [g for g in getattr(X_, 'geoms', []) if g.geom_type == 'Point']):
            gate_at(r, r['line'].project(pt)); ngate += 1
    npk += 1
# (c) Parco dei Conradi (Via dei Sciaccarama): siepe lungo tutto il lato sulla strada, varco all'ingresso pedonale centrale
HEDGE_FIX = [([(-213.4, 669.6), (-188.5, 660.2), (-155.7, 647.8)], [(-188.5, 660.2, 2.4)])]
nfix = 0
for pts_, gaps_ in HEDGE_FIX:
    ln_ = LineString(pts_)
    for gx, gz, gr in gaps_: ln_ = ln_.difference(Point(gx, gz).buffer(gr))
    for pc in ([ln_] if ln_.geom_type == 'LineString' else list(ln_.geoms)):
        for q in free_parts(pc, gap=0.2): WALLS.append((2, 1.25, list(q.coords), 0.9)); nfix += 1
    # le siepi "a pezzi" dagli indizi delle foto lungo quel lato non servono più
    PROPS = [pr for pr in PROPS if not (pr[3] == PI['hedge'] and LineString(pts_).distance(Point(pr[0], pr[1])) < 5)]
for po in _pri:   # Priamar: muraglione di mattoni lungo il perimetro, sommità merlata, varchi dove entrano le strade
    x0_, z0_, x1_, z1_ = po.bounds
    gxs, gzs = np.meshgrid(np.arange(x0_, x1_, 4.0), np.arange(z0_, z1_, 4.0))
    ins = shapely.contains_xy(po.buffer(-6), gxs, gzs)
    if ins.sum() < 4: continue
    top_ = float(np.percentile(Hat(gxs[ins], gzs[ins]), 85)) + 1.2
    for pc in free_parts(LineString(po.exterior.coords).simplify(0.5), gap=0.8):
        WALLS.append((8, 0.0, list(pc.coords), top_, 1, hexi('#8f5f42'))); WALLS.append((7, 0.85, list(pc.coords), top_, 0, hexi('#8f5f42')))
    log('Priamar: muraglione a quota', round(top_, 1))
for b in [b_ for b_ in LANDMARK_B if b_['kind'] in ('torre', 'fortezza')]:   # merlatura: parapetto e merli sul bordo del tetto (tipo 7, quota assoluta nel 4° campo)
    pp_ = b['P'].simplify(0.3, preserve_topology=True)
    if pp_.geom_type == 'Polygon' and pp_.exterior.length > 6 and b['kind'] != 'torre': WALLS.append((7, 0.85, list(pp_.exterior.coords), b['eave'], 0, b['col']))
log('segnalazioni: sbarre', ngate, 'parcheggi privati recintati', npk, 'siepi corrette', nfix)
# ------------------------------------------------------------------ sicurezza stradale e segnaletica (regole)
# guardrail (9) e New Jersey (10): in autostrada, sugli svincoli, sulle strade di collina dove a lato c'è un salto;
# divieti d'accesso all'uscita dei sensi unici, limiti di velocità ai cambi di limite, cartelli degli attraversamenti,
# cartelli verdi di uscita prima degli svincoli, paletti bianchi a punta nera sulle strade extraurbane
SPEEDS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 110, 130]
PROP_T += ['delineator'] + ['spd%d' % v for v in SPEEDS] + fonti_extra.TIPI; PI = {k: i for i, k in enumerate(PROP_T)}
assert PI['idrante'] == 43   # = TIPO0 in js/fonti.js
PROPS = fonti_extra.arredo(PROPS, PI, N, NP, WAYS, roads, wcoords, hr, log)
fonti_extra.sbarre(N, roads, gate_at, log)
_wl_prev = STRtree([LineString(w[2]) for w in WALLS]) if WALLS else None
def _hw2_at(r, s): return float(r['hw2'][min(len(r['hw2']) - 1, max(0, int(s / SAMP)))])
def _y_at(r, s): return float(np.interp(s, r['prof'][0], r['prof'][1]))
def _edge_line(r, side, extra, s0=0.0, s1=None, step=2.0):
    ln = r['line']; s1 = ln.length if s1 is None else s1; pts = []
    for s in np.arange(s0, s1 + 1e-6, step):
        q = ln.interpolate(s); tx, tz = tangent(ln, s); o = _hw2_at(r, s) + extra
        pts.append((q.x - tz * side * o, q.y + tx * side * o))   # side +1 = destra nel verso della via
    return pts
def _chunks(pts, maxlen=30.0):
    """spezza la polilinea in pezzi di ~30 m (ogni pezzo va nel riquadro del suo primo punto)"""
    out, cur, acc = [], [pts[0]], 0.0
    for a, b in zip(pts, pts[1:]):
        cur.append(b); acc += math.hypot(b[0] - a[0], b[1] - a[1])
        if acc >= maxlen: out.append(cur); cur = [b]; acc = 0.0
    if len(cur) >= 2: out.append(cur)
    return out
GRAIL = []   # linee dei guardrail (per non metterci davanti i paletti)
def _add_barrier(kind, pts, skip_ids, yroads):
    """barriera lungo pts; quota di ogni vertice = quota delle strade yroads (media) nel punto più vicino"""
    if len(pts) < 2: return 0
    ln_ = LineString(pts)
    if ln_.length < 4: return 0
    n_ = 0
    for pc in free_parts(ln_, skip_ids, gap=0.6):
        if pc.length < 4: continue
        if _wl_prev is not None and any(_wl_prev.geometries[k].distance(pc) < 0.8 and _wl_prev.geometries[k].length > 0.3 * pc.length for k in _wl_prev.query(pc.buffer(1.0))): continue
        c3 = [(x, z, float(np.mean([_y_at(rr, rr['line'].project(Point(x, z))) for rr in yroads]))) for x, z in pc.coords]
        for ch in _chunks(c3): WALLS.append((kind, 0.75 if kind == 9 else 0.85, ch, 0.2, 1))
        GRAIL.append(pc); n_ += 1
    return n_
autostrada.prepara(free_parts=free_parts, y_at=_y_at, hw2_at=_hw2_at, chunks=_chunks, tangent=tangent, simp3=simp3, linee=GRAIL, nuove=[], vie=[r for r in roads if r['tags'].get('highway') == 'motorway']); _nw0 = len(WALLS)
_mw = [r for r in roads if r['tags'].get('highway') == 'motorway' and not r['bridge'] and 'prof' in r and (not r['under'] or autostrada.coperta(r))]
_mwa = _mw + [r for r in roads if r['tags'].get('highway') == 'motorway' and r['bridge'] and 'hw2' in r]   # anche l'altra carreggiata su un ponte fa da spartitraffico
_mwt = STRtree([r['line'] for r in _mwa]) if _mw else None
ngr = collections.Counter()
for r in _mw:   # carreggiate dell'autostrada: guardrail a destra; a sinistra New Jersey in mezzeria se l'altra carreggiata è vicina
    ngr['dx'] += autostrada.bordo(r, _edge_line(r, 1, 0.9), 1, lambda q, r=r: _add_barrier(9, q, (r['id'],), [r]), WALLS)
    ln = r['line']; runs_j, runs_g, cj, cg = [], [], [], []
    for s in np.arange(0, ln.length + 1e-6, 2.0):
        q = ln.interpolate(s); tx, tz = tangent(ln, s); best = None
        for k in _mwt.query(q.buffer(18)):
            o = _mwa[k]
            if o is r: continue
            so = o['line'].project(q); qo = o['line'].interpolate(so); d_ = q.distance(qo)
            ox, oz = tangent(o['line'], so)
            if d_ < 18 and tx * ox + tz * oz < -0.7 and (best is None or d_ < best[0]): best = (d_, o, qo)
        if best and best[0] - _hw2_at(r, s) - _hw2_at(best[1], best[1]['line'].project(q)) < 6:
            if cg: runs_g.append(cg); cg = []
            if r['id'] < best[1]['id'] or best[1]['bridge']: cj.append(((q.x + best[2].x) / 2, (q.y + best[2].y) / 2))
            elif cj: runs_j.append(cj); cj = []
        else:
            if cj: runs_j.append(cj); cj = []
            o_ = _hw2_at(r, s) + 0.9; cg.append((q.x + tz * o_, q.y - tx * o_))
    runs_j += [cj] if cj else []; runs_g += [cg] if cg else []
    for rj in runs_j:
        prt = [o for o in _mw if o['line'].distance(Point(rj[len(rj) // 2])) < 18]
        ngr['nj'] += autostrada.mezzo(rj, prt or [r], lambda q: _add_barrier(10, q, tuple(o['id'] for o in prt) + (r['id'],), prt or [r]), WALLS)
    for rg in runs_g: ngr['sx'] += autostrada.bordo(r, rg, -1, lambda q, r=r: _add_barrier(9, q, (r['id'],), [r]), WALLS)
ngr.update(autostrada.oggetti(_mw, WALLS, lambda x, z, a: PROPS.append((x, z, a, PI['lamp']))))
for r in roads:   # svincoli e raccordi: guardrail ai due lati
    if r['tags'].get('highway') != 'motorway_link' or r['bridge'] or r['under'] or 'prof' not in r: continue
    for side in (1, -1): ngr['svincoli'] += _add_barrier(9, _edge_line(r, side, 0.8), (r['id'],), [r])
for r in roads:   # strade di collina: guardrail dove accanto alla carreggiata il terreno scende di colpo
    if r['hw'] in ('motorway', 'service', 'track', 'living_street') or r['bridge'] or r['under'] or 'prof' not in r or r['line'].length < 15: continue
    ln = r['line']; ss = np.arange(0, ln.length + 1e-6, 2.0); thr = 3.0 if r['urban'] else 2.0
    for side in (1, -1):
        ex_ = []
        for s in ss:
            q = ln.interpolate(s); tx, tz = tangent(ln, s); o = _hw2_at(r, s)
            nx_, nz_ = -tz * side, tx * side
            yr = _y_at(r, s); far = min(Hat1(q.x + nx_ * (o + 3.5), q.y + nz_ * (o + 3.5)), Hat1(q.x + nx_ * (o + 6), q.y + nz_ * (o + 6)))
            ex_.append(yr - far > thr)
        m_ = np.array(ex_)
        m_ = ndimage.binary_closing(m_, np.ones(4, bool)) | m_
        m_ = ndimage.binary_opening(m_, np.ones(6, bool))
        m_ = ndimage.binary_dilation(m_, np.ones(3, bool))
        lab, nl_ = ndimage.label(m_)
        for k in range(1, nl_ + 1):
            idx = np.where(lab == k)[0]; s0, s1 = float(ss[idx[0]]), float(ss[idx[-1]])
            if s1 - s0 < 10: continue
            ngr['collina'] += _add_barrier(9, _edge_line(r, side, 0.8, s0, s1), (r['id'],), [r])
WALLS = autostrada.sgombra(WALLS, _nw0)
log('guardrail e New Jersey:', dict(ngr))
GR_T = STRtree(GRAIL) if GRAIL else None
# --- segnali
_nds_end = collections.defaultdict(list); _nds_start = collections.defaultdict(list)
for r in roads:
    if r['bridge'] or 'prof' not in r: continue
    _nds_end[r['nodes'][-1]].append(r); _nds_start[r['nodes'][0]].append(r)
def _place(r, s, side, face_back, kind, extra=0.8):
    """cartello sul lato side (+1 destra nel verso della via) al metro s; face_back: guarda chi arriva in senso opposto"""
    ln = r['line']; s = min(max(s, 0.5), ln.length - 0.5); q = ln.interpolate(s); tx, tz = tangent(ln, s); o = _hw2_at(r, s) + extra
    x, z = q.x - tz * side * o, q.y + tx * side * o
    a = math.atan2(tx, tz) if face_back else math.atan2(-tx, -tz)
    PROPS.append((x, z, a, PI[kind]))
nsg = collections.Counter()
# divieto d'accesso: alla fine di un senso unico, se lì si può entrare da un'altra strada
for r in roads:
    if not r['oneway'] or r['hw'] in ('motorway', 'track') or r['tags'].get('junction') == 'roundabout' or r['nodes'][0] == r['nodes'][-1]: continue
    if r['bridge'] or 'prof' not in r or r['line'].length < 8: continue
    nd = r['nodes'][-1]
    if node_use[nd] < 2: continue
    others = [o for o in _nds_end[nd] + _nds_start[nd] if o is not r]
    cont = [o for o in others if o['oneway'] and o['nodes'][0] == nd and o['name'] == r['name']]
    if not others or (len(others) == 1 and cont): continue
    s = r['line'].length - 3.0
    _place(r, s, -1, True, 'sign_noentry'); nsg['divieto'] += 1
    if r['w'] >= 6: _place(r, s, 1, True, 'sign_noentry'); nsg['divieto'] += 1
# limiti di velocità: limite di ogni via (dal dato OSM o dalle regole italiane); il cartello va dove il limite cambia
def _spd(r):
    v = r['tags'].get('maxspeed', '')
    v = {'IT:urban': '50', 'IT:rural': '90', 'IT:motorway': '130', 'IT:trunk': '110'}.get(v, v)
    try: v = int(float(v.split()[0]))
    except Exception: v = None
    if v is None:
        hwt = r['tags'].get('highway')
        v = 130 if hwt == 'motorway' else 40 if hwt == 'motorway_link' else 50 if r['urban'] else 70 if r['hw'] in ('trunk', 'primary', 'secondary') else 50
    return v if v in SPEEDS else None
for r in roads:
    if r['bridge'] or 'prof' not in r or r['hw'] in ('service', 'track', 'living_street') or r['line'].length < 25: continue
    v = _spd(r)
    if v is None: continue
    for start, back in ((True, False), (False, True)):
        if back and r['oneway']: continue
        nd = r['nodes'][0] if start else r['nodes'][-1]
        prev = [o for o in _nds_end[nd] + _nds_start[nd] if o is not r and o['hw'] not in ('service', 'track')]
        if not prev: continue
        main = max(prev, key=lambda o: (o['name'] == r['name'], o['rank']))
        if _spd(main) == v: continue
        s = 6.0 if start else r['line'].length - 6.0
        _place(r, s, -1 if back else 1, back, 'spd%d' % v); nsg['limite'] += 1
for r in _mw:   # in autostrada il limite si ripete ogni ~1.5 km
    v = _spd(r)
    if v is None: continue
    for s in np.arange(700, r['line'].length - 100, 1500.0): _place(r, float(s), 1, False, 'spd%d' % v, 1.6); nsg['limite'] += 1
# attraversamenti pedonali: il cartello blu ai due lati, per chi arriva da ciascun verso
for zx, zz, za, zw in ZEBRAS:
    if zw < 5: continue
    dx_, dz_ = math.sin(za), math.cos(za); o = zw / 2 + 0.9
    for sg in (1, -1):   # verso di marcia (dx_, dz_)*sg: cartello alla sua destra, rivolto verso chi arriva
        ddx, ddz = dx_ * sg, dz_ * sg
        PROPS.append((zx - ddz * o - ddx * 1.2, zz + ddx * o - ddz * 1.2, math.atan2(-ddx, -ddz), PI['sign_crossing'])); nsg['pedonali'] += 1
# paletti segnaletici (bianchi a punta nera) sulle strade fuori dai centri, ai due lati, dove non c'è il guardrail
for r in roads:
    if r['urban'] or r['hw'] in ('motorway', 'service', 'track', 'living_street') or r['bridge'] or r['under'] or 'prof' not in r: continue
    if r['dirt'] or r['line'].length < 40: continue
    ln = r['line']
    for i, s in enumerate(np.arange(12, ln.length - 6, 25.0)):
        k = min(r['n'] - 1, int(s / SAMP))
        if r['near_j'][k]: continue
        q = ln.interpolate(s); tx, tz = tangent(ln, s)
        for side in (1, -1):
            o = _hw2_at(r, s) + 0.9; x, z = q.x - tz * side * o, q.y + tx * side * o
            if GR_T is not None and len(GR_T.query(Point(x, z).buffer(1.5), predicate='intersects')): continue
            a = math.atan2(-tx * side, -tz * side)   # il catarifrangente guarda chi arriva lungo quel lato
            PROPS.append((x, z, a, PI['delineator'])); nsg['paletti'] += 1
log('segnaletica:', dict(nsg))
# cartelli verdi di uscita: a 500 e 150 m prima di ogni svincolo, sul lato destro della carreggiata
EXITS = []
_mwx = [r for r in roads if r['tags'].get('highway') == 'motorway' and not r['under']]   # anche sui viadotti, per risalire la carreggiata
_mw_end = collections.defaultdict(list)
for r in _mwx: _mw_end[r['nodes'][-1]].append(r)
_tun_t = STRtree([tu['line'] for tu in TUNNELS]) if TUNNELS else None
for nid, (lo_, la_, tg) in N.items():
    if not tg or tg.get('highway') != 'motorway_junction' or nid not in NP: continue
    name = (tg.get('name') or '').strip()
    if not name: continue
    if name == 'A6': name = 'A6 Torino'
    host = [r for r in _mwx if nid in r['nodes']]
    if not host: continue
    r = host[0]; s_at = r['line'].project(Point(NP[nid]))
    for dist_ in (500.0, 150.0):
        rr, s_ = r, s_at - dist_; guard = 0
        while s_ < 0 and guard < 12:
            prv = [o for o in _mw_end.get(rr['nodes'][0], [])]
            if not prv: break
            rr = prv[0]; s_ += rr['line'].length; guard += 1
        if s_ < 0 or rr['bridge'] or 'prof' not in rr: continue
        q = rr['line'].interpolate(s_); tx, tz = tangent(rr['line'], s_); o = _hw2_at(rr, s_) + 2.6
        x, z = q.x - tz * o, q.y + tx * o
        if _tun_t is not None and any(_tun_t.geometries[k].distance(Point(x, z)) < 20 for k in _tun_t.query(Point(x, z).buffer(20))): continue
        EXITS.append((x, z, math.atan2(-tx, -tz), _y_at(rr, s_), name, '%d m' % dist_))
log('cartelli di uscita', len(EXITS))
# pensiline e tettoie: tetto leggero su 4 montanti
CANOPY = []; _ntv = 0
for p, pr in MANUF:
    if 'pensilina' not in (pr.get('definizione') or '').lower() and 'tettoia' not in (pr.get('definizione') or '').lower(): continue
    if p.area < 4 or p.area > 1500: continue
    pp = p if p.geom_type == 'Polygon' else max(p.geoms, key=lambda q: q.area)
    if TROOF is not None and pp.intersection(TROOF).area > 0.3 * pp.area: continue   # pensilina di un casello: la disegna il casello
    if fantasmi.tettoia_via(pp, TOLTE): _ntv += 1; continue   # era attaccata a un edificio che non c'è più (gt60)
    xs, zs = np.array(pp.exterior.coords).T; cy_ = float(Hat(xs, zs).max()) + 2.7
    for k in road_tree.query(pp, predicate='dwithin', distance=10.0):   # sopra una carreggiata: almeno 4.8 m liberi
        r = roads[int(k)]
        if r['bridge'] or r['hw'] == 'track' or 'prof' not in r or r['line'].distance(pp) > float(r['hw2'].max()) - 0.05: continue
        cy_ = max(cy_, max(float(np.interp(r['line'].project(Point(q_)), r['prof'][0], r['prof'][1])) for q_ in pp.exterior.coords) + 4.8)   # la via può essere in salita: vale il punto più alto
    CANOPY.append((pp, cy_))
CANOPY += [(b['P'], float(sample(H, *b['P'].centroid.coords[0])[0]) + 5.2) for b in SU_BINARI]
log('tettoie', len(CANOPY), 'tolte con l\'edificio', _ntv)

# ------------------------------------------------------------------ luoghi riconoscibili (catalogo da OSM, colori misurati sull'ortofoto)
_orgb = {}
def orto_rgb(i_, j_):
    if (i_, j_) not in _orgb:
        f_ = os.path.join(DS, 'orto', f'{i_}_{j_}_rgb.jpg')
        _orgb[(i_, j_)] = np.asarray(Image.open(f_)) if os.path.exists(f_) else None
    return _orgb[(i_, j_)]
def orto_colour(poly, default):
    """colore mediano dell'ortofoto dentro il poligono (solo un colore, nessun pixel pubblicato)"""
    g_ = poly.buffer(-0.8)
    if g_.is_empty: g_ = poly
    x0_, z0_, x1_, z1_ = g_.bounds; vals = []
    for x in np.arange(x0_, x1_, 0.6):
        for z in np.arange(z0_, z1_, 0.6):
            if not g_.contains(Point(x, z)): continue
            i_, j_ = int((x - X0) // TILE), int((z - Z0) // TILE); A_ = orto_rgb(i_, j_)
            if A_ is None: continue
            vals.append(A_[min(999, int((z - Z0 - j_ * TILE) / 0.2)), min(999, int((x - X0 - i_ * TILE) / 0.2))])
    if len(vals) < 20: return default
    v = np.median(np.array(vals, float), 0)
    v = np.clip((v - 128) * 1.25 + 128 - 8, 0, 255)   # l'ortofoto è velata: un po' di contrasto
    return (int(v[0]) << 16) | (int(v[1]) << 8) | int(v[2])
def rect_of(p):
    mrr = p.minimum_rotated_rectangle; cc = list(mrr.exterior.coords)
    e1 = (cc[1][0] - cc[0][0], cc[1][1] - cc[0][1]); e2 = (cc[2][0] - cc[1][0], cc[2][1] - cc[1][1])
    L1, L2 = math.hypot(*e1), math.hypot(*e2)
    if L1 < L2: e1, L1, L2 = e2, L2, L1
    return mrr.centroid.x, mrr.centroid.y, math.atan2(e1[0], e1[1]), L1, L2
# campi sportivi e pista d'atletica
SPORTS = []   # (tipo, cx, cz, ang, L, W, colore, colore2, corsie, area)
SPORT_COL = dict(soccer=0x4f8f3a, tennis=0xb5653d, padel=0x2f6fa8, basketball=0x6a6e72, multi=0x6a7a5a, boules=0xd2c08e, sand=0xd9c48f,
                 tartan=0xb8513a, athletics=0x6f8f4a, volleyball=0xd9c48f, beachvolleyball=0xd9c48f, pickleball=0x2f6fa8, baseball=0x6f9a4a)
for tg, p, w in AREAS:
    le, sp = tg.get('leisure'), (tg.get('sport') or '').split(';')[0]
    if le not in ('pitch', 'track') or p.area < 20 or p.area > 40000: continue
    pp = p if p.geom_type == 'Polygon' else max(p.geoms, key=lambda q: q.area)
    cx, cz, ang, L, W = rect_of(Polygon(pp.exterior.coords))
    sf = tg.get('surface') or ''
    if le == 'track' and L > 60:   # anello di atletica: forma a stadio, corsie in tartan, prato dentro
        lanes = int(tg.get('lanes') or 6)
        inner = Polygon(pp.exterior.coords).difference(pp) if pp.interiors else None
        c2 = orto_colour(inner, 0x4f8f3a) if inner is not None and not inner.is_empty else 0x4f8f3a
        SPORTS.append(('ring', cx, cz, ang, L, W, orto_colour(pp, SPORT_COL['tartan']) if sf != 'tartan' else 0xb8513a, c2, lanes, pp.area))
        continue
    if sp == 'athletics':
        kind = 'sand' if sf == 'sand' else ('runway' if (sf == 'tartan' or le == 'track') and L / max(W, 1) > 3 else ('tartan' if sf == 'tartan' or le == 'track' else 'plain'))
    elif sp in ('soccer', 'tennis', 'padel', 'basketball', 'volleyball', 'beachvolleyball', 'pickleball', 'boules', 'multi', 'baseball'): kind = sp
    else: kind = 'plain'
    base = SPORT_COL.get('tartan' if kind in ('runway', 'tartan') else kind, 0x7a8a6a)
    if sf in ('clay',): base = 0xb5653d
    col = orto_colour(pp, base)
    if kind in ('runway', 'tartan'): col = 0xb8513a
    SPORTS.append((kind, cx, cz, ang, L, W, col, 0, int(tg.get('lanes') or 6), pp.area))
log('campi sportivi', len(SPORTS), collections.Counter(s[0] for s in SPORTS))
# distributori di carburante: pensilina (dal DBT se c'è), isole con le colonnine, totem con la marca
BRAND = dict(eni=(0xf7d117, 0x1a1a1a, 'eni'), agip=(0xf7d117, 0x1a1a1a, 'eni'), ip=(0x0b3d91, 0xe30613, 'IP'), europam=(0x1d4f9c, 0xe2231a, 'Europam'),
             q8=(0x1d3f8f, 0xf2c200, 'Q8'), tamoil=(0xe2231a, 0xffffff, 'Tamoil'), esso=(0xe2231a, 0x1d3f8f, 'Esso'), metano=(0x2f8f3a, 0xffffff, 'Metano'))
FUEL = []   # (cx, cz, ang, L, W, y, col, col2, testo, [(x,z,a) isole], (tx,tz))
used_canopy = set()
def road_clear(x, z, gap=1.2):
    for k in road_tree.query(Point(x, z).buffer(20)):
        rr = roads[k]
        if rr['bridge'] or rr['hw'] in ('service', 'track'): continue
        if rr['line'].distance(Point(x, z)) < float(np.median(rr['hw2'])) + gap: return False
    return True
FUEL_SRC = [(NP[k_], tg) for k_, (lo_, la_, tg) in N.items() if tg and tg.get('amenity') == 'fuel']
FUEL_SRC += [(tuple(np.mean(np.array(wcoords(w_)), 0)), tg) for w_, (nds_, tg) in WAYS.items() if tg.get('amenity') == 'fuel' and len(wcoords(w_)) >= 3]
for (fx, fz), tg in FUEL_SRC:
    bk = (tg.get('brand') or tg.get('name') or '').lower()
    col, col2, txt = next((v for k, v in BRAND.items() if k in bk), (0x2f6f9f, 0xffffff, (tg.get('brand') or tg.get('name') or 'Carburanti')[:14]))
    best = None
    for ci, (cp, cy) in enumerate(CANOPY):
        d = cp.distance(Point(fx, fz))
        if d < 35 and 40 <= cp.area <= 900 and (best is None or d < best[0]): best = (d, ci)
    if best:
        used_canopy.add(best[1]); cp = CANOPY[best[1]][0]; cx, cz, ang, L, W = rect_of(cp)
    else:   # pensilina 16 x 9 m parallela alla strada più vicina, arretrata oltre il marciapiede
        bb = None
        for k in road_tree.query(Point(fx, fz).buffer(40)):
            rr = roads[k]
            if rr['bridge'] or rr['hw'] in ('track', 'service'): continue
            d = rr['line'].distance(Point(fx, fz))
            if bb is None or d < bb[0]: bb = (d, rr)
        if bb is None: continue
        rr = bb[1]; s = rr['line'].project(Point(fx, fz)); q = rr['line'].interpolate(s)
        p1 = rr['line'].interpolate(max(0, s - 2)); p2 = rr['line'].interpolate(min(rr['line'].length, s + 2))
        ux, uz = p2.x - p1.x, p2.y - p1.y; un = math.hypot(ux, uz) or 1; ux, uz = ux / un, uz / un
        nx_, nz_ = -uz, ux
        if (fx - q.x) * nx_ + (fz - q.y) * nz_ < 0: nx_, nz_ = -nx_, -nz_
        off = float(np.median(rr['hw2'])) + 7.5
        cx, cz, ang, L, W = q.x + nx_ * off, q.y + nz_ * off, math.atan2(ux, uz), 16.0, 9.0
    if not road_clear(cx, cz, 2.0): continue
    ux, uz = math.sin(ang), math.cos(ang)
    nI = max(1, min(3, int(L / 6.5)))
    isl = []
    for k in range(nI):
        o = (k - (nI - 1) / 2) * min(6.5, L / nI)
        ix, iz = cx + ux * o, cz + uz * o
        if road_clear(ix, iz, 2.5): isl.append((ix, iz, ang + math.pi / 2))
    if not isl: continue
    # totem all'angolo più vicino alla strada
    tot = None
    for sx in (-1, 1):
        for sz in (-1, 1):
            px_ = cx + ux * sx * (L / 2 + 1.5) - uz * sz * (W / 2 + 1.5); pz_ = cz + uz * sx * (L / 2 + 1.5) + ux * sz * (W / 2 + 1.5)
            if not road_clear(px_, pz_, 1.0): continue
            d = min((roads[k]['line'].distance(Point(px_, pz_)) for k in road_tree.query(Point(px_, pz_).buffer(30))), default=99)
            if tot is None or d < tot[0]: tot = (d, px_, pz_)
    xs_ = [cx + ux * a_ * L / 2 + -uz * b_ * W / 2 for a_ in (-1, 1) for b_ in (-1, 1)]; zs_ = [cz + uz * a_ * L / 2 + ux * b_ * W / 2 for a_ in (-1, 1) for b_ in (-1, 1)]
    y = float(Hat(np.array(xs_), np.array(zs_)).max()) + 4.8
    FUEL.append((cx, cz, ang, L, W, y, col, col2, txt, isl, (tot[1], tot[2]) if tot else None))
CANOPY = [c for i, c in enumerate(CANOPY) if i not in used_canopy]
_F2 = []
for f_ in FUEL:   # piazzale del distributore alla quota della strada (Hroad = quota della strada più vicina)
    cx, cz, a, L, W = f_[:5]
    fp_ = Polygon([(cx + math.sin(a) * u * (L / 2 + 4) + math.cos(a) * v * (W / 2 + 4), cz + math.cos(a) * u * (L / 2 + 4) - math.sin(a) * v * (W / 2 + 4)) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    if flatten_area(fp_, Hroad, blend=6.0, maxdz=4.0, maxres=3.0):
        f_ = f_[:5] + (float(Hat(np.array([cx]), np.array([cz]))[0]) + 4.8,) + f_[6:]
    _F2.append(f_)
FUEL = _F2
_nrb = 0
for b in BLD:
    if b.get('lift') is not None or not any(b['P'].distance(Point(f_[0], f_[1])) < f_[3] / 2 + 12 for f_ in FUEL): continue
    xs, zs = np.array(b['P'].buffer(0.5, join_style='mitre').exterior.segmentize(1.5).coords).T; g_ = float(Hat(xs, zs).min())
    if g_ < b['base'] - 0.05: b['base'] = round(g_, 2); b['h'] = b['eave'] - b['base']; _nrb += 1
log('palazzi riappoggiati ai piazzali spianati', _nrb)
for cx, cz, a, L, W, *_ in FUEL:   # piazzale asfaltato attorno alla pensilina
    ASPH.append(Polygon([(cx + math.sin(a) * u * (L / 2 + 4) + math.cos(a) * v * (W / 2 + 4), cz + math.cos(a) * u * (L / 2 + 4) - math.sin(a) * v * (W / 2 + 4)) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]))
log('distributori', len(FUEL), [f[8] for f in FUEL])
# caselli: piazzale in piano e asfaltato, libero da muretti, guardrail, alberi, arredo e righe delle vie; cuspidi bianche davanti alle isole
_dbas = [p for p, pr in dbt_polys(dbt_load('aree_str')) if 'pedonale' not in (pr.get('def_class_funz') or '').lower() and 'ponte' not in (pr.get('def_sede') or '').lower()] if TOLL else []
def _keep_out(g, z):
    g = g.difference(z); return [q for q in (getattr(g, 'geoms', None) or [g]) if q.geom_type == 'LineString' and len(q.coords) >= 2 and q.length > 2.0]
for T_ in TOLL:
    pz_ = caselli.plaza(T_, _dbas); flatten_area(pz_, Hroad, blend=5.0, maxdz=4.0, maxres=3.0); ASPH.append(pz_)
    T_['y'] = max(Hat1(*caselli.at(T_, o_, 0.0)) for o_, _, _ in T_['lanes'])
    in_ = pz_.buffer(-0.3).union(T_['core']); shapely.prepare(in_)
    W2_ = []
    for w in WALLS:
        ln_ = LineString(w[2])
        if ln_.intersects(in_): W2_ += [(w[0], w[1], list(g.coords), *w[3:]) for g in _keep_out(ln_, in_)]
        else: W2_.append(w)
    WALLS = W2_
    nl_ = pz_.buffer(-1.0).union(T_['core']); D2_ = []   # sul piazzale restano solo le righe di bordo
    for d_ in DECALS:
        ln_ = LineString(d_[4])
        if ln_.intersects(nl_): D2_ += [(*d_[:4], list(g.coords), *d_[5:]) for g in _keep_out(ln_, nl_)]
        else: D2_.append(d_)
    DECALS = D2_
    TREES = [t for t in TREES if not in_.contains(Point(t[0], t[1]))]; CARS = [c for c in CARS if not in_.contains(Point(c[0], c[1]))]
    PROPS = [p for p in PROPS if not in_.contains(Point(p[0], p[1]))]
    NL_ = len(T_['lanes']); iw_ = (T_['m'] - caselli.FREE) / 2
    for k in range(NL_ + 1):
        o_ = T_['cen'] + (k - NL_ / 2) * T_['m']
        for s_ in (1, -1):
            for e_ in (-1, 1): DECALS.append((0, 0.15, 0, 0, [caselli.at(T_, o_ + e_ * iw_, s_ * (T_['isl'] + 0.2)), caselli.at(T_, o_, s_ * (T_['isl'] + 8.0))]))
caselli.check(roads, BLD, CANOPY, log)
# sculture e statue (Albissola è piena di ceramiche d'artista), parchi giochi
ART = []   # x, z, ang, tipo(0 scultura ceramica, 1 statua), colore
for k_, (lo_, la_, tg) in N.items():
    if not tg or tg.get('tourism') != 'artwork' or tg.get('artwork_type') in ('mural', 'mosaic'): continue
    x, z = NP[k_]
    if not road_clear(x, z, 0.8): continue
    ART.append((x, z, hr(k_, 'aa') * 6.28, 1 if tg.get('artwork_type') == 'statue' else 0, pick([0x2f6db5, 0xd8432f, 0xe8b020, 0x2f8f5b, 0xf2f2f2, 0x1f8a9e, 0xb3332e], k_, 'ac')))
PLAY = []
for tg, p, w in AREAS:
    if tg.get('leisure') == 'playground' and 30 < p.area < 6000:
        c_ = p.representative_point(); PLAY.append((c_.x, c_.y, hr(w, 'pa') * 6.28))
log('sculture/statue', len(ART), 'parchi giochi', len(PLAY))
PROPS += [(x, z, a, PI['playground']) for x, z, a in PLAY]
# niente alberi sui campi e sotto le pensiline dei distributori
blockers = [Polygon([(cx + math.sin(a) * u * L / 2 + math.cos(a) * v * W / 2, cz + math.cos(a) * u * L / 2 - math.sin(a) * v * W / 2) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
            for k, cx, cz, a, L, W, *_ in SPORTS] + \
           [Polygon([(cx + math.sin(a) * u * (L / 2 + 2) + math.cos(a) * v * (W / 2 + 2), cz + math.cos(a) * u * (L / 2 + 2) - math.sin(a) * v * (W / 2 + 2)) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
            for cx, cz, a, L, W, *_ in FUEL]
if blockers:
    bl_t = STRtree(blockers); n0_ = len(TREES)
    TREES = [t for t in TREES if not any(blockers[k].contains(Point(t[0], t[1])) for k in bl_t.query(Point(t[0], t[1])))]
    WALLS = [w for w in WALLS if not any(blockers[k].buffer(-1.0).intersects(LineString(w[2])) for k in bl_t.query(LineString(w[2])))]
    log('alberi tolti da campi e distributori', n0_ - len(TREES))

# ------------------------------------------------------------------ uscita
os.makedirs(os.path.join(OUT, 't'), exist_ok=True)
for f in glob.glob(os.path.join(OUT, 't', '*')): os.remove(f)
def tile_of(x, z):
    return int((x - X0) // TILE), int((z - Z0) // TILE)
TILES = collections.defaultdict(lambda: dict(b=[], trees=[], cars=[], props=[], umb=[], dec=[], zeb=[], bridges=[], water=[], piers=[], roads=[], walls=[], canopy=[], sports=[], fuel=[], art=[], tunnels=[], toll=[]))
for b in BLD:
    i, j = tile_of(b['P'].centroid.x, b['P'].centroid.y); TILES[(i, j)]['b'].append(b)
# ------------------------------------------------------------------ strade sempre libere
# regola: mai alberi sull'asfalto (carreggiata e parcheggi); auto in sosta e arredo mai dentro la carreggiata di nessuna strada.
log('strade libere')
RT = STRtree([r['line'] for r in roads])
def clearance(xy, reach=14.0):
    # margine = distanza dall'asse - mezza carreggiata (min 2 m), sulla strada peggiore; più il punto sull'asse e la strada
    if not xy: return np.zeros(0), [None] * 0
    pts = shapely.points(np.array(xy))
    pi_, ri_ = RT.query(pts, predicate='dwithin', distance=reach)
    marg = np.full(len(xy), 1e9); info = [None] * len(xy)
    for a, b in zip(pi_.tolist(), ri_.tolist()):
        r = roads[b]; ln = r['line']; s = ln.project(pts[a]); d = ln.distance(pts[a])
        hw = max(float(r['hw2'][min(len(r['hw2']) - 1, int(s / SAMP))]), 2.0)
        if d - hw < marg[a]: marg[a] = d - hw; info[a] = (r, s, d, hw)
    return marg, info
def push_out(x, z, inf, gap):   # sposta il punto al bordo della carreggiata, dal lato in cui si trova
    r, s, d, hw = inf; ln = r['line']; q = ln.interpolate(s)
    if d > 0.05: nx, nz = (x - q.x) / d, (z - q.y) / d
    else:
        a = ln.interpolate(max(0, s - 0.5)); b = ln.interpolate(min(ln.length, s + 0.5)); tx, tz = b.x - a.x, b.y - a.y; tn = math.hypot(tx, tz) or 1
        nx, nz = -tz / tn, tx / tn
    return q.x + nx * (hw + gap), q.y + nz * (hw + gap)
n0 = (len(TREES), len(CARS), len(PROPS))
asph = [g for g in ASPH if g.is_valid and not g.is_empty]; AT = STRtree(asph)
def on_asphalt(xy):
    if not xy: return np.zeros(0, bool)
    pi_, _ = AT.query(shapely.points(np.array(xy)), predicate='intersects'); m = np.zeros(len(xy), bool); m[pi_] = True; return m
# alberi
marg, info = clearance([(t[0], t[1]) for t in TREES])
keep = []
for t, m, inf in zip(TREES, marg, info):
    if m >= 0.7: keep.append(t); continue
    if (round(t[0], 2), round(t[1], 2)) in HINT_XY:   # albero visto in foto ai lati della via: lo porto fuori dalla carreggiata
        x, z = push_out(t[0], t[1], inf, 1.6); keep.append((x, z, t[2], t[3]))
moved = keep
m2, _ = clearance([(t[0], t[1]) for t in moved]); oa = on_asphalt([(t[0], t[1]) for t in moved])
TREES = [t for t, m, a in zip(moved, m2, oa) if m >= 0.7 and not a]
RLT = STRtree([rl['line'] for rl in rails]) if rails else None
def on_rail(xy, d=3.0):
    if RLT is None or not xy: return np.zeros(len(xy), bool)
    pi_, _ = RLT.query(shapely.points(np.array(xy)), predicate='dwithin', distance=d); m = np.zeros(len(xy), bool); m[pi_] = True; return m
orl = on_rail([(t[0], t[1]) for t in TREES]); TREES = [t for t, o in zip(TREES, orl) if not o]
# auto in sosta
cc_ = []
for c in CARS: fx, fz = math.sin(c[2]), math.cos(c[2]); cc_ += [(c[0] + fx * 1.1, c[1] + fz * 1.1), (c[0] - fx * 1.1, c[1] - fz * 1.1)]
marg, _ = clearance(cc_)   # entrambi i cerchi d'urto dell'auto fuori dalla carreggiata
CARS = [c for k, c in enumerate(CARS) if min(marg[2 * k], marg[2 * k + 1]) >= 0.85 and not in_island(c[0], c[1], 1.2)]
orl = on_rail([(c[0], c[1]) for c in CARS], 3.5); CARS = [c for c, o in zip(CARS, orl) if not o]
# arredo: cartelli, semafori, lampioni sull'asse (nodi OSM) -> al bordo; il resto in carreggiata si toglie
EDGE_OK = {PI[k] for k in (*fonti_extra.SUL_BORDO, 'delineator', *['spd%d' % v for v in SPEEDS], 'lamp', 'sign_stop', 'sign_yield', 'sign_crossing', 'sign_noentry', 'sign_parking', 'sign_oneway', 'sign_noparking', 'traffic_signals', 'meter', 'bus_stop', 'flagpole')}
marg, info = clearance([(q[0], q[1]) for q in PROPS])
P2 = []
for q, m, inf in zip(PROPS, marg, info):
    if in_island(q[0], q[1], 0.3): continue
    if m >= 0.25: P2.append(q)
    elif q[3] in EDGE_OK:
        x, z = push_out(q[0], q[1], inf, 1.6 if q[3] == PI['bus_stop'] else 0.45); P2.append((x, z, q[2], q[3]))
PROPS = P2 + ISLAND_PROPS
TREES += ISLAND_PLANTS
HOLE_D = ndimage.binary_dilation(HOLE, iterations=1)
def in_hole(xy):
    if not xy: return np.zeros(0, bool)
    a_ = np.array(xy); i = np.clip(((a_[:, 0] - X0) / GS).astype(int), 0, NX - 1); j = np.clip(((a_[:, 1] - Z0) / GS).astype(int), 0, NZ - 1); return HOLE_D[j, i]
m_ = in_hole([(t[0], t[1]) for t in TREES]); TREES = [t for t, k in zip(TREES, m_) if not k]
# niente alberi, auto o arredo dentro l'acqua dei fiumi e dei rii
shapely.prepare(RIVER)
def in_river(xy):
    if not xy: return np.zeros(0, bool)
    a_ = np.array(xy); return shapely.contains_xy(RIVER, a_[:, 0], a_[:, 1])
n0r = (len(TREES), len(CARS), len(PROPS))
m_ = in_river([(t[0], t[1]) for t in TREES]); TREES = [t for t, k in zip(TREES, m_) if not k]
m_ = in_river([(c[0], c[1]) for c in CARS]); CARS = [c for c, k in zip(CARS, m_) if not k]
m_ = in_river([(q[0], q[1]) for q in PROPS]); PROPS = [q for q, k in zip(PROPS, m_) if not k]
log('tolti dall acqua: alberi', n0r[0] - len(TREES), 'auto', n0r[1] - len(CARS), 'arredo', n0r[2] - len(PROPS))
TREES = autostrada.senza_piante(TREES, TREE_R)   # niente chiome che spuntano dalle barriere nuove
if POR_B:   # sotto i portici si cammina: niente alberi, auto in sosta, arredo o ombrelloni
    _pu = unary_union([b['P'].buffer(0.5) for b in POR_B] + [_lungo(g_, 3.0).buffer(1.7) for g_ in _PASSL]); shapely.prepare(_pu)
    def in_por(xy):
        if not xy: return np.zeros(0, bool)
        a_ = np.array(xy); return shapely.contains_xy(_pu, a_[:, 0], a_[:, 1])
    n0p = (len(TREES), len(CARS), len(PROPS), len(UMB))
    m_ = in_por([(t[0], t[1]) for t in TREES]); TREES = [t for t, k in zip(TREES, m_) if not k]
    m_ = in_por([(c[0], c[1]) for c in CARS]); CARS = [c for c, k in zip(CARS, m_) if not k]
    m_ = in_por([(q[0], q[1]) for q in PROPS]); PROPS = [q for q, k in zip(PROPS, m_) if not k]
    m_ = in_por([(u[0], u[1]) for u in UMB]); UMB = [u for u, k in zip(UMB, m_) if not k]
    log('tolti da sotto i portici: alberi', n0p[0] - len(TREES), 'auto', n0p[1] - len(CARS), 'arredo', n0p[2] - len(PROPS), 'ombrelloni', n0p[3] - len(UMB))
chk = [(t[0], t[1]) for t in TREES if t[2] not in (5, 7)] + [(c[0], c[1]) for c in CARS]
mk, _ = clearance(chk); log('verifica: oggetti in carreggiata', int((mk < 0).sum()), '(isole rotonde escluse:', len(ISLAND_PLANTS), ')')
log('strade libere: alberi', n0[0], '->', len(TREES), 'auto', n0[1], '->', len(CARS), 'arredo', n0[2], '->', len(PROPS))
for t in TREES:
    TILES[tile_of(t[0], t[1])]['trees'].append(t)
for c in CARS: TILES[tile_of(c[0], c[1])]['cars'].append(c)
for p in PROPS: TILES[tile_of(p[0], p[1])]['props'].append(p)
for u in UMB: TILES[tile_of(u[0], u[1])]['umb'].append(u)
for z_ in ZEBRAS: TILES[tile_of(z_[0], z_[1])]['zeb'].append(z_)
def _semi(r):   # semilarghezza occupata lungo la via: carreggiata e sosta
    pk = np.maximum(*[np.array([_PKW.get(p_, 0.0) for p_ in sd_['park']]) for sd_ in r['side'].values()]); h_ = r['hw2'] + pk; return lambda s: np.interp(s, r['st'], h_)
FT_SOST, FT_FUNI = fonti_extra.linee(dbt_load, Hat1, X0, Z0, NTX, NTZ, TILE, log, [(r['line'], _semi(r)) for r in roads if not r['bridge']] + [(br['line'], lambda s, w=br['w'] / 2 + 0.8: w) for br in BRIDGES], [b['P'] for b in BLD])
FT = fonti_extra.a_riquadri(TILES, tile_of, FT_SOST, FT_FUNI, FT_CIME, FT_TIMP, lambda v: round(float(v), 2))
for d in DECALS:
    pts = d[4]
    if len(pts) < 2: continue
    # spezza per riquadro (in base al punto medio di ogni segmento) mantenendo la fase del tratteggio
    cur = [pts[0]]; ct = tile_of(*pts[0]); acc = 0.0; start_acc = 0.0
    for k in range(1, len(pts)):
        a, bb = pts[k - 1], pts[k]
        mt = tile_of((a[0] + bb[0]) / 2, (a[1] + bb[1]) / 2)
        if mt != ct and len(cur) >= 2:
            TILES[ct]['dec'].append((d[0], d[1], d[2], d[3], start_acc, cur, d[5] if len(d) > 5 else 0)); cur = [a]; start_acc = acc
        ct = mt; cur.append(bb); acc += math.hypot(bb[0] - a[0], bb[1] - a[1])
    if len(cur) >= 2: TILES[ct]['dec'].append((d[0], d[1], d[2], d[3], start_acc, cur, d[5] if len(d) > 5 else 0))
SURF_T = STRtree([g for g in ASPH + PAVE if g.is_valid and not g.is_empty])
def free_at(x, z, gap=0.6):   # fuori da carreggiate, parcheggi, marciapiedi (poligoni reali) e binari
    i, j = int(round((x - X0) / GS)), int(round((z - Z0) / GS))
    if not (0 <= i < NX and 0 <= j < NZ and dist[j, i] - half[j, i] > gap): return False
    return len(SURF_T.query(Point(x, z).buffer(1.6), predicate='intersects')) == 0
livelli.rilevati(BRIDGES, dbt_load('sostegni'), geo.L, _VIE, walks, log); livelli.solette(BRIDGES, _VIE, log); _PILE = livelli.Pile(roads, walks, BRIDGES, TUNNELS, rails)
npl = 0
for br in BRIDGES:   # piloni ogni ~22 m dove l'impalcato è alto, spostati lungo il ponte fino a un punto libero
    ln = br['line']; L = ln.length; ss = [ln.project(Point(x, z)) for x, _, z in br['pts']]; ys = [y for _, y, _ in br['pts']]
    pl = []; nseg = max(1, int(round(L / 22.0)))
    if 'nav' in br:   # sull'acqua navigabile: una pila per lato del canale, le altre ogni 16 m, mai dentro un canale
        nseg = 0; cand = [v for a, b in br['nav'] for v in (a, b)]; cand += [v + sg * 16.0 * q for a, b in br['nav'] for v, sg in ((a, -1), (b, 1)) for q in range(1, 8)]
        for sp in cand:
            if sp < 3 or sp > L - 3 or any(a + 0.1 < sp < b - 0.1 for a, b in br['nav']): continue
            q = ln.interpolate(sp); y = float(np.interp(sp, ss, ys))
            if y - _floor(q.x, q.y) < 1.8 or any(math.hypot(q.x - p[0], q.y - p[2]) < 6 for p in pl) or not _free_ramp(q.x, q.y, 1.0): continue
            pl.append((q.x, y, q.y))
    for k in range(1, nseg) if L > 14 else []:
        for off in (0, 1.5, -1.5, 3, -3, 4.5, -4.5, 6, -6, 8, -8, 10, -10):
            sp = L * k / nseg + off
            if sp < 4 or sp > L - 4: continue
            q = ln.interpolate(sp); y = float(np.interp(sp, ss, ys))
            if y - Hat1(q.x, q.y) < 3.5: break
            if br.get('pn') and br['pn'][min(len(br['pn']) - 1, int(sp / L * len(br['pn'])))] == '1': break   # rilevato pieno
            if free_at(q.x, q.y) and _PILE.ok(q.x, q.y, y, br, 1.5 if br['hw'] == 'rail' else 1.1, Hat1(q.x, q.y)): pl.append((q.x, y, q.y)); break
    br['pl'] = pl; npl += len(pl)
log('ponti', len(BRIDGES), 'piloni', npl)
for tu in TUNNELS: tu['st'] = autostrada.imbocco(tu)
# parapetti dei ponti: mai sopra un'altra carreggiata alla stessa quota (rampe che si affiancano, raccordi, svincoli).
# Regola generale: la carreggiata resta sempre libera, quindi il parapetto si interrompe dove c'è asfalto percorribile, anche
# quello dello stesso ponte (nelle curve strette il lato interno di un tratto finiva in mezzo al seguente, gt60).
DECKS = []   # (linea, semilarghezza carreggiata, ascisse, quote, id)
for r in roads:
    if r['bridge'] or 'prof' not in r: continue
    DECKS.append((r['line'], r['w'] / 2, r['prof'][0], r['prof'][1], r['id']))
for br in BRIDGES:
    if br['hw'] == 'rail': continue
    ln = br['line']; DECKS.append((ln, br['w'] / 2 + 0.3, [ln.project(Point(x, z)) for x, _, z in br['pts']], [y for _, y, _ in br['pts']], br['id']))
for tu in TUNNELS:   # (gt60) nemmeno dentro una galleria: la passerella della darsena chiudeva l'uscita della Galleria dell'Arsenale
    ln = tu['line']; DECKS.append((ln, tu['w'] / 2, [ln.project(Point(x, z)) for x, _, z in tu['pts']], [y for _, y, _ in tu['pts']], tu['id']))
DECK_T = STRtree([d_[0] for d_ in DECKS])
def deck_block(x, z, y, own):
    for k in DECK_T.query(Point(x, z), predicate='dwithin', distance=12.0):
        ln, hwc, ss, ys, rid = DECKS[k]
        if rid == own: continue
        pt = Point(x, z)
        if ln.distance(pt) > hwc + 0.25: continue
        if abs(float(np.interp(ln.project(pt), ss, ys)) - y) < 2.2: return True
    return False
ncut = 0
for br in BRIDGES:
    hwp = br['w'] / 2 + (0.6 if br['hw'] == 'rail' else 0.8) - 0.15; runs = []
    P3 = br['pts']
    for side in (1, -1):
        cur = []
        for k in range(len(P3) - 1):
            ax, ay, az = P3[k]; bx, by, bz = P3[k + 1]; L = math.hypot(bx - ax, bz - az)
            if L < 0.05: continue
            nx, nz = -(bz - az) / L * side, (bx - ax) / L * side; n = max(1, int(L / 0.5))
            for q in range(n + (1 if k == len(P3) - 2 else 0)):
                t_ = q / n; x = ax + (bx - ax) * t_ + nx * hwp; z = az + (bz - az) * t_ + nz * hwp; y = ay + (by - ay) * t_
                e_ = br['line'].project(Point(x, z)) if br['hw'] == 'motorway' and 'ext' in br else None   # sul prolungamento della testata c'è già il guardrail della strada
                if br['line'].distance(Point(x, z)) < hwp - 0.35 or br['hw'] != 'rail' and deck_block(x, z, y, br['id']) or e_ is not None and not br['ext'][0] <= e_ <= br['line'].length - br['ext'][1]:
                    ncut += 1
                    if len(cur) >= 2: runs.append(cur)
                    cur = []
                else: cur.append((x, y, z))
        if len(cur) >= 2: runs.append(cur)
    br['pa'] = [simp3(rr_, 0.05) for rr_ in runs]
log('parapetti dei ponti: punti tolti perché sopra una carreggiata', ncut, 'autostrada', sum(autostrada.viadotto(br, WALLS) for br in BRIDGES if br['hw'] == 'motorway'), autostrada.mezzo_ponti(BRIDGES + TUNNELS, WALLS), 'spartitraffico alzati sul ciglio', autostrada.posa(WALLS, Hat1))
for br in BRIDGES:   # passerelle dove vanno anche i passanti: pedonali, senza carreggiate sotto (la mappa dei passanti è piana)
    if br['hw'] not in ('footway', 'pedestrian', 'path', 'cycleway') or br['line'].length < 8: continue
    mid_ = substring(br['line'], 3.0, br['line'].length - 3.0)
    if not any(not r['bridge'] and r['line'].distance(mid_) < r['w'] / 2 + 0.5 for r in (roads[k] for k in road_tree.query(mid_.buffer(10)))): br['cm'] = 1
log('passerelle percorse dai passanti', sum(1 for br in BRIDGES if br.get('cm')))
for br in BRIDGES:
    for t_ in set(tile_of(x, z) for x, _, z in br['pts']): TILES[t_]['bridges'].append(br)
for tu in TUNNELS:
    ln = tu['line']; ts_ = set()
    for v in np.arange(0, ln.length + 4, 4.0):
        q = ln.interpolate(min(v, ln.length))
        for ox_, oz_ in ((0, 0), (12, 0), (-12, 0), (0, 12), (0, -12)): ts_.add(tile_of(q.x + ox_, q.y + oz_))
    for t_ in ts_: TILES[t_]['tunnels'].append(tu)
for wq in WATER:
    TILES[tile_of(wq[0].centroid.x, wq[0].centroid.y)]['water'].append(wq)
for pq in PIERS:
    TILES[tile_of(pq[0].centroid.x, pq[0].centroid.y)]['piers'].append(pq)
for wl in WALLS:
    TILES[tile_of(wl[2][0][0], wl[2][0][1])]['walls'].append(wl)
for ex_ in EXITS: TILES[tile_of(ex_[0], ex_[1])].setdefault('ex', []).append(ex_)
for sp_ in SPORTS: TILES[tile_of(sp_[1], sp_[2])]['sports'].append(sp_)
for fu_ in FUEL: TILES[tile_of(fu_[0], fu_[1])]['fuel'].append(fu_)
for tl_ in TOLL: TILES[tile_of(tl_['cx'], tl_['cz'])]['toll'].append(tl_)
for ar_ in ART: TILES[tile_of(ar_[0], ar_[1])]['art'].append(ar_)
for cn in CANOPY:
    TILES[tile_of(cn[0].centroid.x, cn[0].centroid.y)]['canopy'].append(cn)
for r in roads:
    if not r['name'] and r['hw'] in ('service', 'track'): continue
    seen = set()
    for x, z in r['line'].coords:
        t_ = tile_of(x, z)
        if t_ not in seen: seen.add(t_); TILES[t_]['roads'].append(r)

ASPH_U = [g for g in ASPH if g.is_valid and not g.is_empty]; PAVE_U = [g for g in PAVE if g.is_valid and not g.is_empty]
GREEN_U = [g for g in GREEN if g.is_valid and not g.is_empty]; DIRT_U = [g for g in DIRT if g.is_valid and not g.is_empty]
SETT_U = [g for g in SETT if g.is_valid and not g.is_empty]; SETTP_U = [g for g in SETTP if g.is_valid and not g.is_empty]
trees_s = {n: STRtree(v) for n, v in (('a', ASPH_U), ('p', PAVE_U), ('g', GREEN_U), ('d', DIRT_U), ('s', SETT_U), ('q', SETTP_U))}
lists_s = {'a': ASPH_U, 'p': PAVE_U, 'g': GREEN_U, 'd': DIRT_U, 's': SETT_U, 'q': SETTP_U}
# Mappa delle superfici. Asfalto (R) e pavimentazione (G) sono DISTANZE CON SEGNO dal bordo del poligono (128 = bordo,
# +/- SDR metri = 255/0), non più la percentuale di copertura del pixel: interpolando una distanza il bordo resta una
# linea dritta e netta a qualsiasi ingrandimento, mentre la copertura a 0.39 m per pixel dava bordi sfocati e ondulati.
# Prato e sterrato (B) restano copertura: lì il passaggio morbido è giusto.
import cv2
SS = 4        # il poligono si disegna a 0.098 m per pixel, la distanza si misura lì e poi si riduce a 512
SDR = 1.2     # metri di distanza rappresentati per parte
SMRG = 2.0    # margine attorno al riquadro: il bordo di una strada appena fuori si sente anche dentro
def draw_channel(name, tb, ox, oz, sdf=False):
    ss_ = SS if sdf else 2; k = TPX * ss_ / TILE; m_ = int(round(SMRG * k)) if sdf else 0; n_ = TPX * ss_ + 2 * m_
    img = Image.new('L', (n_, n_), 0); dr = ImageDraw.Draw(img)
    def poly(g):
        if g.is_empty: return
        if g.geom_type in ('MultiPolygon', 'GeometryCollection'):
            for q in g.geoms: poly(q)
            return
        if g.geom_type != 'Polygon': return
        dr.polygon([((x - ox) * k + m_, (z - oz) * k + m_) for x, z in g.exterior.coords], fill=255)
        for it in g.interiors: dr.polygon([((x - ox) * k + m_, (z - oz) * k + m_) for x, z in it.coords], fill=0)
    tq = tb.buffer(SMRG + 0.5) if sdf else tb
    geoms = [lists_s[name][q] for q in trees_s[name].query(tq)]
    if not geoms: return Image.new('L', (TPX, TPX), 0)
    poly(unary_union(geoms).intersection(tb.buffer(SMRG + 0.5 if sdf else 2)))
    if not sdf: return img.resize((TPX, TPX), Image.BOX)
    a_ = np.asarray(img) > 127
    if not a_.any(): return Image.new('L', (TPX, TPX), 0)
    if a_.all(): return Image.new('L', (TPX, TPX), 255)
    di_ = cv2.distanceTransform(a_.astype(np.uint8), cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
    do_ = cv2.distanceTransform((~a_).astype(np.uint8), cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
    sd_ = np.where(a_, di_ - 0.5, 0.5 - do_)[m_:n_ - m_, m_:n_ - m_] / k   # metri, positivo dentro
    sd_ = sd_.reshape(TPX, ss_, TPX, ss_).mean(axis=(1, 3))
    return Image.fromarray(np.clip(np.round(128.0 + sd_ * (127.0 / SDR)), 0, 255).astype(np.uint8))

# marciapiedi rialzati: linea del cordolo (il marciapiede sta a destra del verso dei punti), larghezza, tipo
# (0 lastre grigie, 1 vecchie piastrelle arancioni rigate); si interrompono dove entrano altre strade e sui passi carrai
SIDEWALKS = []
for r, sgn, s0, s1, d0, w_ in SW_STRIPS:
    ln = r['line']; kind = 1 if (r['urban'] and r['hw'] not in ('primary', 'trunk') and hr(r['id'], 'swo') < 0.25) else 0
    ss = list(np.arange(s0, s1, 1.0)) + [s1]
    oth = [roads[k] for k in road_tree.query(ln.buffer(d0 + w_ + 8)) if roads[k] is not r and not roads[k]['bridge']]
    cur = []
    def flush():
        global cur
        if len(cur) >= 2:
            pts = list(LineString(cur if sgn > 0 else cur[::-1]).simplify(0.02).coords)
            if LineString(pts).length >= 2.5: SIDEWALKS.append((kind, round(w_ + 0.1, 2), pts))
        cur = []
    for s in ss:
        q = ln.interpolate(s); tx, tz = tangent(ln, s)
        kx, kz = q.x - tz * sgn * d0, q.y + tx * sgn * d0
        mx, mz = q.x - tz * sgn * (d0 + w_ / 2), q.y + tx * sgn * (d0 + w_ / 2)
        pm = Point(mx, mz); tv_ = LineString([(kx, kz), (2 * mx - kx, 2 * mz - kz)])   # tutta la larghezza, non solo la mezzeria: un angolo di marciapiede restava in mezzo all'incrocio (gt60)
        if any(o['hw'] != 'track' and o['line'].distance(pm) < o['w'] / 2 + 0.6 or o['line'].distance(tv_) < o['w'] / 2 + 0.15 for o in oth): flush(); continue
        cur.append((kx, kz))
    flush()
log('marciapiedi rialzati', len(SIDEWALKS), 'di cui piastrelle arancioni', sum(1 for s_ in SIDEWALKS if s_[0] == 1))
for sw_ in SIDEWALKS:
    for ch in [sw_[2][i:i + 16] for i in range(0, len(sw_[2]) - 1, 15)]:
        if len(ch) >= 2: TILES[tile_of(*ch[0])].setdefault('sw', []).append((sw_[0], sw_[1], ch))
def R1(v, n=2): return round(float(v), n)
def front_room(b, k, e):
    """spazio libero davanti a un lato di palazzo, in decimetri (0..30): fin dove possono sporgere tende e insegne
    senza finire sulla carreggiata o contro il palazzo di fronte"""
    ring = list(b['P'].exterior.coords)[:-1]
    (ax, az), (bx, bz) = ring[k], ring[(k + 1) % len(ring)]
    nx_, nz_ = e['n']; room = 3.0
    for t_ in (0.2, 0.5, 0.8):
        px, pz = ax + (bx - ax) * t_, az + (bz - az) * t_
        p0 = Point(px + nx_ * 0.3, pz + nz_ * 0.3)
        for kk in road_tree.query(p0.buffer(12)):
            rr = roads[kk]
            if rr['bridge'] or rr.get('tunnel'): continue
            room = min(room, rr['line'].distance(p0) + 0.3 - rr['w'] / 2)
        probe = LineString([(px + nx_ * 0.3, pz + nz_ * 0.3), (px + nx_ * 3.2, pz + nz_ * 3.2)])
        for bi in bld_tree.query(probe):
            if BLD[bi] is b or _sospeso(BLD[bi]): continue
            d_ = BLD[bi]['P'].distance(p0)
            if d_ < 3.0: room = min(room, d_ + 0.3 - 0.4)
    return int(round(max(0.0, room) * 10))
_stesso('scrittura dei riquadri')
meta_tiles = []
far_b = []
log('scrivo i riquadri'); HFINE = ndimage.binary_dilation(ROADFLAT, iterations=1)
LCcol = np.array([[178, 170, 150], [72, 92, 52], [112, 118, 70], [138, 132, 84], [216, 200, 160], [140, 136, 128], [150, 128, 96], [196, 196, 186], [170, 160, 140], [118, 132, 74]], np.uint8)
for tj in range(NTZ):
    for ti in range(NTX):
        ox, oz = X0 + ti * TILE, Z0 + tj * TILE
        i0, j0 = ti * CPT, tj * CPT
        Ht = H[j0:j0 + CPT + 1, i0:i0 + CPT + 1]
        st = SEA[j0:j0 + CPT + 1, i0:i0 + CPT + 1]
        if st.all() and (ti, tj) not in TILES: continue
        tb = box(ox, oz, ox + TILE, oz + TILE)
        TD = TILES.get((ti, tj)) or dict(b=[], trees=[], cars=[], props=[], umb=[], dec=[], zeb=[], bridges=[], water=[], piers=[], roads=[])
        out = dict(i=ti, j=tj, ox=ox, oz=oz)
        # quote in ventesimi di metro; sotto le strade col decimale (5 mm): arrotondate a 5 cm l'asfalto era zigrinato (gt60)
        out['h'] = [(lambda q: int(q) if q == int(q) else q)(round(float(v) * 20, 1)) if f else int(round(v * 20)) for v, f in zip(Ht.ravel(), HFINE[j0:j0 + CPT + 1, i0:i0 + CPT + 1].ravel())]
        out['lc'] = ''.join('0123456789'[v] for v in LC[j0:j0 + CPT + 1, i0:i0 + CPT + 1].ravel())
        bl = []
        for b in TD['b']:
            ring = list(b['P'].exterior.coords)[:-1]
            po = b.get('por'); child_ = (po is not None and po['par'] is not None) or bool(b.get('psub'))
            # un palazzo col portico ha un tetto solo, sul corpo principale; gli altri suoi corpi non ne hanno
            rv, rk_ = ([], 0 if b['rkind'] == 'flat' else 1) if child_ else roof_mesh(b)
            ed = []
            for k_, e in enumerate(b['edges']):
                rec_e = [e['gf'], e['sign'], 1 if (e['road'] is not None or e.get('ped')) else 0]
                if po is not None or b.get('lift') is not None: ed.append([5, 0, 0]); continue   # corpo sospeso: niente piano terra, niente negozi
                if e.get('shops') or e['gf'] in (1, 4) or e.get('por'):
                    # negozi del lato: [nome, posizione 0..1, colore, tipo OSM (con ! = solo insegna)]; poi lo spazio libero davanti, in decimetri
                    rec_e.append([[n_, R1(t_, 3), c_, k2_] for n_, t_, c_, k2_ in sorted(e['shops'], key=lambda q: q[1])] if e.get('shops') else 0)
                    rec_e.append(0 if e.get('por') else front_room(b, k_, e))
                    if e.get('por'): rec_e.append(int(round(e['por'] * 10)))   # muro di fondo di un portico: quota del soffitto, in decimetri
                ed.append(rec_e)
            rec = dict(id=b['id'], r=[R1(v) for xz in ring for v in xz], y0=b['base'], y1=b['eave'], fh=b['fh'], c=b['col'], g=b['gfc'] if b['gfc'] is not None else b['col'],
                       s=b['sh'], u=b['uf'], k=b['kind'], rc=b['rcol'], rk=rk_, ed=ed, rv=[R1(v) for p3 in rv for v in p3])
            if b.get('hinted'): rec['hint'] = 1
            if b.get('lift') is not None: rec['lf'] = 1
            if po is not None:   # corpo sopra un portico: [stile, quota del piede, classe di ogni lato, piani d'altezza, profondità]
                rec['pz'] = [po['sty'], R1(po['g']), po['ecl'], po['k'], R1(po['depth'], 1)]
                if po.get('va'): rec['pz'].append([[q_, R1(s), R1(w_)] for q_, s, w_ in po['va']])   # varchi: [lato, metri dall'inizio del lato]
                if po['par'] is not None: rec['pp'] = po['par']['id']
            if b.get('tower'): rec['tw'] = b['tower']
            if b['street']: rec['st'] = b['street']
            bl.append(rec)
            if child_: continue   # da lontano il palazzo è un blocco solo
            if b.get('P0') is not None: ring = list(b['P0'].exterior.coords)[:-1]
            far_b.append([[R1(v, 1) for xz in ring for v in xz], R1(b['base'], 1), R1(b['eave'] + (0.8 if b['rkind'] == 'hip' else 0), 1), b['col'], b['rcol'], ti, tj])
        out['b'] = bl
        out['trees'] = [[R1(x), R1(z), t, R1(s)] for x, z, t, s in TD['trees']]
        out['cars'] = [[R1(x), R1(z), R1(a, 3), c, k] for x, z, a, c, k in TD['cars']]
        out['props'] = [[R1(x), R1(z), R1(a, 2), k] for x, z, a, k in TD['props']]
        out['umb'] = [[R1(x), R1(z), c] for x, z, c in TD['umb']]
        out['dec'] = [[c, w, dl, gl, R1(ph), [R1(v) for xz in pts for v in xz], dk] for c, w, dl, gl, ph, pts, dk in TD['dec']]
        out['zeb'] = [[R1(x), R1(z), R1(a, 3), R1(w, 1)] for x, z, a, w in TD['zeb']]
        if TD.get('tunnels'):
            out['tu'] = [dict(id=tu['id'], w=tu['w'], n=tu['name'], wl=tu['wl'], wr=tu['wr'], cp=tu.get('cp', [0, 0]), st=tu['st'], **({'vh': tu['vh']} if tu.get('vh') else {}), p=[R1(v, 2 + q % 2) for p3 in tu['pts'] for q, v in enumerate(p3)]) for tu in TD['tunnels']]
        hh_ = HOLE[j0:j0 + CPT, i0:i0 + CPT]
        if hh_.any(): out['ho'] = [int(v) for v in np.flatnonzero(hh_.ravel())]
        out['br'] = [dict(id=br['id'], hw=br['hw'], w=br['w'], p=[R1(v, 2 + q % 2) for p3 in br['pts'] for q, v in enumerate(p3)], pl=[R1(v) for p3 in br['pl'] for v in p3], pa=[[R1(v) for p3 in run for v in p3] for run in br['pa']], **({k_: br[k_] for k_ in ('sl', 'sp', 'pn') if br.get(k_)}), **({'cm': 1} if br.get('cm') else {})) for br in TD['bridges']]
        out['wa'] = []
        # fiumi: celle di 2.5 m ritagliate sull'alveo, quota per vertice (l'acqua scende verso il mare)
        tb = box(X0 + ti * TILE, Z0 + tj * TILE, X0 + (ti + 1) * TILE, Z0 + (tj + 1) * TILE)
        rv_ = RIVER.intersection(tb) if RIVER.intersects(tb) else None
        rv = []
        if rv_ is not None and not rv_.is_empty:
            shapely.prepare(rv_)
            xs_ = X0 + ti * TILE + np.arange(CPT) * GS; zs_ = Z0 + tj * TILE + np.arange(CPT) * GS
            cells = [box(x, z, x + GS, z + GS) for z in zs_ for x in xs_]
            hit = shapely.intersects(rv_, cells)
            for cb, h_ in zip(cells, hit):
                if not h_: continue
                pc = cb if shapely.contains(rv_, cb) else cb.intersection(rv_)
                if pc.is_empty: continue
                for pp in (pc.geoms if hasattr(pc, 'geoms') else [pc]):
                    if pp.geom_type != 'Polygon' or pp.area < 0.05: continue
                    for tr in tri_poly(pp):
                        a_ = np.array(tr); ys_ = water_y(a_[:, 0], a_[:, 1])
                        for (x, z), y in zip(tr, ys_): rv += [R1(x), R1(float(y)), R1(z)]
        if rv: out['rv'] = rv
        for p, hq, pool in TD['water']:
            tri = []
            for t in tri_poly(p if p.geom_type == 'Polygon' else max(p.geoms, key=lambda q: q.area)):
                tri += [R1(v) for x, z in t for v in (x, z)]
            out['wa'].append([R1(hq), pool, tri])
        out['pi'] = []
        for p, kind in TD['piers']:
            pp = p if p.geom_type == 'Polygon' else max(p.geoms, key=lambda q: q.area)
            tri = []
            for t in tri_poly(pp): tri += [R1(v) for x, z in t for v in (x, z)]
            out['pi'].append([kind, [R1(v) for xz in list(pp.exterior.coords)[:-1] for v in xz], tri])
        out['wl'] = [[k, R1(h, 2), [R1(v) for xz in pts for v in xz], R1(w, 2)] + ([int(f_[0] or 0)] + [int(v) for v in f_[1:]] if f_ else []) for k, h, pts, w, *f_ in TD.get('walls', [])]
        if TD.get('sw'): out['sw'] = [[k, w, [R1(v) for xz in pts for v in xz]] for k, w, pts in TD['sw']]
        if TD.get('ex'): out['ex'] = [[R1(x), R1(z), R1(a, 2), R1(y), nm, sub] for x, z, a, y, nm, sub in TD['ex']]
        out['sp'] = [[k, R1(cx), R1(cz), R1(a, 4), R1(L), R1(W), c, c2, n] for k, cx, cz, a, L, W, c, c2, n, ar in sorted(TD.get('sports', []), key=lambda q: -q[9])]
        if TD.get('toll'):   # caselli: centro, verso, larghezza, quota, nome, passo delle corsie, profondità della pensilina (0 = senza), semilunghezza delle isole, centro delle corsie, corsie [scarto, verso, 0 biglietto / 1 carte]
            out['tl'] = [[R1(t_['cx']), R1(t_['cz']), R1(t_['a'], 4), R1(t_['W']), R1(t_['y']), t_['name'].upper(), R1(t_['m']), R1(t_['D']), R1(t_['isl']), R1(t_['cen']), [list(l_) for l_ in t_['lanes']]] for t_ in TD['toll']]
        out['fu'] = [[R1(cx), R1(cz), R1(a, 4), R1(L), R1(W), R1(y), c, c2, tx, [R1(v, 3) for q in isl for v in q], [R1(v) for v in tot] if tot else []]
                     for cx, cz, a, L, W, y, c, c2, tx, isl, tot in TD.get('fuel', [])]
        out['ar'] = [[R1(x), R1(z), R1(a, 2), t, c] for x, z, a, t, c in TD.get('art', [])]
        if FT.get((ti, tj)): out['ft'] = FT[(ti, tj)]   # sostegni, funi, cupole, frontoni (js/fonti.js)
        out['cn'] = []
        for p, y in TD.get('canopy', []):
            tri = []
            for t in tri_poly(p): tri += [R1(v) for x, z in t for v in (x, z)]
            out['cn'].append([R1(y), [R1(v) for xz in list(p.exterior.coords)[:-1] for v in xz], tri])
        out['rd'] = []
        for r in TD['roads']:
            ln = r['line'].intersection(tb.buffer(30))
            if ln.is_empty: continue
            parts = [ln] if ln.geom_type == 'LineString' else [g for g in getattr(ln, 'geoms', []) if g.geom_type == 'LineString']
            for g in parts:
                out['rd'].append([r['name'], r['rank'], R1(float(np.median(r['hw2'])), 1), 1 if r['oneway'] else 0, [R1(v, 1) for xz in g.coords for v in xz]] + ([1] if r['tags'].get('access') in ('private', 'no') else []))
        # mappa superfici
        chans = [draw_channel('a', tb, ox, oz, True), draw_channel('p', tb, ox, oz, True), draw_channel('g', tb, ox, oz)]
        dimg = draw_channel('d', tb, ox, oz)
        # prato e sterrato nel canale B attorno al neutro: 128 niente, verso 255 prato, verso 0 sterrato. Prima lo sterrato
        # era "B a metà" e ogni bordo di prato, sfumando da 255 a 0, passava per quel valore: un anello color terra attorno
        # a ogni aiuola.
        g_ = np.array(chans[2]).astype(np.int32); d_ = np.array(dimg).astype(np.int32)
        bch = np.where(g_ > 0, 128 + (g_ * 127) // 255, 128 - (d_ * 128) // 255).clip(0, 255).astype(np.uint8)
        if (ti, tj) in ORTO_CLS:   # prati e aiuole misurati sull'ortofoto, fuori da asfalto e marciapiedi
            C_ = np.asarray(Image.fromarray(ORTO_CLS[(ti, tj)]).resize((TPX, TPX), Image.NEAREST))
            fuori = (np.array(chans[0]) < 96) & (np.array(chans[1]) < 96)   # ad almeno 0.3 m da asfalto e pavimentazione
            bch = np.where((C_ == 1) & fuori, 255, bch).astype(np.uint8)
            # sotto le chiome: prato se gli alberi sono radi, sottobosco dov'è fitto (tools/bosco.py). I sentieri sterrati restano (gt61)
            bo_ = np.asarray(Image.fromarray(terreno_bosco.bosco(terreno_bosco.fitto(ORTO_CLS, ti, tj, TILE)).astype(np.float32)).resize((TPX, TPX), Image.BILINEAR))
            ch_ = ndimage.binary_erosion(C_ == 2, iterations=2) & fuori
            bch = np.where(ch_ & (bo_ < 0.5), np.maximum(bch, (128 + 127 * (1 - bo_)).astype(np.uint8)), np.where(ch_ & (bch >= 128), (128 + 127 * (1 - bo_)).astype(np.uint8), bch)).astype(np.uint8)
        # sotto asfalto e pavimentazione il canale B non serve a prato e sterrato: lì vale 0 = lastricato, altrimenti neutro
        am_ = np.array(chans[0]) >= 128; pm_ = np.array(chans[1]) >= 128
        bch = np.where(am_ | pm_, np.maximum(bch, 128), bch).astype(np.uint8)
        if SETT_U and trees_s['s'].query(tb).size: bch[am_ & (np.array(draw_channel('s', tb, ox, oz)) > 127)] = 0      # carreggiate lastricate
        if SETTP_U and trees_s['q'].query(tb).size: bch[(am_ | pm_) & (np.array(draw_channel('q', tb, ox, oz)) > 127)] = 0   # vie pedonali lastricate
        Image.merge('RGB', (chans[0], chans[1], Image.fromarray(bch))).save(os.path.join(OUT, 't', f'{ti}_{tj}.png'), optimize=True)
        json.dump(out, open(os.path.join(OUT, 't', f'{ti}_{tj}.json'), 'w'), separators=(',', ':'))
        meta_tiles.append([ti, tj, len(bl), 1 if st.all() else 0])
    log('riga', tj, '/', NTZ)

# ------------------------------------------------------------------ mondo lontano + mappa colore
log('lontano')
FS = 20.0; fk = int(FS / GS)
Hf = H[::fk, ::fk]
far = dict(step=FS, nx=Hf.shape[1], nz=Hf.shape[0], h=[int(round(v * 10)) for v in Hf.ravel()], b=far_b)
json.dump(far, open(os.path.join(OUT, 'far.json'), 'w'), separators=(',', ':'))
# le immagini della mappa (data/map/) e il mondo lontano si fanno dopo,
# dai riquadri appena scritti: python3 tools/spianate.py (campi di volo, gt59), python3 tools/mappa.py e per ultimo python3 tools/lontano.py (gt60)

# ------------------------------------------------------------------ meta
def place(name, x, z, a=0.0):
    return dict(n=name, x=R1(x), z=R1(z), a=R1(a, 3))
places = []
sp = next((h for h in HINTS if h['id'] == 'piazza-dei-mille-1'), None)
spawn = None
if sp:
    r = nearest_road(sp['x'], sp['z'])
    s = r['line'].project(Point(sp['x'], sp['z'])); p = r['line'].interpolate(s)
    a = r['line'].interpolate(max(0, s - 1)); b2 = r['line'].interpolate(min(r['line'].length, s + 1))
    ang = math.atan2(b2.x - a.x, b2.y - a.y)
    hx, hz = math.sin(math.radians(sp['h'])), -math.cos(math.radians(sp['h']))
    if math.sin(ang) * hx + math.cos(ang) * hz < 0: ang += math.pi
    spawn = place('Piazza dei Mille', p.x, p.y, ang)
    places.append(spawn)
CURATED = [('Lungomare degli Artisti', -900, 1250), ('Piazza della Concordia', -832, 1075), ('Piazza del Popolo (Albissola M.)', -824, 1132),
           ('Passeggiata Montale (Albisola Capo)', 300, 860), ('Corso Filippo Ferrari', 204, 710), ('Via Giuseppe Garibaldi', -177, 789),
           ('Via dei Conradi', -105, 568), ('Corso Mazzini', -186, 283), ('Piazza della Libertà (Albisola Sup.)', -228, -220),
           ('Piazza San Nicolò', -357, -280), ('Viale Matteotti', -500, 995), ('Corso Bigliati', -1186, 1678), ('Monte Ellera', -600, -1500)]
# Savona e Celle Ligure (coordinate geografiche)
for nm_, lo_, la_ in (('Savona – Piazza Sisto IV', 8.4812, 44.3085), ('Savona – Via Paleocapa', 8.4827, 44.3094), ('Savona – Torretta e Darsena', 8.4836, 44.3063),
                      ('Savona – Fortezza del Priamar', 8.4768, 44.3047), ('Savona – Corso Italia', 8.4793, 44.3076), ('Savona – Lungomare Matteotti', 8.4735, 44.3033),
                      ('Celle Ligure – Lungomare', 8.5465, 44.3424), ('Celle Ligure – Centro', 8.5450, 44.3433), ('Celle Ligure – Piani di Celle', 8.5590, 44.3470)):
    x_, z_ = geo.L(lo_, la_); CURATED.append((nm_, x_, z_))
for k_, (lo_, la_, tg) in N.items():
    if tg.get('place') in ('village', 'hamlet', 'suburb', 'neighbourhood', 'quarter') and tg.get('name') in ('Luceto', 'Grana', 'Vigo', 'Capo Torre', 'Ellera', 'Valloria', 'Poggio del Sole', 'Olivetta', 'Ravezza'):
        x, z = NP[k_]
        if -1300 < x < 1500 and -2800 < z < 2800: CURATED.append((tg['name'], x, z))
for nm, rx, rz in CURATED:
    r = nearest_road(rx, rz, 250)
    if r is None: continue
    s = r['line'].project(Point(rx, rz)); p = r['line'].interpolate(s)
    a = r['line'].interpolate(max(0, s - 1)); b2 = r['line'].interpolate(min(r['line'].length, s + 1))
    places.append(place(nm, p.x, p.y, math.atan2(b2.x - a.x, b2.y - a.y)))
for k_, (lo_, la_, tg) in N.items():
    if tg.get('railway') == 'station' and tg.get('name') in ('Albisola', 'Savona', 'Celle Ligure'):
        x, z = NP[k_]; r = nearest_road(x, z, 80)
        if r:
            p = r['line'].interpolate(r['line'].project(Point(x, z))); places.append(place('Stazione di ' + tg['name'], p.x, p.y, 0))
# mondo: versione della mappa, scritta anche nei salvataggi (js/vecchi.js): da alzare a ogni mondo rigenerato e pubblicato
meta = dict(v=1, mondo=60, origin=dict(lat=geo.LAT0, lng=geo.LNG0), tile=TILE, gs=GS, tpx=TPX, x0=X0, z0=Z0, ntx=NTX, ntz=NTZ, tiles=meta_tiles,
            spawn=spawn or place('Centro', 0, 0), places=places,
            hints=[dict(id=h['id'], x=R1(h['x']), z=R1(h['z'])) for h in HINTS if not h['facade']],
            profiles={k: dict(n=v['n'], c=v['c'][:12], shop=v['shop'], trees=dict(v['trees']), park=dict(v['park'])) for k, v in STREET_PROFILE.items()},
            stats=dict(buildings=len(BLD), hinted=sum(1 for b in BLD if b['hinted']), trees=len(TREES), cars=len(CARS), roads=len(roads)))
json.dump(meta, open(os.path.join(OUT, 'meta.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
log('fatto', meta['stats'])
