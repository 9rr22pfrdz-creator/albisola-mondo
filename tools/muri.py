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
            ["luce", 5.4, 9.0, 1.1, 0.5, "bianco", "vetrocemento"],            finestrella che non sta al passo dei piani (scala): quota dal marciapiede del bordo basso, centro, larghezza, altezza; facoltativi: tinta del telaio, "vetrocemento"
            ["pali", 1, 4, 14.0, 20.0, 1.2, 4.0, "bianco"],                    montanti sottili sul filo dei balconi: dal piano, al piano, s0, s1, sporgenza, distanza fra uno e l'altro, tinta
            ["pannello", 4.2, 16.4, 9.0, 14.0, "bianco", 0, 1.2],               muro di altra tinta e materiale: da quota, a quota (dal marciapiede), s0, s1; fasce, strisce, riquadri. L'ultimo numero, facoltativo,
                                                                               e' il rientro in metri: loggia col fondo piu' indietro (negativo: corpo che sporge). Vince l'ultimo scritto.
                                                                               Una loggia che arriva a meno di mezzo metro dallo spigolo si apre anche sul fianco
            ["pilastri", 3.6, [1.0, 5.2, 9.4], 0.6, "#5a4a40", 4],             portico vero: altezza, centri, lato del pilastro, tinta, materiale; dietro ci vuole un pannello rientrato alto uguale (rientro = profondita' del portico)
            ["tettoia", 3, 14.0, 17.0, 1.3, "paglia"]],                        lastra fissa inclinata sopra il balcone di quel piano
  "sbalzo": [1.0, 1],                  facoltativa: di quanto i piani alti sporgono sul terreno, in metri, e da quale piano (2 se sotto c'è l'ammezzato)
  "sbalzo_altri": 0,                   facoltativa: i lati senza scheda restano a filo anche se quasi tutti gli altri sporgono
  "tetto": ["piano", 0.8, "bianco", "nero", "cotto", 0.6],   facoltativa, basta su un lato: piano, falde, basse (falde che dalla strada quasi non si vedono) o capanna (sul lato che mostra il timpano); sporgenza della gronda in metri (0 =
                                       parapetto: "gronda" e' la sua cima), sua tinta, tinta della ringhiera attorno al terrazzo (null se non c'e'), tinta del manto (cotto, bruno,
                                       ardesia o #hex; null = quella dell'ortofoto), altezza della fascia di gronda in metri (0,2 se non si scrive)
  "negozi": [[3.1, 6.4, "farmacia", "bianco", "verde"]],   insegne viste: da, a, genere (GENERI qui sotto), tinta del fondo, tinta della scritta. Mai il nome vero: lo inventa il programma
  "sopra": [[2.0, 9.5, 2.0, 7.0, 21.3, "piano", "crema", "bianco", [[4.0, 1.2, 0.9, 1.4, "verde"]]]],   corpi sopra il tetto (attico arretrato, torretta della scala, piano in piu' su
                                       meta' casa, pergolato): s0, s1 sul lato; da quanti a quanti metri dentro dal filo della facciata; quota della loro gronda dalla stessa base di "gronda"; tetto: piano, falde,
                                       capanna (timpano verso il lato), pergola (solo pali e travi) o vetro (veranda); tinta del muro (dei pali), tinta della gronda; aperture sul fronte: centro, larghezza,
                                       davanzale (0 = porta) e altezza dal piano del corpo, tinta del serramento
  "zero": 1,                           terra, gronda e sopra contate dalla base del palazzo nel gioco (fogli di tools/rilievo360/schede_casa.py) e non dal suolo davanti al lato; "auto": 1 = altezze prese dalla carta
  "luogo": 1,                          solo se deve vincere su un luogo simbolo (js/luoghi*.js), che altrimenti comanda
  "certo": 0.9, "nota": "" }
Lettere: . muro | f F finestra e portafinestra con tapparella | p P con persiane | v V di solo vetro | b bagno | s scale, continua | l veranda | g lamelle |
c nicchia cieca | a A ad arco | o oblò | d porta di servizio
Materiali: 0 intonaco 1 travertino 2 marmo scuro 3 mattoncini 4 pietra 5 bugnato 6 piastrelle 7 cemento 8 graffiato 9 mosaico (tessere verticali, metà nella tinta data e metà chiare). Ringhiere: bacchette ricci pieno vetro colonnine misto"""
import glob, hashlib, json, os, re, statistics, sys, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T = os.path.join(ROOT, 'data', 't'); t0 = time.time()
NOMI = {k: int(v, 16) for k, v in (x.split(':') for x in '''bianco:f1ede2 panna:efe6d0 crema:f0e2bc avorio:f2ead2 giallo:f0d27e paglia:efdca0 ocra:dfae5e arancio:e6a05e pesca:efbf94 salmone:e8a583 rosa:e9b8a8
mattone:b0654a rosso:a8483a bruno:7a5240 marrone:6e4630 legno:9a6638 cuoio:b98a5a rame:8a5a3c sabbia:d9c5a1 beige:d8caa8 tortora:beaf92 cemento:b9b5aa grigio:9a9b98 grigiochiaro:c4c4be grigioscuro:5c5f60 antracite:3a3c3e
nero:26272a verde:3f6b46 verdescuro:2c4a38 verdechiaro:7d9c78 acqua:cfe0cf azzurro:8fb4c9 celeste:b9d0da blu:35567a viola:7d6c8c alluminio:b9bcbc bronzo:5b4a3a cotto:a85c42 ardesia:5d6266'''.split())}
# generi scritti nelle schede -> mestiere di js/signs.js e nomi inventati (in fila: prima parola del genere che combacia). Niente officine: quelle con la stanza le decide js/garages.js
GENERI = [(k.split('|'), m, n.split('|')) for k, m, n in [x.split(' = ') for x in '''agenzia viaggi = travel_agency = Viaggi Mal di Mare|Partenze Rimandate
agenzia|immobiliare|studio = estate_agent = Immobiliare Vista Muro|Tetto e Mezzo|Quattro Mura Case|Casa Dolce Mutuo|Immobiliare Bilocale|Chiavi in Tasca|Due Vani e Servizi
gommista = car_parts = Gomme a Terra|Pneumatici Bucalossi|Convergenza Gomme
elettrauto|accessori auto|ricambi = car_parts = Ricambi Marmitta|Elettrauto Scintilla
officina = car_parts = Officina Bulloni
autosalone = car = Auto Quasi Nuove
autoscuola = driving_school = Autoscuola Frizione|Autoscuola Retromarcia
biciclette = bicycle = Cicli Salita|Pedala Pedala
banca = bank = Banca del Salvadanaio|Cassa di Rispiarmio
assicurazioni = insurance = Assicurazioni Speriamobene|Polizze Tranquille
bollette = energy_supplier = Luce e Bollette
compro oro = jewelry = Compro Oro Colato
gioielleria = jewelry = Gioielli Caratino|Oro e Orologi
farmacia = pharmacy = Farmacia
profumeria = perfumery = Profumeria Essenza|Profumi Sottovento
integratori = health_food = Muscoli e Pillole
pubblica assistenza = association = Pubblica Assistenza
telefonia = mobile_phone = Pronto Chi Parla
elettronica = electronics = Spina e Presa
sartoria = tailor = Sartoria Mezzopunto
abbigliamento bimbi = baby_goods = Calzoncini Corti
abbigliamento = clothes = Taglie Comode|La Gruccia|Bottoni e Asole|Moda Quasi Nuova
toelettatura = pet_grooming = Pelo e Contropelo
barbiere = hairdresser = Barba e Baffi
parrucchiere = hairdresser = Permanente Gina|Forbici d'Oro
estetica|solarium = beauty = Sole in Scatola|Bellezza Spontanea
macelleria = butcher = Macelleria Bistecca|Carni Tagliafino
pescheria = seafood = Pescheria La Lisca
panificio|panetteria|focacceria = bakery = Panificio Crosta|Farina e Focaccia
cioccolateria = chocolate = Cacao Meravigliao
pasticceria = bakery = Pasticceria Bignè
formaggi = cheese = La Crosta Buona
salumi = deli = Salumi Fettafina
alimentari = convenience = Alimentari Dispensa|La Bottega di Sotto
supermercato = supermarket = Spesa Lesta|Mercatino Grande
enoteca = wine = Enoteca Il Tappo|Vino Sfuso Bene
caffè in capsule = coffee = La Capsula
bar|caffe = cafe = Bar Tramontana|Bar Libeccio|Caffè Ristretto|Bar dell'Angolo
kebab|tavola calda = fast_food = Tavola Calda Fumante|Boccone Svelto
pizzeria = pizzeria = Pizzeria Quattro Fette
ristorante|trattoria = restaurant = Ristorante Lo Scoglio Piatto|Trattoria Forchettone
tabacchi = tobacco = Tabacchi
edicola = newsagent = Edicola
scommesse = betting = Scommesse Perdibene
lavanderia = laundry = Lavanderia Bollicina
marmi = stonemason = Marmi Lastrone
casalinghi|negozio = houseware = Casalinghi Pentolone|Pentole e Coperchi
colorificio = paint = Colori Pennellessa
ferramenta = hardware = Ferramenta Vite Storta
serramenti = houseware = Serramenti Spiffero
mobili|mercatino = furniture = Mobili Comodino|Il Mercatino di Tutto
cucine = kitchen = Cucine Fornello
articoli da regalo|regali = gift = Regali e Pensierini|Il Fiocco'''.split('\n')]]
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
            if k == 'ne':
                for q, e in v.items(): b['ed'][int(q)] = e   # le insegne di prima
            elif k == 'dy': b['rv'][1::5] = v   # la quota di gronda di prima; se il tetto e' stato rifatto c'e' rv intero
            elif v is None: b.pop(k, None)
            else: b[k] = v
        n += 1
    return n


def lati(s, b, terra=None):   # una scheda -> { lato: elementi in centimetri }, già riportati alla lunghezza vera; terra: altezza del terreno del palazzo, se la scheda ne ha letta un'altra
    if terra is not None and terra != s['terra'] and s['piani'] > 1: d = terra - s['terra']; su = lambda v: v + d if v >= s['terra'] - 0.3 else v; s = dict(s, terra=terra, extra=[[e[0], su(e[1])] + ([su(e[2])] if e[0] == 'pannello' else [e[2]]) + e[3:] if e[0] in ('pannello', 'fascia', 'luce') else e for e in s.get('extra') or []])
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
        elif t == 'luce': D = dove(F(c[2])); D and O[D[0]]['x'].append([t, cm(c[1]), cm(D[1]), cm(c[3] * k), cm(c[4])] + ([tinta(s, c[5], serramento)] if len(c) > 5 else []) + ([1] if len(c) > 6 and c[6] else []))
        elif t == 'pali': [O[q]['x'].append([t, c[1], min(c[2], piani), cm(a), cm(z), cm(min(2, c[5])), cm(max(0.8, c[6] if len(c) > 6 else 4)), tinta(s, c[7] if len(c) > 7 else None)]) for q, a, z in pezzi(F(c[3]), F(c[4]), 0.5)]
        elif t == 'tettoia': [O[q]['x'].append([t, c[1], cm(a), cm(z), cm(min(2, c[4])), tinta(s, c[5] if len(c) > 5 else None)]) for q, a, z in pezzi(F(c[2]), F(c[3]), 0.5)]
        elif t == 'pannello':
            if c[2] <= c[1]: avviso(s, 'pannello con le quote rovesciate', c); continue
            [O[q]['x'].append([t, cm(c[1]), cm(c[2]), cm(a), cm(z), max(0, tinta(s, c[5], intonaco)), c[6] if len(c) > 6 and c[6] is not None else -1] + ([cm(max(-1.5, min(2 if c[2] > s['terra'] else 3, c[7])))] if len(c) > 7 and c[7] else [])) for q, a, z in pezzi(F(c[3]), F(c[4]), 0.15)]
        elif t == 'pilastri':   # portico vero: pilastri quadrati sul filo del muro, davanti a un pannello rientrato: altezza, centri, lato, tinta, materiale
            for v in c[2]: D = dove(F(v)); D and O[D[0]]['x'].append([t, cm(c[1]), cm(max(c[3] / 2, min(D[2] - c[3] / 2, D[1]))), cm(c[3]), tinta(s, c[4], intonaco), c[5]])
        else: avviso(s, 'extra sconosciuto', t)
    if s.get('sbalzo') and (s['sbalzo'][0] if isinstance(s['sbalzo'], list) else 1):
        for q in Q: O[q]['j'] = (min(1.3, s['sbalzo'][0]), min(max(1, piani), s['sbalzo'][1])) if isinstance(s['sbalzo'], list) else (min(1.3, s['sbalzo']), 1)
    return O


PORTE = set()   # (palazzo, lato, nome) dei negozi in cui si entra: restano come sono
def insegne(b, S):   # i negozi letti sulle fotografie al posto di quelli dei dati, sui lati dove ce ne sono; torna i lati di prima
    r, n = b['r'], len(b['r']) // 2; N = []; via = {}
    for s in S:
        Q = s['q'] if isinstance(s['q'], list) else [s['q']]; LL = [((r[(q + 1) % n * 2] - r[q * 2]) ** 2 + (r[(q + 1) % n * 2 + 1] - r[q * 2 + 1]) ** 2) ** .5 for q in Q]; Lt = sum(LL); A, B = s.get('A', 0), s.get('B') or Lt; k = Lt / (B - A)
        for g in s.get('negozi') or []:
            a, z = max(0, (g[0] - A) * k), min(Lt, (g[1] - A) * k); G = next((G for G in GENERI if any(str(g[2]).lower().startswith(p) for p in G[0])), None)
            if not G: avviso(s, 'genere di negozio sconosciuto', g[2]); continue
            x = 0
            for q, L in zip(Q, LL):   # sul lato dove ne sta di più
                p, t = max(a, x) - x, min(z, x + L) - x; x += L
                if t - p > max(.8, .4 * (z - a)): N.append((q, p, t, L, G, tinta(s, str(g[3]).split('/')[0]) if len(g) > 3 and g[3] else -1, tinta(s, str(g[4]).split('/')[0]) if len(g) > 4 and g[4] else -1)); break
    if not N: return None
    fisso = lambda q, h: (b['id'], q, h[0]) in PORTE or str(h[3]).rstrip('!') in ('car_repair', 'tyres') or str(h[3]).endswith('!'); vecchi = [(q, h) for q, e in enumerate(b['ed']) if len(e) > 3 and e[3] for h in e[3]]; gen = {x[4][1] for x in N}; lati_ = {x[0] for x in N}
    famiglia = lambda m: {'cafe': 'bar', 'bakery': 'pane', 'pastry': 'pane', 'chemist': 'perfumery', 'variety_store': 'houseware', 'tyres': 'car_parts', 'car_repair': 'car_parts', 'fast_food': 'pizzeria'}.get(m, m); nomi = {}
    for q, h in vecchi:
        if h[0]: nomi.setdefault(famiglia(str(h[3]).rstrip('!')), h[0])
    for q in range(n):
        e = b['ed'][q] if q < len(b['ed']) else None
        if e is None: continue
        prima = e[3] if len(e) > 3 and e[3] else []; dopo = [h for h in prima if fisso(q, h) or not (q in lati_ or famiglia(str(h[3])) in {famiglia(g) for g in gen})]
        for q2, p, t, L, G, c, f in N:
            if q2 != q or any(fisso(q, h) and p - .5 < h[1] * L < t + .5 for h in prima): continue   # lì c'è una porta in cui si entra: comanda lei
            nome = nomi.get(famiglia(G[1])) or G[2][int(caso(b['id'], G[1]) * len(G[2]))]; dopo.append([nome, round((p + t) / 2 / L, 3), c if c >= 0 else 0x8a8a8a, G[1], 0, 0, round(100 * (t - p)), c, f])
        if dopo != prima: via[str(q)] = e; e = list(e); e += [0] * (4 - len(e)); e[3] = dopo or 0; b['ed'][q] = e
    return via or None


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
    def capo(q, z, s): d = s * dot(u[q], nn[z]); t = max(1.5, 1.6 * max(D[q], D.get(z, 0))); return max(-t, min(t, (D.get(z, 0) - D[q] * dot(nn[q], nn[z])) / d)) if abs(d) > .3 else 0
    for q, v in l.items():
        if D[q]: a, z = (q - 1) % n, (q + 1) % n; v['j'] = [round(100 * x) for x in (D[q], capo(q, a, -1), capo(q, z, 1))] + [int(D.get(a, 0) < D[q] - .05), int(D.get(z, 0) < D[q] - .05), v['j'][1]]


def angoli(b, l, terra=0):   # logge che arrivano allo spigolo: aperte anche di fianco. Al pannello si aggiungono i due capi: -1 chiuso, altrimenti il rientro della loggia vicina in cm
    r, n = b['r'], len(b['r']) // 2; R = [(r[2 * i], r[2 * i + 1]) for i in range(n)]; ar = sum(R[i][0] * R[(i + 1) % n][1] - R[(i + 1) % n][0] * R[i][1] for i in range(n)); LL = [100 * ((R[(q + 1) % n][0] - R[q][0]) ** 2 + (R[(q + 1) % n][1] - R[q][1]) ** 2) ** .5 for q in range(n)]
    logge = lambda q: [x for x in l.get(q, {'x': []})['x'] if x[0] == 'pannello' and len(x) > 7 and x[7] > 30 and x[2] - x[1] > 150]; buchi = []
    for q in list(l):
        for x in logge(q):
            capi = [-1, -1]
            for i, vicino_, capo in ((0, (q - 1) % n, x[3] < 50), (1, (q + 1) % n, x[4] > LL[q] - 50)):
                if not capo or vicino_ not in l: continue
                terra_ = x[2] <= terra + 10; sue = next((p for p in logge(vicino_) if terra_ and p[7] == x[7] and p[2] == x[2] and (p[4] > LL[vicino_] - 50 if i == 0 else p[3] < 50)), None)
                a, c, e = (R[vicino_], R[q], R[(q + 1) % n]) if i == 0 else (R[q], R[vicino_], R[(vicino_ + 1) % n]); u, v = (c[0] - a[0], c[1] - a[1]), (e[0] - c[0], e[1] - c[1]); m = (u[0] ** 2 + u[1] ** 2) ** .5 * (v[0] ** 2 + v[1] ** 2) ** .5
                if (u[0] * v[1] - u[1] * v[0]) / m * (1 if ar > 0 else -1) < .8:
                    if sue and u[0] * v[0] + u[1] * v[1] > .95 * m: capi[i] = 0   # il portico continua sul lato dopo
                    continue   # solo spigoli sporgenti, quasi retti
                if LL[vicino_] < x[7] + 40: continue
                V = l[vicino_]; j = V.get('j') or [0, 0, 0]; ce = lambda s, w: s > LL[vicino_] - w if i == 0 else s < w
                sua = next((p for p in logge(vicino_) if min(p[2], x[2]) - max(p[1], x[1]) > .7 * (x[2] - x[1]) and ce(p[4] if i == 0 else p[3], 50)), None)
                if sua: capi[i] = sua[7]; continue
                w = x[7] - (0 if terra_ else j[2] if i == 0 else j[1])   # quanto muro del vicino, dallo spigolo, sta di fianco alla loggia
                if any(ce(p[2] if i == 0 else p[1], w) for p in V['g']) if terra_ else any(ce(p[0] + (p[1] / 2 if i == 0 else -p[1] / 2), w + 12) for p in V['c']): continue
                capi[i] = 0; buchi.append((vicino_, ['buco', x[1], x[2]] + ([round(LL[vicino_] - w), round(LL[vicino_]) + 300] if i == 0 else [-300, round(w)])))
            if capi != [-1, -1]:
                if capi[0] >= 0: x[3] = 0
                if capi[1] >= 0: x[4] = round(LL[q])
                x.append(capi)
                for c in l[q]['b']:   # il balcone davanti arriva allo spigolo con la loggia
                    if capi[0] >= 0 and c[2] < 60: c[2] = 3
                    if capi[1] >= 0 and c[3] > LL[q] - 60: c[3] = round(LL[q])
    for q, x in buchi: l[q]['x'].append(x)


def portico(b, l):   # la pianta del piano terra dietro ai pilastri: ci si cammina sotto (js/world.js)
    r, n = b['r'], len(b['r']) // 2; R = [(r[2 * i], r[2 * i + 1]) for i in range(n)]; ar = sum(R[i][0] * R[(i + 1) % n][1] - R[(i + 1) % n][0] * R[i][1] for i in range(n))
    P = {q: v for q, v in l.items() if any(x[0] == 'pilastri' for x in v['x'])}
    if not P: return None
    from shapely.geometry import Polygon; from shapely.ops import unary_union; via, pil, h = [], [], 0
    for q, v in P.items():
        (ax, az), (bx, bz) = R[q], R[(q + 1) % n]; L = ((bx - ax) ** 2 + (bz - az) ** 2) ** .5; u = ((bx - ax) / L, (bz - az) / L); o = (u[1], -u[0]) if ar > 0 else (-u[1], u[0]); K = lambda s, t: (ax + u[0] * s + o[0] * t, az + u[1] * s + o[1] * t)
        x = next((x for x in v['x'] if x[0] == 'pannello' and x[1] < 50 and len(x) > 7 and x[7] > 60), None)
        if not x: continue   # pilastri senza rientro: resta un muro pieno
        d = x[7] / 100; c = x[8] if len(x) > 8 else [-1, -1]; h = x[2] / 100; e = [.4 if k >= 0 else 0 for k in c]; s0, s1 = -e[0] if x[3] < 60 else x[3] / 100, L + e[1] if x[4] > L * 100 - 60 else x[4] / 100; via.append(Polygon([K(s0, .4), K(s1, .4), K(s1, -d), K(s0, -d)]))
        for y in v['x']:
            if y[0] == 'pilastri': s, w = y[2] / 100, y[3] / 200; pil.append([round(k, 2) for t in ((-w, 0), (w, 0), (w, -2 * w), (-w, -2 * w)) for k in K(s + t[0], t[1])])
    if not via: return None
    g = Polygon(R).buffer(0).difference(unary_union(via)); g = max(getattr(g, 'geoms', [g]), key=lambda k: k.area)
    return {'r': [round(k, 2) for p in list(g.exterior.coords)[:-1] for k in p], 'h': round(h, 2), 'p': pil}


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
    if len(t) > 4 and t[4] and tinta(s, t[4]) >= 0: o['rc'] = b.get('rc'); b['rc'] = tinta(s, t[4])   # manto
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
    return [int(b.get('rk') != 0), round(100 * sp), max(0, tinta(s, t[2] if len(t) > 2 and t[2] else 'panna', intonaco)), tinta(s, t[3]) if len(t) > 3 and t[3] else -1] + ([round(100 * min(1.2, t[5]))] if len(t) > 5 and t[5] else [])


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
    sot = lambda s: max(0, tinta(s, s.get('sotto'), intonaco)); M, K, F, V = muro(s0), cor(s0), fas(s0), sot(s0); l = {}; T0 = s0['terra']; r = b['r']; n = len(r) // 2; q = s0['q'][0] if isinstance(s0['q'], list) else s0['q']
    if any(s.get('auto') or s.get('zero') for s in S) and q < n and not b.get('pz'):   # altezze prese dalla carta o lette sul foglio del palazzo (zero): contano dalla base del palazzo, qui servono dal suolo del lato di riferimento (vie in salita)
        z = (q + 1) % n; d0 = max(0, (terreno(d, r[q * 2], r[q * 2 + 1]) + terreno(d, r[z * 2], r[z * 2 + 1])) / 2 - b['y0'])
        S = [dict(s, gronda=round(max(2.2, (s.get('gronda') or s['terra'] + 3.15 * (piani - 1)) - d0), 2), **({'sopra': [[*e[:4], e[4] - d0, *e[5:]] for e in s['sopra']]} if s.get('sopra') else {})) if s.get('auto') or s.get('zero') else s for s in S]; s_ = S[0]
        if s0.get('zero') and not s0.get('auto'): T0 = round(max(2.2, s0['terra'] - d0), 2)
        elif s0.get('auto'): g_ = s_['gronda']; T0 = round(max(2.2, g_) if piani < 2 else min(5.5, max(2.4, g_ - 3.15 * (piani - 1))), 2)
    for s in S:
        for q, o in lati(s, b, T0).items():
            if q in l: avviso(s, 'lato', q, 'già scritto da un\'altra scheda'); continue
            if muro(s) != M: o['m'] = muro(s)
            if cor(s) != K: o['k'] = cor(s)
            if fas(s) != F: o['f'] = fas(s)
            if sot(s) != V: o['v'] = sot(s)
            l[q] = o
    if not l: return False
    r, n, q = b['r'], len(b['r']) // 2, next(iter(l)); rif, z = q, (q + 1) % n; suolo = max(b['y0'], (terreno(d, r[q * 2], r[q * 2 + 1]) + terreno(d, r[z * 2], r[z * 2 + 1])) / 2) if not b.get('pz') else b['y0']
    o = {k: b.get(k) for k in ('c', 'g', 's', 'u', 'sd', 'gm')}; terra = T0; fh = (b['y1'] - suolo - terra) / (piani - 1) if piani > 1 else 3
    gr = sorted(s['gronda'] for s in S if s.get('gronda')); gr = gr[len(gr) // 2] if gr else 0; gr = gr if gr and (piani < 2 or 2.65 <= (gr - terra) / (piani - 1) <= 4.3) else 0
    par = 0.7 if gr and any((s['tetto'] if isinstance(s['tetto'], list) else [s['tetto']])[0] == 'piano' and not (isinstance(s['tetto'], list) and len(s['tetto']) > 1 and s['tetto'][1]) for s in [next((s for s in S if s.get('tetto')), {'tetto': ['']})]) else 0; gr -= par   # tetto piano col parapetto: la cima misurata è la sua, il solaio sta sotto
    if gr and abs(suolo + gr - b['y1']) > (.02 if par else .25) or not gr and not 2.7 <= fh <= 3.6:
        y = round(suolo + (gr or terra + 3.05 * (piani - 1)), 2); avviso(s0, f"altezza dei piani {fh:.2f} m: la cima passa da {b['y1']} a {y}"); o['y1'], o['dy'] = b['y1'], b['rv'][1::5]; b['rv'][1::5] = [round(v + y - b['y1'], 2) for v in b['rv'][1::5]]; b['y1'] = y
    ne = insegne(b, S)
    if ne: o['ne'] = ne
    sb = [v.get('j') for v in l.values()]; visti = set(l); nascosti(b, None, l, piani - 1)
    if sum(1 for x in sb if x) > .6 * len(sb) and not any(s.get('sbalzo_altri') == 0 for s in S):   # quasi tutti i lati visti sono a sbalzo: lo sono anche gli altri
        for q, v in l.items():
            if q not in visti: v['j'] = sorted(x for x in sb if x)[sum(1 for x in sb if x) // 2]
    sbalzi(b, l); angoli(b, l, 100 * terra); po = portico(b, l); T = next((tetti(s, b, o, l) for s in S if s.get('tetto')), None)
    if T and T[1]:   # la gronda gira tutt'attorno, oltre lo sbalzo
        g = {q: {'j': (((v.get('j') or [0])[0] + T[1]) / 100, 1)} for q, v in l.items()}; sbalzi(b, g)
        for q, v in l.items(): v['t'] = g[q]['j'][1:3]
    so = []
    for s in S:
        for e in s.get('sopra') or []:
            q = (s['q'] if isinstance(s['q'], list) else [s['q']])[0]; m = len(r) // 2; a = r[q * 2:q * 2 + 2]; w = r[(q + 1) % m * 2:(q + 1) % m * 2 + 2]; Ls = ((w[0] - a[0]) ** 2 + (w[1] - a[1]) ** 2) ** .5; u = [(w[0] - a[0]) / Ls, (w[1] - a[1]) / Ls]
            ar = sum(r[i * 2] * r[(i + 1) % m * 2 + 1] - r[(i + 1) % m * 2] * r[i * 2 + 1] for i in range(m)); d_ = [-u[1], u[0]] if ar > 0 else [u[1], -u[0]]   # verso dentro
            A_, B_ = s.get('A', 0), s.get('B') or (Ls + s.get('A', 0)); kk = Ls / (B_ - A_) if not isinstance(s['q'], list) or len(s['q']) == 1 else 1; x0, x1 = sorted(((e[0] - A_) * kk, (e[1] - A_) * kk)); y = suolo + e[4]
            if y < b['y1'] + .8: avviso(s, f"corpo sopra il tetto a {e[4]}: e' sotto la cima del palazzo ({b['y1'] - suolo:.1f})"); continue
            c = lambda t, p: [round(a[0] + u[0] * t + d_[0] * p, 2), round(a[1] + u[1] * t + d_[1] * p, 2)]; tm = tinta(s, e[6] if len(e) > 6 and e[6] else None, intonaco); tg = tinta(s, e[7] if len(e) > 7 and e[7] else None, intonaco)
            so.append([c(x0, e[2]) + c(x1, e[2]) + c(x1, e[3]) + c(x0, e[3]), round(y, 2), e[5], tm if tm >= 0 else M[0], tg if tg >= 0 else 0xe9e4d8, [[round((o_[0] - A_) * kk - x0, 2), o_[1], o_[2], o_[3], max(0, tinta(s, o_[4] if len(o_) > 4 else 'bianco', serramento))] for o_ in (e[8] if len(e) > 8 else [])]])
    B = [x for v in l.values() for x in v['b']]; C = ''.join(c[2] for v in l.values() for c in v['c']); pers = sum(C.count(x) for x in 'pP') > sum(C.count(x) for x in 'fF')
    sc = next((c[3] for v in l.values() for c in v['c'] if c[3] >= 0), b['s']); sd = b.get('sd', 0); b.update(c=M[0], g=M[2], s=sc)
    if b['u'] < 4: b['u'] = (0 if pers else 2) + (1 if B else 0)
    if B: b['sd'] = sd % 6 + 6 * B[0][5] + 36 * vicina(B[0][6] if B[0][6] >= 0 else (K or 0xe7e2d6), SOLETTA)
    if 1 <= M[3] <= 5 and not b.get('pz'): b['gm'] = M[3]
    else: b.pop('gm', None)
    for v in l.values():
        for k in 'cbgx':
            if not v[k]: del v[k]
    b['fa'] = {**({'a': 1} if par else {}), 'm': M, 't': round(terra * 100), 'p': piani, 'r': rif, 'k': K, 'f': F, 'v': V, **({'T': T} if T else {}), **({'z': 1} if b['id'] in luoghi else {}), **({'P': po} if po else {}), **({'S': so} if so else {}), 'o': o, 'l': {str(q): l[q] for q in sorted(l)}}
    return True


if __name__ == '__main__':
    A = sys.argv[1:]; togli, prova = '--togli' in A, '--controlla' in A; A = [a for a in A if not a.startswith('--')]
    schede = [] if togli else json.load(open(A[0] if A else os.path.join(ROOT, 'tools', 'rilievo', 'facciate.json'))); per = {}
    for s in schede: per.setdefault(s['id'], []).append(s)
    luoghi = set()
    for f in glob.glob(os.path.join(ROOT, 'js', 'luoghi*.js')): luoghi |= set(re.findall(r"'((?:\d+_\d+|osm\d+)(?:_k\d+)?)'\s*:", open(f).read()))
    for f in ('negozi', 'armerie'):
        for o in json.load(open(os.path.join(ROOT, 'data', f + '.json'))): PORTE.add((o.get('b'), o.get('q'), o.get('n') or ''))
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
