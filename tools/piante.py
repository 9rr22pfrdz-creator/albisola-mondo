#!/usr/bin/env python3
"""Piante dei palazzi al loro posto vero (gt81): i lati si spostano dove i rilievi in strada hanno trovato il piede dei muri.

  python3 tools/piante.py [cartella]              linee E dei ricalchi g_X_Z.json (di norma tools/rilievo/suolo, o la variabile GT_RICALCHI)
  python3 tools/piante.py --controlla [cartella]  solo l'elenco degli scarti, non scrive niente
  python3 tools/piante.py --togli                 rimette tutto com'era, al byte
Ripetibile: ogni lancio riparte dai valori di prima, tenuti nella chiave pt dei riquadri. Senza linee E nessun file cambia. Il numero e l'ordine dei
vertici, dei lati, dei palazzi e delle porte non cambiano mai: chi ricorda un indice (lato q, frazione f, chiave ed) resta a posto.

Come: prima si toglie lo scarto comune del rilievo (tools/rilievo/campo.py, lo stesso che usa tools/pianta.py): qui resta solo quello che è sbagliato nella
pianta. Ogni E si divide in tratti diritti e ogni tratto cerca il lato di palazzo parallelo, entro 3 m, che guarda la strada più vicina (o che le dà le
spalle: vie pedonali e cortili nei dati non ci sono; mai però il muro di fronte, dall'altra parte del vicolo); lo scarto lungo la normale è una mediana, più
una piccola rotazione se il lato è coperto bene. Poi un solo conto ai minimi quadrati per tutti i vertici: i lati misurati vanno al loro posto, gli altri
restano dove sono (peso minore), i vertici e i muri in comune fra palazzi restano attaccati. Se ne esce una pianta storta (lati invertiti o girati, area troppo
diversa, palazzi che si sovrappongono) si rinuncia alla misura colpevole e lo si dice. Sotto i 35 cm non si tocca: è l'errore del rilievo e del campo.
Solo segnalati: E senza lato, coperture scarse, muri girati di più di 4 gradi, rientranze, spigoli che la pianta non ha, muri finiti in carreggiata, porte ostruite.
Fermi: i luoghi simbolo disegnati a coordinate fisse (tutti quelli di js/luoghi_*.js tranne quelli di Capo letti uno per uno, vedi FERMI), i
complessi (cx-) e i palazzi con una piazzola sul tetto (data/piste.json); chi li tocca resta attaccato a loro.

CENSIMENTO di chi dipende da b.r (git grep di b.r e ['r'], 29-12-2026):
  si spostano qui       r; rv (tetto: x, z e la trama dei tetti piani; le quote no); ed[4] (posto per tende e insegne, dalla strada); pz[5] (varchi dei
                        portici, in metri dal capo del lato); props entro 45 cm dal muro o finiti dentro (con su.pr); alberi, auto, ombrelloni e
                        sculture finiti dentro (trees, cars, su.cars, umb, ar); capi di muretti e siepi (wl), cavi (ca) e pensiline (cn) attaccati al
                        muro; data/negozi.json, case.json, armerie.json (x z a: gli id restano, i salvataggi non se ne accorgono); far.json (b)
  rilanciati da qui     tools/garages.mjs (garages.json) e tools/mappa.py (map/map.json): pochi secondi, ricavati solo dai riquadri
  si aggiornano da soli js/world.js (muri, urti, vetrine, insegne, porte, officine, pois), garages, facciate, balconi, portici, parkour, vista,
                        luoghi di Capo: leggono r, ed, pz quando nasce il riquadro; vetrine e porte stanno a una frazione del lato e scorrono con lui
  da rilanciare dopo    muri.py (i cm di fa sono sulla lunghezza vecchia del lato), pianta.py (taglia il suolo sui muri; pv.no ricorda il posto degli
                        arredi), mappa3d.py, lontano.py, mappa3d_luoghi.mjs (tengono l'impronta dei riquadri: se no controlla.mjs si ferma)
  non cambia            quote (y0 y1, terreno h), png dei riquadri (il colore del suolo entra già un metro sotto i muri; oltre ci pensa pianta.py, e
                        fuori dai pannelli suoli.py), su.sw e su.sg, net.json, vecchi.json, fondale (una luce per palazzo), scala dei pilastri pz[4]
  da non rilanciare     negozi.mjs, armerie.mjs, case.mjs, attivita.mjs: rifanno le scelte da capo (porte, id); i posti li ha già spostati questo

ORDINE: … spianate, build_zones, piani, PIANTE, suoli, alberate, facciate, muri, arredo, pianta, garages, mappa, mappa3d, lontano, mappa3d_luoghi.
Sui riquadri già finiti (il caso normale) si lancia questo e poi muri.py, pianta.py, mappa3d.py, lontano.py, mappa3d_luoghi.mjs. Che cosa succede agli altri se
le piante si spostano dopo di loro: suoli.py non sa del muro nuovo (dove c'è il pannello lo copre pianta.py, altrove si rilancia coi riquadri toccati);
alberate.py non serve (alberi scostati qui); facciate.py non guarda le misure, ma le tinte dipendono dai vicini entro 9 m: rilanciarlo può ritoccarne
qualcuna; arredo.py è già seguito qui, rilanciarlo rifà lampade e cavi sui muri nuovi. Per togliere: prima --togli di pianta.py e muri.py, poi questo.
Se fra il lancio e --togli un altro strumento ha riscritto un arredo, quello resta com'è e viene contato fra i «non ritrovati».

Chiave pt: r {id: anello di prima}, rv {id: [posto, x, z, u, v, …]}, ed [[id, lato, posto di prima]], va {id: varchi}, o [[campo, voce, posto, x z di
adesso, x z di prima]], g [[file, chiave, x z a di adesso, x z a di prima]].
"""
import collections, glob, json, math, os, re, subprocess, sys, time
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, 'tools', 'rilievo')); t0 = time.time()
import campo as rilievo
from vie_zona import PALAZZI, VIE
from campo import D, PASSO, RIQ
from shapely import prepare
from shapely.ops import unary_union
LUNGO = unary_union([LineString(d['asse']).buffer(30) for d in VIE]) if VIE else Polygon(); prepare(LUNGO)   # (gt83) lungo le vie a sezioni dritte i palazzi restano dove li mette la carta: larghezze e fronti vengono da lì
LONTANO, SOGLIA = rilievo.STRETTO, .35                   # spostamento massimo, scarto che non si tocca
GIRO, AREA = 4, .35                                      # rotazione massima di un lato (gradi), quota massima di area che cambia
ATTACCO, ACCOSTO = .15, .45                              # vertice su un muro altrui; arredo addossato
# luoghi simbolo di Capo che il disegno tiene a coordinate fisse; gli altri di js/luoghi_capo.js seguono i lati (lato(S, b, q), punti(b))
FERMI = {'229074_16959', '229074_16960', '229074_16961', '229074_16943', '229074_16944', '229074_17781', '229074_17919', 'osm398156808', 'osm161391604', 'osm161391620'}
ids = lambda f: set(re.findall(r"'((?:\d+_\d+|osm\d+)(?:_[kq]\d+)?)'\s*:", open(f).read()))
CAPO = ids(os.path.join(ROOT, 'js', 'luoghi_capo.js')); SIMBOLI = set().union(*(ids(f) for f in glob.glob(os.path.join(ROOT, 'js', 'luoghi_*.js'))))
FERMI |= PALAZZI | SIMBOLI - CAPO | {e['tetto'] for c in json.load(open(os.path.join(D, 'piste.json')))['campi'] for e in c.get('eliporti') or [] if e.get('tetto')}
base = lambda i: re.sub(r'(_[kqp]\d+)+$', '', i)
fermo = lambda b: b['id'].startswith('cx-') or b['k'] == 'centro' or not (b.get('fa') or {}).get('z') and (b['id'] in FERMI or base(b['id']) in FERMI)
num = lambda v, n=2: int(round(v, n)) if round(v, n) == int(round(v, n)) else round(float(v), n)   # come lo scrive javascript


# ---------------------------------------------------------------- file: lettura e scrittura al byte
class File:   # un json col testo di prima; si riscrive solo se cambia
    def __init__(s, f):
        s.f = f; s.txt = open(f, encoding='utf8').read(); s.d = json.loads(s.txt); s.come = next((c for c in range(3) if s.testo(c) == s.txt), None)
        if s.come is None: sys.exit(f'{f}: scritto in un modo che non so rifare al byte')
    def testo(s, c=None):
        c = s.come if c is None else c
        if c < 2: return json.dumps(s.d, separators=(',', ':'), ensure_ascii=not c)
        return '[\n' + ',\n'.join(json.dumps(o, separators=(',', ':'), ensure_ascii=False) for o in s.d) + '\n]\n' if isinstance(s.d, list) else ''
    def salva(s, prova):
        t = s.testo()
        if t == s.txt: return 0
        if not prova: open(s.f, 'w', encoding='utf8').write(t)
        return 1

R, G, PERSI = {}, {}, collections.Counter()
def riq(k):
    if k not in R and k in RIQ: R[k] = File(os.path.join(D, 't', k + '.json'))
    return R.get(k)
def glo(n):
    if n not in G: G[n] = File(os.path.join(D, n + '.json'))
    return G[n].d
def voci(d, campo): return (d.get('su') or {}).get(campo[3:]) or [] if campo.startswith('su.') else d.get(campo[:2] if campo[:2] == 'cn' else campo) or []
def dove(campo, o): return o[2] if campo == 'wl' else o[int(campo[2])] if campo[:2] == 'cn' else o[0] if campo == 'b' else o   # l'elenco piatto dove stanno x e z
chiave = lambda n, o: o['id'] if n != 'armerie' else f"{o['b']}:{o['q']}:{o['f']}"

def rimetti(k):   # i valori di prima di un riquadro
    d = R[k].d; pt = d.get('pt')
    if not pt: return 0
    B = {b['id']: b for b in d['b']}
    for i, r in pt['r'].items(): B[i]['r'][:] = r
    for i, L in pt['rv'].items():
        for q in range(0, len(L), 5): v = B[i]['rv']; p = L[q]; v[p], v[p + 2], v[p + 3], v[p + 4] = L[q + 1:q + 5]
    for i, q, v in pt['ed']: B[i]['ed'][q][4] = v
    for i, v in pt['va'].items(): B[i]['pz'][5] = v
    for campo, i, j, xn, zn, xo, zo in reversed(pt['o']):
        V = voci(d, campo) if campo != 'b' else glo('far')['b']; ok = lambda o: dove(campo, o)[j:j + 2] == [xn, zn]
        o = V[i] if i < len(V) and ok(V[i]) else next((o for o in V if ok(o)), None) if campo != 'b' else None
        if o is None: PERSI[campo] += 1
        else: dove(campo, o)[j:j + 2] = [xo, zo]
    for n, c, xn, zn, an, xo, zo, ao in pt['g']:
        o = next((o for o in glo(n) if chiave(n, o) == c and [o['x'], o['z'], o['a']] == [xn, zn, an]), None)
        if o is None: PERSI[n] += 1
        else: o['x'], o['z'], o['a'] = xo, zo, ao
    return 1


# ---------------------------------------------------------------- palazzi e nodi
def nodi(M_):   # vertici uguali di palazzi diversi = un nodo solo; vertici appoggiati al muro di un altro = legami
    P, lati, S, A = M_.P, M_.lati, M_.S, M_.A; V = np.concatenate([p.r for p in P]); da = np.cumsum([0] + [p.n for p in P]); M = list(range(len(V))); C = {}
    def cima(i):
        while M[i] != i: i = M[i]
        return i
    for i, (x, z) in enumerate(V):
        a, c = math.floor(x / .05), math.floor(z / .05)
        for u in (a - 1, a, a + 1):
            for w in (c - 1, c, c + 1):
                for j in C.get((u, w), ()):
                    if math.hypot(x - V[j][0], z - V[j][1]) <= .021 and cima(i) != cima(j): M[max(cima(i), cima(j))] = min(cima(i), cima(j))
        C.setdefault((a, c), []).append(i)
    for i, p in enumerate(P): p.v = np.array([cima(j) for j in range(da[i], da[i + 1])])
    leg = []
    for i, p in enumerate(P):
        for c in range(p.n):
            for h in A.query(Point(p.r[c]).buffer(ATTACCO)):
                j, q = lati[h]; w = P[j]
                if j == i or p.v[c] in (w.v[q], w.v[(q + 1) % w.n]) or S[h].distance(Point(p.r[c])) > ATTACCO: continue
                t = float(np.clip((p.r[c] - w.r[q]) @ w.u[q] / w.L[q], 0, 1)); leg.append((i, int(p.v[c]), j, q, t))
    return leg


# ---------------------------------------------------------------- misura dei lati (abbinamento in tools/rilievo/campo.py)
def stima(L, C):   # campioni (posto, scarto) di un lato lungo L -> scarto ai due capi, copertura, tratti che non tornano
    C = np.array(sorted(C)); t, o = C[:, 0], C[:, 1]; cop = len(set(np.clip(t, 0, L - 1e-6) // PASSO)) * PASSO; cop = min(L, cop); m, q = 0., float(np.median(o)); medio = lambda m, q: np.abs(o - q - m * t).mean(); storto = False
    if cop >= .6 * L and L >= 3 and len(t) > 7:
        i, j = np.triu_indices(len(t)); v = np.abs(t[i] - t[j]) > .35 * L
        if v.any():
            m0 = float(np.median((o[i] - o[j])[v] / (t[i] - t[j])[v])); g = math.tan(math.radians(GIRO)); m1 = min(g, max(-g, m0)); q1 = float(np.median(o - m1 * t)); storto = (abs(m0) - g) * L > .5
            if abs(m1) * L > SOGLIA and medio(m1, q1) < medio(m, q) - .03: m, q = m1, q1
    via = np.abs(o - q - m * t) > .45; tr = []; c = None   # tratti lunghi fuori dalla retta
    for i in range(len(t) + 1):
        if i < len(t) and via[i]: c = [i, i] if c is None else [c[0], i]
        elif c: tr += [(t[c[0]], t[c[1]], float(np.median(o[c[0]:c[1] + 1])))] if t[c[1]] - t[c[0]] > 1.2 else []; c = None
    return np.clip([q, q + m * L], -LONTANO, LONTANO), cop, tr, float(via.mean()), storto


# ---------------------------------------------------------------- il conto dei vertici
def risolvi(P, leg, mis, attivi):
    I = sorted({int(v) for i in attivi for v in P[i].v}); N = {v: j for j, v in enumerate(I)}; rr, cc, vv, yy = [], [], [], []
    def riga(w, y, *t):
        for v, (x, z) in t:
            for e, c in ((0, x), (1, z)): rr.append(len(yy)); cc.append(2 * N[v] + e); vv.append(w * c)
        yy.append(w * y)
    tenuti = {int(P[i].v[c % P[i].n]) for i, q in mis for c in (q, q + 1)}   # freno ai vertici fra due lati misurati quasi in fila: se non vanno d'accordo ci si ferma a metà, non si scivola lontano
    for v in I: w = 1 if v in tenuti else .05; riga(w, 0, (v, (1, 0))); riga(w, 0, (v, (0, 1)))
    for i in attivi:
        p = P[i]
        for q in range(p.n):
            L = p.L[q]; a, b = int(p.v[q]), int(p.v[(q + 1) % p.n]); n, u = p.o[q], p.u[q]
            if a == b or L < .01: continue
            if p.f: [riga(1000, 0, (v, e)) for v in (a, b) for e in ((1, 0), (0, 1))]
            if (i, q) in mis: (da, db), w = mis[i, q]; riga(w, da, (a, n)); riga(w, db, (b, n))
            else: w = min(1, L / 3); riga(w, 0, (a, n)); riga(w, 0, (b, n))
            riga(.6 * min(1, 2 / L), 0, (b, n), (a, -n)); riga(.15 * min(1, 3 / L), 0, (b, u), (a, -u))
    for i, v, j, q, t in leg:
        if i in attivi and j in attivi: p = P[j]; n = p.o[q]; riga(100, 0, (v, n), (int(p.v[q]), -(1 - t) * n), (int(p.v[(q + 1) % p.n]), -t * n))
    W = coo_matrix((vv, (rr, cc)), (len(yy), 2 * len(I))).tocsc(); x = spsolve((W.T @ W).tocsc(), W.T @ np.array(yy)).reshape(-1, 2); m = np.hypot(*x.T); x[m < .035] = 0
    return {v: x[N[v]] for v in I}

def nuovo(p, d): return np.round(p.r + [d.get(int(v), (0, 0)) for v in p.v], 2)
def guasti(P, d, cambiati, TP):   # piante che il conto ha rovinato: {palazzo: perché}
    K = {}
    for i in cambiati:
        p = P[i]; r = p.r2; g = p.g2; a = (r[:, 0] * np.roll(r[:, 1], -1) - np.roll(r[:, 0], -1) * r[:, 1]).sum() / 2; e = np.roll(r, -1, 0) - r; l = np.hypot(*e.T)
        if np.hypot(*(r - p.r).T).max() > LONTANO + .3: K[i] = 'un vertice andrebbe oltre 3 m'
        elif p.g.is_valid and not g.is_valid: K[i] = 'la pianta si incrocia'
        elif a * p.s <= 0 or abs(abs(a) - p.A) > max(6, AREA * p.A): K[i] = f'area da {p.A:.0f} a {a * p.s:.0f} m²'
        else:
            for q in range(p.n):
                if p.L[q] < .2: continue
                c = (e[q] @ p.u[q]) / max(l[q], 1e-9)
                if l[q] < .05 or c < (.94 if p.L[q] > 3 else .64 if p.L[q] > 1 else .2): K[i] = f'il lato {q} si gira o sparisce'; break
        if i in K: continue
        for j in TP.query(g.buffer(LONTANO + .3)):
            w = P[j]
            if j == i or base(w.id) == base(p.id) or min(w.b['y1'], p.b['y1']) - max(w.b['y0'], p.b['y0']) < .5 or not (g.is_valid and w.g2.is_valid and p.g.is_valid and w.g.is_valid) or not g.intersects(w.g2): continue
            if (s := g.intersection(w.g2).area - p.g.intersection(w.g).area) > .4 + .02 * (len(p.r) + len(w.r)): K[i] = f'entrerebbe in {w.id} per {s:.1f} m²'; break
    return K


# ---------------------------------------------------------------- spostamento di un punto qualsiasi
def medie(r, d, x):   # dentro un anello: coordinate del valor medio, lineari sui lati
    s = r - x; l = np.hypot(*s.T); i = int(l.argmin())
    if l[i] < 1e-6: return d[i]
    s2, l2 = np.roll(s, -1, 0), np.roll(l, -1); A = s[:, 0] * s2[:, 1] - s[:, 1] * s2[:, 0]; c = (s * s2).sum(1); m = l * l2 + c; q = np.where(np.abs(A) > 1e-9, (l * l2 - c) / np.where(np.abs(A) > 1e-9, A, 1), 0)
    if (m < 1e-9).any(): return None
    w = (np.roll(q, 1) + q) / l; return (w[:, None] * d).sum(0) / w.sum() if abs(w.sum()) > 1e-9 else None
def sul_bordo(p, x):   # lato, posto 0..1 e distanza del punto più vicino del bordo vecchio
    e = np.clip(((x - p.r) * p.u).sum(1), 0, p.L); v = p.r + p.u * e[:, None] - x; l = np.hypot(*v.T); q = int(l.argmin()); return q, float(e[q] / max(p.L[q], 1e-9)), float(l[q])
def tetto(F, x):
    for p in F:
        if p.g.covers(Point(x)) and sul_bordo(p, x)[2] > 1e-6:
            v = medie(p.r, p.d, x)
            if v is not None: return v
    p, (q, t, _) = min(((p, sul_bordo(p, x)) for p in F), key=lambda e: e[1][2]); return p.d[q] * (1 - t) + p.d[(q + 1) % p.n] * t
def col_muro(p, x):   # chi sta addosso a un muro: segue la normale; sullo spigolo segue lo spigolo; se il lato si accorcia non resta oltre il capo
    q, t, l = sul_bordo(p, x); j = (q + 1) % p.n; a = t * p.L[q]
    if a < .1 or a > p.L[q] - .1: return p.d[q if a < .1 else j], l, q
    v = p.o[q] * ((p.d[q] * (1 - t) + p.d[j] * t) @ p.o[q]); e = p.r2[j] - p.r2[q]; L = math.hypot(*e); s = (x + v - p.r2[q]) @ e / L; return v + e / L * (min(max(s, .1), L - .1) - s if L > .2 else 0), l, q


def principale():
    ARG = sys.argv[1:]; togli, prova = '--togli' in ARG, '--controlla' in ARG; ARG = [a for a in ARG if not a.startswith('--')]
    cart = rilievo.cartella(*ARG[:1]); E = [] if togli else rilievo.ricalchi(cart); vecchi = []
    for f in sorted(glob.glob(os.path.join(D, 't', '*.json'))):
        with open(f, encoding='utf8') as h:
            if '"pt":{' in h.read(): vecchi.append(os.path.basename(f)[:-5])
    for k in vecchi: riq(k)
    tolti = sum(rimetti(k) for k in vecchi); PT = {}; pt = lambda k: PT.setdefault(k, dict(r={}, rv={}, ed=[], va={}, o=[], g=[])); mossi, FA = [], set()
    if E:
        Q = [k for k in rilievo.riquadri(E) if riq(k)]; C, M = rilievo.calcola(E, {k: R[k].d for k in Q}); print('scarto comune del rilievo, tolto prima di misurare (x z del centro):\n  ' + '\n  '.join(rilievo.elenco(E, C)))
        for p in M.P: p.f = fermo(p.b) or not (p.b.get('fa') or {}).get('z') and LUNGO.intersects(Polygon(p.r).buffer(0))
        mossi, FA = conto(M, Q, rilievo.corrette(E, C), pt)
    for k in sorted(set(vecchi) | set(PT)):   # pt resta al suo posto fra le chiavi; sa (spianate.py) resta l'ultima
        d = R[k].d; n = PT.get(k)
        if n and any(n.values()):
            if 'pt' in d: d['pt'] = n
            else: sa = d.pop('sa', None); d['pt'] = n; (sa is not None and d.update(sa=sa))
        else: d.pop('pt', None)
    n = sum(f.salva(prova) for f in [*R.values(), *G.values()])
    print(f"piante: {len(E)} linee E, {len(mossi)} palazzi spostati, {tolti} riquadri ripartiti da prima, {n} file {'da riscrivere' if prova else 'riscritti'} - {time.time() - t0:.1f} s")
    if PERSI: print('  attenzione, non ritrovati (riscritti da un altro strumento, restano come sono):', dict(PERSI))
    if n and not prova:
        if os.path.realpath(D) == os.path.realpath(os.path.join(ROOT, 'data')):
            for c in (['node', 'tools/garages.mjs'], ['python3', 'tools/mappa.py']): print(' ', c[1] + ':', subprocess.run(c, cwd=ROOT, check=True, capture_output=True, text=True).stdout.strip())
        print('  da rilanciare, in quest\'ordine:' + (' tools/muri.py (facciate rilevate su ' + ' '.join(sorted(FA)) + ');' if FA else ' tools/muri.py se ci sono schede;') + ' tools/pianta.py; tools/mappa3d.py; tools/lontano.py; tools/mappa3d_luoghi.mjs; poi tools/controlla.mjs')


def conto(M, Q, E, pt):
    P, lati = M.P, M.lati; leg = nodi(M); V, soli, angoli = rilievo.abbina(M, E, LONTANO); mis, righe, fuori = {}, {}, []
    for h, C in sorted(V.items(), key=lambda e: lati[e[0]]):
        i, q = lati[h]; p = P[i]; L = p.L[q]; (da, db), cop, tr, via, storto = stima(L, C); nota = ''
        if cop < (.6 * L if L < 3 else min(8, max(2, .2 * L))): nota = 'copertura scarsa, non applicato'
        elif storto: nota = f'il muro vero è girato di più di {GIRO} gradi, non applicato'
        elif via > .35: nota = 'il muro vero non è diritto come il lato, non applicato'
        elif max(abs(da), abs(db)) < SOGLIA: da = db = 0; nota = 'già al suo posto'
        if tr and 'scarsa' not in nota: fuori += [f'{p.id} lato {q}: da {a:.1f} a {b:.1f} m il muro vero sta a {o:+.1f} m (rientranza o risalto che la pianta non ha)' for a, b, o in tr]
        if cop < .6: continue
        if p.f and not nota: nota = 'luogo disegnato a coordinate fisse, non applicato'
        if not nota or nota[0] == 'g': mis[i, q] = ((da, db), 10 if cop >= 3 else 5)
        righe[i, q] = [L, cop, da, db, nota]
    # gruppi di palazzi attaccati, a partire da quelli con un lato da spostare
    per = collections.defaultdict(set); vic = collections.defaultdict(set); d = {}
    for i, p in enumerate(P): [per[int(v)].add(i) for v in p.v]
    for s in per.values(): [vic[i].update(s) for i in s]
    for i, _, j, *_ in leg: vic[i].add(j); vic[j].add(i)
    TP = STRtree([p.g for p in P])
    for p in P: p.r2, p.g2, p.d = p.r, p.g, np.zeros_like(p.r)
    while True:
        att, coda = set(), sorted({i for (i, q), ((a, b), _) in mis.items() if a or b})
        while coda:
            i = coda.pop()
            if i not in att: att.add(i); coda += sorted(vic[i] - att) if not P[i].f else []
        att = sorted(att); d = risolvi(P, leg, mis, set(att)) if att else {}; cam = []
        for i, p in enumerate(P):
            r = nuovo(p, d) if i in set(att) else p.r
            if (r != p.r).any(): cam.append(i); p.r2 = r; p.g2 = Polygon(r); p.d = r - p.r
            else: p.r2, p.g2, p.d = p.r, p.g, np.zeros_like(p.r)
        K = guasti(P, d, cam, TP)
        if not K: break
        i = min(K, key=lambda i: P[i].id); C = [e for e, ((a, b), _) in mis.items() if (a or b) and e[0] == i] or [e for e, ((a, b), _) in mis.items() if (a or b) and e[0] in vic[i]] or [e for e, ((a, b), _) in mis.items() if a or b]
        e = max(C, key=lambda e: (max(map(abs, mis[e][0])), e)); del mis[e]; righe[e][4] = f'non applicato: {K[i]}' + (f' ({P[i].id})' if e[0] != i else '')
    # ------------------------------------------------ rapporto sui lati
    print(f'lati misurati: {len(righe)} (+ in fuori, - in dentro, ai due capi del lato)')
    for (i, q), (L, cop, da, db, nota) in sorted(righe.items(), key=lambda e: (P[e[0][0]].id, e[0][1])):
        p = P[i]; j = (q + 1) % p.n; m = (p.r[q] + p.r[j]) / 2; ra, rb = p.d[q] @ p.o[q] - da, p.d[j] @ p.o[q] - db
        if not nota and max(abs(ra), abs(rb)) > .2: nota = f'resta fuori di {ra:+.2f} {rb:+.2f}: tirato da un vicino'
        print(f"  {p.id:18} lato {q:2} a {m[0]:.0f},{m[1]:.0f}  lungo {L:5.1f}, visto {cop:5.1f}  scarto {da:+.2f} {db:+.2f}  {nota}")
    for n, a, b, l, v in soli: print(f'  E senza lato: {n}, da {a[0]:.1f},{a[1]:.1f} a {b[0]:.1f},{b[1]:.1f}, {v:.1f} m su {l:.1f}')
    for s in fuori: print('  ' + s)
    visti = {i for i, _ in righe}; TV = np.concatenate([P[i].r2 for i in sorted(visti)]) if visti else np.zeros((0, 2))
    for n, c in angoli:
        if len(TV) and .8 < (l := float(np.hypot(*(TV - c).T).min())) < 40 and any(P[i].g2.exterior.distance(Point(c)) < 1 for i in visti): print(f'  spigolo vero a {c[0]:.1f},{c[1]:.1f} ({n}): il più vicino della pianta è a {l:.1f} m')
    if not cam: return [], set()
    sposta(M, cam, Q, pt); return [P[i].id for i in cam], {P[i].id for i in cam if P[i].b.get('fa')}


def sposta(M, cam, Q, pt):   # tutto quello che dipende dai vertici mossi
    P, strade, mezza, ST = M.P, M.strade, M.mezza, M.ST; per = collections.defaultdict(list); conta = collections.Counter(); avvisi = []; CAM = [P[i] for i in cam]; NUOVI = STRtree([p.g2 for p in P])
    for p in P: per[base(p.id)].append(p)
    def libero(p, r, q):   # posto davanti a un lato verso la strada, in decimetri senza tetto (front_room di tools/build_world.py)
        a, b = r[q], r[(q + 1) % p.n]; v = 12.
        for t in (.2, .5, .8):
            c = Point(a + (b - a) * t + p.o[q] * .3)
            for h in ST.query(c.buffer(12)) if ST is not None else (): v = min(v, strade[h].distance(c) + .3 - mezza[h])
        return v * 10
    for p in CAM:
        b, o = p.b, pt(p.k); o['r'][p.id] = b['r'][:]; b['r'][:] = [round(float(v), 2) for v in p.r2.ravel()]; conta['piante'] += 1; assi = np.hypot(*p.d.T).max()
        for q, e in enumerate(b['ed']):
            j = (q + 1) % p.n; s = float((p.d[q] + p.d[j]) @ p.o[q]) / 2
            if len(e) > 4 and e[4] and abs(s) > .05:
                c = libero(p, p.r, q); v = int(round(min(30, max(0, (max(c, 30) if e[4] == 30 else e[4]) + libero(p, p.r2, q) - c))))
                if v != e[4]: o['ed'].append([p.id, q, e[4]]); e[4] = v
            if len(e) > 3 and e[3]: conta['vetrine'] += len(e[3])
        if (b.get('pz') or [0])[5:]:   # varchi: stessi punti del mondo, metri dal capo nuovo
            va = []
            for q, s, w in b['pz'][5]: e = p.r2[(q + 1) % p.n] - p.r2[q]; L = math.hypot(*e); va.append([q, round(min(L, max(0, float((p.r[q] + p.u[q] * s - p.r2[q]) @ e / L))), 2), w])
            if va != b['pz'][5]: o['va'][p.id] = b['pz'][5]; b['pz'][5] = va
        c = [m for s, m in zip(strade, mezza) if s.distance(p.g2) < m - .1 <= s.distance(p.g)]
        if c: avvisi.append(f'{p.id}: il muro nuovo entra in una strada disegnata larga {2 * c[0]:.1f} m')
    for p in [p for i in sorted({base(p.id) for p in CAM}) for p in per[i]]:   # il tetto sta sul corpo principale anche quando si muove quello sul portico
        rv = p.b.get('rv') or []; F = per[base(p.id)]; L, vis = [], {}
        for q in range(0, len(rv) - 4, 5):
            x = (rv[q], rv[q + 2]); v = vis.get(x)
            if v is None: v = vis[x] = tetto(F, np.array(x, float))
            a, c = round(x[0] + float(v[0]), 2), round(x[1] + float(v[1]), 2)
            if (a, c) == x: continue
            piano = (rv[q + 3], rv[q + 4]) == x; L += [q, *x, rv[q + 3], rv[q + 4]]; rv[q], rv[q + 2] = a, c
            if piano: rv[q + 3], rv[q + 4] = a, c
        if L: pt(p.k)['rv'][p.id] = L; conta['tetti'] += 1
    # ------------------------------------------------ arredi, alberi, auto, muretti, cavi, pensiline
    TV = STRtree([p.g for p in CAM]); giu = [p for p in CAM if not p.b.get('lf')]; TG = STRtree([p.g for p in giu]) if giu else None
    def mossa(x, marg, addosso):   # di quanto va spostato un oggetto a terra (o niente)
        best = None
        for h in TG.query(Point(x).buffer(LONTANO + 1.5)) if TG is not None else ():
            p = giu[h]; c = Point(x)
            if p.g.covers(c) and sul_bordo(p, x)[2] > .3: return None   # era già dentro: sta sul tetto o in un cortile
            v, l, q = col_muro(p, x)
            if l <= addosso or p.g2.distance(c) < marg and v @ p.o[q] > .05:
                if math.hypot(*v) > .04 and (best is None or l < best[1]): best = (v, l)
        return best and best[0]
    def segna(k, campo, i, j, L, v, n=2): a = [num(L[j] + v[0], n), num(L[j + 1] + v[1], n)]; pt(k)['o'].append([campo, i, j, *a, L[j], L[j + 1]]); L[j:j + 2] = a; conta[campo[:2] if campo[:2] == 'cn' else campo] += 1
    X = [p.g.bounds for p in CAM] + [p.g2.bounds for p in CAM]; X = (min(b[0] for b in X) - 4, min(b[1] for b in X) - 4, max(b[2] for b in X) + 4, max(b[3] for b in X) + 4); qui = lambda x, z: X[0] < x < X[2] and X[1] < z < X[3]
    for k in sorted(Q):
        d = R[k].d; pr = (d.get('su') or {}).get('pr') or []
        for campo, marg, addosso in (('props', .25, ACCOSTO), ('trees', .3, 0), ('cars', 1.0, 0), ('su.cars', 1.0, 0), ('umb', .6, 0), ('ar', .3, 0)):
            for i, o in enumerate(voci(d, campo)):
                if not qui(*o[:2]): continue
                s = next((n for n, e in enumerate(pr) if campo == 'props' and abs(e[0] - o[0]) < .06 and abs(e[1] - o[1]) < .06), None); x = np.array(pr[s][2:4] if s is not None else o[:2], float); v = mossa(x, marg, addosso)   # su.pr: disegnato altrove
                if v is None: continue
                if s is not None: segna(k, 'su.pr', s, 0, pr[s], v); segna(k, 'su.pr', s, 2, pr[s], v)
                segna(k, campo, i, 0, o, v); c = Point(x + v)
                if any(P[h].g2.covers(c) and not P[h].b.get('lf') for h in NUOVI.query(c)): avvisi.append(f'{campo} a {x[0] + v[0]:.1f},{x[1] + v[1]:.1f} resta dentro un palazzo')
        for campo, passo in (('wl', 2), ('cn1', 2), ('cn2', 2), ('ca', 3)):
            for i, o in enumerate(voci(d, campo)):
                L = dove(campo, o)
                for j in range(0, 6 if campo == 'ca' else len(L) - 1, passo):
                    if not qui(L[j], L[j + 1]): continue
                    x = np.array(L[j:j + 2], float); C = [e for h in TV.query(Point(x).buffer(.5)) for e in [col_muro(CAM[h], x)] if e[1] < (.6 if campo == 'ca' else .35)]
                    if C and math.hypot(*(v := min(C, key=lambda e: e[1])[0])) > .04: segna(k, campo, i, j, L, v)
    # ------------------------------------------------ file globali
    B = {p.id: p for p in CAM}; via = lambda x, z, p: any(P[h].g2.covers(Point(x, z)) and not P[h].b.get('lf') and not P[h].b.get('pz') and P[h].b['k'] != 'centro' for h in NUOVI.query(Point(x, z)))
    for n in ('negozi', 'case', 'armerie'):
        for o in glo(n):
            p = B.get(o['b'])
            if p is None: continue
            q, j = o['q'], (o['q'] + 1) % p.n; e = p.r2[j] - p.r2[q]; L = math.hypot(*e); n2 = p.s * np.array([e[1], -e[0]]) / L; v = p.d[q] * (1 - o['f']) + p.d[j] * o['f'] + (n2 - p.o[q]) * 1.5
            x, z = num(o['x'] + v[0], 1), num(o['z'] + v[1], 1); g = math.atan2(-n2[0], -n2[1]) - math.atan2(-p.o[q][0], -p.o[q][1]); a = num((o['a'] + g + math.pi) % (2 * math.pi) - math.pi, 3) if abs(math.remainder(g, 2 * math.pi)) > 5e-4 else o['a']
            if [x, z, a] == [o['x'], o['z'], o['a']]: continue
            if via(x, z, p) and not any(P[h].g.covers(Point(o['x'], o['z'])) for h in NUOVI.query(Point(o['x'], o['z']).buffer(4))): avvisi.append(f"{n}: la porta {chiave(n, o)} è ostruita da un palazzo")
            if o.get('w', 1.3) + .5 > L: avvisi.append(f"{n}: la porta {chiave(n, o)} non sta più nel lato, ora lungo {L:.1f} m")
            pt(p.k)['g'].append([n, chiave(n, o), x, z, a, o['x'], o['z'], o['a']]); o['x'], o['z'], o['a'] = x, z, a; conta['porte'] += 1
    VR, VD = np.concatenate([p.r for p in CAM]), np.concatenate([p.d for p in CAM])   # volumi lontani: gli stessi vertici al decimo di metro
    for i, f in enumerate(glo('far')['b']):
        L = f[0]
        for j in range(0, len(L), 2):
            if not qui(L[j], L[j + 1]): continue
            l = np.hypot(VR[:, 0] - L[j], VR[:, 1] - L[j + 1]); v = VD[l.argmin()]
            if l.min() < .11 and [num(L[j] + v[0], 1), num(L[j + 1] + v[1], 1)] != L[j:j + 2] and (k := f'{f[5]}_{f[6]}') in Q: segna(k, 'b', i, j, L, v, 1)
    conta['volumi lontani (vertici)'] = conta.pop('b', 0)
    # ------------------------------------------------ punti fissi del gioco che ora cadono dentro un muro
    def punti(o, w):
        if isinstance(o, dict):
            if isinstance(o.get('x'), (int, float)) and isinstance(o.get('z'), (int, float)): yield w, o['x'], o['z']
            for a, v in o.items(): yield from punti(v, f"{w} {o.get('id') or o.get('n') or a}")
        elif isinstance(o, list):
            if 1 < len(o) < 8 and all(isinstance(v, (int, float)) for v in o): yield w, o[0], o[1]
            else:
                for v in o: yield from punti(v, w)
    for n in ('attivita', 'sfide', 'meta', 'barche'):
        for w, x, z in punti(json.load(open(os.path.join(D, n + '.json'))), n):
            if qui(x, z) and any(p.g2.covers(Point(x, z)) and not p.g.covers(Point(x, z)) for p in giu): avvisi.append(f'{w}: il punto {x},{z} ora è dentro un palazzo')
    print('spostati:', ', '.join(f'{k} {v}' for k, v in conta.items() if v))
    for a in avvisi: print('  attenzione:', a)


if __name__ == '__main__': principale()
