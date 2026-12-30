#!/usr/bin/env python3
"""Pianta vera (gt81): marciapiedi, aiuole, isole e segnaletica a terra ricalcati dai rilievi, al posto di quelli dedotti da tools/suoli.py.

Uso: python3 tools/pianta.py [--togli]     dopo suoli.py, alberate.py e arredo.py; prima di mappa.py e lontano.py
Legge i pannelli di tools/rilievo/suolo/*.json: {x0, z0 (angolo nel mondo, metri), w, h (36 x 30 m su 1536 x 1280 pixel), o: [oggetti]}, punti in pixel del pannello.
  M mat h punti         marciapiede rialzato di h cm          R mat punti        scivolo: scende a filo della strada dove la tocca
  A fondo h punti       aiuola (prato terra ghiaia)           I mat h punti      isola
  F mat punti           pavimentazione a filo, senza cordolo  N punti            non rilevato: lì resta quello di prima
  S colore cm tratto punti   riga (b bianca, u blu, g gialla; tratto 0 continua, oppure [pieno, vuoto] in metri)
  Z [a b c d] quante    strisce pedonali: a-b lungo la fila, b-c lungo la striscia; quante facoltativo (una al metro)
  T punta base largo ["vuoto"]   dente di precedenza, pieno; vuoto = il simbolo grande, solo contorno
  D A|I fondo|mat h centro raggio   disco intero (rotonde): anelli uno dentro l'altro = piu' dischi, il piu' piccolo sta sopra; si scrive una volta sola, dove sta il centro
  H colore cm punti [p q]    zebratura parallela a p-q        W testo punto cima largo alto (STOP, BUS)
  G simbolo punto cima [alto m]   freccia, pedone, posto riservato
  P linea|pettine|spina|moto [a b c d] [p q]   sosta: a-b lungo il marciapiede, c-d verso la strada   C tipo metri punti   muretto, ringhiera, siepe
  O tipo punto [verso] {..}  oggetto                          X ...              solo un appunto, non si disegna
Le linee E (piede delle facciate) non si disegnano: da loro tools/rilievo/campo.py ricava lo scarto comune del rilievo, che qui si somma a tutte le coordinate
ricalcate e al contorno dei pannelli; quello che resta è della pianta del palazzo e lo corregge tools/piante.py, da lanciare prima di questo.
Ripetibile: tutto quello che cambia sta nella chiave pv del riquadro (js/pianta.js) e nel blocco pvOr del png; ogni lancio riparte da prima.
Chiave pv: a [[mat, gradi, quota cm o elenco, punti cm]], k cordoli [[largo cm, quota cm o elenco, punti cm]], dec, sg, z strisce [x, z, verso, larga, [4 punti]],
no {sw dec zeb sg wl: indici, trees props cars: [x, z]} da non disegnare, tr, pr, cars, wl alberi [x, z, specie, scala], arredi, auto ferme e recinzioni in più.
"""
import glob, hashlib, json, lzma, math, os, struct, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rilievo'))
import campo as rilievo, giunte, vie_dritte, vie_zona
from arredi import arreda
from vie import completa, cortili
import cv2, numpy as np, shapely
from PIL import Image, PngImagePlugin
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import linemerge, unary_union
from shapely.prepared import prep

def meno(a, b):   # differenza: se due bordi quasi coincidenti la fanno fallire si rifa' su una griglia di un decimo di millimetro
    try: return a.difference(b)
    except shapely.errors.GEOSException: return shapely.difference(shapely.make_valid(a), shapely.make_valid(b), grid_size=1e-4)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.environ.get('GT_DATA') or os.path.join(ROOT, 'data')
META = json.load(open(os.path.join(D, 'meta.json'))); X0, Z0, T = META['x0'], META['z0'], META['tile']; TPX, SDR = 512, 1.2
FONDI = dict(prato=20, terra=12, ghiaia=21, ghiaino=18, cemento=19); COL = dict(b=0, u=1, g=2); KW, RAMPA = .25, 1.2
K = {k: 60 + i for i, k in enumerate(['cilindro', 'cilindro2', 'alto', 'ghisa', 'ghisa2', 'parete', 'appeso', 'palo', 'cestone', 'fioriera', 'vaso', 'pietra', 'catena', 'paletto', 'archetto', 'arco', 'transenna', 'pannello', 'armadietto', 'pilomat'])}   # come TIPI di tools/arredo.py
K.update(lampione=60, panchina=1, cestino=2, stop=3, precedenza=4, strisce=5, divieto=6, parcheggio=7, senso_unico=8, divieto_sosta=9, fermata=11, semaforo=12, rastrelliera=16, parchimetro=21, cassonetti=27, tricolore=29, palina=59, panca=88)
SP = dict(latifoglia=0, pino=1, palma=2, cipresso=3, leccio=4, arbusto=5, olivo=6, oleandro=7, platano=8, pero=9, cedro=10, magnolia=11); ALTI = [8.4, 11, 9.6, 11, 7.6, 1.5, 4.8, 2.7, 14, 7.9, 14, 9.5]
SIMB = {'freccia': ('FRE', 128, 256), 'freccia_destra': ('FRC', 192, 256), 'freccia_sinistra': ('FRC-', 192, 256), 'freccia_dritta_destra': ('FRM', 192, 256), 'freccia_dritta_sinistra': ('FRM-', 192, 256), 'pedone': ('PED', 160, 256), 'disabili': ('DIS', 224, 256)}   # simbolo, larghezza e altezza nel foglio di js/suoli.js
MURI = vie_dritte.MURI
CARCOL = [0xe8e8e8, 0x2a2c30, 0x9a9da1, 0xc4c8cc, 0x3a6aa0, 0xb02a2a, 0xf4f4ee, 0x6d7d55, 0xd8c49a, 0x4a86c0, 0xb4b4b4, 0x7a3a3a, 0xf0f0f0, 0xdedede, 0x8e9296, 0xf2f2f2, 0x4c4f54, 0x3a3d42]
def caso(*k): return int.from_bytes(hashlib.md5('|'.join(map(str, k)).encode()).digest()[:6], 'big') / 2 ** 48

def pezzi(g):
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > .02] if g is not None and not g.is_empty else []
def tratti(g):
    if g is None or g.is_empty: return []
    L = [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'LineString' and p.length > 1e-6]
    if len(L) > 1: g = linemerge(L); L = list(getattr(g, 'geoms', [g]))
    return [p for p in L if p.length > .12]
def senza_buchi(p):
    """i buchi si aprono tagliando il poligono in due che li attraversa"""
    if not p.interiors: return [p]
    c = Polygon(p.interiors[0]).representative_point(); a, b, e, f = p.bounds
    if e - a > f - b: L = box(a - 1, b - 1, c.x, f + 1), box(c.x, b - 1, e + 1, f + 1)
    else: L = box(a - 1, b - 1, e + 1, c.y), box(a - 1, c.y, e + 1, f + 1)
    return [z for q in L for y in pezzi(p.intersection(q)) for z in senza_buchi(y)]
def cm(c, ox, oz):
    q = np.round((np.asarray(c, float)[:, :2] - (ox, oz)) * 100).astype(int); return np.r_[q[:1], np.diff(q, axis=0)].ravel().tolist()

# ---------------------------------------------------------------- png: il blocco pvOr tiene i pixel di prima, il blocco suOr di suoli.py resta com'è
def leggi(k):
    f = os.path.join(D, 't', k + '.png'); raw = open(f, 'rb').read(); a = np.array(Image.open(f).convert('RGB')); p = 8; su = None
    while p < len(raw):
        n, = struct.unpack('>I', raw[p:p + 4]); c = raw[p + 4:p + 8]; v = raw[p + 8:p + 8 + n]
        if c == b'suOr': su = v
        if c == b'pvOr': z = lzma.decompress(v); nb = TPX * TPX // 8; m = np.unpackbits(np.frombuffer(z[:nb], np.uint8)).astype(bool).reshape(TPX, TPX); a[m] = np.frombuffer(z[nb:], np.uint8).reshape(-1, 3)
        p += 12 + n
    return a, su
def scrivi(k, a, su, new):
    f = os.path.join(D, 't', k + '.png'); m = (a != new).any(-1); info = PngImagePlugin.PngInfo()
    if m.any(): info.add(b'pvOr', lzma.compress(np.packbits(m).tobytes() + a[m].tobytes(), preset=6))   # prima questo: chi legge toglie i due strati nell'ordine in cui li trova
    if su: info.add(b'suOr', su)
    Image.fromarray(new).save(f + '.tmp', 'PNG', optimize=True, pnginfo=info); os.replace(f + '.tmp', f)

# ---------------------------------------------------------------- i pannelli, in metri del mondo
class Zona: pass
def carica(dritte=True):
    Q = Zona(); Q.p = {}; Q.righe, Q.zeb, Q.sg, Q.og, Q.rett, Q.no, Q.auto, Q.muri, Q.dischi, Q.denti, Q.file = [[] for _ in range(11)]; C = rilievo.di()
    F = [json.load(open(f)) for f in sorted(glob.glob(os.path.join(rilievo.cartella(), 'g_*.json')))]; giunte.cuci({(d['x0'], d['z0']): d for d in F if d.get('w', 36) == 36})
    for d in F:
        s = d.get('ppm') or 1536 / d.get('w', 36); w = lambda c: C.punto(d['x0'] + c[0] / s, d['z0'] + c[1] / s); W = lambda L: [w(c) for c in L]; R = C.contorno(d['x0'], d['z0'], d['x0'] + d.get('w', 36), d['z0'] + d.get('h', 30)); Q.rett.append(R)
        fitti = lambda L: W(C.fitti(L, 6 * s))   # i lati lunghi seguono il campo come il contorno: niente fessure fra pannelli accanto
        for e in d['o']:
            t = e[0]
            if t in 'MRAIFN':
                pts = e[-1] if t in 'RFN' or isinstance(e[-1][0], list) else e[-2]; g = shapely.make_valid(Polygon(fitti(pts))).intersection(R)   # contorni col taglio per il buco: dentro e fuori alternati
                if t == 'N': Q.no.append(g); continue
                mat = FONDI.get(e[1], e[1]) if t == 'A' else e[1]; h = 0 if t in 'RF' else e[2]; Q.p.setdefault((t, mat, h), []).append(g)
            elif t == 'S': Q.righe.append((COL[e[1]], e[2] / 100, e[3], LineString(fitti(e[4]))))
            elif t == 'D': c, r = w(e[4]), e[5] / s; Q.dischi.append(((e[1], FONDI.get(e[2], e[2]), e[3]), Point(c).buffer(r, 32)))
            elif t == 'Z': Q.zeb.append((*W(e[1]), next((q for q in e[2:] if isinstance(q, int)), 0)))
            elif t == 'T':
                a, b = np.array(w(e[1])), np.array(w(e[2])); u = (a - b) / np.hypot(*(a - b)); n = np.array([-u[1], u[0]]) * e[3] / s / 2; q = [a, b + n, b - n, a]; g = Polygon(q[:3]); Q.denti.append(tuple(b))
                if 'vuoto' in e: Q.righe.append((0, .13, 0, LineString(q))); continue
                while g.area > 1e-3:   # pieno: giri di riga uno dentro l'altro
                    g = g.buffer(-.05, join_style='mitre')
                    if g.is_empty: break
                    Q.righe.append((0, .11, 0, LineString(g.exterior.coords))); g = g.buffer(-.05, join_style='mitre')
            elif t == 'H':
                g = Polygon(W(e[3])).buffer(0); p, q = map(np.array, W(e[4])); u = (q - p) / np.hypot(*(q - p)); n = np.array([-u[1], u[0]]); c = np.array(g.centroid.coords[0]); L = e[2] / 100; gi = g.buffer(-L * .3)
                for i in range(-40, 41):
                    o = c + n * i * L * 2.2
                    for z in tratti(LineString([o - u * 60, o + u * 60]).intersection(gi)): Q.righe.append((COL[e[1]], L, 0, z))
            elif t == 'G': a, b = np.array(w(e[2])), np.array(w(e[3])); k_, l_, a_ = SIMB[e[1]]; al = e[4] if len(e) > 4 else round(float(np.hypot(*(b - a))) * 2, 2); Q.sg.append([k_, *a, math.atan2(*(b - a)), round(al * l_ / a_, 2), al])
            elif t == 'P':
                a, b, c, g = map(np.array, W(e[2])); Q.file.append([a, b, c, g]); u = b - a; L = np.hypot(*u); u = u / L; v = (c + g - a - b) / 2; pr = np.hypot(*v); v = v / pr; ax = e[3] if len(e) > 3 and isinstance(e[3], list) else None; tipo = e[1]
                if ax: d_ = np.subtract(w(ax[1]), w(ax[0])); d_ = d_ / np.hypot(*d_)
                else: d_ = u if tipo == 'linea' else v
                sn = abs(d_[0] * u[1] - d_[1] * u[0]); passo = 5.3 if tipo == 'linea' else .95 if tipo == 'moto' else 2.45 / max(.4, sn); n = next((q for q in e[3:] if isinstance(q, int)), max(1, int(L / passo + .25)))
                for i in range(n):
                    m = a + u * L * (i + .5) / n + v * min(pr / 2, 1.05 if tipo == 'linea' else 2.45); h = caso(d['x0'], d['z0'], round(float(m[0]), 1), round(float(m[1]), 1))
                    if h < (.72 if tipo == 'moto' else .8): s_ = 1 if caso(h, 's') < .7 or tipo == 'linea' else -1; Q.auto.append([*m, math.atan2(*(d_ * s_)), CARCOL[int(caso(h, 'c') * len(CARCOL))], (10 if tipo == 'moto' else 0) + int(caso(h, 't') * (3 if tipo == 'moto' else 10))])
            elif t == 'C': Q.muri.append((MURI[e[1]], e[2], LineString(W(e[3]))))
            elif t == 'X' and len(e) > 2 and isinstance(e[2], list) and len(e[2]) > 1 and 'cantiere' not in e[1]:   # appunti che si possono disegnare: cancelli, reti, staccionate, muri di sostegno
                v = e[1].lower(); m = next(((k_, h_) for p_, k_, h_ in (('muro di sostegno', 0, 2.2), ('staccionata', 1, 1.2), ('cancell', 1, 1.8), ('portone a sbarre', 1, 2.2), ('recinzione', 1, 1.8), ('rete metallica', 1, 1.8)) if p_ in v and 'davanti a' not in v and 'accanto a' not in v), None)
                if m and LineString(W(e[2])).length < 25: Q.muri.append((*m, LineString(W(e[2]))))
            elif t == 'W': a, b = np.array(w(e[2])), np.array(w(e[3])); Q.sg.append([e[1], *a, math.atan2(*(b - a)), e[4], e[5]])
            elif t == 'O':
                a = np.array(w(e[2])); v = e[3] if len(e) > 3 and e[3] else None; Q.og.append([e[1], *a, math.atan2(*(np.array(w(v)) - a)) if v else 0, e[4] if len(e) > 4 else {}])
    for k, g in sorted(Q.dischi, key=lambda q: -q[1].area):   # le rotonde stanno sopra a tutto quello che i ricalchi vicini mettono li'
        for v in Q.p.values(): v[:] = [q.difference(g) for q in v]
        Q.p.setdefault(k, []).append(g)
    # le righe si fermano mezzo metro prima delle strisce pedonali che attraversano (non quelle di arresto, che ci corrono accanto)
    zz = unary_union([Polygon(z[:4]).convex_hull for z in Q.zeb if len(z) > 3]) if Q.zeb else None
    if zz is not None: zb = zz.buffer(.3); pz = prep(zz); Q.righe = [(c, w, tr, q) for c, w, tr, l in Q.righe for q in (tratti(l.difference(zb)) if pz.intersects(l) and l.intersection(zz).length > .6 else [l])]
    if not dritte: return Q
    # (gt82) le vie a sezioni dritte prendono il posto del ricalco nel loro pezzo di strada
    D, *_ = vie_dritte.applica(Q, vie_zona.VIE, vie_zona.ALTRO) if vie_zona.VIE else (Polygon(),); Q.no = [g.difference(D) for g in Q.no]
    Q.reg = unary_union(Q.rett).difference(unary_union(Q.no)) if Q.rett else Polygon(); return Q

def prepara(Q, case, vie):
    """le superfici una volta sola: isole e aiuole sopra gli scivoli, sopra i marciapiedi; poi quote, cordoli e bordi"""
    casa = unary_union(case); dentro = casa.buffer(-.3); P = {k: unary_union([g.buffer(.02) for g in v]).buffer(-.02) for k, v in Q.p.items()}
    # fra il marciapiede rilevato e il palazzo non resta un vuoto: fino a 3,6 m si continua lo stesso marciapiede (non sopra la strada rilevata ne' sugli assi delle vie)
    mk = [k for k in P if k[0] == 'M']; rial = unary_union([g for k, g in P.items() if k[0] in 'MRAI']); tutto = unary_union([rial, *(g for k, g in P.items() if k[0] == 'F'), casa]); via = unary_union([Q.reg.difference(rial), *(l.buffer(1.4) for l in vie)])
    zona = Q.reg.buffer(6); U = tutto.intersection(zona); vuoti = U.buffer(1.8, join_style='mitre').buffer(-1.8, join_style='mitre').difference(tutto).difference(via).buffer(-.05).buffer(.07); presi = []
    for p in pezzi(vuoti):
        if p.area < .25 or p.distance(casa) > .15: continue
        c = p.buffer(.12); k, l = max(((k, P[k].intersection(c).area) for k in mk), key=lambda q: q[1])
        if l > .05: P[k] = P[k].union(p); presi.append(p)
    if presi: Q.reg = Q.reg.union(unary_union(presi)); print('vuoti chiusi', len(presi), round(sum(p.area for p in presi)), 'mq')
    sopra = Polygon(); S = []
    for tipi in ('AI', 'R', 'M', 'F'):
        for k in sorted((k for k in P if k[0] in tipi), key=str):
            g = meno(meno(P[k], sopra), dentro); S.append((k, g)); sopra = sopra.union(P[k].buffer(0))
    tutti = unary_union([g for k, g in S if k[0] in 'MRAI']); fessure = [p for p in pezzi(tutti.buffer(.2, join_style='mitre').buffer(-.2, join_style='mitre').difference(tutti).difference(dentro)) if p.area > .002]   # contorni ricalcati che non si toccano: la fessura va al marciapiede
    for i, (k, g) in enumerate(S):
        if k[0] == 'M': v = [p.buffer(.01) for p in fessure if p.distance(g) < .02]; S[i] = (k, unary_union([g, *v]).difference(unary_union([q for z, q in S if z[0] != 'M' and z[0] != 'F'])) if v else g); fessure = [p for p in fessure if p.distance(g) >= .02]
    alti = unary_union([g for k, g in S if k[0] in 'MRAI']).buffer(.015).buffer(-.015); aiu = unary_union([g for k, g in S if k[0] in 'AI']); sci = unary_union([g for k, g in S if k[0] == 'R']); mar = unary_union([g for k, g in S if k[0] == 'M'])
    casab, regb = casa.buffer(.12), Q.reg.boundary.buffer(.06); bordo = alti.boundary.difference(casab).difference(regb); bocca = bordo.intersection(sci.buffer(.05)) if not sci.is_empty else LineString()
    bocca = unary_union([l for l in tratti(bocca) if l.length > .5]) if tratti(bocca) else None
    am = {}; [am.__setitem__(k[2], am.get(k[2], 0) + g.area) for k, g in P.items() if k[0] == 'M']; H = max(am, key=am.get) if am else 12;   # l'altezza piu' comune; ogni marciapiede tiene la sua
    quota = lambda x, z, h: h if bocca is None else round(min(h, 2 + (h - 2) * bocca.distance(Point(x, z)) / RAMPA), 1)
    cord = []   # [larghezza, linea orientata con la parte alta a destra, quota fissa o None]
    def orienta(l, g):
        m = l.interpolate(.5, normalized=True); a = l.interpolate(max(0, l.length / 2 - .1)); b = l.interpolate(l.length / 2 + .1); dx, dz = b.x - a.x, b.y - a.y; L = math.hypot(dx, dz) or 1
        return l if g.contains(Point(m.x - dz / L * .08, m.y + dx / L * .08)) else l.reverse()
    resto = bordo.difference(aiu.buffer(.03))
    for h in sorted({k[2] for k, _ in S if k[0] == 'M'} - {H}):   # i pochi con un'altezza loro
        z = unary_union([g for k, g in S if k[0] == 'M' and k[2] == h]).buffer(.04)
        for l in tratti(resto.intersection(z)): cord.append((KW, orienta(l, alti), ('q', h)))
        resto = resto.difference(z)
    for l in tratti(resto): cord.append((KW, orienta(l, alti), ('q', H)))
    for k, g in S:
        if k[0] in 'AI':
            for p in pezzi(g):
                for r in [p.exterior, *p.interiors]:
                    for l in tratti(LineString(r.coords).difference(casab).difference(regb)): cord.append((.16, orienta(l, g), k[2]))
    # un cordolo chiuso ad anello (marciapiede tutt'attorno a un palazzo) si divide in due: il buffer da un lato solo, su un anello, riempie anche l'interno
    meta = lambda l: [l] if l.coords[0] != l.coords[-1] else [LineString(l.coords[:len(l.coords) // 2 + 1]), LineString(l.coords[len(l.coords) // 2:])]
    cord = [(w, q, h) for w, l, h in cord for q in meta(l)]
    ck = unary_union([l.buffer(w - .012, single_sided=True, join_style='mitre') for w, l, _ in cord]) if cord else Polygon(); OUT = []
    V = [(np.array(l.coords)) for l in vie]
    def verso(p):
        c = p.representative_point(); l = min(vie, key=lambda l: l.distance(c)) if vie else None
        if l is None: return 0
        s = l.project(c); a, b = l.interpolate(max(0, s - 1)), l.interpolate(s + 1); return round(math.degrees(math.atan2(b.y - a.y, b.x - a.x))) % 180
    for k, g in S:
        for p in pezzi(g):
            an = verso(p); q = p.difference(ck) if k[0] != 'F' else p
            if k[0] in 'MR' and bocca is not None:
                z1, z2 = bocca.buffer(RAMPA / 2), bocca.buffer(RAMPA)
                for z in (q.intersection(z1), q.intersection(z2).difference(z1)):
                    for y in pezzi(z): OUT.append((k[1], an, None, y.segmentize(.7)))
                q = q.difference(z2)
            for y in pezzi(q): OUT.append((k[1], an, 1.5 if k[0] == 'F' else (H if k[0] == 'R' else k[2]), y))
    return S, alti, OUT, cord, quota, H

def principale(togli=False):
    Q = carica(); fuori = []; tocca = set()
    if not togli:   # le vie della zona che nessuno ha percorso
        for z in json.load(open(os.path.join(ROOT, 'tools', 'rilievo', 'zona.json')))['zone']:
            z = Polygon(z); st, ca, au, oc, PNG = [], [], [], [], {}
            for i, j, *_ in META['tiles']:
                if not z.buffer(30).intersects(box(X0 + i * T, Z0 + j * T, X0 + (i + 1) * T, Z0 + (j + 1) * T)): continue
                d = json.load(open(os.path.join(D, 't', f'{i}_{j}.json'))); au += (d.get('cars') or []) + ((d.get('su') or {}).get('cars') or []); oc += [e[:2] for e in (d.get('trees') or []) + (d.get('props') or [])]; PNG[i, j] = leggi(f'{i}_{j}')[0]
                st += [(r[0], r[1], r[2], LineString(list(zip(r[4][::2], r[4][1::2])))) for r in d['rd'] if len(r[4]) > 3]
                ca += [Polygon(list(zip(b['r'][::2], b['r'][1::2]))).buffer(0) for b in d['b'] if len(b['r']) > 4 and b.get('y1', 9) - b.get('y0', 0) > 2.2]
            def duro(x, z_):
                i, j = int((x - X0) // T), int((z_ - Z0) // T); a = PNG.get((i, j))
                if a is None: return False
                u, v = int((x - X0 - i * T) / T * TPX), int((z_ - Z0 - j * T) / T * TPX); return max(a[v, u][:2]) >= 128
            print('vie completate', round(completa(Q, z, st, ca, au, caso)), 'm; cortili', cortili(Q, z, st, ca, duro, oc + [a[:2] for a in au], caso), 'pezzi')
    for i, j, *_ in META['tiles']:
        k = f'{i}_{j}'; b = box(X0 + i * T, Z0 + j * T, X0 + (i + 1) * T, Z0 + (j + 1) * T)
        if not togli and Q.reg.intersects(b.buffer(25)) and Q.reg.intersection(b).area > .5: tocca.add(k)
        elif os.path.exists(f := os.path.join(D, 't', k + '.json')) and '"pv":' in open(f).read(): fuori.append(k)
    for k in fuori: d = json.load(open(os.path.join(D, 't', k + '.json'))); d.pop('pv', None); a, su = leggi(k); scrivi(k, a, su, a); json.dump(d, open(os.path.join(D, 't', k + '.json'), 'w'), separators=(',', ':'))
    if not tocca: print('niente pannelli' if not togli else 'tolta', 'riquadri rimessi', len(fuori)); return
    DD = {k: json.load(open(os.path.join(D, 't', k + '.json'))) for k in tocca}; case, vie, tetti = [], [], []
    for d in DD.values():
        for b in d['b']:
            r = b['r']; r = list(zip(r[::2], r[1::2])) if not isinstance(r[0], list) else r
            if len(r) > 2: tetti.append(Polygon(r).buffer(0))
            if len(r) > 2 and b.get('y1', 9) - b.get('y0', 0) > 2.2: case.append(Polygon(r).buffer(0))
        for r in d['rd']: vie.append(LineString(list(zip(r[4][::2], r[4][1::2]))))
    S, alti, OUT, cord, quota, H = prepara(Q, case, vie); sal = alti.buffer(-.04); ps = prep(sal); Q.righe = [(c, w, tr, q) for c, w, tr, l in Q.righe for q in ([l] if not ps.intersects(l) or l.intersection(sal).length > .75 * l.length else tratti(l.difference(sal)))]; reg = Q.reg; r1 = reg.buffer(.4); tot = dict(); rp = prep(reg); ins = lambda L: [e for d in DD.values() for e in d.get(L) or [] if rp.contains(Point(e[0], e[1]))]
    PR, TR = arreda(Q, K, SP, ALTI, ins('props'), ins('trees'), vie, alti, unary_union([g for k, g in S if k[0] == 'A']).difference(unary_union(case)), [c for d in DD.values() for c in d.get('ca') or []])
    # dove c'è una riga o un'auto in sosta si passa: lì sotto è asfalto anche se il fondo di prima era prato
    te = prep(unary_union(tetti).buffer(.3)); TR = [o for o in TR if not te.contains(Point(o[0], o[1]))]   # niente alberi che bucano terrazze e tettoie
    asf = unary_union([l for _, _, _, l in Q.righe] + [LineString([(x - 1.7 * math.sin(a), z - 1.7 * math.cos(a)), (x + 1.7 * math.sin(a), z + 1.7 * math.cos(a))]).buffer(.9) for x, z, a, *_ in Q.auto]).buffer(2).buffer(-1.6).union(Q.carr.buffer(.4)).difference(unary_union([alti, *case]))   # Q.carr: le carreggiate delle vie a sezioni dritte
    for k in sorted(tocca):
        d = DD[k]; d.pop('pv', None); ox, oz = d['ox'], d['oz']; B = box(ox, oz, ox + T, oz + T); su = d.get('su') or {}; pv = dict(a=[], k=[], dec=[], sg=[], z=[], tr=[], pr=[], cars=[], wl=[]); qui = lambda x, z: ox <= x < ox + T and oz <= z < oz + T
        for m, an, h, g in OUT:
            if not g.intersects(B): continue
            for p in (y for x in pezzi(g.intersection(B)) for y in senza_buchi(x)):
                p = shapely.geometry.polygon.orient(p.simplify(.01) if h is not None else p); c = list(p.exterior.coords)[:-1]
                if len(c) > 2: pv['a'].append([m, an, h if h is not None else [quota(x, z, H) for x, z in c], cm(c, ox, oz)])
        for w, l, h in cord:
            for q in tratti(l.simplify(.01).intersection(B)):
                q = q if q.length < .3 or np.dot(np.subtract(q.coords[-1], q.coords[0]), [1, 0]) is None else q
                if l.project(Point(q.coords[0])) > l.project(Point(q.coords[-1])) and not q.is_ring: q = q.reverse()
                if isinstance(h, tuple): q = q.segmentize(1.0); c = list(q.coords); hh = [quota(x, z, h[1]) for x, z in c]; hh = hh[0] if min(hh) == max(hh) else hh
                else: c = list(q.coords); hh = h
                pv['k'].append([round(w * 100), hh, cm(c, ox, oz)])
        ro = [(g.centroid, math.sqrt(g.area / math.pi)) for _, g in Q.dischi]; ro = [(c, r) for c, r in ro if r > 3 and qui(c.x, c.y) and not any(q > r and p.distance(c) < 2 for p, q in ro)]
        if ro: pv['ro'] = [[round(c.x, 2), round(c.y, 2), round(r, 2)] for c, r in ro]   # rotonde: js/luoghi_capo.js ci mette l'arredo
        for c, w, tr, l in Q.righe:
            for q in tratti(l.intersection(B)): pv['dec'].append([c, w, *(tr or (0, 0)), 0.0, [round(v, 2) for p in q.coords for v in p], 0])
        for a, b, c, e, ns in Q.zeb:
            a, b, c, e = map(np.array, (a, b, c, e)); m = (a + b + c + e) / 4
            if qui(*m): u = (c - b + e - a) / 2; pv['z'].append([*(round(float(v), 2) for v in m), round(math.atan2(*u), 3), round(float(np.hypot(*(b - a + c - e)) / 2), 2), [round(float(v), 2) for p in (a, b, c, e) for v in p], *([ns] if ns else [])])
        for t, x, z, an, w, h in Q.sg:
            if qui(x, z): pv['sg'].append([t, round(x, 2), round(z, 2), round(an, 3), w, h])
        for t, x, z, an, o in Q.og:
            if not qui(x, z): continue
            x, z, an = round(float(x), 2), round(float(z), 2), round(an, 3)
            if t in ('caditoia', 'tombino', 'chiusino'): w, h = dict(caditoia=(.45, .75), tombino=(.65, .65), chiusino=(.6, .6))[t]; pv['sg'].append([dict(caditoia='CAD', tombino='TOM', chiusino='CHI')[t], x, z, an, w, h, round(quota(x, z, H)) if alti.contains(Point(x, z)) else 0])
        pv['pr'] = [o for o in PR if qui(*o[:2])]; pv['tr'] = [o for o in TR if qui(*o[:2])]
        pv['cars'] = [[round(float(x), 2), round(float(z), 2), round(a, 3), c, t] for x, z, a, c, t in Q.auto if qui(x, z)]
        for t, h, l in Q.muri:
            for q in tratti(l.intersection(B)): pv['wl'].append([t, max(.3, h - .95) if t == 3 else h, [round(v, 2) for p in q.coords for v in p], .5 if t in (2, 4) else .3])
        dentro = lambda x, z: reg.contains(Point(x, z)); no = {}
        nl = lambda pts: (l := LineString(list(zip(pts[::2], pts[1::2])))).intersection(r1).length > .5 * l.length
        no['dec'] = [i for i, e in enumerate(d.get('dec') or []) if e[0] < 3 and len(e[5]) > 3 and nl(e[5])]; no['sdec'] = [i for i, e in enumerate(su.get('dec') or []) if e[0] < 3 and nl(e[5])]
        no['zeb'] = [i for i, e in enumerate(d.get('zeb') or []) if dentro(e[0], e[1])]; no['sg'] = [i for i, e in enumerate(su.get('sg') or []) if dentro(e[1], e[2])]
        no['sw'] = []; tagli = []
        for i, (m, w, p, an, fl) in enumerate(su.get('sw') or []):
            c = np.cumsum(np.array(p).reshape(-1, 2), 0) / 100 + (ox, oz); l = LineString(c)
            if not l.intersects(reg): continue
            no['sw'].append(i); s = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]   # fuori dalla zona la striscia continua, coi capi netti
            for q in tratti(l.difference(reg)):
                if q.length < .6: continue
                u = np.array(q.coords); u = u[::-1] if l.project(Point(u[0])) > l.project(Point(u[-1])) else u; ww = [int(round(np.interp(l.project(Point(v)), s, w))) or 1 for v in u]; tagli.append([m, ww, cm(u, ox, oz), an, 0])
        if tagli: pv['sw'] = tagli
        no['trees'] = [e[:2] for e in d.get('trees') or [] if dentro(e[0], e[1])]; no['props'] = [e[:2] for e in d.get('props') or [] if dentro(e[0], e[1])]; no['cars'] = [e[:2] for e in (d.get('cars') or []) + (su.get('cars') or []) if dentro(e[0], e[1])]
        no['wl'] = [i for i, e in enumerate(d.get('wl') or []) if nl(e[2] if not 9 <= e[0] <= 13 else [v for k, v in enumerate(e[2]) if k % 3 < 2])]   # i tipi 9-13 hanno i punti a terne x, z, quota
        for i, e in enumerate(d.get('wl') or []):   # (gt82) muretti generici lungo le vie a sezioni dritte: si tolgono solo nel tratto accanto alla via
            if i in no['wl'] or e[0] > 6 and e[0] != 9 or len(e[2]) < 4: continue
            l = LineString(list(zip(e[2][::3], e[2][1::3], e[2][2::3])) if e[0] == 9 else list(zip(e[2][::2], e[2][1::2])))   # shapely tiene la quota nei tagli
            nm = Q.nomuri if e[0] != 9 else Q.nogr   # i guard-rail di prima solo dove c'e' quello rilevato (gt87)
            if not l.intersects(nm): continue
            no['wl'].append(i); [pv['wl'].append([e[0], e[1], [round(v, 2) for p in q.coords for v in p], *e[3:]]) for q in tratti(l.difference(nm)) if e[0] != 6 and q.length > 2]
        pv['no'] = {a: b for a, b in no.items() if b}; d['pv'] = {a: b for a, b in pv.items() if b}
        # superfici: sotto il rialzo asfalto fino a 40 cm dentro il bordo, poi pavimentazione (per chi legge il png: pedoni, mappe)
        a0, so = leggi(k); N = TPX * 4; f = lambda g: [np.round(((np.array(r.coords) - (ox, oz)) * N / T - .5) * 16).astype(np.int32) for p in pezzi(g) for r in [p.exterior, *p.interiors]]
        def m_(g): a = np.zeros((N, N), np.uint8); L = f(g); L and cv2.fillPoly(a, L, 1, cv2.LINE_8, 4); return a.astype(bool)
        gr = m_(reg.intersection(B)); al = m_(alti.buffer(-.4).union(unary_union([g for q, g in S if q[0] == 'F']))); up = lambda c: cv2.resize(a0[..., c], (N, N), interpolation=cv2.INTER_LINEAR) >= 128; A, P = up(0), up(1); cor = d['su'] and False
        A1 = np.where(gr, (A | P | m_(asf.intersection(B))) & ~al, A); P1 = np.where(gr, al, P); new = a0.copy()
        for c, m in ((0, A1), (1, P1)):
            u = m.astype(np.uint8); dd = np.where(m, cv2.distanceTransform(u, cv2.DIST_L2, 5) - .5, .5 - cv2.distanceTransform(1 - u, cv2.DIST_L2, 5)) * T / N; v = np.clip(128 + dd.reshape(TPX, 4, TPX, 4).mean((1, 3)) * 127 / SDR, 0, 255).round().astype(np.uint8)
            z = cv2.dilate(gr.astype(np.uint8), np.ones((13, 13), np.uint8)).reshape(TPX, 4, TPX, 4).max((1, 3)) > 0; new[..., c] = np.where(z, v, a0[..., c])
        z = gr.reshape(TPX, 4, TPX, 4).any((1, 3)); new[..., 2] = np.where(z & (new[..., 2] < 128), 128, new[..., 2])   # canale B a zero = porfido della vecchia rete: nella zona rilevata il porfido lo mettono i pezzi 'F'
        scrivi(k, a0, so, new); json.dump(d, open(os.path.join(D, 't', k + '.json'), 'w'), separators=(',', ':'))
        for a, b in pv.items(): tot[a] = tot.get(a, 0) + len(b)
    print('pannelli', len(Q.rett), 'riquadri', len(tocca), tot, 'byte', sum(len(json.dumps(d['pv'], separators=(',', ':'))) for d in DD.values()))
if __name__ == '__main__': principale('--togli' in sys.argv)
