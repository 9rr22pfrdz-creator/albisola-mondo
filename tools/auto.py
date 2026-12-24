# Carrozzerie dei veicoli: modelli costruiti da uno script (bpy senza finestra) ed esportati in data/auto.bin.
# Uso: python tools/auto.py      (serve il modulo bpy: pip install bpy). Lo stesso ingresso dà sempre lo stesso file.
# SHAPES: gli stessi numeri di js/vehicles.js. TRATTI: le curve che fanno riconoscere una forma. Una forma nuova = una riga e una tabella.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from auto_base import *
from auto_ruote import CERCHI, ruota, pinza
from auto_dentro import abitacolo, cuscino, posto
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'auto.bin')

# colori dei dettagli, come li legge il materiale dei veicoli (js/models.js): sotto #0b0b0c nero lucido, da #0f1012 in su plastica opaca, grigio neutro chiaro metallo
LUCIDO, NERO, PLAST, FUGA, METALLO, BOCCA = (8, 9, 11), (17, 17, 19), (29, 30, 33), (15, 15, 17), (194, 197, 201), (44, 45, 49)   # BOCCA: il fondo di griglie e prese, antracite: il nero in alto lo fa il buio
TARGA, SEGNI = (222, 223, 219), ((62, 64, 68), (122, 124, 126), (78, 80, 84), (164, 165, 165), (66, 68, 72), (100, 102, 106), (70, 72, 76))   # fondo e segni delle targhe: js/damage.js li riconosce dal colore
SOTTO, VANO = (44, 45, 47), (27, 28, 30)   # fondo della scocca e passaruota: grigi, non neri: sotto la ruota si deve leggere una forma
POR, INS, BRA, MOQ = (66, 66, 68), (124, 120, 113), (82, 82, 84), (104, 102, 98)   # pannello delle porte, inserto, bracciolo, moquette del baule
VETRO, LAMPADA, PARABOLA, GRIGLIA, FILO = (16, 19, 23), (255, 251, 232), (226, 227, 229), (88, 90, 95), (30, 31, 33)
SHAPES = {
    'utilitaria': dict(L=4.02, W=.865, hh=.86, hb=.98, hr=1.47, dA=1.0, dB=1.8, eC=.46, eD=.1, yD=1.02, fa=.75, ra=.69, wr=.31, y0=.17, tw=.72, nose=.18, tail=.16, bz=-.29, zf=.79, zd=-1.27),
}
SHAPES['utilitaria_s'] = {**SHAPES['utilitaria'], 'hr': 1.44, 'y0': .14, 'wr': .32}

# ---- tratti: quote y da terra; z misurate come in SHAPES (d = distanza dal muso, e = dalla coda) o assolute dove è scritto; larghezze in quote di W
TRATTI = {
    'utilitaria': dict(
        cintura=[(-1.95, 1.128), (-1.3, 1.088), (-.32, 1.014), (.5, .955), (1.0, .920), (2.0, .85)],                   # z, y: filo basso dei vetri
        fianco=[(.13, .885), (.17, .928), (.215, .964), (.26, .981), (.31, .984), (.37, .980), (.46, .984), (.58, .996), (.70, 1.0), (.80, .997), (.88, .985), (.94, .966), (1.0, .938), (1.06, .904), (1.2, .836), (1.35, .756), (1.47, .686), (1.65, .57)],   # y (con la cintura a 1), larghezza
        pianta=[(-2.01, .95), (-1.6, .982), (-1.2, 1.0), (-.3, 1.0), (.6, .996), (1.2, .984), (1.6, .955), (2.01, .90)],   # z: quanto si stringe in pianta
        pianta_alta=[(-2.0, .82), (-1.6, .895), (-1.2, .95), (-.6, .988), (0, 1.0), (.5, .985), (1.0, .955), (1.5, .9)],
        muso=[(.12, .19), (.16, .12), (.20, .062), (.26, .026), (.34, .008), (.44, 0), (.54, .001), (.63, .004), (.70, .013), (.76, .034), (.81, .070), (.86, .135), (.94, .28)],   # y, arretramento al centro
        muso_piega=dict(y=.622, alto=.022, fondo=.015), muso_curva=.165, muso_angolo=[(.2, .26), (.5, .30), (.8, .34)],   # piega: gradino orizzontale, sopra la lamiera rientra
        cofano=[(0, .690), (.05, .752), (.11, .805), (.20, .849), (.34, .888), (.54, .922), (.78, .950), (1.0, .969), (1.3, .99)],    # d, y
        cofano_bombe=.082, nervatura=dict(davanti=.36, dietro=.56, alta=.016),
        tetto=[(.80, .842), (1.0, .978), (1.2, 1.116), (1.45, 1.272), (1.63, 1.363), (1.78, 1.412), (2.0, 1.446), (2.3, 1.465), (2.7, 1.469), (3.1, 1.452), (3.45, 1.420), (3.7, 1.388), (4.1, 1.32)],   # d, y (parabrezza e tetto)
        tetto_bombe=.05, vetro_curva=.17,
        coda=[(.12, .20), (.17, .12), (.22, .065), (.30, .025), (.42, .003), (.52, 0), (.59, .008), (.635, .030), (.67, .048), (.75, .060), (.88, .074), (1.0, .098), (1.06, .124), (1.2, .232), (1.36, .368), (1.5, .49)],   # y, avanzamento al centro
        coda_piega=dict(y=.452, alto=.020, fondo=.010), coda_curva=.12, coda_angolo=[(.2, .20), (.6, .20), (.95, .16), (1.1, .12), (1.4, .10)],
        smusso=[(-2, .06), (-1.2, .07), (0, .07), (.3, .058), (.8, .055), (1.0, .085), (1.4, .13), (2, .14)],          # z: raggio fra fianco e tetto o cofano
        archi=(.010, .018, .028), labbro=(.016, .007),                                                                   # bordo, parafango davanti, dietro; labbro: gli ultimi 16 mm girano in dentro di 7
        piega=dict(z=[(-1.9, .892), (-1.2, .853), (-.6, .824), (.2, .790), (1.1, .752)], forte=.013, da=-1.92, a=1.16),
        # linee e aperture. Ogni punto: ('f', z, y) visto di fianco, ('d', x, y) davanti, ('r', x, y) da dietro, ('t', x, z) dall'alto; l'ultimo numero è il raggio dello spigolo
        fondo=.185,                                                                       # quota del bordo basso
        cofano_filo=dict(d=[(.86, .075), (1.1, .085), (1.36, .10)], punti=[('t', .713, 1.49, .1), ('t', .655, 1.605, .1), ('t', .575, 1.70, .1), ('t', .475, 1.782, .04), ('t', .25, 1.842, .2), ('t', 0, 1.860)], punta=1.36, angolo=('t', .475, 1.782)),
        montante=[(-2, .080), (0, .080), (.25, .054), (.9, .054)],                        # z: distanza dal fianco della linea fra montante e parabrezza o tetto
        faro=[('f', 1.49, .822, .06), ('f', 1.65, .758, .08), ('d', .72, .700, .08), ('d', .58, .672, .06), ('d', .452, .700, .025)],   # dalla punta dietro, sotto, fino all'angolo interno
        faro_giunto=1, muso_giunto=50,                                                    # da quale punto del faro parte la fuga del paraurti e a che angolo dell'arco arriva
        fanale=[('r', .628, 1.000, .06), ('r', .590, .955, .05), ('r', .462, .936, .018), ('r', .452, .862, .024), ('r', .60, .812, .10), ('f', -1.862, .796, .06), ('f', -1.735, .832, .08), ('f', -1.612, .905, .022), ('f', -1.668, 1.000, .10), ('f', -1.712, 1.100, .020)],   # dall'alto, dentro, sotto, fuori: la punta davanti sta sulla piega della spalla
        portellone=[('r', .565, 1.352), ('r', .612, 1.23, .1), ('r', .655, 1.105)], portellone_giu=[('r', .628, .94, .1), ('r', .622, .80, .05), ('r', .590, .690, .05), ('r', .40, .668, .1), ('r', 0, .664)],
        fanale_giunto=5, coda_giunto=128,
        lunotto=[('r', 0, 1.334), ('r', .45, 1.329, .1), ('r', .520, 1.312, .03), ('r', .598, 1.108, .06), ('r', .45, 1.080, .2), ('r', 0, 1.072)],
        tetto_fine=-1.585,
        # sopra: distanza dal filo del tetto; coda: dove la cintura risale fino in alto (z, sotto il filo alto / sulla cintura); telaio: quanto sta sopra i vetri il taglio delle porte;
        # specchio: dove finisce il vetro davanti, poi un montantino inclinato e il triangolo fisso
        vetri=dict(sopra=[(-1.6, .058), (-.3, .050), (.2, .048), (.6, .050), (1.0, .050)], coda=[(-1.49, .03), (-1.27, 0)], cornice=(.013, .017), montante=.042, telaio=.013, specchio=.665, inclina=.13, barra=.040),
        porta=dict(y=.305, raggio=.05, arco=.05), maniglie=[(.165, .872), (.165, .912)],                  # maniglie: distanza dal bordo dietro della porta, quota
        sottoporta=(.236, .222),
        specchio=dict(p=(.930, 1.010, .705), l=(.205, .145, .165)),
        muso_ap=[                                                                                   # aperture e finiture del muso, nell'ordine
            dict(q=[('d', 0, .222), ('d', .5, .222), ('f', 1.50, .232), ('f', 1.50, .165), ('d', 0, .165)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .738), ('d', .30, .733, .05), ('d', .412, .722, .015), ('d', .432, .692, .015), ('d', .30, .684, .05), ('d', 0, .682)], col=BOCCA, giu=.022, ombra=.6, stecche=[(.712, .008)], scol=METALLO),
            dict(q=[('d', 0, .608), ('d', .272, .606, .012), ('d', .318, .482, .03), ('d', .470, .462, .03), ('d', .522, .310, .04), ('d', .42, .268, .06), ('d', 0, .260)], col=BOCCA, giu=.032, ombra=.85, lontana=1, stecche=[(.306, .013), (.346, .013), (.386, .013), (.426, .013)], scol=GRIGLIA),
            dict(q=[('d', 0, .604), ('d', .270, .602, .01), ('d', .270, .484, .01), ('d', 0, .484)], col=PLAST, giu=.010, solo='minuti'),
            dict(q=[('d', .545, .458, .02), ('d', .70, .478, .03), ('d', .790, .472, .03), ('d', .790, .380, .04), ('d', .70, .312, .04), ('d', .592, .306, .03)], col=BOCCA, giu=.026, ombra=.8, lontana=1, fendi=(.692, .396, .042), stecche=[(.442, .011)], scol=GRIGLIA),
        ], targa_ant=(.543, .055),
        # faro: incassato, col fondo chiaro, due parabole a conca con la lampada, la freccia arancio nella punta; sopra, un vetro bombato
        faro_dentro=dict(giu=.030, fondo=(206, 208, 211), muro=(112, 115, 119), proiettori=[(.676, .772, .054), (.545, .742, .040)], strisce=[
            dict(q=[('f', 1.625, .800, .01), ('f', 1.520, .845, .02), ('f', 1.500, .885, .01), ('f', 1.60, .868, .01)], pm=20, col=(206, 112, 26), giu=.016, muro=(150, 78, 18))]),
        coda_ap=[
            dict(q=[('r', 0, .375), ('r', .44, .375, .08), ('r', .60, .345, .06), ('r', .72, .245, .03), ('r', .74, .165), ('r', 0, .165)], col=PLAST, giu=.010, lontana=1),
            dict(q=[('r', .50, .432, .01), ('r', .72, .438, .01), ('r', .725, .404, .01), ('r', .53, .396, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.806, tasca=[('r', 0, .905), ('r', .285, .902, .02), ('r', .30, .738, .02), ('r', 0, .735)], listello=(.250, .884, .010, METALLO)),
        # fanale: guscio che sporge, filo nero, plastica rossa scura; di vivo ci sono solo l'anello e la fascia (sono loro ad accendersi di notte), e sotto una banda sola fra retromarcia e freccia.
        # lungo: la zona segue il contorno fra i due punti dati, da `da` ad `a` metri dal bordo
        fanale_dentro=dict(col=(116, 9, 14), bordo=.0045, sporge=.014, anelli=[(.694, 1.000, .054)], strisce=[
            dict(lungo=(('r', .474, .852), ('r', .575, .820)), da=.012, a=.043, col=(224, 220, 216), pm=0),
            dict(lungo=(('r', .583, .817), ('f', -1.690, .858)), da=.012, a=.043, col=(204, 88, 18), pm=20),
            dict(lungo=(('r', .496, .845), ('f', -1.690, .858)), da=.050, a=.068, col=(206, 24, 30))]),
        tergilunotto=dict(y=1.096, su=.02, l=.36), antenna=-1.43, scarico=[dict(x=-.46, y=.246, z=.050, r=.026, giu=.25)], sportellino=(-1.44, .955, .066),
        ruota='razze10', larga_ruota=.205, quota_cerchio=.715, ruota_dentro=.108, luce=.042, pinza=(74, 76, 80),
        ala=dict(x=.545, davanti=.10, lungo=.14, scende=.018, h=.026, sotto=1.345, stop=.15),
        ),
}
def variante(base, **k):   # una versione: gli stessi tratti con qualche tabella cambiata (i dizionari si fondono)
    T = dict(TRATTI[base])
    for a, b in k.items(): T[a] = {**T[a], **b} if isinstance(b, dict) and isinstance(T.get(a), dict) else b
    return T
# la sportiva: stessa scocca più bassa, parafanghi larghi, paraurti con la bocca grande e il labbro, minigonne, diffusore grigio, doppio scarico,
# alettone lungo nero lucido, fari e fanali scuri con la loro firma di luce, cerchi grandi scuri col bordo chiaro, un filo rosso in basso
ROSSO, ANTRACITE, ALETTA = (176, 20, 26), (66, 68, 73), (96, 98, 103)
TRATTI['utilitaria_s'] = variante('utilitaria',
    luce=.040, archi=(.020, .044, .056), gonna=dict(y=.270, fuori=.048, filo=ROSSO), sottoporta=(.276, .276),
    muso=[(.12, .05), (.16, .018), (.20, -.012), (.232, -.020), (.262, .002), (.31, .016), (.38, .014), (.46, .002), (.54, .001), (.63, .004), (.70, .013), (.76, .034), (.81, .070), (.86, .135), (.94, .28)],
    muso_ap=[
        dict(q=[('d', 0, .236), ('d', .56, .236), ('f', 1.50, .252), ('f', 1.50, .165), ('d', 0, .165)], col=LUCIDO, tutto=1),
        dict(q=[('d', 0, .222), ('d', .56, .222), ('f', 1.56, .234), ('f', 1.56, .221), ('d', .56, .209), ('d', 0, .209)], col=ROSSO, solo='fuga'),
        dict(q=[('d', 0, .738), ('d', .30, .733, .05), ('d', .418, .722, .01), ('d', .440, .690, .01), ('d', .30, .682, .05), ('d', 0, .680)], col=LUCIDO, giu=.012, lontana=1),
        dict(q=[('d', 0, .608), ('d', .36, .604, .06), ('d', .44, .580, .04), ('d', .528, .300, .04), ('d', .44, .268, .06), ('d', 0, .262)], col=BOCCA, giu=.036, ombra=.85, lontana=1, stecche=[(.302, .012), (.340, .012), (.378, .012), (.416, .012), (.454, .012)], scol=GRIGLIA),
        dict(q=[('d', 0, .606), ('d', .355, .602, .05), ('d', .425, .580, .03), ('d', .452, .490, .02), ('d', 0, .480)], col=LUCIDO, giu=.008, lontana=1),
        dict(q=[('d', .562, .509, .025), ('d', .70, .529, .03), ('d', .810, .521, .03), ('d', .810, .326, .04), ('d', .72, .276, .03), ('d', .592, .273, .03)], col=LUCIDO, solo='fuga'),   # la presa: un bordo sottile, il vano e due lamelle vere
        dict(q=[('d', .572, .500, .02), ('d', .70, .520, .03), ('d', .800, .512, .03), ('d', .800, .330, .04), ('d', .72, .285, .03), ('d', .600, .282, .03)], col=BOCCA, giu=.034, ombra=.8, lontana=1, stecche=[(.355, .013), (.430, .013)], scol=GRIGLIA, fino=.728),
        dict(q=[('d', .742, .482, .008), ('d', .764, .478, .008), ('d', .764, .345, .008), ('d', .742, .325, .008)], pm=2, col=LAMPADA, giu=.010, solo='fuga'),
    ], targa_ant=(.543, .055),
    faro_dentro=dict(fondo=(30, 31, 34), muro=(40, 41, 45), filo=(96, 99, 104), strisce=[
        dict(q=[('d', .480, .722, .006), ('d', .590, .694, .03), ('d', .720, .724, .05), ('f', 1.61, .795, .03), ('f', 1.50, .848, .006), ('f', 1.50, .866, .006), ('f', 1.60, .815, .03), ('d', .708, .742, .05), ('d', .590, .713, .03), ('d', .488, .740, .006)], pm=2, col=LAMPADA, giu=.012, muro=(90, 92, 96)),
        dict(q=[('f', 1.60, .838, .01), ('f', 1.52, .872, .01), ('f', 1.52, .888, .01), ('f', 1.60, .868, .01)], pm=20, col=(206, 112, 26), giu=.020, muro=(60, 32, 10), solo='minuti')], proiettori=[(.664, .784, .040), (.560, .762, .034)]),
    coda=[(.12, .13), (.17, .070), (.22, .032), (.30, .010), (.42, 0), (.52, 0), (.59, .008), (.635, .030), (.67, .048), (.75, .060), (.88, .074), (1.0, .098), (1.06, .124), (1.2, .232), (1.36, .368), (1.5, .49)],
    coda_ap=[
        dict(q=[('r', 0, .420), ('r', .50, .420, .05), ('r', .60, .350, .04), ('r', .74, .315, .03), ('f', -1.72, .26, .02), ('f', -1.72, .165), ('r', 0, .165)], col=ANTRACITE, giu=.016, lontana=1),
        dict(q=[('r', 0, .335), ('r', .40, .335, .03), ('r', .425, .165), ('r', 0, .165)], col=NERO, giu=.050, vicina=1),
        dict(q=[('r', 0, .347), ('r', .404, .347, .03), ('r', .404, .336, .03), ('r', 0, .336)], col=ROSSO, giu=.012, solo='fuga'),
        dict(q=[('r', .56, .482, .01), ('r', .75, .490, .01), ('r', .755, .458, .01), ('r', .575, .446, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
    ], alette=(.10, .20, .30), alette_su=.330, targa_post=dict(listello=(.250, .884, .010, LUCIDO)),
    fanale_dentro=dict(col=(46, 7, 11), anelli=(), strisce=[
        dict(q=[('r', .475, .908, .01), ('r', .60, .930, .04), ('f', -1.775, .985, .03), ('f', -1.76, 1.060, .008), ('f', -1.732, 1.056, .008), ('f', -1.742, .965, .03), ('r', .615, .905, .04), ('r', .478, .884, .01)], pm=3, col=(226, 24, 30)),
        dict(q=[('r', .480, .868, .01), ('r', .565, .862, .008), ('r', .562, .846, .008), ('r', .482, .852, .01)], col=(226, 220, 216), pm=0),
        dict(q=[('r', .580, .862, .008), ('f', -1.80, .858, .01), ('f', -1.80, .840, .01), ('r', .577, .845, .008)], col=(214, 104, 22), pm=20)]),
    scarico=[dict(x=.49, y=.268, z=.020, r=.040, ovale=1.25, doppio=True)], ala=dict(x=.575, lungo=.275, scende=-.004, h=.034, davanti=.13, col=LUCIDO, stop=.17),
    specchio=dict(col=LUCIDO), ruota='doppie5', larga_ruota=.225, quota_cerchio=.755, ruota_dentro=.092, pinza=ROSSO)

PIEGA = .10   # quanto sotto la piega della fiancata la lamiera è più rientrata
# ---- corpo a due volumi: fianco, muso, coda, e sopra il più alto fra cofano e abitacolo; ogni coppia si incontra con uno smusso.
# Le quote dei tratti valgono per una scocca a 17 cm da terra: dy la alza o la abbassa tutta (le versioni ribassate); gli archi seguono le ruote
class DueVolumi(Pelle):
    def __init__(s, P, T):
        s.P, s.T = P, T; s.dy = dy = P['y0'] - .17; s.F = P['L'] / 2; s.W = P['W']; s.za = s.F - P['fa']; s.zp = -s.F + P['ra']; s.arco = P['wr'] + T.get('luce', .05); c = lambda k, sig=.02: Curva(T[k], sig)
        s.cint, s.pz, s.cof, s.tet = [Curva([(a, b + dy) for a, b in L], sig) for L, sig in ((T['cintura'], .06), (T['piega']['z'], .1), (T['cofano'], .03), (T['tetto'], .035))]
        s.fia, s.pia, s.pia2, s.mus, s.cod, s.rm, s.rc, s.rs = c('fianco', .018), c('pianta', .08), c('pianta_alta', .08), c('muso', .018), c('coda', .016), c('muso_angolo', .05), c('coda_angolo', .05), c('smusso', .05); s.dh = P['hr'] - 1.47 - dy
    def largo(s, y, z):   # semilarghezza del fianco
        T, W = s.T, s.W; v = y - s.dy; yb = s.cint(z) - s.dy; q = np.where(v > .6, .6 + (v - .6) * .4 / np.maximum(yb - .6, .1), v); g = passa(q, .9, 1.2)
        w = W * s.fia(q) * (s.pia(z) * (1 - g) + s.pia2(z) * g); a1, a2, a3 = T['archi']; su = 1 - passa(q, .84, 1.04)
        for zc, A in ((s.za, a2), (s.zp, a3)): r = np.maximum(np.hypot(z - zc, y - s.P['wr']) - s.arco, 0); w = w + su * (a1 * np.exp(-(r / .035)**2) + A * np.exp(-(r / .17)**2))
        # piega: sopra scende in fuori, sotto una sola conca larga che va da un parafango all'altro; ai due capi sfuma in mezzo metro
        p = T['piega']; t = y - s.pz(z); f = p['forte'] * passa(z, p['da'], p['da'] + .55) * (1 - passa(z, p['a'] - .5, p['a'])); u = np.maximum(-t / PIEGA, 0)
        w = w + f * np.where(t > 0, .5 * np.exp(-t / .08), .5 * np.exp(np.minimum(t, 0) / .05) - .9 * u * np.exp(1 - u))
        k = T.get('gonna')   # minigonna: una lama che sporge sotto le porte
        return w if not k else w + k['fuori'] * passa(z, s.zp + .30, s.zp + .44) * (1 - passa(z, s.za - .44, s.za - .30)) * (1 - passa(v, k['y'], k['y'] + .035))
    def labbro(s, P):   # gli ultimi millimetri della lamiera attorno alle ruote girano in dentro: è lì che l'arco prende luce
        b, h = s.T['labbro']; r = np.minimum(*[np.hypot(P[:, 2] - z, P[:, 1] - s.P['wr']) - s.arco for z in (s.za, s.zp)]); return np.where((r > -.004) & (np.abs(P[:, 0]) > .5), h * np.maximum(1 - r / b, 0)**2, 0.)
    def nerva(s, x, d):   # il mezzo del cofano sta più alto, col bordo vivo lungo una linea che stringe verso il muso
        n = s.T.get('nervatura')
        if not n: return 0.
        t = x - (n['davanti'] + (n['dietro'] - n['davanti']) * np.clip((d - .1) / .9, 0, 1.2)); return n['alta'] * passa(d, .05, .35) * np.where(t < 0, 1 - .55 * np.exp(np.minimum(t, 0) / .10), .45 * np.exp(-np.maximum(t, 0) / .028))
    def sopra(s, x, z):
        T = s.T; k = (np.abs(x) / s.W)**2; d = s.F - z; cof = s.cof(d) - T['cofano_bombe'] * k + s.nerva(np.abs(x), d); sp = T['vetro_curva'] * k * (1 - passa(d, 1.9, 2.5)); return np.maximum(cof, s.tet(d - sp) - T['tetto_bombe'] * k + s.dh * passa(d, 1.0, 1.8))
    def gradino(s, k, y): p = s.T.get(k); return p['fondo'] * passa(y - s.dy, p['y'], p['y'] + p['alto']) if p else 0.
    def fronte(s, x, y): return s.F - s.mus(y - s.dy) - s.gradino('muso_piega', y) - s.T['muso_curva'] * (np.abs(x) / s.W)**2.2
    def retro(s, x, y): return -s.F + s.cod(y - s.dy) + s.gradino('coda_piega', y) + s.T['coda_curva'] * (np.abs(x) / s.W)**2.2
    def G(s, x, y, z):
        v = y - s.dy; a = s.largo(y, z) - np.abs(x); g = smin(a, s.fronte(x, y) - z, s.rm(v)); g = smin(g, z - s.retro(x, y), s.rc(v)); return smin(g, s.sopra(x, z) - y, s.rs(z))

# ---- quanto dettaglio per livello
LIVELLI = {
    'guidata': dict(corda=.014, torce=4.5, tol=.0035, passo=1.3, fuga=.0095, solco=.006, arco=20, pareti=True, stecche=1, minuti=True, file=(.26, .34, .42, .52, .62, .72, .95), anelli=(.018, .042, .075, .115, .16, .21, .265), piega=(.040, -.022, -.055, -PIEGA),
        muso=(.215, .25, .31, .38, .46, .54, .585, .69, .74, .79, .84), muso_linee=(-.6, 0, .5, 1, 1.8), coda=(.215, .26, .32, .38, .505, .55, .60, .635, .67, .73, .80, .89, 1.00, 1.14), coda_piega=(-.6, 0, .5, 1, 1.8)),
    'vicina': dict(liscia=.022, corda=.030, torce=10, tol=.009, passo=2.2, fuga=.0085, solco=0, arco=12, pareti=False, stecche=2, minuti=False, file=(.38, .60, .94), anelli=(.030, .075, .135, .21), piega=(-.030, -.085),
        muso=(.30, .46, .57, .71, .80), muso_linee=(-.3, .5, 1.3), coda=(.28, .385, .54, .605, .66, .74, .86, 1.0), coda_piega=(-.5, .5, 1.5)),
    'lontana': dict(corda=.09, torce=None, tol=.032, passo=9., fuga=0, solco=0, arco=3, pareti=False, stecche=0, minuti=False, lontana=True, file=(), anelli=(), piega=(), muso=(), muso_linee=(), coda=(), coda_piega=()),
}
FI, DA, RE, AL = Vista('fianco'), Vista('davanti'), Vista('dietro'), Vista('alto')

class Auto:
    """Una carrozzeria a un livello: Z metà da specchiare, I pezzi interi, A alettone di serie, M maniglie (nella metà, ma il loro buio sulla porta farebbe una stella: i triangoli attorno sono grandi), V vetri dei fari."""
    def __init__(s, P, T, livello):
        s.P, s.T, s.K, s.S = P, T, LIVELLI[livello], DueVolumi(P, T); s.S.corda, s.S.torce, s.S.liscia = s.K['corda'], s.K['torce'], s.K.get('liscia', .0015); s.Z, s.I, s.A, s.M, s.V = [Zuppa() for _ in range(5)]; s.VM, s.VC = Vista('giro', 1.0), Vista('giro', -1.2); s.file(); s.linee(); s.fianco(); s.sopra_(); s.muso(); s.coda(); s.specchio(); s.alettone(); s.K['minuti'] and (s.minuti(), s.vani())
    def file(s):   # le quote delle file: fiancata (rf, funzioni di z), muso (rm) e coda (rc)
        S, K, T = s.S, s.K, s.T; s.rf = [(lambda z, q=q: S.dy + (.6 + (q - .6) * (S.cint(z) - S.dy - .6) / .4 if q > .6 else q)) for q in K['file']] + [(lambda z, d=d: S.pz(z) + d) for d in ((0, *K['piega']) if K['piega'] else ())]
        g = lambda k, L: [s.q(T[k]['y'] + T[k]['alto'] * u) for u in L] if k in T else []; s.rm = [s.q(y) for y in K['muso']] + g('muso_piega', K['muso_linee']); s.rc = [s.q(y) for y in K['coda']] + g('coda_piega', K['coda_piega'])
    # punti e linee sulla pelle
    def p(s, q): return s.S.punto(dict(f=FI, d=DA, r=RE, t=AL)[q[0]], [q[1:3] if q[0] == 't' else (q[1], s.q(q[2]))])[0]
    def lin(s, L, vista, chiusa=False, passo=.012):   # punti di controllo -> linea fitta sulla pelle
        q = [(*(vista.a2([s.p(a)])[0] if not isinstance(a[0], (int, float)) else a[:2]), a[3] if len(a) > 3 else 0) if not isinstance(a[0], (int, float)) else a for a in L]
        u = infittisci(arrotonda(q + ([q[0]] if chiusa else []), False), passo); P = s.S.punto(vista, u)
        for i in (0, -1):
            if abs(u[i][0]) < 1e-9 and vista.t != 'fianco': P[i][0] = 0
        return P
    def sf(s, p, *fissi):   # semplifica alla tolleranza del livello, tenendo i punti dati
        p = np.asarray(p); return sfoltisci(p, s.K['tol'], [int(np.linalg.norm(p - f, axis=1).argmin()) for f in fissi])
    def tagli(s, p, quote):   # semplifica una linea tenendo un punto dove attraversa ogni fila (quote: altezze, fisse o in funzione di z): fughe e contorni prendono le file, e i riflessi non fanno denti lì accanto
        p = np.asarray(p, float); out = [p[:1]]; f = []; n = 1
        for a, b in zip(p, p[1:]):
            t = []
            for q in quote:
                d = [c[1] - (float(q(c[2])) if callable(q) else q) for c in (a, b)]
                if d[0] * d[1] < 0: t.append(d[0] / (d[0] - d[1]))
            for u in sorted(t):
                if .02 < u < .98: out.append((a + (b - a) * u)[None]); f.append(out[-1][0]); n += 1
                else: f.append(a if u < .5 else b)
            out.append(b[None])
        return s.sf(np.concatenate(out), *f)
    def bordo(s, z, d):   # sul tetto, il punto a distanza d dal fianco
        z = np.asarray(z, float); y = np.full_like(z, 1.2); x = None
        for _ in range(30): x = s.S.largo(y, z) - d; y = s.S.sopra(x, z)
        return s.S.punto(AL, np.stack([x, z], 1))
    def arco(s, zc, a0, a1): n = max(2, int(round(abs(a1 - a0) / 220 * s.K['arco'] * 2))); a = np.radians(np.linspace(a0, a1, n + 1)); return np.stack([zc + s.S.arco * np.cos(a), s.P['wr'] + s.S.arco * np.sin(a)], 1)
    def anelli(s, f, zc, a0, a1):   # attorno agli archi: giri concentrici con gli stessi raggi del contorno: il parafango allargato piega in 25 cm, e i riflessi lo seguono solo se le file girano con lui
        S, K = s.S, s.K; n = max(2, int(round(abs(a1 - a0) / 220 * K['arco'] * 2))); a = np.radians(np.linspace(a0, a1, n + 1)); D = np.array(K['anelli']); R = S.arco + D[:, None]; q = np.stack([zc + R * np.cos(a), s.P['wr'] + R * np.sin(a)], 2); p = S.punto(FI, q.reshape(-1, 2), vuoto=True).reshape(q.shape[:2] + (3,)); p[q[:, :, 1] < s.yb + .012] = np.nan
        f.trama(p, np.minimum(D * .7, .022 * K['passo'])[:, None])
    def linee(s):
        S, T, P, F = s.S, s.T, s.P, s.S.F; yb = T['fondo'] + P['y0'] - .17; s.yb = yb; g0 = math.degrees(math.asin((yb - P['wr']) / S.arco)); s.g0 = g0
        # filo del cofano: dall'angolo del parabrezza alla punta del faro, poi sopra il faro e lungo il bordo davanti
        cf = T['cofano_filo']; d = Curva(cf['d'], .03); xc = .70; zc = F - (P['dA'] + T['vetro_curva'] * (xc / P['W'])**2) + .03; s.zc = zc; z = np.linspace(zc, cf['punta'], 40); a = s.bordo(z, d(z)); b = s.lin([('t', a[-1][0], a[-1][2]), *cf['punti']], AL); an = s.p(cf['angolo'])
        k = int(np.linalg.norm(b - an, axis=1).argmin()); s.fk, s.fa, s.fd = s.sf(a), s.sf(b[:k + 1]), s.sf(b[k:])   # tre tratti: parafango, sopra il faro, bordo davanti
        # montante e canalina del tetto: dallo stesso angolo fino in fondo al tetto
        m = Curva(T['montante'], .05); z = np.linspace(zc, T['tetto_fine'], 120); dd = m(z) + (d(zc) - m(zc)) * (1 - passa(zc - z, 0, .12)); t = s.bordo(z, dd); s.mo_ = t
        s.zv = F - P['dB'] + .03; vz = lambda x, z0: z0 - T['vetro_curva'] * (np.asarray(x) / P['W'])**2
        i = int(np.abs(t[:, 2] - (s.zv - T['vetro_curva'] * (t[:, 0] / P['W'])**2)).argmin()); s.mo1, s.mo2 = s.sf(t[:i + 1]), s.sf(t[i:])
        q = np.linspace(0, 1, 30); s.vs = s.sf(S.punto(AL, np.stack([t[i][0] * q, s.zv + (t[i][2] - s.zv) * q**2], 1)))       # bordo alto del parabrezza, dal centro
        s.ce = s.sf(S.punto(AL, np.stack([a[0][0] * q, F - P['dA'] + .03 + (zc - (F - P['dA'] + .03)) * q**2], 1))); s.ce[-1] = s.fk[0]; s.vs[-1] = s.mo2[0]                                      # bordo dietro del cofano, dal centro
        # faro: contorno basso, dalla punta all'angolo interno
        fa = s.lin([('t', *s.fk[-1][[0, 2]]), *T['faro'], ('t', *s.fd[0][[0, 2]])], s.VM); fa[0], fa[-1] = s.fk[-1], s.fd[0]; g = s.p(T['faro'][T['faro_giunto']]); i = int(np.linalg.norm(fa - g, axis=1).argmin()); s.fb1, s.fb2 = s.sf(fa[:i + 1]), s.sf(fa[i:])
        A = lambda zc, a, b: S.punto(FI, s.arco(zc, a, b)); s.a1, s.a2 = A(S.za, g0, T['muso_giunto']), A(S.za, T['muso_giunto'], 180 - g0); s.a3, s.a4 = A(S.zp, g0, T['coda_giunto']), A(S.zp, T['coda_giunto'], 180 - g0)
        c2 = s.lin([('f', *fa[i][[2, 1]]), ('f', *(s.a1[-1][[2, 1]] * .45 + fa[i][[2, 1]] * .55 + [.012, 0]), .05), ('f', *s.a1[-1][[2, 1]])], FI); s.c2 = s.sf(c2); s.c2[0], s.c2[-1] = s.fb1[-1], s.a1[-1]
        q = np.linspace(0, 1, 60); th = s.VM.a2(s.a1[:1])[0][0]; s.gm = s.sf(S.punto(s.VM, np.stack([th * q, yb + 0 * q], 1))); s.gm[0][0] = 0; s.gm[-1] = s.a1[0]
        zz = np.linspace(s.a2[-1][2], s.a3[0][2], 30); s.so = s.sf(S.punto(FI, np.stack([zz, yb + 0 * zz], 1))); s.so[0], s.so[-1] = s.a2[-1], s.a3[0]
        # dietro: lato del portellone, fanale, fuga del paraurti
        po = s.lin([('t', *t[-1][[0, 2]]), *T['portellone']], s.VC); po[0] = t[-1]; s.po = s.tagli(po, s.rc)
        fn = s.lin([T['portellone'][-1], *T['fanale'], T['portellone'][-1]], s.VC); fn[0] = fn[-1] = s.po[-1]; s.fnd = fn[:-1]; j = int(np.linalg.norm(fn - s.p(T['fanale'][T['fanale_giunto']]), axis=1).argmin()); s.fn1, s.fn2 = s.sf(fn[:j + 1]), s.sf(fn[j:])   # fn1 dentro, fn2 fuori (da sotto a sopra)
        e = s.a3[-1]; g = fn[j]; s.c3 = s.tagli(s.lin([('f', g[2], g[1]), ('f', g[2] + .075, g[1] - .13, .06), ('f', e[2], e[1])], FI), s.rc); s.c3[0], s.c3[-1] = g, e
        th = s.VC.a2(s.a4[-1:])[0][0]; q = np.linspace(0, 1, 60); s.gc = s.sf(S.punto(s.VC, np.stack([math.pi + (th - math.pi) * q, yb + 0 * q], 1))); s.gc[0][0] = 0; s.gc[-1] = s.a4[-1]
        q = np.linspace(0, 1, 30); zt = T['tetto_fine']; s.tf = s.sf(S.punto(AL, np.stack([t[-1][0] * q, zt - .02 + .02 * q**2], 1))); s.tf[-1] = t[-1]; s.tf[0][0] = 0
    # punti sparsi in modo regolare dentro una falda: colonne U, file V (di una vista); r = distanza minima da contorni e altri punti
    def semina(s, f, vista, U, V, r=.03): g = np.stack(np.meshgrid(U, V), -1); f.trama(s.S.punto(vista, g.reshape(-1, 2), vuoto=True).reshape(g.shape[:2] + (3,)), r)
    def giro(s, L, vista, passo=.01): return s.sf(s.lin(L, vista, True, passo))[:-1]
    def fuga(s, f, p, lato, larga=1., **k): s.K['fuga'] and len(p) > 1 and f.fuga(p, s.K['fuga'] * larga, lato, prof=s.K['solco'], col=FUGA if s.K['solco'] else FILO, **k)   # larga: dove la si guarda di striscio
    def q(s, y): return y + s.P['y0'] - .17   # quota legata al fondo della scocca
    # ---- vetri di lato: filo alto e basso in funzione di z
    def vetrata(s):
        S, V = s.S, s.T['vetri']; e = Curva(V['sopra'], .1); z = np.linspace(-1.75, 1.05, 281); y = np.full_like(z, 1.3)
        for _ in range(40): y = S.sopra(S.largo(y, z), z) - e(z)
        up = Curva(list(zip(z, y)), .02); (z1, y1), (z0, y0) = V['coda']; zz = np.linspace(z0 + .10, 1.0, 40)
        lo = Curva([(z1 - .3, float(up(z1)) - y1 + .3), (z1, float(up(z1)) - y1), (z0, float(S.cint(z0)) + y0 + .012), *zip(zz, S.cint(zz))], .022); g = np.linspace(.5, 1.05, 400); d = up(g) - lo(g); zf = float(g[np.argmax(d < .016)]); g = np.linspace(z1 - .1, z0, 400); d = up(g) - lo(g); zr = float(g[np.argmax(d > .03)]); s.up, s.lo, s.vz = up, lo, (zr, zf)
    def fascia(s, z0, z1, a, b, n=24, i0=0., i1=0.):   # poligono sulla pelle fra z0 e z1, rientrato di a sotto e b sopra; i0, i1: di quanto i due lati corti pendono all'indietro salendo
        k = lambda c, z: np.sqrt(1 + ((c(z + .01) - c(z - .01)) / .02)**2); L = lambda z: s.lo(z) + a * k(s.lo, z); U = lambda z: s.up(z) - b * k(s.up, z); g = np.linspace(z0 - .3, z1, 600); h = np.where((g >= z0 - i0) & (U(g) - L(g) > .008)); fine = g[h[0][-1]]
        def lato(z, inc):   # dove il lato corto inclinato incontra il filo alto
            if not inc: return z
            t = np.linspace(0, 1, 200); y = L(z) + t * .5; zz = z - inc * t; m = y >= U(zz); return float(zz[m][0]) if m.any() else z
        q = lambda c, z: s.S.punto(FI, np.stack([z, c(z)], 1)); zl = np.linspace(z0, min(z1, fine), n); zu = np.linspace(lato(z0, i0), min(lato(z1, i1), fine), n); m = U(zl) - L(zl) > .0079; zl = zl[m]
        return unisci(s.sf(q(L, zl)), s.sf(q(U, zu))[::-1])
    # ---- fianco: parafango, porte, vetri, montanti
    def fianco(s):
        S, T, P, K = s.S, s.T, s.P, s.K; con = unisci(s.fb1[::-1], s.fk[::-1], s.mo1, s.mo2, s.po, s.fn2[::-1], s.c3, s.a3[::-1], s.so[::-1], s.a2[::-1], s.c2[::-1]); f = Falda(S, FI, con, (.42, 1)); f.unico = not K['fuga']; s.vetrata(); V = T['vetri']; zr, zf = s.vz; pv = K['pareti']; hi = K['minuti']
        if pv: f.onda(S.labbro)
        pp = T['porta']; ys = s.q(pp['y']); bz, z1, z2 = P['bz'], P['zf'], P['zd']; ra = S.arco + pp['arco']; ar = lambda y: S.zp + math.sqrt(ra**2 - (y - P['wr'])**2); a1 = math.acos((z2 - S.zp) / ra) if abs(z2 - S.zp) < ra else math.pi / 2
        a0 = math.asin((ys + .06 - P['wr']) / ra); arc = [(S.zp + ra * math.cos(a), P['wr'] + ra * math.sin(a)) for a in np.linspace(a0, a1, 14)]
        # il taglio di ogni porta fa tutto il giro: sale lungo il finestrino e gira sopra i vetri, un dito sopra la cornice nera
        su = lambda z: s.up(z) + V['telaio']; g1 = s.tagli(s.lin([(z1, float(su(z1))), (z1, ys, pp['raggio']), (bz, ys)], FI), s.rf); g2 = s.tagli(s.lin([(bz, float(su(bz))), (bz, ys)], FI), s.rf); g3 = s.lin([(bz, ys), (ar(ys + .06), ys, .05), *arc, (z2, float(su(z2)))], FI); tl = K['tol']; g3 = s.tagli(sfoltisci(g3, tl * .5), s.rf[-3:])
        zz = np.linspace(z1, bz, 30); u1 = s.sf(S.punto(FI, np.stack([zz, su(zz)], 1))); zz = np.linspace(bz, z2, 24); u2 = s.sf(S.punto(FI, np.stack([zz, su(zz)], 1)))
        f.pezzo(unisci(g1, g2[::-1], u1[::-1]), 2); f.pezzo(unisci(g2, g3, u2[::-1]), 4); s.telai = [(2, g1, g2[::-1], u1[::-1]), (4, g2, g3, u2[::-1])]
        # file di punti lungo la fiancata: seguono piega, spalla e soglia, così i riflessi corrono dritti
        n = K['passo']; Zc = np.arange(-1.95, 1.9, .125 * n); da, a = T['piega']['da'] + .24, T['piega']['a'] - .10; giunti = [(g1[0][2], -1), (g2[0][2], 1), (g3[-1][2], -1)]
        if K['piega']:   # la piega: uno spigolo vivo, e file parallele sotto e sopra. Dove una fuga la attraversa i punti sono gli stessi
            z = np.unique(np.round(np.concatenate([[da, a], Zc[(Zc > da + .05) & (Zc < a - .05)], *[[zg - l * K['fuga'] * k for k in ((0, .24, .72, 1) if K['solco'] else (0, 1))] for zg, l in giunti]]), 6)); f.linea(S.punto(FI, np.stack([z, S.pz(z)], 1)), viva=True)
        if K['anelli']: s.anelli(f, S.za, T['muso_giunto'], 180 - s.g0); s.anelli(f, S.zp, s.g0, T['coda_giunto'])
        zp = Zc[(Zc > da) & (Zc < a)]
        if K['piega']: f.trama(np.stack([S.punto(FI, np.stack([zp, S.pz(zp) + dy], 1)) for dy in K['piega']]), .012 * n)
        if K['file']: f.trama(np.stack([S.punto(FI, np.stack([Zc, q(Zc) + 0 * Zc], 1), vuoto=True) for q in s.rf[:len(K['file'])]]), .030 * n)
        if T.get('sottoporta'):   # soglia scura fra i due archi
            z = np.linspace(S.zp + .2, S.za - .2, 24); y = s.q(Curva([(S.zp, T['sottoporta'][0]), (S.za, T['sottoporta'][1])], 0)(z)); f.regione(S.punto(FI, np.concatenate([np.stack([z, y * 0 + s.yb - .03], 1)[[0, -1]], s.sfuv(np.stack([z, y], 1))[::-1]])), col=PLAST)
        for a in T.get('fianco_ap', ()): f.regione(s.giro(a['q'], FI), pm=a.get('pm', 0), col=a.get('col', PLAST), giu=a.get('giu', 0) if pv else 0, muro=dict(col=a.get('col', PLAST)))
        if K.get('lontana'): f.regione(s.fascia(zr, zf, .005, .005, 60), pm=12, col=VETRO); f.fai(s.Z); return s.archi_()
        f.regione(s.fascia(zr, zf, 0, 0, 60), col=LUCIDO); a, b = V['cornice']; m = V['montante']; gv = .004 if pv else 0; w = dict(col=LUCIDO, buio=.8); ve = dict(col=VETRO, giu=gv, muro=w); inc = V['inclina']
        f.regione(s.fascia(bz + m, V['specchio'], a, b, i1=inc), pm=11, **ve); f.regione(s.fascia(z2 + .028, bz - m, a, b), pm=12, **ve); f.regione(s.fascia(zr, z2 - .024, a, b), pm=12, **ve)
        if hi: f.regione(s.fascia(V['specchio'] + V['barra'], zf, a, b, i0=inc), pm=11, **ve)   # triangolo fisso davanti allo specchio
        for (dz, y), zb, pz in zip(T['maniglie'] if K['fuga'] else (), (bz, z2), (2, 4)): s.maniglia(f, zb + dz, s.q(y), pz)
        for g, l in ((g1, -1), (g2, 1), (g3, -1)):   # sulla vernice il taglio ha i bordi del suo colore, fra i vetri è nero
            i = np.nonzero(g[:, 1] < s.lo(g[:, 2]) + .004)[0]; j, k = (max(i[0] - 1, 0), len(g)) if g is not g3 else (0, i[-1] + 2); h = g[j:k].copy(); e = 0 if g is not g3 else -1
            if len(h) < len(g) or g[e][1] > s.lo(g[e][2]) + .004: y = float(s.lo(h[e][2])); h[e] = S.punto(FI, [(h[e][2], y)])[0]
            s.fuga(f, h, l)
            if hi: q = [g[e], h[e]]; s.fuga(f, S.punto(FI, np.stack([[p[2] for p in q], [p[1] for p in q]], 1))[::1 if e == 0 else -1], l, smusso=(0, LUCIDO))
        for g in (u1, u2): s.fuga(f, g, 1)
        s.fuga(f, s.fk, 1); s.fuga(f, s.c2, 1); s.fuga(f, s.c3, -1)
        f.fai(s.Z); s.archi_()
        if pv: s.spessori()
    def sfuv(s, q): return s.sf(np.concatenate([q, 0 * q[:, :1]], 1))[:, :2]
    def maniglia(s, f, z, y, pz):   # arco di 19 cm staccato due dita, sopra una conca della stessa vernice
        S = s.S; hi = s.K['minuti']; n = 16 if hi else 8; a = np.linspace(0, 2 * math.pi, n, endpoint=False) + (.2 if hi else 0); e = lambda t, k: np.sign(t) * np.abs(t)**k; giro = lambda k, q: S.punto(FI, np.stack([z + (.104 - q) * e(np.cos(a), .62), y - .002 + (.034 - q) * e(np.sin(a), .75) * k], 1))
        if hi: f.regione(giro(1, 0), pm=1, col=BIANCO); f.reg[-1]['conca'] = len(f.reg); f.regione(giro(1, .013), pm=1, col=BIANCO, giu=.013, buio=.86, muro=dict(pm=1, col=BIANCO, buio=.9))   # conca lunga quanto la maniglia: il bordo scende sfumato, della stessa tinta
        else: f.regione(giro(1, .006), pm=1, col=BIANCO, buio=.80)
        u = np.linspace(-1, 1, 9 if hi else 4); pen = .010; c = S.punto(FI, np.stack([z + .097 * u, y + .004 + pen * .5 * u], 1)); n = S.normale(c); h = .026 * (1 - np.abs(u)**4) + (0 if hi else .004); r = .0135; G = []
        for i in range(len(u)): t = np.array([0, 1, 0]); t = t - n[i] * (t @ n[i]); t /= np.linalg.norm(t); k = r * (1 - .35 * u[i]**4); G.append([c[i] - t * k + n[i] * (h[i] - .010), c[i] - t * k * .7 + n[i] * h[i], c[i] + t * k * .7 + n[i] * (h[i] + .001), c[i] + t * k + n[i] * (h[i] - .010)])
        s.M.rete(np.array(G), liscia=70, pm=1, pez=pz)
    # ---- spessore delle porte: bordo di 3 cm e pannello interno col numero della porta, battuta e montante del vano nella scocca
    def spessori(s):
        S, P = s.S, s.P; D = .03; tol = .007
        for pz, a, b, u in s.telai:
            L = np.concatenate([a, b[1:], u]); L = sfoltisci(L, tol, [len(a) - 1, len(a) + len(b) - 2, len(a) + len(b) - 1]); L = np.concatenate([L, L[:1]]); n = S.normale(L); n[:, 2] = 0; n /= np.linalg.norm(n, axis=1)[:, None]; I = L - n * D; L = L - n * .004   # appena sotto la pelle: le corde non spuntano dalla fuga
            c = L[:-1].mean(0); d = L - c; ar = sum(np.cross(d[i], d[i + 1])[0] for i in range(len(d) - 1)); seq = 1 if ar > 0 else -1; alto = L[:, 1] > s.lo(L[:, 2]) - .14; t = np.nonzero(np.diff(alto.astype(int)))[0]
            K = L - n * (D + .055); q = [0, *(t + 1), len(L) - 1]   # in alto bordo e vano sono scuri: attraverso i vetri non si vede mai la vernice
            for i, j in zip(q, q[1:]):
                if j <= i: continue
                v = dict(col=NERO, pm=0) if alto[i:j + 1].mean() > .5 else dict(pm=1); A, B, C = I[i:j + 1], L[i:j + 1], K[i:j + 1]
                s.Z.rete(np.stack([A, B] if seq > 0 else [B, A]), liscia=30, buio=.45, pez=pz, **v); s.Z.rete(np.stack([C, B] if seq < 0 else [B, C]), liscia=30, buio=.5, col=(26, 27, 29))   # la faccia del vano guarda dentro l'apertura: il battitacco e le guarnizioni sono di plastica nera
            # pannello interno sotto la cintura, dal basso: tasca, bracciolo che sporge di tre centimetri, inserto chiaro, bordo; e la maniglia
            z0, z1 = (P['bz'], P['zf']) if pz == 2 else (P['zd'], P['bz']); Zc = np.linspace(z0 + .012, z1 - .012, 5 if pz == 2 else 4); fasce = [(0, .004, POR), (.34, .018, POR), (.44, .022, BRA), (.47, .058, BRA), (.55, .058, BRA), (.58, .024, INS), (.90, .026, POR), (1, .030, None)]; R = []
            for z in Zc:
                y0 = s.q(s.T['porta']['y']) + .012
                if pz == 4: k = (S.arco + s.T['porta']['arco'])**2 - (z - S.zp)**2; y0 = max(y0, P['wr'] + math.sqrt(k) + .012) if k > 0 else y0
                y1 = float(s.lo(z)) - .004; yy = y1 - (y1 - s.q(s.T['porta']['y']) - .012) * (1 - np.array([q[0] for q in fasce])); yy = np.maximum(yy, y0 + .002 * np.arange(len(yy))); p = S.punto(FI, np.stack([yy * 0 + z, yy], 1)); p[:, 0] -= D + np.array([q[1] for q in fasce]); R.append(p)
            R = np.array(R)
            for i, q in enumerate(fasce[:-1]): s.Z.rete(R[::-1, i:i + 2], liscia=30, pm=8, col=q[2], pez=pz)
            e = R[:, -1] + [D + .012, .004, 0]; s.Z.rete(np.stack([R[:, -1], e], 1), pm=8, col=POR, pez=pz)
            z = z1 - .30; p = S.punto(FI, [(z + a, float(s.lo(z)) - .085 + b) for a in (-.055, .055) for b in (-.012, 0, .012)]).reshape(2, 3, 3); p[..., 0] -= D + np.array([.024, .046, .024]); s.Z.rete(p[::-1], pm=8, col=(150, 152, 155), pez=pz)
        # dietro la fuga fra le porte e i tagli fra un vetro e l'altro una striscia nera: di sbieco non si vede il cielo dalla fessura, né i puntini chiari del bordo della porta
        for z in (P['bz'], P['zd']):
            y0 = s.q(s.T['porta']['y']) + .01 if z == P['bz'] else float(s.lo(z)) - .02; yy = np.linspace(y0, float(s.up(z)) + .01, 9 if z == P['bz'] else 4); p = S.punto(FI, np.stack([yy * 0 + z, yy], 1)) - S.normale(S.punto(FI, np.stack([yy * 0 + z, yy], 1))) * .011; s.Z.rete(np.stack([p - [0, 0, .017], p + [0, 0, .017]], 1), liscia=20, col=NERO, buio=.6)
        # montante centrale dietro le porte
        yy = np.linspace(s.q(s.T['porta']['y']), float(s.up(P['bz'])), 6); p = S.punto(FI, np.stack([yy * 0 + P['bz'], yy], 1)) - [D + .012, 0, 0]; G = np.stack([p + [-.05, 0, -.06], p + [0, 0, -.045], p + [0, 0, .045], p + [-.05, 0, .06]], 1); s.Z.rete(G, liscia=20, col=NERO, buio=.7)
    # ---- quello che si vede con cofano e baule aperti: vano motore (piano, coperchio grigio, batteria, traversa e bordo in tinta) e bagagliaio col suo piano di moquette
    def vani(s):
        S, P, F = s.S, s.P, s.S.F; su = lambda x, z: float(S.sopra(x, z)); z0, z1 = float(s.ce[0][2]) - .02, float(s.fd[-1][2]); y = lambda x, z, d: min(su(x, z), su(0, z)) - d
        L = sfoltisci(unisci(s.fk, s.fa, s.fd), .012); c = np.array([0, 0, (z0 + z1) / 2]); t = L - c; t[:, 1] = 0; t /= np.linalg.norm(t, axis=1)[:, None]; A, B, C = L - [0, .016, 0], L - t * .055 - [0, .034, 0], L - t * .060 - [0, .12, 0]; A[-1][0] = B[-1][0] = C[-1][0] = 0
        s.Z.rete(np.stack([A, B, C], 1), liscia=30, pm=1, buio=.72); xs = .60 * P['W']; yb = su(0, z1 - .1) - .22
        s.Z.quad((0, yb, z0), (0, yb, z1 - .02), (xs, yb, z1 - .02), (xs, yb, z0), col=SOTTO, buio=.8)
        zc = z0 + (z1 - z0) * .44; cuscino(s.Z, [(zc - .19, yb), (zc - .19, y(0, zc - .19, .13)), (zc - .15, y(0, zc - .15, .10)), (zc + .13, y(0, zc + .13, .10)), (zc + .19, y(0, zc + .19, .14)), (zc + .19, yb)], -.05, .27, (84, 86, 90), tondo=.03)
        for x in (.06, .15): cuscino(s.Z, [(zc - .12, y(0, zc - .12, .102)), (zc - .12, y(0, zc - .12, .092)), (zc + .12, y(0, zc + .12, .092)), (zc + .12, y(0, zc + .12, .102))], x, x + .05, (112, 114, 118), hi=False)
        zb = z0 + .24; cuscino(s.I, [(zb - .09, yb), (zb - .09, y(.45, zb - .09, .10)), (zb + .09, y(.45, zb + .09, .10)), (zb + .09, yb)], .36, .58, (46, 47, 50), hi=False)
        # bagagliaio: piano all'altezza della soglia, fianchi fino alla cintura, soglia nera
        p = posto(P); zs = p['z'] - .84 - .34; yp = s.q(s.T['portellone_giu'][-1][2]) - .035; zq = -F + .13; X = lambda z: .60 * P['W']; Zc = np.linspace(zq, zs, 4); G = []
        for z in Zc: x = X(z); yf = yp + .30; w = float(S.punto(FI, [(z, yf)])[0][0]) - .075; G.append([(0, yp, z), (x * .5, yp, z), (x, yp, z), (min(w, x + .05), yp + .05, z), (w, yf, z)])
        G = np.array(G); s.Z.rete(G[:, :3], pm=8, col=MOQ); s.Z.rete(G[:, 2:], pm=8, col=POR, liscia=50)
        gi = sfoltisci(s.gi, .012); a, b = gi - [0, .010, 0] + [0, 0, .008], gi * [.93, 1, 1] + [0, -.012, .075]; b[:, 1] = np.maximum(b[:, 1], yp + .004) if len(b) else b[:, 1]; s.Z.rete(np.stack([a, b], 1), col=PLAST, buio=.8)
    # ---- archi: labbro in tinta, vano scuro; fondo
    def archi_(s):
        S, P = s.S, s.P; xi = .46; y1 = s.yb + .02
        for arc, zc in ((np.concatenate([s.a1, s.a2[1:]]), S.za), (np.concatenate([s.a3, s.a4[1:]]), S.zp)):
            if s.K.get('lontana'): N = arc * [0, 1, 1] + [.60, 0, 0]; s.Z.add([[N[0], a, b] for a, b in zip(N[1:], N[2:])], pm=0, col=NERO, buio=.5); continue
            if s.K['pareti']: arc = arc - S.normale(arc) * s.T['labbro'][1]   # il bordo girato in dentro
            c = np.array([0, P['wr'], zc]); r = arc - c; r[:, 0] = 0; r /= np.linalg.norm(r, axis=1)[:, None]; L = arc - [.016, 0, 0]; M = L + r * .014; M[:, 0] = L[:, 0] - .003
            y = arc[:, 1] > s.q((s.T.get('sottoporta') or (0,))[0]) - .004; i, j = np.nonzero(y)[0][[0, -1]]   # il risvolto è verniciato solo sopra la soglia scura
            for a, b, w in ((0, i, 0), (i, j, 1), (j, len(arc) - 1, 0)):
                if b > a: s.Z.rete(np.stack([L[a:b + 1], arc[a:b + 1]]), buio=.62, **(dict(pm=1) if w else dict(pm=0, col=PLAST)))
            k = np.arange(0, len(arc), 3); k = k if k[-1] == len(arc) - 1 else np.append(k, len(arc) - 1); M = M[k]; N = M.copy(); N[:, 0] = xi; s.Z.rete(np.stack([N, M]), pm=0, col=VANO, buio=.8)
            q = np.array([xi, y1, zc]); s.Z.add([[q, b, a] for a, b in zip(N, N[1:])], pm=0, col=VANO, buio=.6)
        if s.K.get('lontana'): return s.Z.quad((0, y1, S.F - .15), (0, y1, -S.F + .15), (.74, y1, -S.F + .50), (.74, y1, S.F - .50), pm=0, col=NERO, buio=.5)
        rz = lambda L, f, pz=0: s.Z.rete(np.stack([[f(p) for p in L], L]), pm=0, col=SOTTO, buio=.8, pez=pz); za, zp, ra = S.za, S.zp, S.arco
        for L, z, pz in ((sfoltisci(s.gm, .03), za + ra - .01, 6), (sfoltisci(s.gc[::-1], .03), zp - ra + .01, 7)):   # davanti e dietro i primi venti centimetri sono del paraurti: se ne va, il fondo non resta fuori come una mensola
            q = np.stack([L[:, 0] * .93, L[:, 1] * 0 + y1, L[:, 2] + np.clip(z - L[:, 2], -.20, .20) * np.minimum(1, np.abs(z - L[:, 2]) / .20)], 1); rz(L, lambda p: q[int(np.abs(L - p).sum(1).argmin())], pz); rz(q, lambda p: (min(p[0], xi), y1, z))
        rz(sfoltisci(s.so, .03), lambda p: (xi, y1, p[2])); s.Z.quad((0, y1, za + ra), (0, y1, zp - ra), (xi, y1, zp - ra), (xi, y1, za + ra), pm=0, col=SOTTO, buio=.8)
    def asse(s, a, b): return s.sf(s.S.punto(AL, np.stack([np.zeros(12), np.linspace(a, b, 12)], 1)) * [0, 1, 1])
    def sopra_(s):
        S, K, P, T = s.S, s.K, s.P, s.T; n = K['passo']; X = np.arange(0, .85, .13 * n)
        co = unisci(s.ce, s.fk, s.fa, s.fd, s.asse(s.fd[-1][2], s.ce[0][2])); f = Falda(S, AL, co, (1, .8), pez=1, centro=True)
        if K['fuga']:   # file di traverso e colonne che stringono verso il muso come la nervatura; il suo spigolo è vivo
            v = T.get('nervatura') or dict(davanti=.36, dietro=.56); hi = K['minuti']; d = np.linspace(.17, .97, 9 if hi else 5); x = v['davanti'] + (v['dietro'] - v['davanti']) * (d - .1) / .9
            if 'nervatura' in T: f.linea(S.punto(AL, np.stack([x, S.F - d], 1)), viva=True)
            X_ = np.stack([*(x * u for u in ((0, .25, .5, .75, .9) if hi else (0, .4, .8))), x + .035, *((x + .085, x + .16) if hi else (x + .12,))], 1); f.trama(S.punto(AL, np.stack([X_, np.broadcast_to(S.F - d[:, None], X_.shape)], 2).reshape(-1, 2), vuoto=True).reshape(X_.shape + (3,)), .016 * n)
        for a in T.get('cofano_ap', ()): f.regione(s.giro(a['q'], AL), pm=a.get('pm', 0), col=a.get('col', NERO), giu=a.get('giu', 0), muro=dict(col=NERO))
        f.fai(s.Z)
        # parabrezza: fascia nera attorno, vetro, griglia sotto i tergicristalli
        pa = unisci(s.ce[::-1], s.asse(s.ce[0][2], s.vs[0][2]), s.vs, s.mo1[::-1]); f = Falda(S, AL, pa, (1, .8), pm=0, col=LUCIDO, centro=True); s.semina(f, AL, X, np.arange(.1, 1.2, .15 * n), .05 * n)
        x1 = np.linspace(0, 1, 16); zb = P['dA'] + .045; k = lambda x: T['vetro_curva'] * (x / P['W'])**2; xa = np.interp(S.F - zb - .10, s.mo1[::-1, 2], s.mo1[::-1, 0]) - .026; b = S.punto(AL, np.stack([xa * x1, S.F - zb - k(xa * x1)], 1)); t = s.vs[-1]; xt = t[0] - .022; c = S.punto(AL, np.stack([xt * x1, s.zv + .024 - k(xt * x1)], 1)); m = s.mo1; m = m[(m[:, 2] < b[-1][2] - .02) & (m[:, 2] > c[-1][2] + .02)] - [.024, 0, 0]; m = S.punto(AL, m[:, [0, 2]]) if len(m) else m
        if K['minuti']: f.regione(np.concatenate([s.ce[:-1], S.punto(AL, np.stack([xa * x1, S.F - zb + .018 - k(xa * x1)], 1))[::-1]]), col=NERO)
        if K.get('lontana'): f = Falda(S, AL, pa, (1, .8), pm=10, col=VETRO, centro=True); f.fai(s.Z)
        else:
            s.vb = b; f.regione(unisci(s.sf(b), m, s.sf(c)[::-1]), pm=10, col=VETRO)
            if K['minuti']: g = S.punto(AL, np.stack([(xt - .012) * x1, s.zv + .024 + .115 - k(xt * x1)], 1)); f.linea(s.sf(g))
            f.fai(s.Z)
            if K['minuti']:   # fascia scura in cima al vetro: più buio verso il tetto (js/models.js)
                for a in range(len(s.Z.p)):
                    w = s.Z.pm[a] == 10
                    if w.any(): d = distanza(s.Z.p[a][w].reshape(-1, 3), c[:-1], c[1:]).reshape(-1, 3); s.Z.b[a][w] = 1 - .85 * np.clip(1 - d / .11, 0, 1)
        te = unisci(s.vs[::-1], s.asse(s.vs[0][2], s.tf[0][2]), s.tf, s.mo2[::-1]); f = Falda(S, AL, te, (1, .6), pm=15, centro=True);   # 15: la vernice del tetto, che le versioni bicolori hanno nera
        s.semina(f, AL, X, np.arange(-1.7, .4, .2 * n), .06 * n)
        if K['minuti']: f.fuga(s.mo2, .013, 1, prof=.007, smusso=(15, BIANCO), col=FUGA)   # canalina
        f.fai(s.Z)
    def aperture(s, f, L, vista):   # solo: a quale voce del livello (minuti, fuga) è legata; vicina e lontana: si tiene anche lì
        for a in L:
            if a.get('solo') and not s.K[a['solo']] or s.K.get('lontana') and not a.get('lontana'): continue
            q = s.giro(a['q'], vista); pv = s.K['pareti'] or a.get('giu', 0) > .015; g = a.get('giu', 0) * (1 if s.K['pareti'] else .7) if pv else 0; col = a.get('col', NERO); oy, om = (q[:, 1].min(), q[:, 1].max()), a.get('ombra', 0)
            f.regione(q, pm=a.get('pm', 0), col=col, giu=g, buio=(lambda p, oy=oy, om=om: 1 - om * np.clip((p[..., 1] - oy[0]) / (oy[1] - oy[0]), 0, 1)) if om else 1., muro=dict(col=a.get('muro', col), pm=a.get('mpm', 0), buio=.6))
            if s.K['stecche']:
                for y, h in a.get('stecche', ())[::s.K['stecche']]:   # listelli dentro la griglia; sulla vicina uno sì e uno no, e più alti
                    uv = vista.a2(q); l, u = uv.min(0), uv.max(0); xx = np.linspace(max(l[0], 0), u[0], 120); m = dentro(np.stack([xx + 1e-4, xx * 0 + s.q(y)], 1), uv); xa, xb = xx[m].min(), xx[m].max(); xa = 0 if xa < 1e-3 else xa + .004; xb = min(xb, a.get('fino', 9)); h *= 1 + .35 * (s.K['stecche'] - 1); e = np.linspace(xa, xb - .004, 6 if s.K['minuti'] else 3); f.regione(s.S.punto(vista, np.concatenate([np.stack([e, e * 0 + s.q(y) - h / 2], 1), np.stack([e, e * 0 + s.q(y) + h / 2], 1)[::-1]])), pm=0, col=a.get('scol', PLAST), giu=g * .4, muro=dict(col=NERO, buio=.7))
            if 'fendi' in a and s.K['fuga']: x, y, r = a['fendi']; s.conca(f, DA, x, s.q(y), r, g, pez=6)
    # ---- parabola: ghiera chiara, conca che specchia, lampada. g0: la quota del fondo attorno; davanti l'asse guarda un po' più avanti della lamiera
    def conca(s, f, vista, x, y, r, g0, su=.012, fondo=.030, pm=2, col=(METALLO, PARABOLA, LAMPADA), alta=1., pez=0):
        S = s.S; hi = s.K['minuti']; n = 14 if hi else 12 if r > .045 else 10; t = np.linspace(0, 2 * math.pi, n, endpoint=False); C = lambda k: S.punto(vista, np.stack([x + r * k * np.cos(t), y + r * alta * k * np.sin(t)], 1)); R = C(1.); f.regione(R, via=True); d = -S.normale(C(0.))[0] * .8 + np.array([0, 0, -.35 if vista is DA else .35]); d /= np.linalg.norm(d); su = min(su, g0); f_ = min(fondo, r * .75)
        e = f.piega(R); g0 = g0 + float(np.mean(e)); A = R - S.normale(R) * (g0 - np.mean(e) + e)[:, None]; B, B1 = C(1.) + d * (g0 - su), C(.90) + d * (g0 - su); W = [C(.80) + d * (g0 - su + f_ * .45), C(.56) + d * (g0 - su + f_ * .85), C(.30) + d * (g0 - su + f_)] if hi else [C(.34) + d * (g0 - su + f_ * .8)]; L = [W[-1], C(.24) + d * (g0 - su + f_ * .45), C(.10) + d * (g0 - su + f_ * .30)] if hi else [W[-1] * 1., C(.10) + d * (g0 - su + f_ * .5)]
        def anello(G, **k):
            G = np.array(G); c = np.cross(G[0, 1] - G[0, 0], G[1, 0] - G[0, 0]); out = G[0].mean(0) - G[0, 0]; G = G[:, ::-1] if (np.cross(G[0, 1] - G[0, 0], out) @ -d) < 0 else G; Z = Zuppa().rete(G, chiusa=True, liscia=80, pez=pez, **k); return s.Z.unisci(Z)
        g = pm if pm == 3 else 0; su > 0 and anello([A, B], col=(150, 153, 157), buio=.8); anello([B, B1], pm=g, col=col[0]); anello([B1, *W], pm=pm, col=col[1]); anello(L, pm=pm, col=col[2])
        q = L[-1]; T = np.array([[q[0], q[i], q[i + 1]] for i in range(1, n - 1)]); m = np.cross(T[0, 1] - T[0, 0], T[0, 2] - T[0, 0]) @ -d; s.Z.add(T if m > 0 else T[:, ::-1], pm=pm, col=col[2], pez=pez)
    def targa(s, f, y, h, vista, tasca=0.):   # y centro, h mezza altezza
        q = lambda x0, x1, e=0: s.S.punto(vista, np.array([(x0, y - h - e), (x1, y - h - e), (x1, y + h + e), (x0, y + h + e)], float)); g = tasca - .006 if s.K['pareti'] else 0
        if s.K['minuti']: f.regione(q(0, .268, .008), col=PLAST, giu=tasca - .002)
        if s.K.get('lontana'): f.regione(q(0, .26), col=(210, 212, 210)); return
        f.regione(q(0, .216), col=TARGA, giu=g, muro=dict(col=PLAST)); f.regione(q(.216, .260), col=(34, 66, 140), giu=g, muro=dict(col=PLAST))
        # segni finti a gruppi di due, tre e due: macchie di grigio a scacchi, che da qualche metro sembrano caratteri fuori fuoco e da vicino non sono lettere
        X = [k * .0405 + c for c, n in ((-.142, 2), (0, 3), (.142, 2)) for k in np.arange(n) - (n - 1) / 2]; hi = s.K['minuti']
        def macchia(x0, x1, y0, y1, col): p = s.S.punto(vista, np.array([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], float)); p = p + s.S.normale(p) * (.0035 - g); s.I.quad(*(p if vista is DA else p[::-1]), col=col, pez=6 if vista is DA else 8)
        for i, x in enumerate(X):
            w = .0125 + .0022 * ((i * 5 + 2) % 3 - 1); a = y + .031; b = y - .031 + .003 * ((i * 7) % 3 - 1)
            if not hi: macchia(x - w, x + w, b, a, (126, 128, 131)); continue
            for j in range(3):
                for k in range(2): v = SEGNI[(i * 6 + j * 2 + k * 3 + i * i) % len(SEGNI)]; macchia(x - w + w * k, x + w * k, b + (a - b) * j / 3, b + (a - b) * (j + 1) / 3, v)
    def righe(s, f, vista, k, linee, x1):   # le quote di un gradino: due fili e il mezzo, dove la lamiera guarda in su
        p = s.T.get(k)
        for u in linee if p else (): t = x1 if hasattr(x1, '__len__') else np.linspace(0, x1, 40); q = s.S.punto(vista, np.stack([t, t * 0 + s.q(p['y'] + p['alto'] * u)], 1), vuoto=True); f.linea(q[~np.isnan(q).any(1)])
    def muso(s):
        S, K, T = s.S, s.K, s.T; y0, y1 = s.gm[0][1], s.fd[-1][1]; yy = np.linspace(y0, y1, 60); ce = s.tagli(S.punto(s.VM, np.stack([0 * yy, yy], 1)) * [0, 1, 1], s.rm); ce[-1] = s.fd[-1]; ce[0] = s.gm[0]; n = K['passo']
        con = unisci(ce, s.fd[::-1], s.fa[::-1], s.fb1, s.c2, s.a1[::-1], s.gm[::-1]); f = Falda(S, s.VM, con, (.7, 1), pez=6, centro=True); f.unico = not K['fuga']; th = np.arange(0, 1.4, .085 * n)
        if K['pareti']: f.onda(S.labbro)
        s.righe(f, s.VM, 'muso_piega', K['muso_linee'], th[th < 1.2])
        if K['anelli']: s.anelli(f, S.za, s.g0, T['muso_giunto'])
        s.semina(f, s.VM, th, s.q(np.array(K['muso'])), .020 * n) if K['muso'] else None
        s.aperture(f, T['muso_ap'], s.VM); s.targa(f, s.q(T['targa_ant'][0]), T['targa_ant'][1], DA); s.faro(f); s.fuga(f, s.fd, 1, larga=.8, smusso=(0, LUCIDO)); f.fai(s.Z)
    def dentro_(s, con, d, vista):   # contorno rientrato di d
        n = s.S.normale(con); t = np.roll(con, -1, 0) - np.roll(con, 1, 0); b = np.cross(n, t); b /= np.linalg.norm(b, axis=1)[:, None]; u0 = vista.a2(con); q = con + b * d
        return s.S.punto(vista, vista.a2(q if dentro(vista.a2(q), u0).mean() > .5 else con - b * d))
    # ---- faro: la fessura attorno, un filo chiaro, il vano con le pareti e il fondo, le parabole, la freccia; il vetro sta a parte (V), a filo della lamiera
    def faro(s, f):
        K, T = s.K, s.T; con = unisci(s.fa, s.fb2[::-1], s.fb1[::-1]); f.pezzo(con, 0); L = T['faro_dentro']
        if K.get('lontana'): f.regione(con, pm=2, col=(150, 153, 158) if sum(L['fondo']) > 300 else (70, 72, 76)); return
        hi = K['pareti']; f.regione(con, col=FUGA if hi else FILO); c1 = s.dentro_(con, .0045 if hi else .008, s.VM); g = L['giu'] * (1 if hi else .55)
        if hi: f.regione(c1, col=L.get('filo', METALLO), giu=.002); f.regione(s.dentro_(con, .0095, s.VM), pm=2 if sum(L['fondo']) > 300 else 0, col=L['fondo'], giu=g, muro=dict(col=L['muro'], buio=.85))
        else: f.regione(c1, pm=2 if sum(L['fondo']) > 300 else 0, col=L['fondo'], giu=g, muro=dict(col=L['muro'], buio=.85))
        for a in L['strisce']:
            if a.get('solo') and not K[a['solo']]: continue
            f.regione(s.giro(a['q'], s.VM), pm=a.get('pm', 2), col=a.get('col', LAMPADA), giu=min(a.get('giu', .006), g), muro=dict(col=a.get('muro', METALLO), buio=.8))
        for x, y, r in L['proiettori']: s.conca(f, DA, x, s.q(y), r, g)
        if hi: v = Falda(s.S, s.VM, s.sf(np.concatenate([c1, c1[:1]]))[:-1], (.7, 1), pm=10, col=VETRO); v.torce = 7; v.gonfia(c1, .006, .05); s.semina(v, s.VM, np.arange(.2, 1.1, .05), np.arange(.6, 1.0, .035), .03); v.fai(s.V)
    def coda(s):
        S, K, T = s.S, s.K, s.T; n = K['passo']; y0, y1 = s.gc[0][1], s.tf[0][1]; yy = np.linspace(y1, y0, 80); ce = s.tagli(S.punto(s.VC, np.stack([0 * yy + math.pi, yy], 1)) * [0, 1, 1], s.rc); ce[0] = s.tf[0]; ce[-1] = s.gc[0]
        con = unisci(ce, s.gc, s.a4[::-1], s.c3[::-1], s.fn2, s.po[::-1], s.tf[::-1]); f = Falda(S, s.VC, con, (.6, 1), pez=7, centro=True); f.unico = not K['fuga']; th = math.pi - np.arange(0, 1.7, .10 * n)
        if K['pareti']: f.onda(S.labbro)
        s.righe(f, s.VC, 'coda_piega', K['coda_piega'], th[th > math.pi - 1.2])
        if K['anelli']: s.anelli(f, S.zp, T['coda_giunto'], 180 - s.g0)
        s.semina(f, s.VC, th, s.q(np.array(K['coda'])), .020 * n) if K['coda'] else None
        gi = s.sf(s.lin([T['portellone'][-1], *T['portellone_giu']], s.VC)); gi[0] = s.po[-1]; s.gi = gi; f.pezzo(unisci(s.tf, s.po, gi, ce[ce[:, 1] > gi[-1][1] + .01][::-1]), 8)
        # lunotto: fascia nera e vetro
        if K['minuti']: x, y = T['lunotto'][-1][1:3]; f.linea(s.sf(s.lin([('r', x, y - .035), ('r', .20, y - .034), ('r', .42, y - .022)], s.VC)))   # sotto il vetro una fila di punti: senza, la luce fa una piega a V sulla mezzeria
        lu = s.giro(T['lunotto'], s.VC); f.regione(lu, col=LUCIDO) if K['fuga'] else f.regione(lu, pm=13, col=VETRO); vi = [('r', a[1] - .028 * (a[1] > .1), a[2] + (.026 if a[2] < 1.2 else -.030), *a[3:]) for a in T['lunotto']]; K['fuga'] and f.regione(s.giro(vi, s.VC), pm=13, col=VETRO)
        s.aperture(f, T['coda_ap'], s.VC); t = T['targa_post']; g = t.get('giu', .014) if K['pareti'] else 0; K['fuga'] and f.regione(s.giro(t['tasca'], s.VC), pm=t.get('pm', 1), col=t.get('col', BIANCO), giu=g, buio=.75, muro=dict(pm=t.get('pm', 1), col=t.get('col', BIANCO), buio=.6)); s.targa(f, s.q(t['y']), .055, RE, g)
        if t.get('listello') and K['fuga']: x, y, h, col = t['listello']; f.regione(s.giro([('r', 0, y + h), ('r', x, y + h, .004), ('r', x, y - h, .004), ('r', 0, y - h)], s.VC), col=col, giu=g - .020 if K['pareti'] else 0, muro=dict(col=PLAST))   # il listello sopra la targa, con la maniglia sotto
        s.fuga(f, gi, 1); s.fanale(f); f.fai(s.Z)
    # ---- fanale: guscio bombato che sporge dalla lamiera, dentro un bordo nero
    def fanale(s, f):
        K, T = s.K, s.T; con = unisci(s.fn1, s.fn2); f.pezzo(con, 0); L = T['fanale_dentro']
        if K.get('lontana'): f.regione(con, pm=3, col=(130, 9, 15)); return
        f.regione(con, col=LUCIDO); c1 = s.dentro_(con, L['bordo'], s.VC); f.regione(c1, pm=3, col=L['col'])
        if K['pareti']: f.gonfia(c1, L['sporge'], .035)
        u = s.VC.a2(c1); a, b = u.min(0), u.max(0); k = 1 if K['minuti'] else 2.4; s.semina(f, s.VC, np.arange(a[0], b[0], .045 * k), np.arange(b[1], a[1], -.035 * k), .017 * k); filo = dict(col=(30, 4, 6))
        def zona(q, d=.0022, **z):   # ogni zona ha un filo scuro attorno
            f.regione(q, pm=3, **filo); f.regione(s.dentro_(q, d if K['minuti'] else .004, s.VC), **z)
        def lungo(a):
            i, j = [int(np.linalg.norm(s.fnd - s.p(q), axis=1).argmin()) for q in a['lungo']]; A, B = [s.dentro_(s.fnd, a[k], s.VC)[i:j + 1] for k in ('da', 'a')]; return np.concatenate([s.sf(A), s.sf(B)[::-1]])
        for a in L['strisce']:
            if not (a.get('solo') and not K[a['solo']]): zona(lungo(a) if 'lungo' in a else s.giro(a['q'], s.VC), pm=a.get('pm', 3), col=a['col'])
        for x, y, r in L.get('anelli', ()):   # lampada tonda: un anello vivo in una conca, che verso il bordo e verso il centro sfuma nella plastica scura
            n = 20 if K['minuti'] else 12; t = np.arange(n) / n * 2 * math.pi; C = lambda k: s.S.punto(RE, np.stack([x + r * k * np.cos(t), s.q(y) + r * 1.1 * k * np.sin(t)], 1)); R = C(1.); f.regione(R, via=True); sc = np.array(L['col']); vi = np.array(L.get('vivo', (222, 34, 38))); G = []; e = f.piega(R)
            for k, h in ((1, 0), (.86, .003), (.62, .009), (.46, .012), (.02, .005)): q = C(k); G.append(q - s.S.normale(q) * ((e if k == 1 else e.mean()) + h + 0 * e)[:, None])
            s.Z.rete(np.array(G)[:, ::-1], chiusa=True, liscia=70, pm=3, tinte=[sc, vi, vi, sc, sc * .8])
    # ---- pezzi riportati: specchi, tergicristalli, antenna, scarico, sportellino, alettone di serie
    def specchio(s):
        S, T = s.S, s.T; hi = s.K['minuti']; m = T['specchio']; c = np.array(m['p']); c[1] = s.q(c[1]); lx, ly, lz = m['l']; n = 12 if hi else 8
        if s.K.get('lontana'):
            p, a, b, d = [c + np.array(q) * [lx, ly, lz] for q in ((-.5, 0, -.3), (.45, .45, -.7), (.45, -.35, -.7), (.1, .05, .6))]; s.Z.add([[a, p, d], [a, d, b], [b, d, p]], **(dict(pm=1) if 'col' not in m else dict(pm=0, col=m['col']))); s.Z.add([[p, a, b]], pm=0, col=NERO); return
        # guscio a goccia: dietro un taglio netto col vetro, davanti una punta tonda che piega verso la portiera; sotto, il piede nero nel triangolo del finestrino
        n = 16 if hi else 9; a = np.arange(n) / n * 2 * math.pi; e = lambda t, k: np.sign(t) * np.abs(t)**k; x = e(np.cos(a), .60) * lx / 2; y = e(np.sin(a), .60) * ly / 2; y = y * (1.04 - .34 * (x / lx + .5)) + .012 * (x / lx + .5); G = []   # verso fuori si stringe
        for u in (0, .08, .28, .52, .74, .90, .98) if hi else (0, .45, .85): k = (1 - u**2.3)**.5; G.append(np.stack([c[0] + x * k - .06 * u * lx, c[1] + y * k - .010 * u, c[2] - lz * .42 + lz * u - .26 * (x * k + lx / 2) * (1 - .3 * u)], 1))
        G = np.array(G); mc = dict(pm=1) if 'col' not in m else dict(pm=0, col=m['col']); q = G[-1]; o = q.mean(0) + [0, 0, .004]; t = Zuppa().rete(G, chiusa=True).p[0]; t = np.concatenate([t, [[o, q[i], q[(i + 1) % n]] for i in range(n)]]); giu = np.sin(a + math.pi / n) < -.5; g = np.concatenate([np.tile(np.repeat(giu, 2), len(G) - 1), giu]); N = ammorbidisci(t, 80); s.Z.add(t[~g], N[~g], pez=2, **mc); s.Z.add(t[g], N[g], pez=2, col=PLAST)   # sotto una fascia nera, col taglio che corre da dietro alla punta
        q = G[0]; o = q.mean(0); W = o + (q - o) * .90
        if hi: Vv = W + [0, 0, .008]; s.Z.rete(np.stack([W, q]), chiusa=True, pez=2, **mc); s.Z.rete(np.stack([Vv, W]), chiusa=True, col=NERO, pez=2)
        else: Vv = q
        s.Z.add([[o + [0, 0, .008 if hi else 0], Vv[(i + 1) % n], Vv[i]] for i in range(n)], pm=22, col=(150, 162, 176), pez=2)
        zb = c[2] + .012; b = S.punto(FI, [(zb, float(s.lo(zb)) + .024)])[0]; e_ = np.array([c[0] - lx * .24, c[1] - ly * .36, c[2] + .006]); g = []   # piede: largo sulla portiera, sottile sotto il guscio
        for p, hh, ll in ((b - [.012, 0, 0], .026, .062), (b * .55 + e_ * .45 + [0, -.010, 0], .017, .040), (e_, .015, .040)): t = np.arange(8 if hi else 4) / (8 if hi else 4) * 2 * math.pi + math.pi / 4; g.append(np.stack([p[0] + 0 * t, p[1] + hh * np.sin(t), p[2] + ll * np.cos(t)], 1))
        s.Z.rete(np.array(g if hi else g[::2])[:, ::-1], chiusa=True, liscia=50, col=LUCIDO, pez=2)
    def asta(s, Z, P0, r, **k):   # tubetto a sezione triangolare lungo i punti
        P0 = np.asarray(P0, float); G = []
        for i, p in enumerate(P0): t = P0[min(i + 1, len(P0) - 1)] - P0[max(i - 1, 0)]; t /= np.linalg.norm(t); a = np.cross(t, [0, 1, 0]) if abs(t[1]) < .9 else np.cross(t, [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(a, t); rr = r[i] if hasattr(r, '__len__') else r; G.append([p + (a * math.cos(q) + b * math.sin(q)) * rr for q in (math.pi / 2, math.pi / 2 + 2.1, math.pi / 2 - 2.1)])
        Z.rete(np.array(G)[::-1], chiusa=True, liscia=10, **k)
    def minuti(s):
        S, T, P = s.S, s.T, s.P; F = S.F
        def suv(x, d, h): p = S.punto(AL, [(x, F - d - T['vetro_curva'] * (x / P['W'])**2)]); return (p + S.normale(p) * h)[0]
        d0 = P['dA'] + .02
        for xp, x0, x1, dd in ((.50, .60, -.02, .075), (-.10, -.04, -.60, .070)):   # perno, spazzola da x0 a x1
            sp = [suv(x, d0 + dd + .035 * abs(x - xp), .012) for x in np.linspace(x0, x1, 5)]; s.asta(s.I, sp, .008, col=NERO); m = sp[2]; s.asta(s.I, [suv(xp, d0 + .0, .012), suv((xp + (x0 + x1) / 2) / 2, d0 + dd * .55, .024), m + np.array([0, .008, 0])], .010, col=NERO)
        def die(x, y, h): p = S.punto(s.VC, [(math.pi - x / (S.F * .42), y)]); q = S.punto(RE, [(x, y)]); return (q + S.normale(q) * h)[0]
        t = dict(T['tergilunotto']); t['y'] = s.q(t['y']); sp = [die(x, t['y'] + t['su'] * x, .012) for x in np.linspace(0, t['l'], 4)]; s.asta(s.I, sp, .008, col=NERO); s.asta(s.I, [die(0, t['y'] - .035, .004), die(0, t['y'] - .02, .022), sp[1] + np.array([0, .004, -.004])], .011, col=NERO)
        z = T['antenna']; p = S.punto(AL, [(0, z)])[0]; s.asta(s.I, [p + [0, -.004, .03], p + [0, .022, 0], p + [0, .11, -.11]], [.016, .009, .003], col=NERO)
        for e in T['scarico']:   # terminali: tubo e bocca scura
            n = 12; a = np.arange(n) / n * 2 * math.pi; r, x, y, z = e['r'], e['x'], s.q(e['y']), -F + e['z']; ov = e.get('ovale', 1); giu = e.get('giu', 0); C = lambda k, dz: np.stack([x + r * ov * k * np.cos(a), y + r * k * np.sin(a) + giu * dz, 0 * a + z + dz - giu * r * k * np.sin(a)], 1)
            fa = next((q.get('giu', 0) for q in T['coda_ap'] if q['q'][-1][2] < .2), 0); w = S.punto(RE, np.stack([x + (r * ov + .014) * np.cos(a), y + (r + .012) * np.sin(a)], 1)); w = w + S.normale(w) * (.003 - fa); wo = w.mean(0)   # l'incavo: un'ombra nella fascia attorno al tubo
            for sx in ((1, -1) if e.get('doppio') else (1,)): m = [sx, 1, 1]; s.I.add([[wo * m, w[i] * m, w[(i + 1) % n] * m][::1 if sx < 0 else -1] for i in range(n)], col=(9, 9, 10), buio=.3)
            for sx in ((1, -1) if e.get('doppio') else (1,)): G = [C(k, d) * [sx, 1, 1] for k, d in ((1, .14), (1, .0), (.82, .0))]; G = np.array(G); s.I.rete(G[:, ::-1] if sx > 0 else G, chiusa=True, liscia=30, col=METALLO if e.get('doppio') else (148, 150, 154), buio=np.array(1.)); q = C(.83, .012) * [sx, 1, 1]; s.I.add([[q[0], q[i], q[i + 1]][::-1 if sx > 0 else 1] for i in range(1, n - 1)], col=NERO, buio=.4)
        for x in T.get('alette', ()):   # lame verticali sotto il paraurti dietro
            for k in (x, -x):
                y0, y1 = s.yb - .012, s.q(T['alette_su']); q = S.punto(RE, [(k, y1), (k, (y0 + y1) / 2), (k, s.yb + .004)]); o = [q[0] + [0, 0, .02], q[1] + [0, 0, -.012], q[2] + [0, 0, -.004], q[2] + [0, -.016, .16]]; h = np.array([.004, 0, 0]); A, B = [p + h for p in o], [p - h for p in o]
                s.I.add([[A[0], A[1], A[2]], [A[0], A[2], A[3]], [B[0], B[2], B[1]], [B[0], B[3], B[2]]], col=ALETTA); s.I.rete(np.stack([B, A], 1), col=ALETTA, liscia=10)
        z, y, r = T['sportellino']; y = s.q(y); a = np.linspace(0, 2 * math.pi, 13); u = lambda k: S.punto(FI, np.stack([z + (r + k) * np.sign(np.cos(a)) * np.abs(np.cos(a))**.6, y + (r + k) * np.sign(np.sin(a)) * np.abs(np.sin(a))**.6], 1)); A, B = u(0), u(.005); nn = S.normale(A); A, B = [(q + nn * .0012) * [-1, 1, 1] for q in (A, B)]; s.I.rete(np.stack([B, A]), liscia=60, col=FUGA)
    def alettone(s):   # prolunga il tetto oltre il lunotto; sotto l'orlo resta la terza luce di stop
        S, T, K = s.S, s.T, s.K; a = T['ala']; hi = K['minuti']; X = np.linspace(0, a['x'], 8 if hi else 4 if K['fuga'] else 2); G = []; zt = T['tetto_fine']
        for x in X:
            u = x / a['x']; k = 1 - .30 * u**4; z0 = zt + a['davanti']; z1 = zt - a['lungo'] * k + .02 * u**2; y0 = float(S.punto(AL, [(x, z0)])[0][1]); y1 = float(S.punto(AL, [(x, zt + .02)])[0][1]) - a['scende'] - .02 * u**4; h = a['h'] * (1 - .35 * u**4)
            yb = y1 - h; q = S.punto(s.VC, [(math.pi - math.asin(min(.99, x / 2.2)) if False else math.pi, yb - .02)])[0]; pr = S.punto(RE, [(x, min(yb - .012, s.q(a.get('sotto', 1.33))))])[0]
            G.append([(x, y0 + .001, z0), (x, y0 * .45 + y1 * .55 + a['h'] * .35, z0 * .5 + z1 * .5), (x, y1, z1 + .012), (x, y1 - h * .35, z1), (x, yb, z1 + .012), tuple(pr + [0, 0, .004])])
        c = dict(pm=1) if 'col' not in a else dict(pm=0, col=a['col'])
        if K.get('lontana'): return s.A.rete(np.array(G)[::-1, [0, 3, 5]], liscia=38, pez=8, **c)
        G = np.array(G); s.A.rete(G[::-1], liscia=38, pez=8, **c); e = G[-1]; o = e.mean(0); s.A.add([[o, e[i + 1], e[i]] for i in range(5)] + [[o, e[0], e[5]]], pez=8, buio=.9, **c)
        if a.get('stop'):   # terza luce di stop nel labbro
            g = np.array([[np.interp(x, X, G[:, i, j]) for j in range(3)] for x in np.linspace(0, a['stop'], 3) for i in (3, 4)]).reshape(3, 2, 3); A, B = g[:, 0] * .84 + g[:, 1] * .16, g[:, 0] * .12 + g[:, 1] * .88; g = np.stack([B, A], 1) - [0, 0, .003]; s.A.rete(g if hi else g[::2], pm=3, col=(150, 12, 18), pez=8)
        for i in range(len(s.A.p)):
            p = s.A.p[i]; n = s.A.n[i]; q = np.abs(p[:, :, 0]) < 1e-6; n[q, 0] = 0
    # ---- tabella dell'altezza interna: la prima lamiera o vetro sopra ogni punto, e il bordo del tetto
    def altezza(s, F):
        S, P = s.S, s.P; f = P['L'] / 2; dx = dz = .05; nx = int(P['W'] / dx) + 2; nz = int(round(P['L'] / dz)) + 1; X = np.arange(nx) * dx; Zz = -f + np.arange(nz) * dz; g = np.stack(np.meshgrid(X, Zz), -1).reshape(-1, 2)
        y = S.punto(AL, g, vuoto=True)[:, 1]; lam = np.where(np.abs(g[:, 0]) < .55, .012, .008); H = np.where(np.isnan(y), 0, np.round((y - lam) * 1000)).astype('<u2'); B = np.zeros((nz, 2), '<u2'); m = Curva(s.T['montante'], .05)
        for i, z in enumerate(Zz):
            if s.T['tetto_fine'] - .02 <= z <= s.mo2[0][2]: p = s.bordo([z], m([z]))[0]; B[i] = round(p[0] * 1000), round((p[1] - .012) * 1000)
        return dict(x0=0, dx=dx, nx=nx, z0=round(-f, 4), dz=dz, nz=nz, h=F.put(H), b=F.put(B))
    # ---- punti di attacco delle elaborazioni, presi dalla lamiera
    def att(s):
        S, P, T, F = s.S, s.P, s.T, s.S.F; r3 = lambda v: [round(float(q), 3) for q in v]; xr = P['W'] - T['ruota_dentro']; ru = lambda z: dict(x=round(xr, 3), y=P['wr'], z=round(z, 3), r=P['wr'], larg=T['larga_ruota'], arco=round(S.arco, 3))
        zt = T['tetto_fine'] + .04; p = S.punto(AL, [(.42, zt)]); n = S.normale(p)[0]; c = S.punto(RE, [(0, s.q(T['targa_post']['y']))])[0]; d = S.punto(DA, [(0, s.q(T['targa_ant'][0]))])[0]; fa = T['faro_dentro']['proiettori']; q = s.fn1.mean(0); y0 = s.q(T['porta']['y']); z = np.linspace(P['zd'], P['zf'], 40); yt = float(s.up(z).max()); co = S.punto(AL, [(0, F - P['dA'] - .0)])[0]
        return dict(ruote=dict(ant=ru(S.za), post=ru(S.zp), su=.05, giu=.09, cerchio=T['ruota'], diam=round(2 * P['wr'] * T['quota_cerchio'], 3)), terra=P['y0'], ala=[dict(id='tetto', p=r3(p[0]), n=r3(n), largo=round(2 * T['ala']['x'], 2), corda=.24, serie='roof')],
            min=dict(z0=round(S.zp + S.arco + .03, 3), z1=round(S.za - S.arco - .03, 3), x=r3(S.punto(FI, [(0, s.q(.24))])[0])[0], y=round(s.yb, 3), h=.09), sca=[dict(p=r3([e['x'] * k, s.q(e['y']), -F + e['z']]), dir=[0, 0, -1], r=e['r'], forma='tondo' if e.get('ovale', 1) == 1 else 'ovale', solo=len(T['scarico']) == 1 and not e.get('doppio')) for e in T['scarico'] for k in ((1, -1) if e.get('doppio') else (1,))],
            neon=dict(L=round(P['L'] - .12, 2), W=round(P['W'] * 2 - .13, 2), y=round(s.yb - .01, 3)), targa=dict(ant=dict(p=r3(d), n=[0, 0, 1], w=.52), post=dict(p=r3(c), n=[0, 0, -1], w=.52)), luci=dict(fari=[r3(S.punto(DA, [(a[0], s.q(a[1]))])[0]) for a in fa[:1]], fanali=[r3(q)], stop3=r3(S.punto(RE, [(0, s.q(T['lunotto'][0][2] - .012))])[0])),
            pezzi=dict(cofano=dict(z0=round(float(s.ce[0][2]), 3), z1=round(float(s.fd[-1][2]), 3), y=round(float(s.fd[-1][1]), 3), cern='dietro'), baule=dict(z0=round(float(-F + .02), 3), z1=round(T['tetto_fine'], 3), y=round(s.q(T['portellone_giu'][-1][2]), 3), alto=round(float(s.tf[0][1]), 3)), porte=[dict(z=[P['bz'], P['zf']], y=[round(y0, 3), round(yt, 3)], tipo='cerniera'), dict(z=[P['zd'], P['bz']], y=[round(y0, 3), round(yt, 3)], tipo='cerniera')]), motore=[0, round(float(co[1]) - .25, 2), round(S.za - .05, 2)], presa=None)

def ruota_cotta(k, l, **q):
    Z = ruota(k, l, **q)
    if l != 'lontana': buio([(Z, 0)], strada=False, lungo=.10, forza=.7)
    return Z
def fai(P, T, livello, cotto=True):   # un livello completo: carrozzeria, abitacolo, buio
    A = Auto(P, T, livello); hi = livello == 'guidata'
    if livello != 'lontana': abitacolo(P, A.Z, A.I, hi, pelle=lambda x, z: float(A.S.sopra(x, z)))
    if cotto:
        R = Zuppa()
        for z in (A.S.za, A.S.zp): W = ruota(T['ruota'], 'vicina', P['wr'], T['larga_ruota'], T['quota_cerchio']); W.sposta(lambda p: p + np.array([P['W'] - T['ruota_dentro'], P['wr'], z])); R.unisci(W)
        buio([(A.Z, 1), (A.I, 0), (A.A, 1)], ombra=[(R, 1)], lungo=.5, forza=.72)
    A.Z.unisci(A.M); return A
def esporta(out=OUT):
    F = File(); J = {'ver': 1, 'forme': {}, 'ruote': {}}
    for k, P in SHAPES.items():
        T = TRATTI[k]; liv = {}
        for l in LIVELLI: A = fai(P, T, l); liv[l] = dict(corpo=coppia(F, A.Z, A.I), parti=dict(ala=coppia(F, A.A, None), **({'lenti': coppia(F, A.V, None, tutto_vetro=True)} if len(A.V) else {}))); B = A if l == 'guidata' else B; print(k, l, 2 * (len(A.Z) + len(A.A) + len(A.V)) + len(A.I), 'parti', dict(corpo=len(A.Z) * 2, interi=len(A.I), ala=len(A.A) * 2, lenti=len(A.V) * 2))
        J['forme'][k] = dict(P=P, impronta=impronta(P), scala=SCALA, ruota=T['ruota'], livelli=liv, altezza=B.altezza(F), att=B.att())
        J['ruote'][T['ruota']] = dict(r=P['wr'], larg=T['larga_ruota'], scala=SCALA, livelli={l: blocco(F, ruota_cotta(T['ruota'], l, r=P['wr'], larg=T['larga_ruota'], quota=T['quota_cerchio'])) for l in LIVELLI}, **({'pinza': blocco(F, pinza(P['wr'], T['larga_ruota'], T['quota_cerchio'], T['pinza']))} if T.get('pinza') else {}))
    for k in CERCHI:   # gli altri disegni, per le prossime forme e per l'officina
        if k not in J['ruote']: J['ruote'][k] = dict(r=.31, larg=.205, scala=SCALA, livelli={l: blocco(F, ruota_cotta(k, l)) for l in LIVELLI}, pinza=blocco(F, pinza()))
    scrivi(out, F, J)
if __name__ == '__main__': esporta(sys.argv[1] if len(sys.argv) > 1 else OUT)
