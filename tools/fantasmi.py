"""Niente edifici fantasma: quando le fonti si contraddicono vince la più nuova (gt60).

Il rilievo della Regione (CTR L8178) ha le altezze di gronda ma è vecchio; OpenStreetMap è di dicembre 2026 e qui è quasi completo
(oltre il 95% delle piante del rilievo c'è anche lì), l'ortofoto è del 2022. Per ogni pianta del rilievo si confrontano le fonti:

  via      OSM lì non ha un edificio e o dice che c'è altro (l'asse di una strada, una rotonda, un parcheggio a raso, una piazza, un prato,
           una piscina, un cantiere aperto dopo l'ortofoto) o tace, e nell'ortofoto non c'è un tetto
  nuova    OSM ha una pianta diversa sullo stesso posto: vale quella, con la gronda del rilievo se è davvero lo stesso corpo
  aggiunta il corpo del rilievo c'è ancora ma OSM (e l'ortofoto) ne hanno un pezzo in più
  resta    OSM non ce l'ha (o l'ha messo storto) ma nell'ortofoto il tetto è proprio lì: la sola assenza non basta

La lettura dell'ortofoto (tools/orto_tetti.py) è lenta e l'ortofoto non sta nel repository: i punteggi delle sole piante dubbie sono in
tools/fantasmi.json, con le poche eccezioni decise guardando i ritagli («mano»), così il mondo si rigenera anche senza.
Per rifarli: GT_FANTASMI=1 python3 tools/build_world.py (serve scikit-learn), che poi si ferma.
"""
import collections, json, os
import numpy as np, shapely
from shapely import STRtree
from shapely.geometry import Point, Polygon
from shapely.affinity import translate
from shapely.ops import unary_union

FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fantasmi.json')
ORTO = '2022-06'      # le modifiche OSM da qui in poi sono più nuove dell'ortofoto
TETTO = 0.5           # da qui in su nell'ortofoto c'è un tetto


def _n(v, d=0.0):
    try: return float(str(v).split(';')[0].replace(',', '.'))
    except ValueError: return d


def polys(g):
    return [] if g is None or g.is_empty else [g] if g.geom_type == 'Polygon' else [q for q in getattr(g, 'geoms', []) if q.geom_type == 'Polygon']


def _apri(g, d):   # via le strisce più strette di 2d (piante spostate di un metro fra una fonte e l'altra)
    return g.buffer(-d, join_style='mitre').buffer(d, join_style='mitre')


def _spostata(U, Q):
    """la stessa pianta disegnata qualche metro più in là (foto aeree diverse): somiglianza dopo lo spostamento migliore, fino a 7 m"""
    c, d = U.centroid, Q.centroid; best = 0.0; a = U.simplify(0.4); b = Q.simplify(0.4); S = a.area + b.area
    for x0, z0 in ((0.0, 0.0), (d.x - c.x, d.y - c.y)):
        if max(abs(x0), abs(z0)) > 7: continue
        for p in (2.0, 0.7):
            v = max(((translate(a, x0 + i * p, z0 + k * p).intersection(b).area, x0 + i * p, z0 + k * p) for i in (-2, -1, 0, 1, 2) for k in (-2, -1, 0, 1, 2)))
            x0, z0 = v[1:]
        if max(abs(x0), abs(z0)) <= 7.5: best = max(best, v[0] / (S - v[0]))
    return best


def _grande(g): return max(polys(g), key=lambda q: q.area, default=Polygon())


def aperto(t):
    """area OSM a raso che esclude un edificio: che cosa c'è (None se non dice niente)"""
    if t.get('building') or t.get('building:part') or _n(t.get('layer')) or t.get('covered') == 'yes' or t.get('location') in ('roof', 'underground', 'indoor') or t.get('indoor') == 'yes': return None
    if t.get('amenity') == 'parking': return 'parcheggio' if t.get('parking') in (None, 'surface', 'street_side', 'lane') else None
    if t.get('leisure') in ('pitch', 'playground', 'swimming_pool', 'dog_park', 'track'): return 'piscina' if t['leisure'] == 'swimming_pool' else 'campo'
    if t.get('landuse') in ('grass', 'village_green', 'flowerbed') or t.get('natural') in ('grassland', 'shingle', 'beach', 'sand'): return 'prato'
    if t.get('natural') == 'water' or t.get('waterway') == 'riverbank': return 'acqua'
    if t.get('place') == 'square' or t.get('highway') in ('pedestrian', 'service', 'residential') or t.get('area:highway'): return 'piazza'
    if t.get('landuse') in ('construction', 'brownfield'): return 'cantiere'
    return None


class Fonti:
    def __init__(s, BLD, ways, relpoly, poly_of_way, roads, date, mondo):
        """BLD: palazzi del rilievo; ways: {id: (nodi, tag)}; relpoly: [(tag, poligono)]; roads: vie carrabili; date: {id via: data OSM};
        mondo: rettangolo del mondo (le piante OSM che lo passano hanno perso i nodi di fuori: lì vale il rilievo)"""
        s.C = BLD; s.M = mondo.buffer(-1.0); O = []; roof = []; E = []
        pol = [(f'osm{w}', w, tg, poly_of_way(w)) for w, (nds, tg) in ways.items() if tg and len(nds) > 3 and nds[0] == nds[-1]]
        pol += [(f'osmr{round(g.centroid.x)}_{round(g.centroid.y)}', None, tg, g) for tg, p in relpoly for g in polys(p)]
        for i, w, tg, p in pol:
            if p is None or p.is_empty: continue
            b = tg.get('building')
            if w is None and tg.get('castle_type') == 'fortress': continue   # fortezza disegnata come multipoligono: sono i terrapieni attorno ai cortili (la quota è già nel terreno, il muraglione in build_world.py); da palazzo pieno murava tutto
            if b:
                if _n(tg.get('layer')) < 0 or tg.get('location') == 'underground': continue
                if b in ('roof', 'construction'): roof.append(p)
                elif b != 'ruins' and p.area >= 6: O += [(i, tg, _grande(p))]
            else:
                a = aperto(tg)
                if a: E.append((a, p, date.get(w, '') if w else ''))
        s.O = O; s.E = E; s.ot = STRtree([o[2] for o in O]); s.rt = STRtree(roof) if roof else None; s.roof = roof; s.et = STRtree([e[1] for e in E])
        s.R = [r for r in roads if not r['bridge'] and not r['under'] and r['hw'] != 'track' and not _n(r['tags'].get('layer')) and not _n(r['tags'].get('level')) and r['tags'].get('tunnel') in (None, 'no')
               and r['tags'].get('covered') in (None, 'no') and r['tags'].get('indoor') != 'yes']
        s.vt = STRtree([r['line'] for r in s.R]); s.ct = STRtree([b['P'] for b in BLD]); s._confronta()

    def _confronta(s):
        n = len(s.C); s.ov = np.zeros(n); s.di = [None] * n; S = collections.defaultdict(list)   # S: pianta OSM -> piante del rilievo che stanno per più di metà lì dentro
        for k, b in enumerate(s.C):
            P = b['P']; q = [int(j) for j in s.ot.query(P)]; q = [(s.O[j][2].intersection(P).area, j) for j in q]; q = [v for v in q if v[0] > 0.3]
            g = [s.O[j][2] for _, j in q] + ([s.roof[int(j)] for j in s.rt.query(P)] if s.rt is not None else [])
            if g: s.ov[k] = unary_union(g).intersection(P).area / P.area
            if q and max(q)[0] >= 0.5 * P.area: S[max(q)[1]].append(k); s.di[k] = max(q)[1]
            elif q and s.ov[k] >= 0.35:   # pianta vecchia a cavallo di più piante nuove (il capannone sotto le Officine di Savona)
                m = _grande(_apri(P.difference(unary_union(g)), 1.4))
                if m.area >= max(20.0, 0.12 * P.area):
                    for a, j in q:
                        if a > 0.3 * s.O[j][2].area or a > 0.3 * P.area: S[j].append(k); s.di[k] = j
        s.S = S; s.G = {}
        for j, L in S.items():   # che cosa OSM ha in più e che cosa ha in meno
            Q = s.O[j][2]; near = [int(i) for i in s.ct.query(Q)]; U = unary_union([s.C[k]['P'] for k in L]); tutti = unary_union([s.C[k]['P'] for k in near] + [s.O[int(i)][2] for i in s.ot.query(Q) if int(i) != j])
            piu = _grande(_apri(Q.difference(tutti), 1.4)); vic = unary_union([s.O[int(i)][2] for i in s.ot.query(U)]); meno = _grande(_apri(U.difference(vic), 1.4))
            s.G[j] = dict(U=U, piu=piu if piu.area >= max(20.0, 0.12 * Q.area) else None, meno=meno if meno.area >= max(20.0, 0.12 * U.area) else None, iou=U.intersection(Q).area / U.union(Q).area)
        # quanto OSM conosce la zona: quota delle piante del rilievo entro 150 m che ha anche lui
        c = np.array([[b['P'].centroid.x, b['P'].centroid.y] for b in s.C]); from scipy.spatial import cKDTree
        t = cKDTree(c); s.noto = np.array([np.mean(s.ov[v] > 0.5) if len(v) > 3 else 0.5 for v in t.query_ball_point(c, 150.0)])

    def smentite(s, P):
        """che cosa c'è oggi in OSM sopra la pianta P: {motivo: quota di pianta}, metri d'asse stradale"""
        out = collections.Counter(); asse = 0.0
        for i in s.et.query(P):
            a, p, d = s.E[int(i)]; q = p.intersection(P).area / P.area
            if q > 0.02: out['cantiere nuovo' if a == 'cantiere' and d >= ORTO else a] += q
        R = [s.R[int(i)] for i in s.vt.query(P, predicate='dwithin', distance=6.0)]
        if R:
            asse = sum(r['line'].intersection(P).length for r in R); out['strada'] = unary_union([r['line'].buffer(r['w'] / 2, cap_style='flat') for r in R]).intersection(P).area / P.area
        return out, asse

    def da_leggere(s):
        """piante di cui serve la lettura dell'ortofoto: {chiave: poligono}"""
        out = {}
        for k, b in enumerate(s.C):
            if s.ov[k] < 0.6: out[b['id']] = b.get('prima', b['P'])
        for j, g in s.G.items():
            i = s.O[j][0]
            if g['piu'] is None and g['meno'] is None and g['iou'] > 0.6: continue
            out[i] = s.O[j][2]; out['U' + i] = g['U']
            for k in s.S[j]: out[s.C[k]['id']] = s.C[k].get('prima', s.C[k]['P'])
            if g['piu'] is not None: out['+' + i] = g['piu']
            if g['meno'] is not None: out['-' + i] = g['meno']
        return out


def decidi(F, dati):
    """per ogni pianta del rilievo cambiata: (id, azione, motivo, punteggio, dove); elenco di OSM da usare al suo posto o in aggiunta"""
    T, mano = dati.get('tetti', {}), dati.get('mano', {}); via, nuove, agg = {}, {}, {}
    for j, g in F.G.items():
        i, tg, Q = F.O[j]; L = [k for k in F.S[j]]
        if g['piu'] is None and g['meno'] is None and g['iou'] > 0.6 or not F.M.contains(Q) and dati.get('mano', {}).get(i) != 'nuova': continue   # al bordo del mondo le piante OSM sono tagliate: solo se guardate una per una
        tU, tO, tp, tm = T.get('U' + i), T.get(i), T.get('+' + i), T.get('-' + i); m = mano.get(i)
        if m == 'rilievo' or m is None and len(L) and _spostata(g['U'], Q) > 0.78: continue
        if g['iou'] < 0.6 and tU is not None and tO is not None and tU > tO + 0.25 and tU > TETTO and m is None and g['meno'] is not None: continue   # OSM l'ha disegnato storto: il tetto è dove dice il rilievo
        nuovo = g['iou'] < 0.3   # la pianta è proprio un'altra: vale OSM anche se l'ortofoto non vede un tetto (un palazzo alto in ombra)
        piu = g['piu'] is not None and (tp is None or tp > 0.35 or nuovo) and not g['piu'].buffer(-2.0).is_empty; meno = g['meno'] is not None and (tm is None or tm < 0.65)
        if m == 'nuova' or meno and (g['iou'] < 0.8 or tm is not None and tm < 0.3) or piu and g['iou'] < 0.5: nuove[j] = L
        elif piu: agg[j] = L
    presi = {k for L in nuove.values() for k in L}
    for k, b in enumerate(F.C):
        i = b['id']; m = mano.get(i)
        if not F.M.contains(b['P']): continue
        if k in presi and m != 'resta' or m is None and F.ov[k] >= 0.5: continue
        P = b['P']; t = T.get(i); sm, asse = F.smentite(P)
        forti = {n: v for n, v in sm.items() if v >= (0.35 if n == 'strada' else 0.5)}
        if asse >= 4.0 and P.area / asse < 25 or asse > 40: forti['asse di una via'] = asse
        if m == 'resta': continue
        if m in ('via', 'fantasma'): via[k] = ('guardato', t); continue
        if 'cantiere nuovo' in forti: via[k] = ('OSM: cantiere aperto dopo l\'ortofoto', t); continue
        if t is not None and t >= (0.85 if forti and 'cantiere' not in forti else TETTO): continue
        if forti: via[k] = ('OSM: ' + ', '.join(sorted(forti)), t)
        elif t is not None: via[k] = ('ortofoto senza tetto, OSM senza edificio' + (' (altra pianta accanto)' if F.ov[k] > 0.05 else ''), t)
        elif F.noto[k] >= 0.75: via[k] = ('OSM completo lì attorno e senza edificio, ortofoto assente', t)
    return via, nuove, agg


def applica(BLD, ways, relpoly, poly_of_way, roads, date, mondo, X=None, log=print):
    """cambia BLD (solo piante del rilievo) sul posto e dice quali piante OSM non servono: {id via OSM: None se la copre il rilievo, poligono se va aggiunta}"""
    F = Fonti(BLD, ways, relpoly, poly_of_way, roads, date, mondo)
    if os.environ.get('GT_FANTASMI'): prepara(F, X, log); raise SystemExit(0)
    dati = json.load(open(FILE)) if os.path.exists(FILE) else {}; via, nuove, agg = decidi(F, dati); togli = set(via); rap = []
    c = lambda P: (round(P.centroid.x, 1), round(P.centroid.y, 1))
    for k, (mo, t) in via.items(): rap.append(('via', BLD[k]['id'], *c(BLD[k]['P']), round(BLD[k]['P'].area), mo, t))
    osm = {}; usati = set(); NUOVE = []
    for j, L in F.S.items():
        if j in nuove or j in agg: continue
        if all(k in togli for k in L) and not all(dati.get('mano', {}).get(BLD[k]['id']) == 'fantasma' for k in L): continue   # il rilievo lì non resta: vale la pianta OSM intera (se non è un fantasma anche quella)
        osm[F.O[j][0]] = None
    for j, L in nuove.items():
        i, tg, Q = F.O[j]; U = F.G[j]['U']; stesso = U.intersection(Q).area > 0.5 * Q.area and U.intersection(Q).area > 0.4 * U.area
        if stesso:   # stesso corpo: tiene identità, uso e gronda del pezzo più grande
            L = sorted(L, key=lambda k: -BLD[k]['P'].intersection(Q).area); a = [BLD[k]['P'].area for k in L]; b = BLD[L[0]]; q = dict(b, P=Q, gronda=float(np.average([BLD[k]['gronda'] for k in L], weights=a)))
            q.pop('prima', None)
            if L[0] in usati: q['id'] = i
            togli |= set(L); usati |= set(L); osm[i] = None; NUOVE.append(q)
        else: togli |= set(L); osm[i] = Q
        rap.append(('nuova', i, *c(Q), round(Q.area), 'pianta OSM al posto di ' + ' '.join(BLD[k]['id'] for k in L), None))
    for j, L in agg.items():
        q = F.G[j]['piu']; osm[F.O[j][0]] = q; rap.append(('aggiunta', F.O[j][0], *c(q), round(q.area), 'pezzo che il rilievo non ha', None))
    TOLTE = [BLD[k]['P'] for k in togli]; BLD[:] = [b for k, b in enumerate(BLD) if k not in togli] + NUOVE
    if os.environ.get('GT_FANTASMI_RAPPORTO'): json.dump(rap, open(os.environ['GT_FANTASMI_RAPPORTO'], 'w'), ensure_ascii=False, indent=0)
    log('fantasmi: piante del rilievo tolte', len(via), 'm2', round(sum(r[4] for r in rap if r[0] == 'via')), '| sostituite da OSM', len(nuove), '| pezzi aggiunti', len(agg), dict(collections.Counter(r[5].split(' al posto')[0] for r in rap)))
    return osm, F, TOLTE


_MANO = {}
def tettoia_via(P, TOLTE):
    """tettoia del DB Topografico appesa a un edificio tolto, o tolta a mano (chiave tettoia<x>_<z> del centro)"""
    if not _MANO: _MANO.update(json.load(open(FILE)).get('mano', {}) if os.path.exists(FILE) else {}, _=1)
    c = P.centroid; m = _MANO.get(f'tettoia{round(c.x)}_{round(c.y)}')
    return m != 'resta' and (m == 'via' or any(P.distance(T) < 2.0 for T in TOLTE))


def prepara(F, X, log=print):
    """legge l'ortofoto sotto le piante dubbie e scrive tools/fantasmi.json (le eccezioni «mano» restano)"""
    import orto_tetti
    D = F.da_leggere(); K = list(D); C = [b.get('prima', b['P']) for b in F.C]; sic = []; n = len(K)
    for k, b in enumerate(F.C):
        j = F.di[k]
        if j is not None and len(F.S[j]) == 1 and F.G[j]['iou'] > 0.85: sic.append(n + k)
    luo = [q.coords[0] for r in F.R for q in shapely.line_interpolate_point(r['line'], np.arange(3, max(4, r['line'].length), 9))]; rn = np.random.default_rng(60)
    for a, p, _ in F.E:
        if a in ('acqua', 'cantiere'): continue
        x0, z0, x1, z1 = p.bounds; luo += [(rn.uniform(x0, x1), rn.uniform(z0, z1)) for _ in range(min(60, int(p.area / 60) + 2))]
    S = orto_tetti.punteggi([D[k] for k in K] + C + [o[2] for o in F.O], np.array(sic), C + [o[2] for o in F.O] + F.roof + (X or []), luo, log)
    old = json.load(open(FILE)) if os.path.exists(FILE) else {}
    tet = {k: v for k, v in zip(K, S) if v is not None}
    # anche dove le fonti vanno d'accordo l'ortofoto può dire di no: si segnano per guardarle
    bassi = {b['id']: v for b, v in zip(F.C, S[n:]) if v is not None and v < 0.1 and b['id'] not in tet}
    json.dump(dict(nota=['Punteggio 0..1 «qui c\'è un tetto» letto dall\'ortofoto 2022 (tools/orto_tetti.py) per le piante su cui le fonti non vanno d\'accordo.',
        'Chiavi: id del rilievo; osm<via>; U+id le piante del rilievo messe insieme, + il pezzo che ha solo OSM, - il pezzo che ha solo il rilievo.',
        'mano: eccezioni decise guardando i ritagli: resta | via per una pianta del rilievo (fantasma: via anche quella di OSM), nuova | rilievo per una pianta OSM.'],
        mano=old.get('mano', {}), tetti=dict(sorted(tet.items())), bassi=dict(sorted(bassi.items()))), open(FILE, 'w'), ensure_ascii=False, indent=0)
    log('scritto', FILE, len(tet), 'piante lette,', len(bassi), 'senza tetto benché le fonti concordino')
