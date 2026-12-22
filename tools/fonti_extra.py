"""Fonti aperte usate in più dal costruttore del mondo (gt56): quello che OSM e il DB Topografico sanno e prima si buttava.

- edifici: altezza di quelli senza misura dalla mediana dei vicini rilevati, uso dichiarato in OSM (un liceo grande e basso
  non è un capannone), luoghi simbolo (tabella LUOGHI: aspetto da fonti scritte);
- arredo: idranti, fontanelle, specchi, cippi, cabine, tavoli, edicole votive, fanali del porto...; panchine, fermate,
  semafori e cartelli girati verso la strada o verso chi arriva, non a caso;
- lampioni: niente dove OSM dice lit=no, niente doppioni accanto a quelli veri, anche lungo i vialetti illuminati;
- elettrodotti e funivia del carbone: sostegni e funi alla quota rilevata (DB Topografico, strati tralicci/linee_el/teleferica).
"""
import json, math, os, collections
import numpy as np
from shapely import STRtree
from shapely.geometry import Point, Polygon, LineString
from shapely.ops import unary_union
import geo

# ------------------------------------------------------------------ edifici
BASSI = ('shed', 'garage', 'garages', 'greenhouse', 'kiosk', 'hut', 'service')
ABITATI = {'apartments', 'house', 'residential', 'detached', 'terrace', 'dormitory', 'hotel', 'civic', 'public', 'school', 'university', 'college',
           'hospital', 'office', 'train_station', 'government', 'palace', 'villa', 'kindergarten', 'monastery', 'convent'}
CIVILI = {'townhall', 'school', 'university', 'college', 'kindergarten', 'courthouse', 'police', 'library', 'hospital', 'clinic', 'theatre',
          'arts_centre', 'community_centre', 'post_office', 'social_facility', 'nursing_home', 'monastery'}
CULTO = {'church', 'cathedral', 'chapel', 'basilica', 'monastery_church'}

# Luoghi simbolo: chiave = way OSM o nome (per le relazioni). h = altezza sul suolo (solo se una fonte la dà), kind/uf = famiglia di facciata,
# cima = (forma, altezza in rapporto al raggio, colore) posata sul tetto. Il resto resta com'è rilevato.
LUOGHI = {
    ('way', 203050553): dict(n='Torre della darsena', h=65.0, kind='vetro', uf=8, piani=17, col='#e9e7e1', piatto=1),
    ('way', 203049874): dict(n='Crescent', h=20.2, kind='condo', uf=3, piani=5, col='#dabd84', piatto=1),                 # portico e 5 piani, pietra ocra e parapetti di vetro
    ('way', 203049193): dict(n='Grattacielo Leon Pancaldo', kind='condo', uf=2, piani=16, col='#ab9c86', piatto=1),       # 16 piani, 1938-41, pietra color sabbia
    ('way', 203050740): dict(n='Villa Faraggiana', kind='condo', uf=0, col='#9c3f35'),                                    # rosso cupo, stucchi chiari
    ('nome', 'Comune di Savona'): dict(n='Palazzo Civico', kind='condo', uf=2, col='#e4ddcc', piatto=1),                             # marmo chiaro
    ('way', 203049951): dict(n='Torre del Brandale', kind='chiesa', uf=4, col='#b7a294', piatto=1),                        # intonaco grigio rosato
    ('way', 203048686): dict(n='Palazzo degli Anziani', kind='chiesa', uf=4, col='#cbaa9b'),                              # muro rosa quasi cieco
    ('way', 27473424): dict(n='Mercato Civico', kind='industria', uf=5, col='#bd6b57', piatto=1),                         # rosso mattone, due piani
    ('way', 203048951): dict(n='Palazzo di Giustizia', kind='condo', uf=2, col='#cfc6b3', piatto=1),                      # lama di cemento dietro la vetrata
    ('way', 203048911): dict(n='Palazzo Della Rovere', kind='storico', uf=0, col='#c6baa6', piatto=1),                     # fronte su via Pia
    ('way', 368946124): dict(n='Palacrociere 2', kind='vetro', uf=8, piani=2, col='#dfe3e4', piatto=1),
    ('nome', 'Palacrociere'): dict(n='Palacrociere', kind='vetro', uf=8, piani=3, col='#e8e8e4', piatto=1),               # acciaio e pareti vetrate
}
# cupole e cuspidi: punto (lng, lat) dentro il corpo del rilievo che le porta
CIME = [
    dict(n='Duomo di Savona', p=(8.482078, 44.307467), forma='cupola', k=0.95, col=0x7d8f8a),
    dict(n='San Nicolò (campanile)', p=(8.508988, 44.340090), forma='cupola', k=0.60, col=0x4f8f7a),   # cupolino ribassato in ceramica
    dict(n='San Michele (campanile)', p=(8.543949, 44.346461), forma='cuspide', k=2.6, col=0xa85a40),
]

def _simili(P, lista, tree, min_=0.5):
    """voci (poligono, dato) che coprono almeno min_ di P o ne sono coperte altrettanto"""
    out = []
    for k in tree.query(P):
        g, d = lista[int(k)]; a = g.intersection(P).area
        if a > min_ * P.area: out.append((a, d, g))
    return [(d, g) for a, d, g in sorted(out, key=lambda q: -q[0])]

def prepara_edifici(BLD, WAYS, RELPOLY, poly_of_way, Hat, num, log):
    """Prima dello stile: b['civile'] / b['culto'] dagli usi OSM, b['luogo'] dalla tabella, b['h'] stimata dai vicini."""
    voci = []
    for w, (nds, tg) in WAYS.items():
        if not ('building' in tg or 'amenity' in tg or 'tourism' in tg or ('way', w) in LUOGHI): continue
        p = poly_of_way(w)
        if p is not None and p.area >= 12: voci.append((p, (('way', w), tg)))
    for tg, p in RELPOLY:
        if 'building' in tg or 'amenity' in tg or 'tourism' in tg: voci.append((p, (('rel', 0), tg)))
    if not voci: return
    tree = STRtree([v[0] for v in voci]); C = collections.Counter()
    for b in BLD:
        P = b['P0'] if b.get('P0') is not None else b['P']
        for (key, tg), g in _simili(P, voci, tree):
            bt, am = tg.get('building'), tg.get('amenity'); stretto = g.area < 3 * P.area   # un campus intero non dice che cos'è ogni corpo
            if bt in CULTO or am == 'place_of_worship' and bt: b['culto'] = 1
            if bt in ABITATI or stretto and (am in CIVILI or tg.get('tourism') in ('hotel', 'guest_house', 'museum')): b['civile'] = 1
            lu = LUOGHI.get(key) or (LUOGHI.get(('nome', tg.get('name'))) if bt else None)
            if lu and not b.get('luogo'): b['luogo'] = lu; C[lu['n']] += 1
    # altezze: chi non ha misura prende la mediana dei palazzi rilevati lì attorno con una pianta di grandezza simile
    noti = [(b['P'].centroid.x, b['P'].centroid.y, b['P'].area, b['gronda'] - float(Hat(*np.array(b['P'].exterior.coords).T).min())) for b in BLD
            if b['src'] == 'ctr' and not b.get('por') and not b.get('sub') and b['P'].area >= 12 and 'culto' not in b['uso']]
    noti = np.array([q for q in noti if 2.4 <= q[3] <= 70]); n_ = 0
    if len(noti) > 50:
        from scipy.spatial import cKDTree
        K = cKDTree(noti[:, :2])
        for b in BLD:
            tg = b.get('osmtags')
            if b['src'] != 'osm' or not tg or tg.get('building') in BASSI or num(tg.get('height')) or num(tg.get('building:levels')): continue
            A = b['P'].area; c = b['P'].centroid; d, i = K.query((c.x, c.y), k=min(60, len(noti)), distance_upper_bound=150)
            v = [noti[j, 3] for dd, j in zip(d, i) if np.isfinite(dd) and A / 1.8 < noti[j, 2] < A * 1.8][:7]
            if len(v) < 3:
                m_ = (noti[:, 2] > A / 1.6) & (noti[:, 2] < A * 1.6); v = noti[m_, 3]
                if len(v) < 3: continue
            b['h'] = float(np.median(v)); b['hst'] = 1; n_ += 1
    log('fonti: altezze stimate dai vicini', n_, 'edifici civili', sum(1 for b in BLD if b.get('civile')), 'luoghi', dict(C))

def luoghi(BLD, LANDMARK_B, hexi, log):
    """Dopo lo stile e i monumenti: applica la tabella LUOGHI. I corpi sospesi seguono il palazzo a cui appartengono."""
    n = 0
    for b in BLD:
        lu = b.get('luogo')
        if not lu or b['kind'] in ('torre', 'fortezza'): continue
        figlio = b.get('por') or b.get('sub') or b.get('lift') is not None
        if lu.get('h') and not figlio: b['h'] = lu['h']; b['eave'] = round(b['base'] + lu['h'], 2)
        b['kind'] = lu['kind']; b['uf'] = lu['uf']
        if lu.get('col'): b['col'] = hexi(lu['col'])
        if lu.get('piani') and not figlio: b['fh'] = round(b['h'] / lu['piani'], 3)
        if lu.get('piatto') and b.get('rkind') != 'flat': b['rkind'] = 'flat'; b['rcol'] = 0xb9b4aa
        n += 1
    log('fonti: luoghi simbolo ridisegnati', n)

def cime(BLD, log):
    """cupole, cupolini e cuspidi: (forma, x, z, quota, raggio, altezza, colore)"""
    out = []
    T = STRtree([b['P'] for b in BLD])
    for c in CIME:
        q = Point(*geo.L(*c['p'])); hit = [BLD[int(k)] for k in T.query(q.buffer(3)) if BLD[int(k)]['P'].distance(q) < 3 and BLD[int(k)]['P'].area < 300]   # il tamburo o la cella, mai la navata
        if not hit: continue
        b = max(hit, key=lambda b_: b_['eave']); g = b['P'].centroid; r = math.sqrt(b['P'].area / math.pi) * 0.93
        b['rkind'] = 'flat'; out.append((c['forma'], g.x, g.y, b['eave'], r, r * c['k'], c['col']))
    log('fonti: cupole e cuspidi', len(out)); return out

def timpani(LANDMARK_B, WAYS, poly_of_way, log):
    """frontone triangolare sulla facciata dei teatri: il lato (del rettangolo che lo contiene) rivolto alla piazza più vicina"""
    out = []; PZ = []
    for w, (nds, tg) in WAYS.items():
        if tg.get('place') == 'square' or (tg.get('name') or '').startswith('Piazza') and tg.get('building') is None:
            p = poly_of_way(w)
            if p is not None and p.area > 200: PZ.append(p)
    for b in LANDMARK_B:
        if b['kind'] != 'teatro' or b.get('por') or b.get('sub') or b['P'].area < 600: continue
        pz = min(PZ, key=lambda p: p.distance(b['P']), default=None)
        if pz is None or pz.distance(b['P']) > 40: continue
        R = list(b['P'].minimum_rotated_rectangle.exterior.coords); q, c = pz.centroid, b['P'].centroid
        (x0, z0), (x1, z1) = min(zip(R, R[1:]), key=lambda e: math.hypot((e[0][0] + e[1][0]) / 2 - q.x, (e[0][1] + e[1][1]) / 2 - q.y))
        # il frontone sta sull'avancorpo: il tratto di pianta che tocca quel lato (o la parte centrale se la pianta lo tocca quasi tutto)
        l = math.hypot(x1 - x0, z1 - z0) or 1; ux, uz = (x1 - x0) / l, (z1 - z0) / l
        sv = [(x - x0) * ux + (z - z0) * uz for x, z in b['P'].exterior.coords if abs((z - z0) * ux - (x - x0) * uz) < 0.8]
        s0, s1 = (min(sv), max(sv)) if len(sv) > 1 and 0.3 * l < max(sv) - min(sv) < 0.9 * l else (0.18 * l, 0.82 * l)
        xa, za, xb, zb = x0 + ux * s0, z0 + uz * s0, x0 + ux * s1, z0 + uz * s1
        L = math.hypot(xb - xa, zb - za) or 1; nx, nz = -(zb - za) / L, (xb - xa) / L
        if (c.x - xa) * nx + (c.y - za) * nz < 0: nx, nz = -nx, -nz       # verso l'interno
        out.append(('timpano', xa, za, xb, zb, b['eave'], L * 0.16, nx * 2.5, nz * 2.5, b['col']))
    log('fonti: frontoni', len(out)); return out

# ------------------------------------------------------------------ arredo
TIPI = ['idrante', 'fontanella', 'specchio', 'armadio', 'cippo_km', 'telefono', 'buca_lettere', 'pannello_info', 'edicola_votiva', 'lapide',
        'tavolo_picnic', 'distributore_bibite', 'colonnina_auto', 'fanale_rosso', 'fanale_verde', 'croce', 'palina_bus']   # in coda a PROP_T, stesso ordine in js/models.js
SUL_BORDO = ('specchio', 'cippo_km', 'palina_bus', 'idrante', 'armadio')   # se cadono in carreggiata si spostano sul bordo

def _tipo(tg):
    g = tg.get; am, mm = g('amenity'), g('man_made')
    if g('indoor') == 'yes' or g('level') not in (None, '0'): return None
    if g('emergency') == 'fire_hydrant': return 'idrante' if g('fire_hydrant:type') in (None, 'pillar') else None
    if am == 'drinking_water' or mm == 'water_tap' and g('drinking_water') != 'no': return 'fontanella'
    if g('highway') == 'traffic_mirror': return 'specchio'
    if mm == 'street_cabinet': return 'armadio'
    if g('highway') == 'milestone': return 'cippo_km'
    if am == 'telephone': return 'telefono'
    if am == 'post_box': return 'buca_lettere'
    if am == 'vending_machine': return 'meter' if g('vending') == 'parking_tickets' else 'distributore_bibite' if g('vending') in ('drinks', 'sweets', 'food', 'coffee', 'cigarettes') else None
    if am == 'charging_station': return 'colonnina_auto'
    if am == 'bicycle_parking': return 'bike'
    if g('tourism') == 'information' and g('information') in ('board', 'map', None): return 'pannello_info'
    if g('historic') == 'wayside_shrine': return 'edicola_votiva'
    if g('historic') == 'wayside_cross' or mm == 'cross': return 'croce'
    if g('historic') in ('memorial', 'monument') and g('memorial') not in ('plaque', 'stolperstein', 'plate'): return 'lapide'
    if g('leisure') == 'picnic_table': return 'tavolo_picnic'
    s = g('seamark:type') or ''
    if s in ('light_minor', 'light_major', 'beacon_lateral'): return 'fanale_rosso' if (g('seamark:light:colour') or g('seamark:light:1:colour')) == 'red' else 'fanale_verde'
    return None

def _verso(gradi):   # bussola (0 = nord, orario) -> rotazione di un oggetto che guarda verso +z; il nord è -z
    a = math.radians(gradi); return math.atan2(math.sin(a), -math.cos(a))
ROSA = {n: i * 22.5 for i, n in enumerate('N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW'.split())}
def _direzione(tg):
    d = tg.get('direction')
    if d in ROSA: return _verso(ROSA[d])
    try: return _verso(float(d))
    except (TypeError, ValueError): return None

class Vie:
    """strada più vicina a un punto e sua direzione lì"""
    def __init__(s, roads, NP):
        s.R = [r for r in roads if r['hw'] not in ('track', 'motorway')]; s.T = STRtree([r['line'] for r in s.R]) if s.R else None
        s.nodi = collections.defaultdict(list)
        for r in s.R:
            for i, n in enumerate(r['nodes']): s.nodi[n].append((r, i))
    def vicina(s, x, z, maxd=25):
        if s.T is None: return None
        P = Point(x, z); k = s.T.query_nearest(P, max_distance=maxd)
        return s.R[int(k[0])] if len(k) else None
    def tg(s, r, x, z):
        q = r['line'].project(Point(x, z)); a, b = r['line'].interpolate(max(0, q - 1)), r['line'].interpolate(min(r['line'].length, q + 1))
        L = math.hypot(b.x - a.x, b.y - a.y) or 1; m = r['line'].interpolate(q); return (b.x - a.x) / L, (b.y - a.y) / L, m.x, m.y, q
    def guarda(s, x, z):   # verso la strada
        r = s.vicina(x, z)
        if r is None: return None
        tx, tz, mx, mz, _ = s.tg(r, x, z); d = math.hypot(mx - x, mz - z)
        return math.atan2(mx - x, mz - z) if d > 0.7 else math.atan2(-tz, tx)

def arredo(PROPS, PI, N, NP, WAYS, roads, wcoords, hr, log):
    """Rimpiazza l'arredo OSM a orientamento casuale: aggiunge i tipi nuovi, gira tutto dal verso giusto, sistema i lampioni."""
    V = Vie(roads, NP); C = collections.Counter(); out = []
    osm = {}   # posizione -> tag dei nodi già messi dal costruttore
    for k_, (lo, la, tg) in N.items():
        if tg and k_ in NP: osm[(round(NP[k_][0], 3), round(NP[k_][1], 3))] = (k_, tg)
    gira = {PI[k] for k in ('bench', 'bus_stop', 'recycling', 'traffic_signals', 'sign_stop', 'sign_yield')}
    for q in PROPS:
        h = osm.get((round(q[0], 3), round(q[1], 3)))
        if h is None or q[3] not in gira: out.append(q); continue
        k_, tg = h; x, z, t = q[0], q[1], q[3]; a = _direzione(tg)
        if t in (PI['sign_stop'], PI['sign_yield'], PI['traffic_signals']):
            # nodo sull'asse: il cartello va al bordo destro di chi arriva e lo guarda in faccia
            rr = V.nodi.get(k_)
            if rr:
                r, i = min(rr, key=lambda e: min(e[1], len(e[0]['nodes']) - 1 - e[1])); tx, tz, mx, mz, s = V.tg(r, x, z)
                d = tg.get('direction') or tg.get('traffic_signals:direction')
                av = d != 'backward' if d in ('forward', 'backward') else r['oneway'] or s > r['line'].length / 2   # si ferma chi va verso l'incrocio più vicino
                if not av: tx, tz = -tx, -tz
                off = r['w'] / 2 + 0.6; x, z, a = mx - tz * off, mz + tx * off, math.atan2(-tx, -tz); C['cartelli'] += 1   # destra di (tx, tz) con z verso sud = (-tz, tx)
        elif t == PI['bus_stop'] and tg.get('shelter') == 'no': t = PI['palina_bus']; C['paline'] += 1
        if a is None: a = V.guarda(x, z)
        if t == PI['bench'] and tg.get('direction') is None and tg.get('backrest') == 'no' and a is not None: a += math.pi if hr(k_, 'bv') < 0.5 else 0
        out.append((x, z, q[2] if a is None else a, t))
    pos = STRtree([Point(q[0], q[1]) for q in out]) if out else None
    for k_, (lo, la, tg) in N.items():
        if not tg or k_ not in NP: continue
        t = _tipo(tg)
        if t is None: continue
        x, z = NP[k_]; a = _direzione(tg)
        if a is None: a = V.guarda(x, z)
        if t != 'idrante' and pos is not None and any(out[int(i)][3] == PI[t] for i in pos.query(Point(x, z).buffer(1.5))): continue
        out.append((x, z, hr(k_) * 6.28 if a is None else a, PI[t])); C[t] += 1
    # lampioni: quelli veri comandano; lungo le strade dichiarate buie nessuno; anche sui vialetti dichiarati illuminati
    L = PI['lamp']; veri = [Point(*NP[k]) for k, (lo, la, tg) in N.items() if tg and k in NP and tg.get('highway') == 'street_lamp']
    vt = STRtree(veri) if veri else None; kv = {(round(p.x, 3), round(p.y, 3)) for p in veri}
    buie = [r['line'].buffer(r['w'] / 2 + 4) for r in roads if r['tags'].get('lit') == 'no']; bt = STRtree(buie) if buie else None; n0 = len(out); keep = []
    for q in out:
        if q[3] == L and (round(q[0], 3), round(q[1], 3)) not in kv:
            p = Point(q[0], q[1])
            if vt is not None and len(vt.query(p.buffer(15))) and p.distance(veri[int(vt.query_nearest(p)[0])]) < 15: C['doppioni'] += 1; continue
            if bt is not None and any(buie[int(i)].contains(p) for i in bt.query(p)): C['al buio'] += 1; continue
        keep.append(q)
    out = keep; lam = [Point(q[0], q[1]) for q in out if q[3] == L]; lt = STRtree(lam) if lam else None; nuovi = []
    for w, (nds, tg) in WAYS.items():
        if tg.get('highway') not in ('pedestrian', 'footway', 'cycleway', 'path') or tg.get('lit') not in ('yes', '24/7') or tg.get('area') == 'yes': continue
        if tg.get('tunnel') or tg.get('covered') or tg.get('indoor') or tg.get('bridge') or tg.get('footway') in ('crossing', 'sidewalk'): continue
        c = wcoords(w)
        if len(c) < 2: continue
        ln = LineString(c); n = int(ln.length // 26)
        for i in range(n):
            s = 13 + i * 26; p, b = ln.interpolate(s), ln.interpolate(min(ln.length, s + 0.5)); d = math.hypot(b.x - p.x, b.y - p.y) or 1; tx, tz = (b.x - p.x) / d, (b.y - p.y) / d
            sg = 1 if i % 2 else -1; x, z = p.x - tz * sg * 1.7, p.y + tx * sg * 1.7; P = Point(x, z)
            if lt is not None and len(lt.query(P.buffer(18), predicate='intersects')) or any(abs(q[0] - x) + abs(q[1] - z) < 18 for q in nuovi): continue
            nuovi.append((x, z, math.atan2(p.x - x, p.y - z), L))
    C['lampioni vialetti'] = len(nuovi)
    log('fonti: arredo', dict(C)); return out + nuovi

def sbarre(N, roads, gate_at, log):
    """sbarre a sollevamento di OSM sulle stradine di servizio (parcheggi, corti): abbassate, si sfondano"""
    use = {}
    for k, (lo, la, tg) in N.items():
        if tg and tg.get('barrier') == 'lift_gate': use[k] = 1
    n = 0
    for r in roads:
        if r['hw'] != 'service' or r['bridge']: continue
        for k in r['nodes']:
            if k in use and 2 < r['w'] < 9:
                lo, la, tg = N[k]; s = r['line'].project(Point(*geo.L(lo, la)))
                if 1 < s < r['line'].length - 1: gate_at(r, s); n += 1; use.pop(k)
    log('fonti: sbarre OSM', n)

# ------------------------------------------------------------------ elettrodotti e funivia del carbone
def _righe(f):
    g = f['geometry']
    if not g: return []
    c = g['coordinates']; return [c] if g['type'] == 'LineString' else c if g['type'] == 'MultiLineString' else [c[0]] if g['type'] == 'Polygon' else [q[0] for q in c] if g['type'] == 'MultiPolygon' else [[c]] if g['type'] == 'Point' else []

def _raggio(t, H):
    """raggio d'ingombro alla base di un sostegno alto H: lo stesso di js/fonti.js"""
    return min(3.2, 1.2 + H * 0.06) * 1.25 if t == 'T' else 2.0 if t == 'F' else 0.25

def _fuori_strada(S, vie, palazzi, log):
    """i sostegni del rilievo cadono anche in mezzo alla strada (la fonte dà il centro, le nostre carreggiate hanno una larghezza
    piena): ognuno va nel punto più vicino dove la sua base sta fuori da ogni carreggiata e da ogni ponte di 30 cm e non entra in
    un palazzo. vie = [(linea, semilarghezza lungo la linea)]; i cavi seguono perché leggono la posizione del sostegno"""
    T = STRtree([v[0] for v in vie]); B = STRtree(palazzi) if palazzi else None; n = 0; m = 0.0; no = 0
    def manca(x, z, R):
        P = Point(x, z); v = 0.0
        for k in T.query(P, predicate='dwithin', distance=R + 12.0): v = max(v, float(vie[int(k)][1](vie[int(k)][0].project(P))) + R + 0.3 - vie[int(k)][0].distance(P))
        return v
    for s in S:
        if s['r'] is None or manca(s['x'], s['z'], s['r']) <= 0: continue
        for q in range(2, 81):
            d = q * 0.25; giro = [(s['x'] + math.cos(a) * d, s['z'] + math.sin(a) * d) for a in (k * math.pi / 16 for k in range(32))]
            giro = [c for c in giro if manca(*c, s['r']) <= 0 and not (B is not None and len(B.query(Point(c), predicate='dwithin', distance=s['r'] * 0.8))) and all(o is s or math.hypot(o['x'] - c[0], o['z'] - c[1]) > (o['r'] or 0.3) + s['r'] for o in S)]
            if giro: s['x'], s['z'] = giro[0]; n += 1; m = max(m, d); break
        else: no += 1; log('  ATTENZIONE sostegno in carreggiata senza posto vicino', s['t'], round(s['x'], 1), round(s['z'], 1))
    log('fonti: sostegni spostati fuori dalla carreggiata', n, 'al massimo di', round(m, 2), 'm, rimasti dentro', no)

def linee(dbt_load, Hat1, X0, Z0, NTX, NTZ, TILE, log, vie=(), palazzi=()):
    """-> sostegni [(tipo, x, z, quota piede, quota cima, angolo)], funi [(x0,z0,y0,x1,z1,y1,freccia,n° funi, larghezza)]"""
    x1_, z1_ = X0 + NTX * TILE, Z0 + NTZ * TILE; dentro = lambda x, z: X0 < x < x1_ and Z0 < z < z1_
    from scipy.spatial import cKDTree
    S = []
    for nome in ('tralicci', 'pali'):
        for f in dbt_load(nome):
            p = f['properties']; im = (p.get('def_impianto') or '').lower()
            for c in _righe(f)[:1]:
                x, z = geo.L(float(np.mean([q[0] for q in c])), float(np.mean([q[1] for q in c])))
                if dentro(x, z): S.append(dict(x=x, z=z, t=('F' if 'teleferica' in im else 'T') if nome == 'tralicci' else 'P', top=None, dir=None))
    if not S: log('fonti: niente sostegni'); return [], []
    K = cKDTree([(s['x'], s['z']) for s in S]); F = []; camp = []
    for nome, nf, lg in (('linee_el', 3, 3.2), ('teleferica', 2, 2.6)):
        for f in dbt_load(nome):
            for c in _righe(f):
                P = []
                for q in c:
                    x, z = geo.L(q[0], q[1]); g = Hat1(x, z) if dentro(x, z) else 0.0; y = q[2] if len(q) > 2 else 0
                    if not 5 < y - g < 70: y = g + (24.0 if nome == 'linee_el' else 14.0)   # quota mancante o assurda: altezza mediana del rilievo
                    d, i = K.query((x, z)); s = S[int(i)] if d < 9 and (S[int(i)]['t'] == 'F') == (nome == 'teleferica') or d < 9 and S[int(i)]['t'] == 'P' else None
                    if s is not None: x, z = s['x'], s['z']; s['top'] = max(s['top'] or 0, y)
                    if P and math.hypot(P[-1][0] - x, P[-1][1] - z) < 3: continue
                    P.append((x, z, y, s))
                camp += [(a, b, nf, lg) for a, b in zip(P, P[1:])]
    def cima(s): return (s['top'] or Hat1(s['x'], s['z']) + (24.0 if s['t'] == 'T' else 14.0)) + (3.0 if s['t'] == 'T' else 0.6)
    for s in S: s['r'] = None if s['top'] is None and s['t'] == 'P' else _raggio(s['t'], cima(s) - Hat1(s['x'], s['z']) + 1.0)
    if vie: _fuori_strada(S, vie, palazzi, log)
    for (xa, za, ya, sa), (xb, zb, yb, sb), nf, lg in camp:   # le funi partono da dove il sostegno sta adesso
        if sa is not None: xa, za = sa['x'], sa['z']
        if sb is not None: xb, zb = sb['x'], sb['z']
        L = math.hypot(xb - xa, zb - za)
        for s in (sa, sb):
            if s is not None: s['dir'] = math.atan2(xb - xa, zb - za)
        if (dentro(xa, za) or dentro(xb, zb)) and L < 900: F.append((xa, za, ya, xb, zb, yb, min(12.0, L * (0.03 if nf == 3 else 0.02)), nf, lg))
    out = []
    for s in S:
        g = Hat1(s['x'], s['z'])
        if s['top'] is None and s['t'] == 'P': continue   # palo senza linea rilevata: non si sa quanto è alto
        out.append((s['t'], s['x'], s['z'], g, cima(s), s['dir'] or 0.0))
    log('fonti: sostegni', dict(collections.Counter(s[0] for s in out)), 'campate', len(F)); return out, F

def a_riquadri(TILES, tile_of, SOST, FUNI, CIME_, TIMP, R1):
    """out['ft'] di ogni riquadro: voci piatte lette da js/fonti.js. Le funi si spezzano, ogni pezzo nel suo riquadro."""
    ft = collections.defaultdict(list)
    for t, x, z, g, top, a in SOST: ft[tile_of(x, z)].append([t, R1(x), R1(z), R1(g), R1(top), R1(a)])
    for xa, za, ya, xb, zb, yb, fr, nf, lg in FUNI:
        L = math.hypot(xb - xa, zb - za) or 1; n = max(2, min(12, int(L / 28))); nx, nz = -(zb - za) / L, (xb - xa) / L
        P = [(xa + (xb - xa) * i / n, za + (zb - za) * i / n, ya + (yb - ya) * i / n - 4 * fr * (i / n) * (1 - i / n)) for i in range(n + 1)]
        for a, b in zip(P, P[1:]):
            ft[tile_of((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)].append(['C', *(R1(v) for v in (*a, *b)), nf, R1(nx * lg), R1(nz * lg)])
    for fo, x, z, y, r, h, col in CIME_: ft[tile_of(x, z)].append(['O' if fo == 'cupola' else 'A', R1(x), R1(z), R1(y), R1(r), R1(h), col])
    for _, xa, za, xb, zb, y, h, ix, iz, col in TIMP: ft[tile_of(xa, za)].append(['M', *(R1(v) for v in (xa, za, xb, zb, y, h, ix, iz)), col])
    return ft
