# Carrozzerie dei veicoli: modelli costruiti da uno script (bpy senza finestra) ed esportati in data/auto.bin.
# Uso: python tools/auto.py      (serve il modulo bpy: pip install bpy). Lo stesso ingresso dà sempre lo stesso file.
# SHAPES: gli stessi numeri di js/vehicles.js. TRATTI: le curve che fanno riconoscere una forma. Una forma nuova = una riga e una tabella.
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from auto_base import *
from auto_ruote import CERCHI, ruota, pinza
from auto_dentro import abitacolo
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'auto.bin')

# colori dei dettagli, come li legge il materiale dei veicoli (js/models.js): sotto #0b0b0c nero lucido, da #0f1012 in su plastica opaca, grigio neutro chiaro metallo
LUCIDO, NERO, PLAST, FUGA, METALLO = (8, 9, 11), (17, 17, 19), (29, 30, 33), (15, 15, 17), (185, 190, 196)
VETRO, LAMPADA, PARABOLA = (16, 19, 23), (255, 251, 232), (42, 45, 49)
SHAPES = {
    'utilitaria': dict(L=4.02, W=.865, hh=.86, hb=.98, hr=1.47, dA=1.0, dB=1.8, eC=.46, eD=.1, yD=1.02, fa=.78, ra=.66, wr=.31, y0=.17, tw=.72, nose=.18, tail=.16, bz=-.32, zf=.8, zd=-1.28),
}
SHAPES['utilitaria_s'] = {**SHAPES['utilitaria'], 'hr': 1.44, 'y0': .14, 'wr': .32}

# ---- tratti: quote y da terra; z misurate come in SHAPES (d = distanza dal muso, e = dalla coda) o assolute dove è scritto; larghezze in quote di W
TRATTI = {
    'utilitaria': dict(
        cintura=[(-1.95, 1.122), (-1.3, 1.084), (-.32, 1.012), (.5, .955), (1.0, .922), (2.0, .85)],                   # z, y: filo basso dei vetri
        fianco=[(.13, .885), (.17, .925), (.215, .962), (.27, .980), (.34, .979), (.46, .985), (.60, .998), (.70, 1.0), (.80, .997), (.88, .985), (.94, .966), (1.0, .938), (1.06, .904), (1.2, .836), (1.35, .756), (1.47, .686), (1.65, .57)],   # y (con la cintura a 1), larghezza
        pianta=[(-2.01, .95), (-1.6, .982), (-1.2, 1.0), (-.3, 1.0), (.6, .996), (1.2, .984), (1.6, .955), (2.01, .90)],   # z: quanto si stringe in pianta
        pianta_alta=[(-2.0, .82), (-1.6, .895), (-1.2, .95), (-.6, .988), (0, 1.0), (.5, .985), (1.0, .955), (1.5, .9)],
        muso=[(.12, .20), (.16, .13), (.20, .07), (.26, .028), (.34, .008), (.44, 0), (.52, .004), (.60, .022), (.66, .046), (.72, .085), (.78, .15), (.86, .28)],   # y, arretramento al centro
        muso_curva=.165, muso_angolo=[(.2, .26), (.5, .30), (.8, .34)],
        cofano=[(0, .60), (.06, .682), (.13, .735), (.24, .785), (.40, .835), (.60, .885), (.80, .932), (1.0, .975), (1.3, 1.03)],    # d, y
        cofano_bombe=.075, nervatura=dict(davanti=.40, dietro=.575, alta=.012),
        tetto=[(.80, .86), (1.0, .972), (1.2, 1.092), (1.45, 1.236), (1.65, 1.338), (1.80, 1.396), (2.0, 1.440), (2.3, 1.467), (2.7, 1.457), (3.1, 1.424), (3.45, 1.382), (3.7, 1.347), (4.1, 1.285)],   # d, y (parabrezza e tetto)
        tetto_bombe=.05, vetro_curva=.17,
        coda=[(.12, .20), (.17, .12), (.22, .065), (.30, .025), (.42, .003), (.52, 0), (.59, .010), (.635, .030), (.67, .048), (.75, .060), (.88, .074), (1.0, .100), (1.06, .130), (1.2, .245), (1.36, .385), (1.5, .51)],   # y, avanzamento al centro
        coda_curva=.12, coda_angolo=[(.2, .20), (.6, .20), (.95, .16), (1.1, .12), (1.4, .10)],
        smusso=[(-2, .06), (-1.2, .07), (0, .07), (.3, .058), (.8, .055), (1.0, .085), (1.4, .13), (2, .14)],          # z: raggio fra fianco e tetto o cofano
        archi=(.010, .018, .030),                                                                                       # labbro, parafango davanti, dietro
        piega=dict(z=[(-1.7, .756), (-1.2, .764), (-.6, .782), (.2, .812), (1.0, .838)], forte=.013, da=-1.72, a=1.02),
        soglia=.010,
        # linee e aperture. Ogni punto: ('f', z, y) visto di fianco, ('d', x, y) davanti, ('r', x, y) da dietro, ('t', x, z) dall'alto; l'ultimo numero è il raggio dello spigolo
        fondo=.185,                                                                       # quota del bordo basso
        cofano_filo=dict(d=[(.86, .075), (1.1, .085), (1.36, .10)], punti=[('t', .713, 1.49, .1), ('t', .655, 1.605, .1), ('t', .575, 1.70, .1), ('t', .475, 1.782, .04), ('t', .25, 1.842, .2), ('t', 0, 1.860)], punta=1.36, angolo=('t', .475, 1.782)),
        montante=[(-2, .085), (0, .085), (.25, .062), (.9, .068)],                        # z: distanza dal fianco della linea fra montante e parabrezza o tetto
        faro=[('f', 1.48, .795, .05), ('f', 1.60, .742, .06), ('d', .70, .682, .06), ('d', .56, .652, .06), ('d', .452, .672, .02)],   # dalla punta dietro, sotto, fino all'angolo interno
        faro_giunto=1, muso_giunto=50,                                                    # da quale punto del faro parte la fuga del paraurti e a che angolo dell'arco arriva
        fanale=[('r', .60, .985, .05), ('r', .475, .935, .03), ('r', .455, .868, .03), ('r', .62, .826, .05), ('f', -1.835, .812, .05), ('f', -1.69, .872, .06), ('f', -1.655, .955, .04), ('f', -1.735, 1.06, .06)],   # dall'alto, dentro, sotto, fuori
        portellone=[('r', .565, 1.330), ('r', .612, 1.21, .1), ('r', .655, 1.085)], portellone_giu=[('r', .617, .96, .1), ('r', .612, .80, .05), ('r', .585, .665, .05), ('r', .40, .645, .1), ('r', 0, .642)],
        fanale_giunto=4, coda_giunto=128,
        lunotto=[('r', 0, 1.312), ('r', .45, 1.307, .1), ('r', .515, 1.292, .03), ('r', .588, 1.092, .06), ('r', .45, 1.066, .2), ('r', 0, 1.058)],
        tetto_fine=-1.585,
        vetri=dict(sopra=[(-1.6, .066), (-.3, .060), (.2, .068), (.6, .090), (1.0, .104)], coda=[(-1.49, .03), (-1.27, 0)], cornice=(.013, .021), montante=.042, specchio=.70),   # sopra: distanza dal filo del tetto; coda: dove la cintura risale fino in alto (z, sotto il filo alto / sulla cintura)
        porta=dict(y=.305, raggio=.05, arco=.045), maniglie=[(.17, .868), (.17, .902)],                  # maniglie: distanza dal bordo dietro della porta, quota
        sottoporta=(.236, .222),
        specchio=dict(p=(.932, 1.012, .735), l=(.215, .142, .125)),
        muso_ap=[                                                                                   # aperture e finiture del muso, nell'ordine
            dict(q=[('d', 0, .213), ('d', .5, .213), ('f', 1.50, .222), ('f', 1.50, .165), ('d', 0, .165)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .708), ('d', .30, .704, .05), ('d', .405, .694, .01), ('d', .425, .668, .01), ('d', .30, .666, .05), ('d', 0, .668)], col=NERO, giu=.018, stecche=[(.674, .007)], scol=METALLO),
            dict(q=[('d', 0, .432), ('d', .44, .428, .1), ('d', .545, .405, .03), ('d', .49, .285, .03), ('d', .30, .264, .1), ('d', 0, .260)], col=NERO, giu=.030, lontana=1, stecche=[(.318, .014), (.372, .014)]),
            dict(q=[('d', .635, .452, .02), ('d', .765, .492, .03), ('d', .785, .39, .03), ('d', .70, .315, .03), ('d', .605, .325, .03)], col=NERO, giu=.022, fendi=(.692, .392, .040)),
        ], targa_ant=(.553, .055),
        faro_dentro=dict(giu=.018, bordo=.008, fondo=LUCIDO, proiettori=[(.665, .728, .036)], strisce=[
            dict(q=[('d', .475, .684, .004), ('d', .60, .668, .02), ('d', .60, .681, .02), ('d', .482, .697, .004)]),
            dict(q=[('d', .600, .668, .004), ('d', .70, .700, .01), ('d', .70, .716, .01), ('d', .600, .684, .004)]),
            dict(q=[('f', 1.63, .765, .004), ('f', 1.535, .800, .004), ('f', 1.545, .815, .004), ('f', 1.63, .785, .004)], pm=20, col=(196, 104, 24), solo='minuti')]),
        coda_ap=[
            dict(q=[('r', 0, .335), ('r', .40, .335, .1), ('r', .60, .31, .06), ('r', .70, .20, .03), ('r', .72, .165), ('r', 0, .165)], col=PLAST, giu=.006, lontana=1),
            dict(q=[('r', .50, .418, .01), ('r', .70, .43, .01), ('r', .705, .395, .01), ('r', .52, .383, .01)], pm=3, col=(120, 12, 16), giu=.004),
        ], targa_post=dict(y=.812, tasca=[('r', 0, .905), ('r', .285, .902, .02), ('r', .30, .745, .02), ('r', 0, .742)]),
        fanale_dentro=dict(col=(118, 7, 13), strisce=[
            dict(q=[('r', .485, .915, .01), ('r', .485, .885, .01), ('r', .63, .866, .01), ('r', .64, .888, .01)], col=(214, 206, 204), pm=0, giu=.004),
            dict(q=[('r', .655, .90, .01), ('r', .655, .868, .01), ('f', -1.80, .862, .01), ('f', -1.80, .895, .01)], col=(206, 112, 30), pm=20, giu=.004)]),
        tergilunotto=dict(y=1.082, su=.02, l=.36), antenna=-1.43, scarico=[dict(x=-.46, y=.205, z=.03, r=.026)], sportellino=(-1.44, .90, .068),
        ruota='razze10', larga_ruota=.205, quota_cerchio=.66, ruota_dentro=.112, pinza=(74, 76, 80),
        ala=dict(x=.545, davanti=.10, lungo=.13, scende=.022, h=.022, sotto=1.325),
        ),
}
def variante(base, **k):   # una versione: gli stessi tratti con qualche tabella cambiata (i dizionari si fondono)
    T = dict(TRATTI[base])
    for a, b in k.items(): T[a] = {**T[a], **b} if isinstance(b, dict) and isinstance(T.get(a), dict) else b
    return T
# la sportiva: stessa scocca più bassa, paraurti con prese grandi e labbro, minigonne, diffusore, doppio scarico, alettone lungo, cerchi scuri
TRATTI['utilitaria_s'] = variante('utilitaria',
    luce=.045, archi=(.014, .026, .040), gonna=dict(y=.262, fuori=.030), sottoporta=(.262, .262),
    muso=[(.12, .06), (.16, .030), (.20, .010), (.235, 0), (.27, .004), (.31, .014), (.38, .012), (.46, .002), (.52, .002), (.60, .020), (.66, .046), (.72, .085), (.78, .15), (.86, .28)],
    muso_ap=[
        dict(q=[('d', 0, .222), ('d', .56, .222), ('f', 1.50, .236), ('f', 1.50, .165), ('d', 0, .165)], col=LUCIDO),
        dict(q=[('d', 0, .710), ('d', .30, .706, .05), ('d', .412, .696, .01), ('d', .428, .668, .01), ('d', .30, .662, .05), ('d', 0, .664)], col=NERO, giu=.018, stecche=[(.686, .008)], scol=LUCIDO),
        dict(q=[('d', 0, .468), ('d', .40, .464, .1), ('d', .52, .440, .03), ('d', .468, .262, .03), ('d', .30, .244, .1), ('d', 0, .242)], col=NERO, giu=.034, lontana=1, stecche=[(.300, .012), (.352, .012), (.404, .012)], scol=LUCIDO),
        dict(q=[('d', .600, .462, .02), ('d', .795, .505, .03), ('f', 1.660, .40, .03), ('f', 1.700, .275, .03), ('d', .60, .262, .03), ('d', .575, .33, .03)], col=NERO, giu=.030, lontana=1),
        dict(q=[('d', .612, .440, .005), ('d', .775, .476, .005), ('d', .775, .461, .005), ('d', .610, .424, .005)], pm=2, col=LAMPADA, giu=.008),
        dict(q=[('d', .592, .315, .005), ('d', .775, .345, .005), ('d', .775, .328, .005), ('d', .594, .298, .005)], col=LUCIDO, giu=.010, solo='minuti'),
    ], targa_ant=(.560, .055),
    coda=[(.12, .16), (.17, .085), (.22, .040), (.30, .012), (.42, 0), (.52, 0), (.59, .010), (.635, .030), (.67, .048), (.75, .060), (.88, .074), (1.0, .100), (1.06, .130), (1.2, .245), (1.36, .385), (1.5, .51)],
    coda_ap=[
        dict(q=[('r', 0, .405), ('r', .50, .405, .05), ('r', .60, .335, .04), ('r', .74, .30, .03), ('f', -1.70, .24, .02), ('f', -1.70, .165), ('r', 0, .165)], col=LUCIDO, giu=.012, lontana=1),
        dict(q=[('r', .56, .470, .01), ('r', .74, .485, .01), ('r', .745, .455, .01), ('r', .575, .438, .01)], pm=3, col=(120, 12, 16), giu=.004),
    ], alette=(.13, .30), alette_su=.33,
    scarico=[dict(x=.47, y=.262, z=.018, r=.037, ovale=1.25, doppio=True)], ala=dict(x=.56, lungo=.215, scende=.008, h=.030, davanti=.12),
    specchio=dict(col=LUCIDO), faro_dentro=dict(fondo=LUCIDO), ruota='doppie5', larga_ruota=.225, quota_cerchio=.73, ruota_dentro=.118, pinza=(172, 24, 26))

PIEGA = .055   # quanto sotto la piega della fiancata la lamiera è più rientrata
# ---- corpo a due volumi: fianco, muso, coda, e sopra il più alto fra cofano e abitacolo; ogni coppia si incontra con uno smusso.
# Le quote dei tratti valgono per una scocca a 17 cm da terra: dy la alza o la abbassa tutta (le versioni ribassate); gli archi seguono le ruote
class DueVolumi(Pelle):
    def __init__(s, P, T):
        s.P, s.T = P, T; s.dy = dy = P['y0'] - .17; s.F = P['L'] / 2; s.W = P['W']; s.za = s.F - P['fa']; s.zp = -s.F + P['ra']; s.arco = P['wr'] + T.get('luce', .05); c = lambda k, sig=.02: Curva(T[k], sig)
        s.cint, s.pz, s.cof, s.tet = [Curva([(a, b + dy) for a, b in L], sig) for L, sig in ((T['cintura'], .06), (T['piega']['z'], .1), (T['cofano'], .03), (T['tetto'], .035))]
        s.fia, s.pia, s.pia2, s.mus, s.cod, s.rm, s.rc, s.rs = c('fianco', .018), c('pianta', .08), c('pianta_alta', .08), c('muso', .018), c('coda', .016), c('muso_angolo', .05), c('coda_angolo', .05), c('smusso', .05); s.dh = P['hr'] - 1.47 - dy
    def largo(s, y, z):   # semilarghezza del fianco
        T, W = s.T, s.W; v = y - s.dy; yb = s.cint(z) - s.dy; q = np.where(v > .6, .6 + (v - .6) * .4 / np.maximum(yb - .6, .1), v); g = passa(q, .9, 1.2)
        w = W * s.fia(q) * (s.pia(z) * (1 - g) + s.pia2(z) * g); a1, a2, a3 = T['archi']; su = 1 - passa(q, .86, 1.02)
        for zc, A in ((s.za, a2), (s.zp, a3)): r = np.maximum(np.hypot(z - zc, y - s.P['wr']) - s.arco, 0); w = w + su * (a1 * np.exp(-(r / .035)**2) + A * np.exp(-(r / .17)**2))
        p = T['piega']; t = y - s.pz(z); f = p['forte'] * passa(z, p['da'], p['da'] + .45) * (1 - passa(z, p['a'] - .35, p['a']))
        w = w + f * np.where(t > 0, .55 * np.exp(-t / .08), .55 * np.exp(t / .10) - .85 * np.maximum(-t / PIEGA, 0) * np.exp(1 - np.maximum(-t / PIEGA, 0)))   # piega: sopra scende in fuori, sotto rientra subito, tocca il fondo a PIEGA e torna piano
        m = passa(z, s.zp + .35, s.zp + .6) * (1 - passa(z, s.za - .6, s.za - .35)); w = w - T['soglia'] * m * np.exp(-((v - .41) / .065)**2) + .6 * T['soglia'] * m * np.exp(-((v - .28) / .035)**2)
        k = T.get('gonna')   # minigonna: una lama che sporge sotto le porte
        return w if not k else w + k['fuori'] * passa(z, s.zp + .33, s.zp + .43) * (1 - passa(z, s.za - .43, s.za - .33)) * (1 - passa(v, k['y'], k['y'] + .035))
    def nerva(s, x, d):   # il mezzo del cofano sta più alto, col bordo vivo lungo una linea che stringe verso il muso
        n = s.T.get('nervatura')
        if not n: return 0.
        t = x - (n['davanti'] + (n['dietro'] - n['davanti']) * np.clip((d - .1) / .9, 0, 1.2)); return n['alta'] * passa(d, .05, .35) * np.where(t < 0, 1 - .55 * np.exp(t / .10), .45 * np.exp(-t / .028))
    def sopra(s, x, z):
        T = s.T; k = (np.abs(x) / s.W)**2; d = s.F - z; cof = s.cof(d) - T['cofano_bombe'] * k + s.nerva(np.abs(x), d); sp = T['vetro_curva'] * k * (1 - passa(d, 1.9, 2.5)); return np.maximum(cof, s.tet(d - sp) - T['tetto_bombe'] * k + s.dh * passa(d, 1.0, 1.8))
    def fronte(s, x, y): return s.F - s.mus(y - s.dy) - s.T['muso_curva'] * (np.abs(x) / s.W)**2.2
    def retro(s, x, y): return -s.F + s.cod(y - s.dy) + s.T['coda_curva'] * (np.abs(x) / s.W)**2.2
    def G(s, x, y, z):
        v = y - s.dy; a = s.largo(y, z) - np.abs(x); g = smin(a, s.fronte(x, y) - z, s.rm(v)); g = smin(g, z - s.retro(x, y), s.rc(v)); return smin(g, s.sopra(x, z) - y, s.rs(z))

# ---- quanto dettaglio per livello
LIVELLI = {
    'guidata': dict(corda=.028, tol=.0047, passo=1.5, fuga=.006, arco=15, pareti=True, stecche=True, minuti=True, file=(.29, .40, .47, .58, .70, .95), anelli=(.05, .13), piega=(0, -.020, -PIEGA),
        muso=(.215, .25, .31, .38, .46, .52, .58, .64, .70, .76), muso_linee=(), coda=(.215, .26, .32, .40, .48, .55, .70, .79, .89, 1.00, 1.14), coda_linee=(.598, .648)),
    'vicina': dict(corda=.047, tol=.013, passo=3., fuga=.009, arco=7, pareti=False, stecche=False, minuti=False, file=(.41, .62, .94), anelli=(.10,), piega=(0, -.028),
        muso=(.30, .46, .60), muso_linee=(), coda=(.34, .80, .98), coda_linee=(.622,)),
    'lontana': dict(corda=.09, tol=.032, passo=9., fuga=0, arco=3, pareti=False, stecche=False, minuti=False, lontana=True, file=(), anelli=(), piega=(), muso=(), muso_linee=(), coda=(), coda_linee=()),
}
FI, DA, RE, AL = Vista('fianco'), Vista('davanti'), Vista('dietro'), Vista('alto')

class Auto:
    """Una carrozzeria a un livello: Z metà da specchiare, I pezzi interi, A alettone di serie, M maniglie (nella metà, ma il loro buio sulla porta farebbe una stella: i triangoli attorno sono grandi)."""
    def __init__(s, P, T, livello):
        s.P, s.T, s.K, s.S = P, T, LIVELLI[livello], DueVolumi(P, T); s.S.corda = s.K['corda']; s.Z, s.I, s.A, s.M = Zuppa(), Zuppa(), Zuppa(), Zuppa(); s.VM, s.VC = Vista('giro', 1.0), Vista('giro', -1.2); s.linee(); s.fianco(); s.sopra_(); s.muso(); s.coda(); s.specchio(); s.alettone(); s.K['minuti'] and s.minuti()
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
    def bordo(s, z, d):   # sul tetto, il punto a distanza d dal fianco
        z = np.asarray(z, float); y = np.full_like(z, 1.2); x = None
        for _ in range(30): x = s.S.largo(y, z) - d; y = s.S.sopra(x, z)
        return s.S.punto(AL, np.stack([x, z], 1))
    def arco(s, zc, a0, a1): n = max(2, int(round(abs(a1 - a0) / 220 * s.K['arco'] * 2))); a = np.radians(np.linspace(a0, a1, n + 1)); return np.stack([zc + s.S.arco * np.cos(a), s.P['wr'] + s.S.arco * np.sin(a)], 1)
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
        po = s.lin([('t', *t[-1][[0, 2]]), *T['portellone']], s.VC); po[0] = t[-1]; s.po = s.sf(po)
        fn = s.lin([T['portellone'][-1], *T['fanale'], T['portellone'][-1]], s.VC); fn[0] = fn[-1] = s.po[-1]; j = int(np.linalg.norm(fn - s.p(T['fanale'][T['fanale_giunto']]), axis=1).argmin()); s.fn1, s.fn2 = s.sf(fn[:j + 1]), s.sf(fn[j:])   # fn1 dentro, fn2 fuori (da sotto a sopra)
        e = s.a3[-1]; g = fn[j]; s.c3 = s.sf(s.lin([('f', g[2], g[1]), ('f', g[2] + .075, g[1] - .13, .06), ('f', e[2], e[1])], FI)); s.c3[0], s.c3[-1] = g, e
        th = s.VC.a2(s.a4[-1:])[0][0]; q = np.linspace(0, 1, 60); s.gc = s.sf(S.punto(s.VC, np.stack([math.pi + (th - math.pi) * q, yb + 0 * q], 1))); s.gc[0][0] = 0; s.gc[-1] = s.a4[-1]
        q = np.linspace(0, 1, 30); zt = T['tetto_fine']; s.tf = s.sf(S.punto(AL, np.stack([t[-1][0] * q, zt - .02 + .02 * q**2], 1))); s.tf[-1] = t[-1]; s.tf[0][0] = 0
    # punti sparsi in modo regolare dentro una falda: colonne U, file V (di una vista); r = distanza minima da contorni e altri punti
    def semina(s, f, vista, U, V, r=.03): g = np.stack(np.meshgrid(U, V), -1).reshape(-1, 2); f.punti(s.S.punto(vista, g, vuoto=True), r)
    def giro(s, L, vista, passo=.01): return s.sf(s.lin(L, vista, True, passo))[:-1]
    def fuga(s, f, p, lato, larga=1., **k): s.K['fuga'] and f.fuga(p, s.K['fuga'] * larga, lato, col=FUGA, **k)   # larga: dove la si guarda di striscio
    def q(s, y): return y + s.P['y0'] - .17   # quota legata al fondo della scocca
    # ---- vetri di lato: filo alto e basso in funzione di z
    def vetrata(s):
        S, V = s.S, s.T['vetri']; e = Curva(V['sopra'], .1); z = np.linspace(-1.75, 1.05, 281); y = np.full_like(z, 1.3)
        for _ in range(40): y = S.sopra(S.largo(y, z), z) - e(z)
        up = Curva(list(zip(z, y)), .02); (z1, y1), (z0, y0) = V['coda']; zz = np.linspace(z0 + .10, 1.0, 40)
        lo = Curva([(z1 - .3, float(up(z1)) - y1 + .3), (z1, float(up(z1)) - y1), (z0, float(S.cint(z0)) + y0 + .012), *zip(zz, S.cint(zz))], .022); g = np.linspace(.5, 1.05, 400); d = up(g) - lo(g); zf = float(g[np.argmax(d < .016)]); g = np.linspace(z1 - .1, z0, 400); d = up(g) - lo(g); zr = float(g[np.argmax(d > .03)]); s.up, s.lo, s.vz = up, lo, (zr, zf)
    def fascia(s, z0, z1, a, b, n=24):   # poligono sulla pelle fra z0 e z1, rientrato di a sotto e b sopra
        z = np.linspace(z0, z1, n); k = lambda c: np.sqrt(1 + ((c(z + .01) - c(z - .01)) / .02)**2); lo, up = s.lo(z) + a * k(s.lo), s.up(z) - b * k(s.up); m = up - lo > .008; z, lo, up = z[m], lo[m], up[m]
        q = lambda y: s.S.punto(FI, np.stack([z, y], 1)); return unisci(s.sf(q(lo)), s.sf(q(up))[::-1])
    # ---- fianco: parafango, porte, vetri, montanti
    def fianco(s):
        S, T, P, K = s.S, s.T, s.P, s.K; con = unisci(s.fb1[::-1], s.fk[::-1], s.mo1, s.mo2, s.po, s.fn2[::-1], s.c3, s.a3[::-1], s.so[::-1], s.a2[::-1], s.c2[::-1]); f = Falda(S, FI, con, (.42, 1)); f.unico = not K['fuga']; s.vetrata(); V = T['vetri']; zr, zf = s.vz; pv = K['pareti']; hi = K['minuti']
        pp = T['porta']; ys = s.q(pp['y']); bz, z1, z2 = P['bz'], P['zf'], P['zd']; ra = S.arco + pp['arco']; ar = lambda y: S.zp + math.sqrt(ra**2 - (y - P['wr'])**2); a1 = math.acos((z2 - S.zp) / ra) if abs(z2 - S.zp) < ra else math.pi / 2
        a0 = math.asin((ys + .06 - P['wr']) / ra); arc = [(S.zp + ra * math.cos(a), P['wr'] + ra * math.sin(a)) for a in np.linspace(a0, a1, 14)]
        g1 = s.sf(s.lin([(z1, float(s.lo(z1))), (z1, ys, pp['raggio']), (bz, ys)], FI)); g2 = s.sf(s.lin([(bz, float(s.lo(bz))), (bz, ys)], FI)); g3 = sfoltisci(s.lin([(bz, ys), (ar(ys + .06), ys, .05), *arc, (z2, float(s.lo(z2)))], FI), K['tol'] * .5)
        zz = np.linspace(z1, bz, 30); u1 = s.sf(S.punto(FI, np.stack([zz, s.up(zz)], 1))); zz = np.linspace(bz, z2, 24); u2 = s.sf(S.punto(FI, np.stack([zz, s.up(zz)], 1)))
        f.pezzo(unisci(g1, g2[::-1], u1[::-1]), 2); f.pezzo(unisci(g2, g3, u2[::-1]), 4); s.telai = [(2, g1, g2[::-1], u1[::-1]), (4, g2, g3, u2[::-1])]
        # file di punti lungo la fiancata: seguono piega, spalla e soglia, così i riflessi corrono dritti
        n = K['passo']; Zc = np.arange(-1.95, 1.9, .17 * n); by = lambda q: S.dy + np.where(q > .6, .6 + (q - .6) * (S.cint(Zc) - S.dy - .6) / .4, q); lib = S.arco + max(K['anelli'], default=0) + .02
        for q in K['file']:
            y = by(np.full(len(Zc), q)); p = S.punto(FI, np.stack([Zc, y], 1), vuoto=True); k = ~np.isnan(p).any(1) & (np.hypot(Zc - S.za, y - P['wr']) > lib) & (np.hypot(Zc - S.zp, y - P['wr']) > lib)
            for g in np.split(np.arange(len(Zc)), np.nonzero(np.diff(k.astype(int)))[0] + 1):
                if k[g[0]] and len(g) > 1: f.linea(p[g])
        for zc in (S.za, S.zp):
            for dr in K['anelli']: a = np.radians(np.arange(-20, 201, 15 * n)); f.punti(S.punto(FI, np.stack([zc + (S.arco + dr) * np.cos(a), P['wr'] + (S.arco + dr) * np.sin(a)], 1), vuoto=True), .03 * n)
        z = np.linspace(T['piega']['da'] + .10, T['piega']['a'] - .03, 13 if hi else 6); y = S.pz(z)
        for dy in K['piega']: f.linea(S.punto(FI, np.stack([z, y + dy], 1)), viva=dy == 0)
        if T.get('sottoporta'):   # soglia scura fra i due archi
            z = np.linspace(S.zp + .2, S.za - .2, 24); y = s.q(Curva([(S.zp, T['sottoporta'][0]), (S.za, T['sottoporta'][1])], 0)(z)); f.regione(S.punto(FI, np.concatenate([np.stack([z, y * 0 + s.yb - .03], 1)[[0, -1]], s.sfuv(np.stack([z, y], 1))[::-1]])), col=PLAST)
        for a in T.get('fianco_ap', ()): f.regione(s.giro(a['q'], FI), pm=a.get('pm', 0), col=a.get('col', PLAST), giu=a.get('giu', 0) if pv else 0, muro=dict(col=a.get('col', PLAST)))
        for g, l in ((g1, -1), (g2, 1), (g3, -1)): s.fuga(f, g, l)
        if K.get('lontana'): f.regione(s.fascia(zr, zf, .005, .005, 60), pm=12, col=VETRO); f.fai(s.Z); return s.archi_()
        f.regione(s.fascia(zr, zf, 0, 0, 60), col=LUCIDO); a, b = V['cornice']; m = V['montante']; gv = .004 if pv else 0; w = dict(col=LUCIDO, buio=.8)
        f.regione(s.fascia(bz + m, V['specchio'], a, b), pm=11, col=VETRO, giu=gv, muro=w); f.regione(s.fascia(z2 + .028, bz - m, a, b), pm=12, col=VETRO, giu=gv, muro=w); f.regione(s.fascia(zr, z2 - .024, a, b), pm=12, col=VETRO, giu=gv, muro=w)
        for (dz, y), zb, pz in zip(T['maniglie'] if K['fuga'] else (), (bz, z2), (2, 4)): s.maniglia(f, zb + dz, s.q(y), pz)
        s.fuga(f, s.fk, 1); s.fuga(f, s.c2, 1); s.fuga(f, s.c3, -1)
        f.fai(s.Z); s.archi_()
        if pv: s.spessori()
    def sfuv(s, q): return s.sf(np.concatenate([q, 0 * q[:, :1]], 1))[:, :2]
    def maniglia(s, f, z, y, pz):
        S = s.S; hi = s.K['minuti']; n = 12 if hi else 7; a = np.linspace(0, 2 * math.pi, n, endpoint=False); f.regione(S.punto(FI, np.stack([z + .080 * np.cos(a), y + .030 * np.sin(a)], 1)), pm=1, col=BIANCO, giu=.012 if s.K['pareti'] else 0, buio=.40, muro=dict(pm=1, col=BIANCO, buio=.55))
        u = np.linspace(-1, 1, 7 if hi else 3); c = S.punto(FI, np.stack([z + .098 * u, y + .004 + 0 * u], 1)); n = S.normale(c); h = .024 * (1 - np.abs(u)**5) + (0 if hi else .006); r = .0115; G = []
        for i in range(len(u)): t = np.array([0, 1, 0]); t = t - n[i] * (t @ n[i]); t /= np.linalg.norm(t); k = r * (1 - .25 * u[i]**4); G.append([c[i] - t * k + n[i] * (h[i] - .010), c[i] - t * k * .8 + n[i] * h[i], c[i] + t * k * .8 + n[i] * h[i], c[i] + t * k + n[i] * (h[i] - .010)])
        s.M.rete(np.array(G), liscia=50, pm=1, pez=pz)
    # ---- spessore delle porte: bordo di 3 cm e pannello interno col numero della porta, battuta e montante del vano nella scocca
    def spessori(s):
        S, P = s.S, s.P; D = .03; tol = .007
        for pz, a, b, u in s.telai:
            L = np.concatenate([a, b[1:], u]); L = sfoltisci(L, tol, [len(a) - 1, len(a) + len(b) - 2, len(a) + len(b) - 1]); L = np.concatenate([L, L[:1]]); n = S.normale(L); n[:, 2] = 0; n /= np.linalg.norm(n, axis=1)[:, None]; I = L - n * D; L = L - n * .004   # appena sotto la pelle: le corde non spuntano dalla fuga
            c = L[:-1].mean(0); d = L - c; ar = sum(np.cross(d[i], d[i + 1])[0] for i in range(len(d) - 1)); seq = 1 if ar > 0 else -1; o = lambda A, B: s.Z.rete(np.stack([A, B] if seq > 0 else [B, A]), liscia=30, pm=1, buio=.45, pez=pz); o(I, L)
            K = L - n * (D + .055); s.Z.rete(np.stack([K, L] if seq < 0 else [L, K]), liscia=30, pm=1, buio=.35)   # vano: la faccia guarda dentro l'apertura
            # pannello interno sotto la cintura: una lastra antracite che segue la pelle a 6 cm
            z0, z1 = min(a[-1][2], b[-1][2], a[0][2], b[0][2]) if False else (P['bz'], P['zf']) if pz == 2 else (P['zd'], P['bz']), 0; z0, z1 = z0; Zc = np.linspace(z0 + .012, z1 - .012, 5 if pz == 2 else 4); R = []
            for z in Zc:
                y0 = s.q(s.T['porta']['y']) + .012
                if pz == 4: k = (S.arco + s.T['porta']['arco'])**2 - (z - S.zp)**2; y0 = max(y0, P['wr'] + math.sqrt(k) + .012) if k > 0 else y0
                y1 = float(s.lo(z)) - .004; yy = np.array([y0, y0 + (y1 - y0) * .42, y0 + (y1 - y0) * .60, y1]); p = S.punto(FI, np.stack([yy * 0 + z, yy], 1)); p[:, 0] -= [D + .004, .055, .095, D + .030]; R.append(p)
            s.Z.rete(np.array(R)[::-1], liscia=30, pm=8, col=(40, 42, 46), pez=pz); R = np.array(R); e = R[:, -1] + [D + .012, .004, 0]; s.Z.rete(np.stack([R[:, -1], e], 1), pm=8, col=(30, 31, 34), pez=pz)
        # montante centrale dietro le porte
        yy = np.linspace(s.q(s.T['porta']['y']), float(s.up(P['bz'])), 6); p = S.punto(FI, np.stack([yy * 0 + P['bz'], yy], 1)) - [D + .012, 0, 0]; G = np.stack([p + [-.05, 0, -.06], p + [0, 0, -.045], p + [0, 0, .045], p + [-.05, 0, .06]], 1); s.Z.rete(G, liscia=20, col=NERO, buio=.7)
    # ---- archi: labbro in tinta, vano scuro; fondo
    def archi_(s):
        S, P = s.S, s.P; xi = .46; y1 = s.yb + .02
        for arc, zc in ((np.concatenate([s.a1, s.a2[1:]]), S.za), (np.concatenate([s.a3, s.a4[1:]]), S.zp)):
            if s.K.get('lontana'): N = arc * [0, 1, 1] + [.60, 0, 0]; s.Z.add([[N[0], a, b] for a, b in zip(N[1:], N[2:])], pm=0, col=NERO, buio=.5); continue
            c = np.array([0, P['wr'], zc]); r = arc - c; r[:, 0] = 0; r /= np.linalg.norm(r, axis=1)[:, None]; L = arc - [.024, 0, 0]; M = L + r * .012; M[:, 0] = L[:, 0] - .004
            y = arc[:, 1] > s.q((s.T.get('sottoporta') or (0,))[0]) - .004; i, j = np.nonzero(y)[0][[0, -1]]   # il risvolto è verniciato solo sopra la soglia scura
            for a, b, w in ((0, i, 0), (i, j, 1), (j, len(arc) - 1, 0)):
                if b > a: s.Z.rete(np.stack([L[a:b + 1], arc[a:b + 1]]), buio=.5, **(dict(pm=1) if w else dict(pm=0, col=PLAST)))
            k = np.arange(0, len(arc), 2 if s.K['minuti'] else 1); k = k if k[-1] == len(arc) - 1 else np.append(k, len(arc) - 1); M = M[k]; N = M.copy(); N[:, 0] = xi; s.Z.rete(np.stack([N, M]), pm=0, col=NERO, buio=.6)
            q = np.array([xi, y1, zc]); s.Z.add([[q, b, a] for a, b in zip(N, N[1:])], pm=0, col=NERO, buio=.5)
        if s.K.get('lontana'): return s.Z.quad((0, y1, S.F - .15), (0, y1, -S.F + .15), (.74, y1, -S.F + .50), (.74, y1, S.F - .50), pm=0, col=NERO, buio=.5)
        rz = lambda L, f: s.Z.rete(np.stack([[f(p) for p in L], L]), pm=0, col=NERO, buio=.5); za, zp, ra = S.za, S.zp, S.arco
        rz(sfoltisci(s.gm, .03), lambda p: (min(p[0], xi), y1, za + ra - .01)); rz(sfoltisci(s.so, .03), lambda p: (xi, y1, p[2])); rz(sfoltisci(s.gc[::-1], .03), lambda p: (min(p[0], xi), y1, zp - ra + .01)); s.Z.quad((0, y1, za + ra), (0, y1, zp - ra), (xi, y1, zp - ra), (xi, y1, za + ra), pm=0, col=NERO, buio=.5)
    def asse(s, a, b): return s.sf(s.S.punto(AL, np.stack([np.zeros(12), np.linspace(a, b, 12)], 1)) * [0, 1, 1])
    def sopra_(s):
        S, K, P, T = s.S, s.K, s.P, s.T; n = K['passo']; X = np.arange(0, .85, .13 * n)
        co = unisci(s.ce, s.fk, s.fa, s.fd, s.asse(s.fd[-1][2], s.ce[0][2])); f = Falda(S, AL, co, (1, .8), pez=1, centro=True); s.semina(f, AL, X, np.arange(.9, 2.0, .11 * n), .045 * n)
        if 'nervatura' in T and K['fuga']:
            v = T['nervatura']; d = np.linspace(.16, .97, 9 if K['minuti'] else 4); x = v['davanti'] + (v['dietro'] - v['davanti']) * (d - .1) / .9
            for o in (0, .045) if K['minuti'] else (0,): f.linea(S.punto(AL, np.stack([x + o, S.F - d], 1)), viva=o == 0)
        for a in T.get('cofano_ap', ()): f.regione(s.giro(a['q'], AL), pm=a.get('pm', 0), col=a.get('col', NERO), giu=a.get('giu', 0), muro=dict(col=NERO))
        f.fai(s.Z)
        # parabrezza: fascia nera attorno, vetro, griglia sotto i tergicristalli
        pa = unisci(s.ce[::-1], s.asse(s.ce[0][2], s.vs[0][2]), s.vs, s.mo1[::-1]); f = Falda(S, AL, pa, (1, .8), pm=0, col=LUCIDO, centro=True); s.semina(f, AL, X, np.arange(.1, 1.2, .15 * n), .05 * n)
        x1 = np.linspace(0, 1, 16); zb = P['dA'] + .045; k = lambda x: T['vetro_curva'] * (x / P['W'])**2; xa = np.interp(S.F - zb - .10, s.mo1[::-1, 2], s.mo1[::-1, 0]) - .026; b = S.punto(AL, np.stack([xa * x1, S.F - zb - k(xa * x1)], 1)); t = s.vs[-1]; xt = t[0] - .022; c = S.punto(AL, np.stack([xt * x1, s.zv + .024 - k(xt * x1)], 1)); m = s.mo1; m = m[(m[:, 2] < b[-1][2] - .02) & (m[:, 2] > c[-1][2] + .02)] - [.024, 0, 0]; m = S.punto(AL, m[:, [0, 2]]) if len(m) else m
        if K['minuti']: f.regione(np.concatenate([s.ce[:-1], S.punto(AL, np.stack([xa * x1, S.F - zb + .018 - k(xa * x1)], 1))[::-1]]), col=NERO)
        if K.get('lontana'): f = Falda(S, AL, pa, (1, .8), pm=10, col=VETRO, centro=True); f.fai(s.Z)
        else: s.vb = b; f.regione(unisci(s.sf(b), m, s.sf(c)[::-1]) * [1, 1, 1], pm=10, col=VETRO); f.fai(s.Z)
        te = unisci(s.vs[::-1], s.asse(s.vs[0][2], s.tf[0][2]), s.tf, s.mo2[::-1]); f = Falda(S, AL, te, (1, .6), centro=True); s.semina(f, AL, X, np.arange(-1.7, .4, .2 * n), .06 * n)
        if K['minuti']: f.fuga(s.mo2, .010, 1, col=NERO)
        f.fai(s.Z)
    def aperture(s, f, L, vista):
        for a in L:
            if a.get('solo') and not s.K[a['solo']] or s.K.get('lontana') and not a.get('lontana'): continue
            q = s.giro(a['q'], vista); pv = s.K['pareti'] or a.get('giu', 0) > .015; g = a.get('giu', 0) if pv else 0; col = a.get('col', NERO); f.regione(q, pm=a.get('pm', 0), col=col, giu=g, muro=dict(col=a.get('muro', col), pm=a.get('mpm', 0), buio=.6))
            if s.K['stecche']:
                for y, h in a.get('stecche', ()):   # listelli dentro la griglia
                    uv = vista.a2(q); l, u = uv.min(0), uv.max(0); xx = np.linspace(0, u[0], 60); m = dentro(np.stack([xx + 1e-4, xx * 0 + s.q(y)], 1), uv); xm = xx[m].max() - .004; e = np.linspace(0, xm, 5); f.regione(s.S.punto(vista, np.concatenate([np.stack([e, e * 0 + s.q(y) - h / 2], 1), np.stack([e, e * 0 + s.q(y) + h / 2], 1)[::-1]])), pm=0, col=a.get('scol', PLAST), giu=g * .35, muro=dict(col=NERO, buio=.7))
            if 'fendi' in a and s.K['fuga']: x, y, r = a['fendi']; s.lampo(f, DA, x, s.q(y), r, g * .5, g * .6)
    def lampo(s, f, vista, x, y, r, g0=0., g1=0., n=None):   # proiettore tondo: ghiera di metallo e lampada
        n = n or (12 if s.K['minuti'] else 7); t = np.linspace(0, 2 * math.pi, n, endpoint=False); C = lambda r: s.S.punto(vista, np.stack([x + r * np.cos(t), y + r * np.sin(t)], 1)); f.regione(C(r), pm=0, col=METALLO, giu=g0, muro=dict(col=NERO)); f.regione(C(r * .74), pm=2, col=LAMPADA, giu=g1, muro=dict(col=METALLO))
    def targa(s, f, y, h, vista, tasca=0.):   # y centro, h mezza altezza
        q = lambda x0, x1, e=0: s.S.punto(vista, np.array([(x0, y - h - e), (x1, y - h - e), (x1, y + h + e), (x0, y + h + e)], float)); g = tasca - .006 if s.K['pareti'] else 0
        if s.K['minuti']: f.regione(q(0, .268, .008), col=PLAST, giu=tasca - .002)
        if s.K.get('lontana'): f.regione(q(0, .26), col=(222, 225, 226)); return
        f.regione(q(0, .216), col=(232, 233, 228), giu=g, muro=dict(col=PLAST)); f.regione(q(.216, .260), col=(28, 66, 150), giu=g, muro=dict(col=PLAST))
        X = [(k * .0385 + c, .0125) for c, n in ((-.139, 2), (0, 3), (.139, 2)) for k in np.arange(n) - (n - 1) / 2] if s.K['minuti'] else [(-.139, .031), (0, .050), (.139, .031)]   # segni scuri a gruppi: due, tre e due, senza lettere vere
        for x, w in X:
            p = s.S.punto(vista, np.array([(x - w, y - .029), (x + w, y - .029), (x + w, y + .029), (x - w, y + .029)])); p = p + s.S.normale(p) * (.0016 - g); s.I.quad(*(p if vista is DA else p[::-1]), col=(38, 41, 47), pez=6 if vista is DA else 8)
    def muso(s):
        S, K, T = s.S, s.K, s.T; y0, y1 = s.gm[0][1], s.fd[-1][1]; yy = np.linspace(y0, y1, 40); ce = s.sf(S.punto(s.VM, np.stack([0 * yy, yy], 1)) * [0, 1, 1]); ce[-1] = s.fd[-1]; ce[0] = s.gm[0]; n = K['passo']
        con = unisci(ce, s.fd[::-1], s.fa[::-1], s.fb1, s.c2, s.a1[::-1], s.gm[::-1]); f = Falda(S, s.VM, con, (.7, 1), pez=6, centro=True); f.unico = not K['fuga']; s.semina(f, s.VM, np.arange(0, 1.4, .13 * n), s.q(np.array(K['muso'])), .032 * n)
        for y in K['muso_linee']: th = np.linspace(0, 1.15, 40); p = S.punto(s.VM, np.stack([th, th * 0 + s.q(y)], 1), vuoto=True); f.linea(s.sf(p[~np.isnan(p).any(1)]))
        s.aperture(f, T['muso_ap'], s.VM); s.targa(f, s.q(T['targa_ant'][0]), T['targa_ant'][1], DA); s.faro(f); s.fuga(f, s.fd, 1, larga=1.2); f.fai(s.Z)
    # fondo scuro sotto un bordo lucido, proiettore, striscia della luce diurna, freccia
    def dentro_(s, con, d, vista):   # contorno rientrato di d
        n = s.S.normale(con); t = np.roll(con, -1, 0) - np.roll(con, 1, 0); b = np.cross(n, t); b /= np.linalg.norm(b, axis=1)[:, None]; u0 = vista.a2(con); q = con + b * d
        return s.S.punto(vista, vista.a2(q if dentro(vista.a2(q), u0).mean() > .5 else con - b * d))
    def faro(s, f):
        K, T = s.K, s.T; con = unisci(s.fa, s.fb2[::-1], s.fb1[::-1]); f.pezzo(con, 0)
        if K.get('lontana'): f.regione(con, pm=2, col=(96, 100, 106)); return
        f.regione(con, col=LUCIDO); L = T['faro_dentro']; g = L['giu'] if K['pareti'] else 0; w = dict(col=LUCIDO, buio=.7)
        f.regione(s.dentro_(con, L['bordo'], s.VM), col=L['fondo'], giu=g, muro=w)
        for a in L['strisce']:
            if a.get('solo') and not K[a['solo']]: continue
            f.regione(s.giro(a['q'], s.VM), pm=a.get('pm', 2), col=a.get('col', LAMPADA), giu=a.get('giu', .006) if K['pareti'] else 0, muro=dict(col=METALLO, buio=.8))
        for x, y, r in L['proiettori']: s.lampo(f, DA, x, s.q(y), r, g * .55, g * .35)
    def coda(s):
        S, K, T = s.S, s.K, s.T; n = K['passo']; y0, y1 = s.gc[0][1], s.tf[0][1]; yy = np.linspace(y1, y0, 60); ce = s.sf(S.punto(s.VC, np.stack([0 * yy + math.pi, yy], 1)) * [0, 1, 1]); ce[0] = s.tf[0]; ce[-1] = s.gc[0]
        con = unisci(ce, s.gc, s.a4[::-1], s.c3[::-1], s.fn2, s.po[::-1], s.tf[::-1]); f = Falda(S, s.VC, con, (.6, 1), pez=7, centro=True); f.unico = not K['fuga']; s.semina(f, s.VC, math.pi - np.arange(0, 1.7, .15 * n), s.q(np.array(K['coda'])), .034 * n)
        for y in K['coda_linee']: th = math.pi - np.linspace(0, 1.25, 40); p = S.punto(s.VC, np.stack([th, th * 0 + s.q(y)], 1), vuoto=True); f.linea(s.sf(p[~np.isnan(p).any(1)]))
        gi = s.sf(s.lin([T['portellone'][-1], *T['portellone_giu']], s.VC)); gi[0] = s.po[-1]; f.pezzo(unisci(s.tf, s.po, gi, ce[ce[:, 1] > gi[-1][1] + .01][::-1]), 8)
        # lunotto: fascia nera, vetro, terza luce di stop in alto
        lu = s.giro(T['lunotto'], s.VC); f.regione(lu, col=LUCIDO) if K['fuga'] else f.regione(lu, pm=13, col=VETRO); vi = [('r', a[1] - .028 * (a[1] > .1), a[2] + (.026 if a[2] < 1.2 else -.030), *a[3:]) for a in T['lunotto']]; K['fuga'] and f.regione(s.giro(vi, s.VC), pm=13, col=VETRO)
        s.aperture(f, T['coda_ap'], s.VC); t = T['targa_post']; g = t.get('giu', .014) if K['pareti'] else 0; K['fuga'] and f.regione(s.giro(t['tasca'], s.VC), pm=t.get('pm', 1), col=t.get('col', BIANCO), giu=g, buio=.75, muro=dict(pm=t.get('pm', 1), col=t.get('col', BIANCO), buio=.6)); s.targa(f, s.q(t['y']), .055, RE, g)
        s.fuga(f, gi, 1); s.fanale(f); f.fai(s.Z)
    def fanale(s, f):
        K, T = s.K, s.T; con = unisci(s.fn1, s.fn2); f.pezzo(con, 0); L = T['fanale_dentro']; g = -.005 if K['pareti'] else 0; 
        if K['minuti']: f.regione(con, col=LUCIDO); con = s.dentro_(con, .006, s.VC)
        f.regione(con, pm=3, col=L['col'], giu=g, muro=dict(col=(60, 6, 9)))
        for a in L['strisce'] if K['fuga'] else ():
            if a.get('solo') and not K[a['solo']]: continue
            f.regione(s.giro(a['q'], s.VC), pm=a.get('pm', 3), col=a['col'], giu=g + (a.get('giu', 0) if K['pareti'] else 0), muro=dict(col=(70, 8, 11), pm=a.get('mpm', 0)))
    # ---- pezzi riportati: specchi, tergicristalli, antenna, scarico, sportellino, alettone di serie
    def specchio(s):
        S, T = s.S, s.T; hi = s.K['minuti']; m = T['specchio']; c = np.array(m['p']); c[1] = s.q(c[1]); lx, ly, lz = m['l']; n = 12 if hi else 8
        if s.K.get('lontana'):
            p, a, b, d = [c + np.array(q) * [lx, ly, lz] for q in ((-.5, 0, -.3), (.45, .45, -.7), (.45, -.35, -.7), (.1, .05, .6))]; s.Z.add([[a, p, d], [a, d, b], [b, d, p]], **(dict(pm=1) if 'col' not in m else dict(pm=0, col=m['col']))); s.Z.add([[p, a, b]], pm=0, col=NERO); return
        a = np.arange(n) / n * 2 * math.pi
        x = np.sign(np.cos(a)) * np.abs(np.cos(a))**.62 * lx / 2; y = np.sign(np.sin(a)) * np.abs(np.sin(a))**.62 * ly / 2; y = y * (1 - .22 * (x / lx + .5)) + .012 * (x / lx + .5)   # più basso verso fuori
        G = []
        for u, k in ((0, .97), (.10, 1.0), (.45, .94), (.78, .72), (.97, .34)) if hi else ((0, 1.0), (.5, .9), (.95, .45)): G.append(np.stack([c[0] + x * k - .05 * u * lx, c[1] + y * k + .006 * u, c[2] - lz * .35 + lz * u - .30 * (x + lx / 2) * 1.0], 1))
        G = np.array(G); mc = dict(pm=1) if 'col' not in m else dict(pm=0, col=m['col']); s.Z.rete(G, chiusa=True, liscia=55, pez=2, **mc); q = G[-1]; o = q.mean(0) + [0, 0, .006]; s.Z.add([[o, q[i], q[(i + 1) % n]] for i in range(n)], ammorbidisci([[o, q[i], q[(i + 1) % n]] for i in range(n)], 60), pez=2, **mc)
        q = G[0]; o = q.mean(0); W = o + (q - o) * .88; W[:, 2] += 0
        if hi: s.Z.rete(np.stack([W, q]), chiusa=True, col=NERO, pez=2); Vv = W + [0, 0, .004]
        else: Vv = q
        s.Z.add([[o + [0, 0, .004 if hi else 0], Vv[(i + 1) % n], Vv[i]] for i in range(n)], pm=22, col=(150, 162, 176), pez=2)
        # braccio nero dal triangolo del finestrino
        b = S.punto(FI, [(m['z'] if 'z' in m else c[2] - .02, float(s.lo(c[2] - .02)) + .02)])[0] - [.01, 0, 0]; e = np.array([c[0] - lx * .36, c[1] - ly * .34, c[2] - .01]); g = [[p + np.array(d) * k for d in ((0, .018, -.03), (0, .018, .03), (0, -.018, .03), (0, -.018, -.03))] for p, k in ((b, 1.15), (e, .8))]; s.Z.rete(np.array(g), chiusa=True, liscia=20, col=LUCIDO, pez=2)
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
            n = 9; a = np.arange(n) / n * 2 * math.pi; r, x, y, z = e['r'], e['x'], s.q(e['y']), -F + e['z']; ov = e.get('ovale', 1); C = lambda k, dz: np.stack([x + r * ov * k * np.cos(a), y + r * k * np.sin(a), 0 * a + z + dz], 1)
            for sx in ((1, -1) if e.get('doppio') else (1,)): G = [C(k, d) * [sx, 1, 1] for k, d in ((1, .14), (1, .0), (.82, .0))]; G = np.array(G); s.I.rete(G[:, ::-1] if sx > 0 else G, chiusa=True, liscia=30, col=METALLO, buio=np.array(1.)); q = C(.83, .012) * [sx, 1, 1]; s.I.add([[q[0], q[i], q[i + 1]][::-1 if sx > 0 else 1] for i in range(1, n - 1)], col=NERO, buio=.4)
        for x in T.get('alette', ()):   # lame verticali sotto il paraurti dietro
            for k in (x, -x):
                y0, y1 = s.yb - .012, s.q(T['alette_su']); q = S.punto(RE, [(k, y1), (k, (y0 + y1) / 2), (k, s.yb + .004)]); o = [q[0] + [0, 0, .02], q[1] + [0, 0, -.012], q[2] + [0, 0, -.004], q[2] + [0, -.016, .16]]; h = np.array([.004, 0, 0]); A, B = [p + h for p in o], [p - h for p in o]
                s.I.add([[A[0], A[1], A[2]], [A[0], A[2], A[3]], [B[0], B[2], B[1]], [B[0], B[3], B[2]]], col=NERO); s.I.rete(np.stack([B, A], 1), col=NERO, liscia=10)
        z, y, r = T['sportellino']; y = s.q(y); a = np.linspace(0, 2 * math.pi, 13); u = lambda k: S.punto(FI, np.stack([z + (r + k) * np.sign(np.cos(a)) * np.abs(np.cos(a))**.6, y + (r + k) * np.sign(np.sin(a)) * np.abs(np.sin(a))**.6], 1)); A, B = u(0), u(.005); nn = S.normale(A); A, B = [(q + nn * .0012) * [-1, 1, 1] for q in (A, B)]; s.I.rete(np.stack([B, A]), liscia=60, col=FUGA)
    def alettone(s):   # prolunga il tetto oltre il lunotto; sotto l'orlo resta la terza luce di stop
        S, T, K = s.S, s.T, s.K; a = T['ala']; hi = K['minuti']; X = np.linspace(0, a['x'], 8 if hi else 4 if K['fuga'] else 2); G = []; zt = T['tetto_fine']
        for x in X:
            u = x / a['x']; k = 1 - .30 * u**4; z0 = zt + a['davanti']; z1 = zt - a['lungo'] * k + .02 * u**2; y0 = float(S.punto(AL, [(x, z0)])[0][1]); y1 = float(S.punto(AL, [(x, zt + .02)])[0][1]) - a['scende'] - .02 * u**4; h = a['h'] * (1 - .35 * u**4)
            yb = y1 - h; q = S.punto(s.VC, [(math.pi - math.asin(min(.99, x / 2.2)) if False else math.pi, yb - .02)])[0]; pr = S.punto(RE, [(x, min(yb - .012, s.q(a.get('sotto', 1.33))))])[0]
            G.append([(x, y0 + .001, z0), (x, y0 * .45 + y1 * .55 + a['h'] * .35, z0 * .5 + z1 * .5), (x, y1, z1 + .012), (x, y1 - h * .35, z1), (x, yb, z1 + .012), tuple(pr + [0, 0, .004])])
        if K.get('lontana'): return s.A.rete(np.array(G)[::-1, [0, 3, 5]], liscia=38, pm=1, pez=8)
        G = np.array(G); s.A.rete(G[::-1], liscia=38, pm=1, pez=8); e = G[-1]; o = e.mean(0); s.A.add([[o, e[i + 1], e[i]] for i in range(5)] + [[o, e[0], e[5]]], pm=1, pez=8, buio=.9)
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
        for l in LIVELLI: A = fai(P, T, l); liv[l] = dict(corpo=coppia(F, A.Z, A.I), parti=dict(ala=coppia(F, A.A, None))); B = A if l == 'guidata' else B; print(k, l, 2 * (len(A.Z) + len(A.A)) + len(A.I))
        J['forme'][k] = dict(P=P, impronta=impronta(P), scala=SCALA, ruota=T['ruota'], livelli=liv, altezza=B.altezza(F), att=B.att())
        J['ruote'][T['ruota']] = dict(r=P['wr'], larg=T['larga_ruota'], scala=SCALA, livelli={l: blocco(F, ruota_cotta(T['ruota'], l, r=P['wr'], larg=T['larga_ruota'], quota=T['quota_cerchio'])) for l in LIVELLI}, **({'pinza': blocco(F, pinza(P['wr'], T['larga_ruota'], T['quota_cerchio'], T['pinza']))} if T.get('pinza') else {}))
    for k in CERCHI:   # gli altri disegni, per le prossime forme e per l'officina
        if k not in J['ruote']: J['ruote'][k] = dict(r=.31, larg=.205, scala=SCALA, livelli={l: blocco(F, ruota_cotta(k, l)) for l in LIVELLI}, pinza=blocco(F, pinza()))
    scrivi(out, F, J)
if __name__ == '__main__': esporta(sys.argv[1] if len(sys.argv) > 1 else OUT)
