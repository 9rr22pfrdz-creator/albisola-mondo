#!/usr/bin/env python3
"""Muri rilevati (gt81): dalle schede scritte guardando le fotografie ai dati dei riquadri, per js/muri.js.
    python3 tools/muri.py [schede.json]   dopo tools/facciate.py; poi lontano.py, mappa3d.py, mappa3d_luoghi.mjs. Senza nome: tools/rilievo/facciate.json
    python3 tools/muri.py --togli         rimette i riquadri com'erano prima
    python3 tools/muri.py --controlla …   solo gli avvisi, non scrive niente
Ripetibile: ogni lancio toglie quel che ha scritto quello di prima (gli originali stanno in fa.o) e riparte dalle schede.

Una scheda per LATO del palazzo (q = indice in b.r) o per una FILA di lati consecutivi (q = elenco). Metri letti sulla foto raddrizzata; A e B sono
i metri letti dove comincia e dove finisce la facciata: qui si riporta tutto alla lunghezza vera del lato. s cresce da r[q] a r[q+1].
{ "id": "229074_16920", "q": [5], "A": 1.9, "B": 21.5,   senza A e B i metri sono già quelli del lato
  "gronda": 16.4,                      facoltativa ma preziosa: metri dal marciapiede alla gronda (o alla cima del parapetto), dove finisce il muro
  "piani": 4, "terra": 4.2,            piani fuori terra col terreno; altezza del terreno, dal marciapiede al pavimento del primo piano
  "muro": ["salmone", 0], "base": ["ocra", 0], "sporco": 1,       tinta (nome qui sotto o #hex) e materiale; sporco 0-3
  "scuri": ["verde"], "cornici": null, "fasce": 0,                tinte dei serramenti (più d'una: a caso, colonna per colonna); cornici: tinta; fasce: 0, 1 (chiare) o #hex
  "sotto": "tortora",                  facoltativa: tinta del riquadro di muro fra marcapiano e davanzale, sotto le finestre
  "col": [[3.6, 1.0, "fff", "verde"]],                            [centro, larghezza, una lettera per piano dal primo in su, tinta facoltativa; "marrone/verde":
                                                                  la seconda è quella di lamelle, verande, scale e porte di servizio nella stessa colonna]
  "balc": [[1, 3, 14.0, 20.0, 1.2, "bacchette", "bianco", "nero"]],   [dal piano, al piano, s0, s1, sporgenza, ringhiera, tinta soletta, tinta ringhiera (facoltative)]
  "giu": [["serranda", 3.1, 5.3, 2.6, "grigio"]],                 [tipo, s0, s1, altezza, tinta]. finestra e grata: fino a 1,9 l'altezza è quella dell'apertura
                                                                  (davanzale a 1 m), oltre è la quota dell'architrave (davanzale a 0,95); un sesto numero dà il davanzale
  "extra": [["tenda", 1, 14.2, 17.0, "verde/bianco"], ["clima", 2, 9.1], ["pluviale", 2.3, "rame"], ["parabola", 3, 5], ["divisorio", 1, 9],
            ["lesena", 8.2, 0.5, "#ccc"], ["fascia", 3.9, 0.3, "#ccc"],        piano 0 = terreno; fascia: quota dal marciapiede, altezza
            ["spalla", 1, 3, 14.0, 1.3, "salmone"],                            muro pieno in fuori che chiude di fianco i balconi: dal piano, al piano, s, sporgenza, tinta
            ["veranda", 2, 2, 14.0, 17.0, 1.2, "bianco"],                      balcone chiuso a vetri a filo della ringhiera: dal piano, al piano, s0, s1, sporgenza, tinta del telaio
            ["luce", 5.4, 9.0, 1.1, 0.5],                                      finestrella che non sta al passo dei piani (scala): quota dal marciapiede del bordo basso, centro, larghezza, altezza
            ["pannello", 4.2, 16.4, 9.0, 14.0, "bianco", 0, 1.2],               muro di altra tinta e materiale: da quota, a quota (dal marciapiede), s0, s1; fasce, strisce, riquadri. L'ultimo numero, facoltativo,
                                                                               e' il rientro in metri: loggia col fondo piu' indietro (negativo: corpo che sporge). Vince l'ultimo scritto.
                                                                               Una loggia che arriva a meno di mezzo metro dallo spigolo si apre anche sul fianco
            ["tettoia", 3, 14.0, 17.0, 1.3, "paglia"]],                        lastra fissa inclinata sopra il balcone di quel piano
  "sbalzo": [1.0, 1],                  facoltativa: di quanto i piani alti sporgono sul terreno, in metri, e da quale piano (2 se sotto c'è l'ammezzato)
  "sbalzo_altri": 0,                   facoltativa: i lati senza scheda restano a filo anche se quasi tutti gli altri sporgono
  "tetto": ["piano", 0.8, "bianco", "nero"],   facoltativa, basta su un lato: piano, falde, basse (falde che dalla strada quasi non si vedono) o capanna (sul lato che mostra il timpano); sporgenza della gronda in metri (0 =
                                       parapetto), sua tinta, tinta della ringhiera attorno al terrazzo (solo se c'e')
  "luogo": 1,                          solo se deve vincere su un luogo simbolo (js/luoghi*.js), che altrimenti comanda
  "certo": 0.9, "nota": "" }
Lettere: . muro | f F finestra e portafinestra con tapparella | p P con persiane | v V di solo vetro | b bagno | s scale, continua | l veranda | g lamelle |
c nicchia cieca | a A ad arco | o oblò | d porta di servizio
Materiali: 0 intonaco 1 travertino 2 marmo scuro 3 mattoncini 4 pietra 5 bugnato 6 piastrelle 7 cemento 8 graffiato 9 mosaico (tessere verticali, metà nella tinta data e metà chiare). Ringhiere: bacchette ricci pieno vetro colonnine misto"""
import glob, hashlib, json, os, re, statistics, sys, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T = os.path.join(ROOT, 'data', 't'); t0 = time.time()
NOMI = {k: int(v, 16) for k, v in (x.split(':') for x in '''bianco:f1ede2 panna:efe6d0 crema:f0e2bc avorio:f2ead2 giallo:f0d27e paglia:efdca0 ocra:dfae5e arancio:e6a05e pesca:efbf94 salmone:e8a583 rosa:e9b8a8
mattone:b0654a rosso:a8483a bruno:7a5240 marrone:6e4630 legno:9a6638 cuoio:b98a5a rame:8a5a3c sabbia:d9c5a1 beige:d8caa8 tortora:beaf92 cemento:b9b5aa grigio:9a9b98 grigiochiaro:c4c4be grigioscuro:5c5f60 antracite:3a3c3e
nero:26272a verde:3f6b46 verdescuro:2c4a38 verdechiaro:7d9c78 acqua:cfe0cf azzurro:8fb4c9 celeste:b9d0da blu:35567a viola:7d6c8c alluminio:b9bcbc bronzo:5b4a3a'''.split())}
LETTERE, TIPI = '.fFpPvVbslgcaAod', ['muro', 'portone', 'androne', 'porta', 'vetrina', 'serranda', 'basculante', 'garage', 'finestra', 'grata', 'vetrata', 'passaggio']
ALTI = [0, 2.6, 2.7, 2.3, 2.7, 2.7, 2.2, 2.3, 1.3, 1.3, 2.7, 3.2]; RING = ['bacchette', 'ricci', 'pieno', 'vetro', 'colonnine', 'misto']
SOLETTA = [0xd8d3c8, 0xe8ab78, 0xd98f78, 0xe5c983, 0xeeeae1, 0xbb9b82]   # le sei tinte di js/facciate.js (sd)
SRGB = lambda c: ((c >> 16) & 255, (c >> 8) & 255, c & 255)


def intonaco(c):   # come in tools/facciate.py: tinta letta in fotografia -> tinta del materiale
    k = 0.05 + 0.1 * min(1, max(0, (sum(a * b for a, b in zip(SRGB(c), (0.3, 0.59, 0.11))) - 105) / 85))   # (piu' poco che la': qui la tinta viene da viste col cielo coperto, e nel gioco usciva slavata)
    return sum(round(v + (w - v) * k) << s for v, w, s in zip(SRGB(c), (252, 242, 228), (16, 8, 0)))
def serramento(c):
    l = sum(a * b for a, b in zip(SRGB(c), (0.3, 0.59, 0.11))); k = 0.36 * min(1, max(0, (135 - l) / 65))   # un filo di più che là: i serramenti stanno in ombra nel vano
    return sum(round(v + (w - v) * k) << s for v, w, s in zip(SRGB(c), (196, 178, 150), (16, 8, 0)))
def scala(c, k): return sum(min(255, round(v * k)) << s for v, s in zip(SRGB(c), (16, 8, 0)))
def caso(*k): return int.from_bytes(hashlib.md5('|'.join(map(str, k)).encode()).digest()[:6], 'big') / 2 ** 48
def vicina(c, V): a = SRGB(c); return min(range(len(V)), key=lambda i: sum((x - y) ** 2 for x, y in zip(a, SRGB(V[i]))))
AVVISI = []
def avviso(s, *t): AVVISI.append(f"{s['id']} lato {s['q']}: " + ' '.join(map(str, t)))
def tinta(s, x, f=lambda c: c):
    if x is None or x == '': return -1
    if isinstance(x, int): return f(x)
    x = str(x).strip().lower(); h = x.lstrip('#')
    if x in NOMI: return f(NOMI[x])
    if x.replace(' ', '') in NOMI: return f(NOMI[x.replace(' ', '')])
    if re.fullmatch('[0-9a-f]{3}', h): h = ''.join(c * 2 for c in h)
    if re.fullmatch('[0-9a-f]{6}', h): return f(int(h, 16))
    avviso(s, 'tinta sconosciuta', x); return -1


def rimetti(d):   # via quel che c'è di un lancio di prima
    n = 0
    for b in d['b']:
        if 'fa' not in b: continue
        for k, v in b.pop('fa')['o'].items():
            if k == 'dy': b['rv'][1::5] = v   # la quota di gronda di prima; se il tetto e' stato rifatto c'e' rv intero
            elif v is None: b.pop(k, None)
            else: b[k] = v
        n += 1
    return n


def lati(s, b):   # una scheda -> { lato: elementi in centimetri }, già riportati alla lunghezza vera
    r, n = b['r'], len(b['r']) // 2; Q = s['q'] if isinstance(s['q'], list) else [s['q']]
    if any(q < 0 or q >= n for q in Q): avviso(s, 'il palazzo ha solo', n, 'lati'); return {}
    if any(Q[i + 1] != (Q[i] + 1) % n for i in range(len(Q) - 1)): avviso(s, 'i lati della fila non sono consecutivi'); return {}
    LL = [((r[(q + 1) % n * 2] - r[q * 2]) ** 2 + (r[(q + 1) % n * 2 + 1] - r[q * 2 + 1]) ** 2) ** .5 for q in Q]; Lt = sum(LL); A, B = s.get('A', 0), s.get('B') or Lt; k = Lt / (B - A)
    if not 0.75 < k < 1.33: avviso(s, f'letti {B - A:.1f} m, il lato è {Lt:.1f}: controllare A e B')
    I, x = [], 0
    for l in LL: I.append((x, x + l)); x += l
    F = lambda v: (v - A) * k; cm = lambda v: round(v * 100); O = {q: {'c': [], 'b': [], 'g': [], 'x': []} for q in Q}
    def dove(v, largo=0):   # lato che contiene il punto, e il punto sul lato
        if v < -0.4 or v > Lt + 0.4: avviso(s, f'elemento a {v / k + A:.1f} fuori dal lato'); return None
        i = next((i for i, (a, z) in enumerate(I) if v <= z), len(I) - 1); return Q[i], v - I[i][0], LL[i]
    def pezzi(a, z, minimo):   # un tratto, tagliato dove finisce un lato
        if a > z: a, z = z, a
        if a < -0.6 or z > Lt + 0.6: avviso(s, f'tratto {a / k + A:.1f}-{z / k + A:.1f} oltre il lato')
        return [(Q[i], max(a, p) - p, min(z, t) - p) for i, (p, t) in enumerate(I) if min(z, t) - max(a, p) >= minimo]
    piani = s['piani'] - 1; scuri = [tinta(s, c, serramento) for c in s.get('scuri') or ['verde']]
    for j, c in enumerate(sorted(s.get('col') or [], key=lambda c: c[0])):
        w, t = c[1] * k, c[2]; D = dove(F(c[0]))
        if not D: continue
        q, x, L = D; w = min(w, L - 0.1); x = max(w / 2 + 0.03, min(L - w / 2 - 0.03, x))
        if any(l not in LETTERE for l in t): avviso(s, 'lettere sconosciute in', t); t = ''.join(l if l in LETTERE else '.' for l in t)
        if len(t) != piani: avviso(s, f'colonna a {c[0]}: {len(t)} lettere per {piani} piani'); t = (t + (t[-1:] or '.') * piani)[:piani]
        h, _, h2 = str(c[3] if len(c) > 3 and c[3] else '').partition('/'); h = tinta(s, h, serramento) if h else scuri[int(caso(s['id'], q, j, 'scuri') * len(scuri))]
        O[q]['c'].append([cm(x), cm(w), t, h] + ([tinta(s, h2, serramento)] if h2 else []))
    for q in Q:
        C = O[q]['c']
        for a, z in zip(C, C[1:]):
            m = (a[0] + a[1] / 2) - (z[0] - z[1] / 2)
            if m > -4: avviso(s, f'colonne che si toccano a {a[0] / 100:.1f} e {z[0] / 100:.1f} m del lato {q}'); g = z[0] - a[0] - 6; f = max(0.2, g * 2 / max(1, a[1] + z[1])); a[1], z[1] = round(a[1] * min(1, f)), round(z[1] * min(1, f))
    for c in s.get('balc') or []:
        ring = RING.index(c[5]) if len(c) > 5 and c[5] in RING else 0
        if len(c) > 5 and c[5] not in RING: avviso(s, 'ringhiera sconosciuta', c[5])
        for q, a, z in pezzi(F(c[2]), F(c[3]), 0.5): O[q]['b'].append([c[0], min(c[1], piani), cm(max(0.03, a)), cm(z), cm(min(2, c[4])), ring, tinta(s, c[6] if len(c) > 6 else None), tinta(s, c[7] if len(c) > 7 else None)])
    for c in s.get('giu') or []:
        if c[0] not in TIPI: avviso(s, 'tipo sconosciuto', c[0]); continue
        t = TIPI.index(c[0]); h = c[3] if len(c) > 3 and c[3] else ALTI[t]; y = 0
        if t in (8, 9): y = c[5] if len(c) > 5 else 0.95 if h > 1.9 else 1.0; h = h if h > 1.9 else h + y
        if h > s['terra'] + 0.1: avviso(s, c[0], 'più alto del piano terra')
        if t: O_ = [O[q]['g'].append([t, cm(a), cm(z), cm(h), tinta(s, c[4] if len(c) > 4 else None, serramento)] + ([cm(y)] if y else [])) for q, a, z in pezzi(F(c[1]), F(c[2]), 0.3)]
    for q in Q:
        G = O[q]['g'] = sorted(O[q]['g'], key=lambda g: g[1])
        for a, z in zip(G, G[1:]):
            if a[2] > z[1] + 3: avviso(s, f'al piano terra {TIPI[a[0]]} e {TIPI[z[0]]} si sovrappongono a {z[1] / 100:.1f} m del lato {q}'); z[1] = min(a[2], z[2] - 10)
    for c in s.get('extra') or []:
        t = c[0]
        if t == 'tenda':
            a, _, z = str(c[4] if len(c) > 4 else 'verde/bianco').partition('/')
            for q, u, v in pezzi(F(c[2]), F(c[3]), 0.5): O[q]['x'].append([t, c[1], cm(u), cm(v), tinta(s, a), tinta(s, z or None)] + ([cm(c[5])] if len(c) > 5 else []))
        elif t in ('clima', 'parabola', 'divisorio'): D = dove(F(c[2])); D and O[D[0]]['x'].append([t, c[1], cm(D[1])])
        elif t == 'pluviale': D = dove(F(c[1])); D and O[D[0]]['x'].append([t, cm(D[1]), tinta(s, c[2] if len(c) > 2 else None, serramento)])
        elif t == 'lesena': D = dove(F(c[1])); D and O[D[0]]['x'].append([t, cm(D[1]), cm(c[2] * k), tinta(s, c[3] if len(c) > 3 else None, intonaco)])
        elif t == 'fascia': [O[q]['x'].append([t, cm(c[1]), cm(c[2]), tinta(s, c[3] if len(c) > 3 else None, intonaco)]) for q in Q]
        elif t == 'spalla': D = dove(F(c[3])); D and O[D[0]]['x'].append([t, c[1], min(c[2], piani), cm(max(0.09, min(D[2] - 0.09, D[1]))), cm(min(2, c[4])), tinta(s, c[5] if len(c) > 5 else None, intonaco)])
        elif t == 'veranda': [O[q]['x'].append([t, c[1], min(c[2], piani), cm(a), cm(z), cm(min(2, c[5])), tinta(s, c[6] if len(c) > 6 else None)]) for q, a, z in pezzi(F(c[3]), F(c[4]), 0.5)]
        elif t == 'luce': D = dove(F(c[2])); D and O[D[0]]['x'].append([t, cm(c[1]), cm(D[1]), cm(c[3] * k), cm(c[4])])
        elif t == 'tettoia': [O[q]['x'].append([t, c[1], cm(a), cm(z), cm(min(2, c[4])), tinta(s, c[5] if len(c) > 5 else None)]) for q, a, z in pezzi(F(c[2]), F(c[3]), 0.5)]
        elif t == 'pannello':
            if c[2] <= c[1]: avviso(s, 'pannello con le quote rovesciate', c); continue
            [O[q]['x'].append([t, cm(c[1]), cm(c[2]), cm(a), cm(z), max(0, tinta(s, c[5], intonaco)), c[6] if len(c) > 6 and c[6] is not None else -1] + ([cm(max(-1.5, min(2, c[7])))] if len(c) > 7 and c[7] else [])) for q, a, z in pezzi(F(c[3]), F(c[4]), 0.15)]
        else: avviso(s, 'extra sconosciuto', t)
    if s.get('sbalzo') and (s['sbalzo'][0] if isinstance(s['sbalzo'], list) else 1):
        for q in Q: O[q]['j'] = (min(1.3, s['sbalzo'][0]), min(max(1, piani), s['sbalzo'][1])) if isinstance(s['sbalzo'], list) else (min(1.3, s['sbalzo']), 1)
    return O


def nascosti(b, fa, l, piani):   # i lati che nessuno ha fotografato: stessa mano, stessi serramenti, colonne ogni 3-3,6 metri, niente negozi inventati
    r, n = b['r'], len(b['r']) // 2; pool = [(c[1], c[2], c[3]) for v in l.values() for c in v['c'] if not set(c[2]) <= set('.sld')]; ring = next((v['b'][0] for v in l.values() if v['b']), None); quota = any(c[2] for v in l.values() for c in v['c'])
    giu = {'F': 'f', 'P': 'p', 'V': 'v', 'A': 'a', 's': '.', 'l': 'v', 'd': '.', 'c': '.'}
    for q in range(n):
        if q in l: continue
        L = ((r[(q + 1) % n * 2] - r[q * 2]) ** 2 + (r[(q + 1) % n * 2 + 1] - r[q * 2 + 1]) ** 2) ** .5; o = l[q] = {'c': [], 'b': [], 'g': [], 'x': []}; e = b['ed'][q] if q < len(b['ed']) else [0, 0, 0]
        if L < 2.6 or not pool: continue
        m = max(1, round(L / 3.3)); d = L / m; bal = ring and L > 8 and caso(b['id'], q, 'balconi') < 0.7
        for i in range(m):
            w, t, c = pool[int(caso(b['id'], q, i % 2) * len(pool))]; w = min(w, 160, (d - 0.5) * 100); x = (i + 0.5) * d; base = max(set(t), key=t.count); t = ''.join(giu.get(base, base) for _ in range(piani)); t = t if set(t) != {'.'} else 'v' * piani
            if bal and i % 3 == 1 and t[0] in 'fpv': t = t.upper(); o['b'].append([1, piani, round(x * 100 - w / 2 - 50), round(x * 100 + w / 2 + 50), min(ring[4], 110)] + ring[5:])
            o['c'].append([round(x * 100), round(w), t, c])
            negozio = any(isinstance(h, list) and abs(h[1] * L - x) <= d / 2 for h in (e[3] if len(e) > 3 and e[3] else []))   # un negozio dei dati ha la sua vetrina
            if negozio: o['g'].append([4, round(x * 100 - min(d - 0.5, 3) * 50), round(x * 100 + min(d - 0.5, 3) * 50), 270, -1])
            elif caso(b['id'], q, i, 'terra') < 0.45: o['g'].append([9, round(x * 100 - 50), round(x * 100 + 50), 230, c, 100])


def sbalzi(b, l):   # i capi dei piani a sbalzo: fin dove incontrano il lato vicino, e se lì si vede il fianco
    r, n = b['r'], len(b['r']) // 2; R = [(r[2 * i], r[2 * i + 1]) for i in range(n)]; ar = sum(R[i][0] * R[(i + 1) % n][1] - R[(i + 1) % n][0] * R[i][1] for i in range(n)); u, nn = [], []
    for q in range(n):
        dx, dz = R[(q + 1) % n][0] - R[q][0], R[(q + 1) % n][1] - R[q][1]; L = max(1e-6, (dx * dx + dz * dz) ** .5); u.append((dx / L, dz / L)); nn.append((dz / L, -dx / L) if ar > 0 else (-dz / L, dx / L))
    D = {q: v.get('j', (0, 1))[0] for q, v in l.items()}; dot = lambda a, c: a[0] * c[0] + a[1] * c[1]
    def capo(q, z, s): d = s * dot(u[q], nn[z]); return max(-1.5, min(1.5, (D.get(z, 0) - D[q] * dot(nn[q], nn[z])) / d)) if abs(d) > .3 else 0
    for q, v in l.items():
        if D[q]: a, z = (q - 1) % n, (q + 1) % n; v['j'] = [round(100 * x) for x in (D[q], capo(q, a, -1), capo(q, z, 1))] + [int(D.get(a, 0) < D[q] - .05), int(D.get(z, 0) < D[q] - .05), v['j'][1]]


def angoli(b, l):   # logge che arrivano allo spigolo: aperte anche di fianco. Al pannello si aggiungono i due capi: -1 chiuso, altrimenti il rientro della loggia vicina in cm
    r, n = b['r'], len(b['r']) // 2; R = [(r[2 * i], r[2 * i + 1]) for i in range(n)]; ar = sum(R[i][0] * R[(i + 1) % n][1] - R[(i + 1) % n][0] * R[i][1] for i in range(n)); LL = [100 * ((R[(q + 1) % n][0] - R[q][0]) ** 2 + (R[(q + 1) % n][1] - R[q][1]) ** 2) ** .5 for q in range(n)]
    logge = lambda q: [x for x in l.get(q, {'x': []})['x'] if x[0] == 'pannello' and len(x) > 7 and x[7] > 30 and x[2] - x[1] > 150]; buchi = []
    for q in list(l):
        for x in logge(q):
            capi = [-1, -1]
            for i, vicino_, capo in ((0, (q - 1) % n, x[3] < 50), (1, (q + 1) % n, x[4] > LL[q] - 50)):
                if not capo or vicino_ not in l or LL[vicino_] < x[7] + 40: continue
                a, c, e = (R[vicino_], R[q], R[(q + 1) % n]) if i == 0 else (R[q], R[vicino_], R[(vicino_ + 1) % n]); u, v = (c[0] - a[0], c[1] - a[1]), (e[0] - c[0], e[1] - c[1]); m = (u[0] ** 2 + u[1] ** 2) ** .5 * (v[0] ** 2 + v[1] ** 2) ** .5
                if (u[0] * v[1] - u[1] * v[0]) / m * (1 if ar > 0 else -1) < .8: continue   # solo spigoli sporgenti, quasi retti
                V = l[vicino_]; j = V.get('j') or [0, 0, 0]; ce = lambda s, w: s > LL[vicino_] - w if i == 0 else s < w
                sua = next((p for p in logge(vicino_) if min(p[2], x[2]) - max(p[1], x[1]) > .7 * (x[2] - x[1]) and ce(p[4] if i == 0 else p[3], 50)), None)
                if sua: capi[i] = sua[7]; continue
                w = x[7] - (j[2] if i == 0 else j[1])   # quanto muro del vicino, dallo spigolo, sta di fianco alla loggia
                if any(ce(p[0] + (p[1] / 2 if i == 0 else -p[1] / 2), w + 12) for p in V['c']): continue
                capi[i] = 0; buchi.append((vicino_, ['buco', x[1], x[2]] + ([round(LL[vicino_] - w), round(LL[vicino_]) + 300] if i == 0 else [-300, round(w)])))
            if capi != [-1, -1]:
                if capi[0] >= 0: x[3] = 0
                if capi[1] >= 0: x[4] = round(LL[q])
                x.append(capi)
                for c in l[q]['b']:   # il balcone davanti arriva allo spigolo con la loggia
                    if capi[0] >= 0 and c[2] < 60: c[2] = 3
                    if capi[1] >= 0 and c[3] > LL[q] - 60: c[3] = round(LL[q])
    for q, x in buchi: l[q]['x'].append(x)


def triangoli(R):   # triangoli di un poligono semplice, a orecchie
    V = list(range(len(R))); ar = sum(R[i][0] * R[(i + 1) % len(R)][1] - R[(i + 1) % len(R)][0] * R[i][1] for i in V); V = V if ar > 0 else V[::-1]; T = []; X = lambda a, c, e: (R[c][0] - R[a][0]) * (R[e][1] - R[a][1]) - (R[c][1] - R[a][1]) * (R[e][0] - R[a][0])
    while len(V) > 3:
        for i in range(len(V)):
            a, c, e = V[i - 1], V[i], V[(i + 1) % len(V)]
            if X(a, c, e) > 1e-9 and not any(p not in (a, c, e) and X(a, c, p) >= 0 and X(c, e, p) >= 0 and X(e, a, p) >= 0 for p in V): T.append((a, c, e)); V.pop(i); break
        else: V.pop(min(range(len(V)), key=lambda i: abs(X(V[i - 1], V[i], V[(i + 1) % len(V)]))))   # tratti dritti o punti doppi
    return T + [tuple(V)]


def tetti(s, b, o, l):   # il tetto della scheda: piano, a falde o a capanna; o tiene quelli di prima
    t = s['tetto'] if isinstance(s['tetto'], list) else [s['tetto']]; tipo = t[0]; sp = min(1.6, max(0, t[1])) if len(t) > 1 and t[1] else 0; r, n = b['r'], len(b['r']) // 2; R = [(r[2 * i], r[2 * i + 1]) for i in range(n)]; y = b['y1']
    if tipo not in ('piano', 'falde', 'basse', 'capanna'): avviso(s, 'tetto sconosciuto', tipo); return
    def metti(T, rk):   # T: triangoli di punti (x, y, z, u, v)
        dy = o.pop('dy', None); vecchio = list(b['rv'])
        if dy: vecchio[1::5] = dy
        o.update(rv=vecchio, rk=b.get('rk')); b['rv'] = [round(v, 2) for tr in T for p in tr for v in p]; b['rk'] = rk
    if tipo == 'piano': b.get('rk') != 0 and metti([[(R[i][0], y + .02, R[i][1], *R[i]) for i in tr] for tr in triangoli(R)], 0)
    else:
        q = s['q'][0] if isinstance(s['q'], list) else s['q']
        if tipo in ('falde', 'basse'): q = max(range(n), key=lambda i: (R[(i + 1) % n][0] - R[i][0]) ** 2 + (R[(i + 1) % n][1] - R[i][1]) ** 2)
        if tipo == 'capanna' or b.get('rk') == 0:   # rettangolo che contiene la pianta, con un asse lungo il lato q
            dx, dz = R[(q + 1) % n][0] - R[q][0], R[(q + 1) % n][1] - R[q][1]; L = (dx * dx + dz * dz) ** .5; u, v = (dx / L, dz / L), (-dz / L, dx / L); U, W = [p[0] * u[0] + p[1] * u[1] for p in R], [p[0] * v[0] + p[1] * v[1] for p in R]; a, c, e, f = min(U), max(U), min(W), max(W)
            ar = abs(sum(R[i][0] * R[(i + 1) % n][1] - R[(i + 1) % n][0] * R[i][1] for i in range(n))) / 2
            if ar < .8 * (c - a) * (f - e): avviso(s, 'pianta troppo articolata per un tetto a', tipo); return
            g = .35; a -= g; c += g; e -= g; f += g; H = lambda w: round(min(3.2, w * .42) * (.55 if tipo == 'basse' else 1), 2); P = lambda x, z, h, k, m: (x * u[0] + z * v[0], y + h, x * u[1] + z * v[1], k, m)
            quad = lambda A, B, C, D: [[A, B, C], [A, C, D]]
            if tipo == 'capanna':   # colmo perpendicolare al lato col timpano
                m, h = (a + c) / 2, H((c - a) / 2); sl = (((c - a) / 2) ** 2 + h * h) ** .5; metti(quad(P(a, e, 0, e, 0), P(a, f, 0, f, 0), P(m, f, h, f, sl), P(m, e, h, e, sl)) + quad(P(c, f, 0, f, 0), P(c, e, 0, e, 0), P(m, e, h, e, sl), P(m, f, h, f, sl)), 1)
                for i in range(n):
                    wx, wz = R[(i + 1) % n][0] - R[i][0], R[(i + 1) % n][1] - R[i][1]; Li = (wx * wx + wz * wz) ** .5
                    if i in l and Li > .75 * (c - a) and abs(wx * u[0] + wz * u[1]) > .95 * Li: l[i]['x'].append(['timpano', round(100 * h)])
            else:   # padiglione, su piante che prima erano piane
                k = min(c - a, f - e) / 2; h = H(k); m = (e + f) / 2; w = min(k, (c - a) / 2 - .01); sl = (k * k + h * h) ** .5; A, B, C, D, E, F = P(a, e, 0, a, 0), P(c, e, 0, c, 0), P(c, f, 0, c, 0), P(a, f, 0, a, 0), P(a + w, m, h, a + w, sl), P(c - w, m, h, c - w, sl)
                metti(quad(A, B, F, E) + quad(C, D, E, F) + [[D[:3] + (e, 0), A[:3] + (f, 0), E[:3] + (m, sl)], [B[:3] + (e, 0), C[:3] + (f, 0), F[:3] + (m, sl)]], 1)
    if tipo == 'basse' and b.get('rk') == 1 and 'rv' not in o: metti([[(*b['rv'][i + 5 * p:i + 5 * p + 1], y + (b['rv'][i + 5 * p + 1] - y) * .55, *b['rv'][i + 5 * p + 2:i + 5 * p + 5]) for p in range(3)] for i in range(0, len(b['rv']), 15)], 1)
    return [int(b.get('rk') != 0), round(100 * sp), max(0, tinta(s, t[2] if len(t) > 2 and t[2] else 'panna', intonaco)), tinta(s, t[3]) if len(t) > 3 and t[3] else -1]


def terreno(d, x, z):   # quota del suolo (griglia 81 x 81 del riquadro, ventesimi di metro)
    n = round(len(d['h']) ** .5); p = 200 / (n - 1); u, v = min(n - 1.001, max(0, (x - d['ox']) / p)), min(n - 1.001, max(0, (z - d['oz']) / p)); i, j = int(u), int(v); f, g = u - i, v - j; h = d['h']
    return ((h[j * n + i] * (1 - f) + h[j * n + i + 1] * f) * (1 - g) + (h[(j + 1) * n + i] * (1 - f) + h[(j + 1) * n + i + 1] * f) * g) / 20


def palazzo(b, d, S, luoghi):
    P = [s['piani'] for s in S]; piani = max(set(P), key=lambda p: (P.count(p), max(s.get('certo', 0.5) for s in S if s['piani'] == p)))
    if len(set(P)) > 1: avviso(S[0], 'piani diversi fra le schede', P, '-> vince', piani)
    S = [dict(s, piani=piani) for s in S]; S.sort(key=lambda s: -s.get('certo', 0.5)); s0 = S[0]
    if b['id'] in luoghi and not any(s.get('luogo') for s in S): avviso(s0, 'è un luogo simbolo (js/luoghi*.js): la scheda si ignora ("luogo": 1 per farla vincere)'); return False
    def muro(s):
        m, g = s.get('muro') or ['crema', 0], s.get('base'); c = tinta(s, m[0], intonaco); c = intonaco(0xf0e2bc) if c < 0 else c; g = [tinta(s, g[0], intonaco), g[1]] if g else [scala(c, 0.94), 0]; return [c, m[1], g[0] if g[0] >= 0 else scala(c, 0.94), g[1], min(3, max(0, s.get('sporco', 1)))]
    cor, fas = lambda s: max(0, tinta(s, s.get('cornici'), intonaco)), lambda s: 0 if not s.get('fasce') else 0xdcd4c2 if s['fasce'] in (1, '1') else max(0, tinta(s, s['fasce'], intonaco))
    sot = lambda s: max(0, tinta(s, s.get('sotto'), intonaco)); M, K, F, V = muro(s0), cor(s0), fas(s0), sot(s0); l = {}
    for s in S:
        for q, o in lati(s, b).items():
            if q in l: avviso(s, 'lato', q, 'già scritto da un\'altra scheda'); continue
            if muro(s) != M: o['m'] = muro(s)
            if cor(s) != K: o['k'] = cor(s)
            if fas(s) != F: o['f'] = fas(s)
            if sot(s) != V: o['v'] = sot(s)
            l[q] = o
    if not l: return False
    r, n, q = b['r'], len(b['r']) // 2, next(iter(l)); z = (q + 1) % n; suolo = max(b['y0'], (terreno(d, r[q * 2], r[q * 2 + 1]) + terreno(d, r[z * 2], r[z * 2 + 1])) / 2) if not b.get('pz') else b['y0']
    o = {k: b.get(k) for k in ('c', 'g', 's', 'u', 'sd', 'gm')}; terra = s0['terra']; fh = (b['y1'] - suolo - terra) / (piani - 1) if piani > 1 else 3
    gr = sorted(s['gronda'] for s in S if s.get('gronda')); gr = gr[len(gr) // 2] if gr else 0; gr = gr if gr and (piani < 2 or 2.65 <= (gr - terra) / (piani - 1) <= 4.3) else 0
    if gr and abs(suolo + gr - b['y1']) > .25 or not gr and not 2.7 <= fh <= 3.6:
        y = round(suolo + (gr or terra + 3.05 * (piani - 1)), 2); avviso(s0, f"altezza dei piani {fh:.2f} m: la cima passa da {b['y1']} a {y}"); o['y1'], o['dy'] = b['y1'], b['rv'][1::5]; b['rv'][1::5] = [round(v + y - b['y1'], 2) for v in b['rv'][1::5]]; b['y1'] = y
    sb = [v.get('j') for v in l.values()]; visti = set(l); nascosti(b, None, l, piani - 1)
    if sum(1 for x in sb if x) > .6 * len(sb) and not any(s.get('sbalzo_altri') == 0 for s in S):   # quasi tutti i lati visti sono a sbalzo: lo sono anche gli altri
        for q, v in l.items():
            if q not in visti: v['j'] = sorted(x for x in sb if x)[sum(1 for x in sb if x) // 2]
    sbalzi(b, l); angoli(b, l); T = next((tetti(s, b, o, l) for s in S if s.get('tetto')), None)
    if T and T[1]:   # la gronda gira tutt'attorno, oltre lo sbalzo
        g = {q: {'j': (((v.get('j') or [0])[0] + T[1]) / 100, 1)} for q, v in l.items()}; sbalzi(b, g)
        for q, v in l.items(): v['t'] = g[q]['j'][1:3]
    B = [x for v in l.values() for x in v['b']]; C = ''.join(c[2] for v in l.values() for c in v['c']); pers = sum(C.count(x) for x in 'pP') > sum(C.count(x) for x in 'fF')
    sc = next((c[3] for v in l.values() for c in v['c'] if c[3] >= 0), b['s']); sd = b.get('sd', 0); b.update(c=M[0], g=M[2], s=sc)
    if b['u'] < 4: b['u'] = (0 if pers else 2) + (1 if B else 0)
    if B: b['sd'] = sd % 6 + 6 * B[0][5] + 36 * vicina(B[0][6] if B[0][6] >= 0 else (K or 0xe7e2d6), SOLETTA)
    if 1 <= M[3] <= 5 and not b.get('pz'): b['gm'] = M[3]
    else: b.pop('gm', None)
    for v in l.values():
        for k in 'cbgx':
            if not v[k]: del v[k]
    b['fa'] = {'m': M, 't': round(terra * 100), 'p': piani, 'r': q, 'k': K, 'f': F, 'v': V, **({'T': T} if T else {}), **({'z': 1} if b['id'] in luoghi else {}), 'o': o, 'l': {str(q): l[q] for q in sorted(l)}}
    return True


if __name__ == '__main__':
    A = sys.argv[1:]; togli, prova = '--togli' in A, '--controlla' in A; A = [a for a in A if not a.startswith('--')]
    schede = [] if togli else json.load(open(A[0] if A else os.path.join(ROOT, 'tools', 'rilievo', 'facciate.json'))); per = {}
    for s in schede: per.setdefault(s['id'], []).append(s)
    luoghi = set()
    for f in glob.glob(os.path.join(ROOT, 'js', 'luoghi*.js')): luoghi |= set(re.findall(r"'((?:\d+_\d+|osm\d+)(?:_k\d+)?)'\s*:", open(f).read()))
    fatti, via, scritti = 0, 0, 0
    for f in sorted(glob.glob(os.path.join(T, '*.json'))):
        txt = open(f).read()
        if '"fa":' not in txt and not any(f'"{i}"' in txt for i in per): continue
        d = json.loads(txt); via += rimetti(d)
        for b in d['b']:
            if b['id'] in per: fatti += palazzo(b, d, per.pop(b['id']), luoghi)
        ora = json.dumps(d, separators=(',', ':'))
        if ora != txt and not prova: open(f, 'w').write(ora); scritti += 1
    for a in AVVISI: print('  attenzione:', a)
    if per: print('  palazzi che non ci sono nei dati:', ' '.join(per))
    print(f'muri: {len(schede)} schede, {fatti} palazzi rilevati, {via} tolti, {scritti} riquadri {"da riscrivere" if prova else "riscritti"} - {time.time() - t0:.1f} s')
