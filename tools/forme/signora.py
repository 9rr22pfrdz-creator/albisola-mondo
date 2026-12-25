# Scocca `signora`: tre volumi a trazione dietro (ruota davanti avanzata, cofano lungo, abitacolo arretrato, coda corta). Tre case sulla stessa scocca: tre facce, tre fiancate, tre code. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
# Le creste del muso (muso_spigoli). Dove una cresta attraversa uno spigolo in piedi di muso_pianta il punto dell'incrocio non è sul suo filo, e il riflesso ci fa un dente: allora la si taglia lì in due pezzi della stessa curva, che
# finiscono tutt'e due in quel punto. Ogni voce è (cresta, x degli incroci, file): gli x stanno fra i punti della cresta, a una quota dove lo spigolo in piedi ha già un punto (fondo - .02, poi uno ogni 8 mm). Le file sono righe di punti
# parallele alla cresta, tanto più su o più giù: non spostano la lamiera, ma nel modello vicino tengono l'ombra del gradino attaccata al filo invece di spargerla in triangoli lunghi
def creste(*voci):
    pezzi, file = [], []
    for k, tagli, righe in voci:
        s = k.get('sfuma', .12); a, b = s if isinstance(s, tuple) else (s, s); n = len(tagli); T = [-9, *tagli, 9]
        pezzi += [{**k, 'p': [q for q in k['p'] if T[i] <= q[0] <= T[i + 1]], 'sfuma': (1e-9 if i else a, 0 if i < n else b)} for i in range(n + 1)]
        file += [dict(p=[(x, round(y + d, 4)) for x, y in k['p']], forte=1e-6, su=9, giu=9, sfuma=s, curva=k.get('curva', .02), vicina=1) for d in righe]
    return pezzi + file
SHAPES = {
    'signora': dict(L=4.66, W=.91, hr=1.435, hh=.8, hb=.96, fa=.745, yD=1.03, eD=.55, wr=.33, y0=.145, tw=.68, nose=.2, tail=.16, ra=1.1, dA=1.35, dB=2.35, eC=1.31, bz=-.19, zf=.86),
}
for k, o in dict(velluto_s=dict(W=.935, y0=.125, wr=.335), vaniglia={}, vaniglia_s=dict(W=.94, y0=.125, wr=.335), ofelia={}, ofelia_s=dict(W=.94, y0=.12, wr=.333)).items(): SHAPES[k] = {**SHAPES['signora'], **o}
CERCHI = {
    'dieci_l': dict(n=10, lati=16, mozzo=.25, dentro=.105, fuori=.165, tappo=.15, col=(192, 195, 199), lato=(96, 98, 102), bordo=(198, 201, 205), misure=dict(r=.33, larg=.22, quota=.72)),
    'incroci_l': dict(n=10, lati=16, coppia=.34, incrocia=.16, mozzo=.22, dentro=.062, fuori=.058, tappo=.15, col=(186, 189, 194), lato=(70, 72, 76), bordo=(190, 193, 198), misure=dict(r=.33, larg=.22, quota=.72)),   # razze sottili a due a due, che si toccano al mozzo
    'doppie_l': dict(n=5, lati=16, coppia=.36, mozzo=.27, dentro=.13, fuori=.16, tappo=.16, col=(180, 183, 188), lato=(60, 62, 66), bordo=(188, 191, 196), smusso=(150, 153, 158), misure=dict(r=.33, larg=.22, quota=.72)),
    'sette_s': dict(n=7, lati=16, coppia=.26, mozzo=.26, dentro=.070, fuori=.100, tappo=.15, col=(44, 46, 50), lato=(24, 25, 27), bordo=(58, 60, 65), smusso=(120, 123, 128), misure=dict(r=.335, larg=.24, quota=.78, pinza=(150, 153, 157))),
    'incroci_s': dict(n=8, lati=16, coppia=.50, incrocia=.22, mozzo=.22, dentro=.078, fuori=.070, tappo=.15, col=(52, 54, 58), lato=(26, 27, 29), bordo=(66, 68, 73), misure=dict(r=.335, larg=.25, quota=.78, pinza=(70, 150, 200))),   # otto V sottili
    'doppie_s': dict(n=5, lati=16, coppia=.40, mozzo=.26, dentro=.12, fuori=.13, tappo=.16, col=(46, 47, 50), lato=(24, 25, 27), bordo=(60, 62, 66), smusso=(92, 94, 99), misure=dict(r=.333, larg=.25, quota=.79, pinza=(226, 178, 24))),
}
# ---- la prima casa: elegante. Muso alto e pieno, vetri ad arco bordati di chiaro, una piega alta che scende e muore sulla porta dietro, coda tonda che cade
_v = dict(
        base=dict(y0=.145, hr=1.435), vetro_lontano=0,
        cintura=[(-2.33, .945), (-1.78, .972), (-1.1, .958), (-.4, .942), (.3, .930), (.98, .916), (1.6, .862), (2.33, .74)],
        fianco=[(.11, .895), (.15, .930), (.20, .957), (.25, .970), (.31, .974), (.38, .975), (.48, .982), (.60, .994), (.72, 1.0), (.82, .997), (.88, .985), (.93, .966), (.98, .936), (1.04, .898), (1.2, .814), (1.35, .732), (1.46, .670), (1.65, .56)],
        pianta=[(-2.33, .925), (-1.9, .972), (-1.4, 1.0), (-.6, .992), (.2, .988), (1.0, .992), (1.6, 1.0), (1.95, .965), (2.33, .87)],
        pianta_alta=[(-2.33, .80), (-1.7, .895), (-1.2, .945), (-.6, .985), (0, 1.0), (.5, .988), (1.0, .955), (1.6, .915), (2.33, .83)],
        muso=[(.10, .12), (.14, .070), (.18, .038), (.24, .014), (.32, .004), (.42, 0), (.54, .003), (.62, .010), (.68, .024), (.74, .050), (.79, .092), (.84, .160), (.92, .32)],
        muso_curva=.20, muso_angolo=[(.2, .26), (.5, .30), (.8, .32)],
        cofano=[(0, .640), (.05, .716), (.12, .768), (.24, .812), (.47, .853), (.78, .884), (1.08, .908), (1.35, .930), (1.6, .950)],
        cofano_bombe=.062, nervatura=dict(davanti=.30, dietro=.50, alta=.014),
        tetto=[(1.15, .826), (1.35, .930), (1.6, 1.068), (1.85, 1.202), (2.1, 1.316), (2.30, 1.392), (2.5, 1.431), (2.72, 1.442), (3.0, 1.436), (3.25, 1.412), (3.5, 1.366), (3.72, 1.285), (3.90, 1.192), (4.04, 1.112), (4.16, 1.062), (4.30, 1.032), (4.48, 1.008), (4.66, .975)],
        tetto_bombe=.045, tetto_ap=[dict(q=[('t', 0, -.10), ('t', .46, -.14, .06), ('t', .49, -.85, .06), ('t', 0, -.88)], pm=16, col=VETRO, vicina=1)], vetro_curva=.19,
        coda=[(.10, .14), (.15, .085), (.20, .050), (.28, .022), (.38, .006), (.50, 0), (.62, .002), (.72, .010), (.82, .026), (.90, .046), (.96, .072), (1.02, .115), (1.10, .20), (1.3, .44)],
        coda_piega=dict(y=.572, alto=.020, fondo=.024), coda_curva=.20, coda_angolo=[(.2, .22), (.6, .24), (1.0, .20)],
        smusso=[(-2.33, .060), (-1.6, .070), (-1.0, .070), (0, .065), (.4, .055), (.9, .055), (1.15, .085), (1.6, .13), (2.33, .14)], spigolo_coda=.075,
        archi=(.010, .018, .026), labbro=(.016, .007),
        piega=dict(z=[(-1.4, .640), (-.9, .708), (-.3, .768), (.4, .806), (1.1, .812), (1.8, .780)], forte=.016, da=-1.30, a=1.78),
        solchi=[dict(z=[(-1.0, .42), (0, .36), (1.1, .34)], forte=-.012, alto=.075, da=-1.0, a=1.2, sfuma=.5)],
        fondo=.165,
        cofano_filo=dict(d=[(.86, .070), (1.3, .085), (1.80, .105)], punti=[('t', .715, 1.98, .10), ('t', .600, 2.10, .10), ('t', .425, 2.190, .05), ('t', .22, 2.228, .2), ('t', 0, 2.240)], punta=1.80, angolo=('t', .425, 2.190)),
        montante=[(-2.33, .075), (-1.0, .070), (0, .064), (.25, .052), (1.0, .052)],
        faro=[('f', 1.83, .800, .05), ('f', 1.97, .735, .08), ('d', .745, .665, .08), ('d', .58, .622, .06), ('d', .425, .640, .02)],
        faro_giunto=1, muso_giunto=52,
        dorso=1, tetto_fine=-1.00, viste=(1.2, -1.2),
        coperchio=[('t', 0, -1.735), ('t', .50, -1.715, .05), ('t', .595, -1.86, .08), ('t', .615, -2.07)],
        portellone=[('f', -2.03, .915, .03), ('f', -2.07, .77)], portellone_giu=[('r', .600, .78, .10), ('r', .570, .665, .05), ('r', .520, .610, .05), ('r', 0, .598)],
        coda_giunto=128, coda_fuga=(.28, -.06),
        lunotto=[('t', 0, -1.045), ('t', .46, -1.060, .04), ('t', .545, -1.60, .06), ('t', .30, -1.690, .2), ('t', 0, -1.705)],
        vetri=dict(sopra=[(-1.5, .062), (-1.0, .050), (-.3, .044), (.2, .042), (.6, .046), (1.0, .046)], filo=(.011, METALLO), cornice=(.013, .013), montante=.040, telaio=.013, specchio=.70, inclina=.13, barra=.036, divisori=[(-1.005, .030)]),
        porta=dict(y=.265, raggio=.05, arco=.05, stacco=40), maniglie=[(.165, .840), (.175, .855)],
        sottoporta=(.205, .200),
        specchio=dict(p=(.965, .975, .74), l=(.205, .135, .165)),
        muso_ap=[
            dict(q=[('d', 0, .195), ('d', .5, .195), ('f', 1.80, .205), ('f', 1.80, .14), ('d', 0, .14)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .742), ('d', .32, .732, .05), ('d', .402, .692, .05), ('d', .364, .500, .07), ('d', 0, .484)], col=METALLO, giu=-.006, lontana=1),
            dict(q=[('d', 0, .723), ('d', .312, .713, .045), ('d', .379, .681, .04), ('d', .345, .520, .06), ('d', 0, .505)], col=BOCCA, giu=.034, ombra=.7, lontana=1, stecche=[(.680, .010), (.553, .010)], scol=GRIGLIA),
            dict(q=[('d', 0, .640), ('d', .374, .633), ('d', .367, .590), ('d', 0, .588)], pm=1, mpm=1, col=BIANCO, giu=-.002, vicina=1),
            dict(ovale=(0, .614, .031, .031), col=LUCIDO, giu=-.008),
            dict(ovale=(.122, .612, .031, .031), col=LUCIDO, giu=-.008),
            dict(q=[('d', 0, .345), ('d', .44, .345, .04), ('d', .50, .225, .04), ('d', 0, .215)], col=BOCCA, giu=.030, ombra=.8, lontana=1, stecche=[(.258, .012), (.300, .012)], scol=GRIGLIA),
            dict(q=[('d', .555, .355, .03), ('d', .745, .415, .03), ('d', .765, .285, .04), ('d', .60, .225, .03)], col=BOCCA, giu=.026, ombra=.8, lontana=1, stecche=[(.31, .011)], scol=GRIGLIA),
        ], targa_ant=(.420, .055),
        faro_dentro=dict(fondo='cromo', giu=.034, pezzi=[dict(t='zona', linea=[('d', .555, .58), ('d', .635, .84)], lato='fuori', fondo='nero'), dict(t='lente', p=(.545, .690), r=.040), dict(t='lente', p=(.685, .715), r=.036, lontana=1),
            dict(t='guida', lungo=(('d', .47, .735), ('t', .625, 2.075)), dentro=.014, largo=.013), dict(t='guida', lungo=(('t', .665, 2.03), ('t', .775, 1.87)), dentro=.014, largo=.013)]),
        coda_ap=[
            dict(q=[('r', 0, .330), ('r', .60, .330, .06), ('r', .745, .275, .04), ('r', .76, .14), ('r', 0, .14)], col=PLAST, giu=.010, lontana=1),
            dict(q=[('r', .385, .292, .02), ('r', .655, .292, .03), ('r', .630, .208, .03), ('r', .41, .208, .03)], col=METALLO, giu=-.010, vicina=1),
            dict(q=[('r', .401, .280, .02), ('r', .637, .280, .02), ('r', .617, .220, .02), ('r', .422, .220, .02)], col=NERO, giu=.03, vicina=1),
        ], targa_post=dict(y=.735, tasca=[('r', 0, .822), ('r', .30, .820, .02), ('r', .318, .668, .03), ('r', 0, .664)], pm=1, col=BIANCO, listello=(.300, .826, .009, METALLO)),
        fanali=[dict(q=[('r', .612, .862, .03), ('r', .72, .918, .05), ('f', -2.05, .930, .03), ('f', -1.965, .885, .03), ('f', -2.06, .770, .08), ('r', .72, .684, .06), ('r', .583, .690, .015)], sporge=.012, pezzo=0, col=(120, 9, 15), strisce=[
            dict(q=[('r', .640, .842, .02), ('r', .73, .890, .04), ('f', -2.07, .900, .02), ('f', -2.04, .872, .02), ('r', .70, .800, .06), ('r', .634, .770, .01)], col=(226, 30, 36)),
            dict(q=[('r', .640, .742, .01), ('r', .77, .790, .02), ('r', .77, .752, .02), ('r', .640, .710, .01)], col=(204, 88, 18), pm=20)])],
        fianco_ap=[dict(q=[('f', 1.14, .246, .004), ('f', -.80, .246, .004), ('f', -.80, .228, .004), ('f', 1.14, .228, .004)], col=METALLO, giu=-.004, vicina=1)],
        scarico=(), sportellino=None, antenna=dict(z=-1.02),
        ruota='dieci_l', larga_ruota=.22, ruota_dentro=.112, luce=.038, vicina=None, ala=None)
TRATTI = {'signora': variante(_v, vetri=dict(chiude=(-1.43, -1.17), spigolo=.075, sul_dorso=1),   # il terzo vetro ad arco è suo
    # il muso: una cupola larga e piena, la bocca in piedi dentro il cofano e un filo solo, chiaro, che gira tutto il basso e agli angoli risale
    muso=[(.10, .13), (.14, .065), (.18, .028), (.22, .012), (.27, .016), (.33, .016), (.39, .010), (.44, 0), (.50, .016), (.56, .034), (.62, .052), (.68, .072), (.73, .092), (.77, .118), (.82, .185), (.90, .36)],
    muso_curva=(.028, 2), muso_angolo=[(.2, .16), (.5, .20), (.8, .20)],
    muso_pianta=[(.22, [(0, 0, .14), (.45, .012, .05), (.62, .034, .035), (.90, .18)]), (.36, [(0, 0, .14), (.44, .014, .05), (.62, .044, .035), (.90, .186)]), (.50, [(0, -.006, .14), (.42, .006, .04), (.68, .072, .04), (.90, .20)]), (.64, [(0, -.018, .14), (.41, -.004, .03), (.78, .120, .04), (.90, .225)]), (.74, [(0, -.018, .14), (.41, -.002, .03), (.80, .150, .04), (.90, .262)])],
    muso_spigoli=creste((dict(p=[(0, .233), (.4486, .233), (.62, .257), (.75, .297), (.88, .3383)], forte=.020, su=.055, giu=.03, sfuma=(0, .12)), (.4486, .62), ())), guidata=dict(muso=(.38, .44, .50, .58, .68, .75, .84)), vicina=dict(muso=(.376, .449, .55, .71, .80)),   # le file di punti della faccia non tagliano lo spigolo che sale
    cofano=[(0, .640), (.03, .692), (.07, .730), (.14, .768), (.28, .806), (.55, .846), (.90, .886), (1.2, .9178), (1.35, .930), (1.6, .950)], nervatura=dict(davanti=.41, dietro=.518, alta=.032, alta_vetro=.014),
    cofano_filo=dict(d=[(.86, .070), (.95, .073), (1.3, .083), (1.70, .080), (1.93, .074)], punti=[('t', .705, 2.006, .06), ('t', .600, 2.094, .08), ('t', .455, 2.183, .03), ('t', .22, 2.223, .2), ('t', 0, 2.232)], punta=1.925, angolo=('t', .455, 2.183)),
    faro=[('f', 1.930, .716, .05), ('d', .800, .640, .07), ('d', .630, .578, .08), ('d', .472, .600, .015)],
    faro_dentro=dict(fondo='cromo', giu=.034, pezzi=[dict(t='zona', linea=[('d', .575, .56), ('d', .650, .82)], lato='fuori', fondo='nero'), dict(t='lente', p=(.570, .652), r=.046, lati=14), dict(t='lente', p=(.702, .682), r=.042, lati=14, lontana=1),
        dict(t='guida', lungo=(('t', .470, 2.174), ('t', .595, 2.090)), dentro=.014, largo=.013), dict(t='guida', lungo=(('t', .628, 2.068), ('t', .744, 1.948)), dentro=.014, largo=.013)]),
    muso_ap=[_v['muso_ap'][0],
        dict(q=[('d', 0, .744), ('d', .335, .734, .05), ('d', .428, .664, .07), ('d', .340, .496, .06), ('d', 0, .482)], col=METALLO, giu=-.006, lontana=1),   # la mascherina larga in alto e stretta in basso: due barre chiare e i tre tondi in mezzo
        dict(q=[('d', 0, .728), ('d', .328, .718, .045), ('d', .407, .658, .06), ('d', .329, .511, .05), ('d', 0, .498)], col=BOCCA, giu=.040, ombra=.75, lontana=1, stecche=[(.652, .020), (.572, .020)], scol=METALLO, sgiu=.15, vicina=1),
        dict(ovale=(0, .612, .022, .022), col=METALLO, giu=-.006, vicina=1), dict(ovale=(.078, .612, .022, .022), col=METALLO, giu=-.006, vicina=1),
        dict(q=[('d', 0, .372), ('d', .315, .372, .03), ('d', .468, .268, .03), ('d', 0, .262)], col=BOCCA, giu=.040, ombra=.8, lontana=1, stecche=[(.292, .011), (.326, .011)], scol=GRIGLIA),   # la presa in mezzo si apre in basso, quelle di lato in fuori: resta una zampa di lamiera che scende dalla mascherina
        dict(q=[('d', .505, .410, .03), ('d', .705, .446, .04), ('d', .822, .450, .03), ('d', .800, .335, .05), ('d', .580, .280, .04)], col=BOCCA, giu=.036, ombra=.8, lontana=1, stecche=[(.365, .012)], scol=GRIGLIA),
        dict(q=[('d', 0, .230), ('d', .4486, .2302), ('d', .62, .2543), ('d', .75, .2939), ('d', .83, .3174), ('d', .75, .2809), ('d', .62, .2413), ('d', .4486, .2172), ('d', 0, .217)], col=METALLO, giu=-.003, vicina=1),
    ])}
# ---- la seconda casa: tesa. Muso basso e largo, due fessure unite da un trattino, quattro pieghe sul cofano che stringono verso il muso, un filo teso alle maniglie da faro a fanale, coda con lo spigolo netto
TRATTI['vaniglia'] = variante(_v,
    cintura=[(-2.33, .985), (-1.78, .982), (-1.1, .962), (-.4, .942), (.3, .926), (.98, .908), (1.6, .850), (2.33, .72)],
    fianco=[(.11, .900), (.15, .936), (.20, .962), (.25, .974), (.31, .977), (.38, .977), (.48, .982), (.60, .990), (.70, .996), (.80, 1.0), (.86, .998), (.91, .982), (.96, .956), (1.02, .920), (1.2, .824), (1.35, .742), (1.46, .680), (1.65, .57)],
    tetto_ap=(), pianta=[(-2.33, .945), (-1.9, .982), (-1.4, 1.0), (-.6, .990), (.2, .988), (1.0, .992), (1.6, 1.0), (1.95, .975), (2.33, .90)],
    # il muso: la punta in alto, all'orlo del cofano che fa visiera; sotto, la faccia rientra. In pianta una freccia larga con uno spigolo che dal faro scende di sbieco verso il centro
    muso=[(.10, .14), (.14, .075), (.18, .056), (.24, .044), (.32, .045), (.40, .043), (.48, .034), (.55, .022), (.61, .011), (.66, .002), (.70, 0), (.73, .010), (.76, .036), (.80, .10), (.86, .22), (.92, .36)],
    muso_curva=(.03, 2), muso_angolo=[(.2, .10), (.5, .10), (.75, .10)],
    muso_pianta=[(.22, [(0, 0, .12), (.44, .020, .03), (.652, .060, .053), (.90, .225)]), (.40, [(0, 0, .12), (.41, .022, .03), (.652, .078, .053), (.90, .24)]), (.56, [(0, 0, .12), (.42, .028, .03), (.71, .117, .053), (.90, .27)]), (.72, [(0, 0, .12), (.42, .034, .03), (.74, .18, .02), (.90, .315)])],
    muso_spigoli=creste((dict(p=[(0, .700), (.42, .697), (.73853, .729), (.88, .742)], forte=.022, su=.09, giu=.02), (.42, .73853), ()),
        (dict(p=[(.44, .3407), (.549, .36285), (.65412, .385), (.802, .42115), (.90, .4573)], forte=.0205, su=.09, giu=.02, sfuma=(.12, .09)), (.65412,), (-.032,))),
    cofano=[(0, .690), (.03, .716), (.07, .742), (.14, .772), (.28, .806), (.55, .846), (.90, .864), (1.2, .882), (1.35, .891), (1.6, .905)], cofano_bombe=.048,
    nervatura=[dict(davanti=.36, dietro=.617, alta=.028, alta_vetro=.026), dict(davanti=.12, dietro=.32, alta=.020, alta_vetro=.022)],
    tetto=[(1.15, .826), (1.35, .926), (1.6, 1.064), (1.85, 1.200), (2.1, 1.318), (2.30, 1.393), (2.5, 1.431), (2.72, 1.442), (3.0, 1.437), (3.25, 1.414), (3.5, 1.372), (3.72, 1.290), (3.90, 1.186), (4.02, 1.106), (4.12, 1.064), (4.25, 1.048), (4.45, 1.042), (4.66, 1.026)],
    coda=[(.10, .12), (.15, .070), (.20, .040), (.28, .016), (.38, .004), (.50, 0), (.60, .004), (.68, .016), (.76, .026), (.86, .024), (.94, .014), (1.00, .010), (1.06, .024), (1.10, .07), (1.3, .34)], coda_piega=dict(y=.530, alto=.018, fondo=.020), coda_curva=.15, coda_angolo=[(.2, .20), (.6, .20), (1.0, .17)],
    spigolo_coda=.020, smusso=[(-2.33, .035), (-1.6, .050), (-1.0, .060), (0, .060), (.4, .055), (.9, .055), (1.15, .080), (1.6, .11), (2.33, .12)],
    piega=dict(z=[(-2.25, .880), (-1.2, .868), (0, .846), (1.0, .820), (1.72, .790)], forte=.028, da=-2.20, a=1.70), solchi=[dict(z=[(-1.0, .40), (0, .37), (1.1, .35)], forte=-.010, alto=.070, da=-1.0, a=1.2, sfuma=.5)],
    cofano_filo=dict(d=[(.86, .070), (.95, .072), (1.3, .075), (1.75, .066), (1.99, .052)], punti=[('t', .755, 2.028, .03), ('t', .600, 2.130, .06), ('t', .42, 2.197, .08), ('t', .22, 2.213, .2), ('t', 0, 2.217)], punta=1.94, angolo=('t', .755, 2.028)),   # il taglio sta dietro la visiera: davanti resta una fascia di lamiera
    faro=None, faro_giunto=None, muso_giunto=44, muso_fuga=(.012, 0, .024), guidata=dict(muso=(.22, .571, .79, .84)), vicina=dict(muso=(.258, .463, .647, .80)),
    coperchio=[('t', 0, -1.700), ('t', .50, -1.680, .05), ('t', .640, -1.84, .06), ('t', .655, -2.18)],
    portellone=[('f', -2.05, .945, .02), ('f', -2.13, .76)], portellone_giu=[('r', .648, .70, .05), ('r', .600, .570, .05), ('r', 0, .560)],
    coda_fuga=(.30, -.03), lunotto=[('t', 0, -1.075), ('t', .47, -1.090, .04), ('t', .555, -1.57, .05), ('t', .30, -1.655, .2), ('t', 0, -1.668)],
    vetri=dict(sopra=[(-1.6, .070), (-1.0, .050), (-.3, .044), (.2, .042), (.6, .046), (1.0, .046)], coda=[(-1.62, .06), (-1.36, 0)], fine=(-1.52, -.36), filo=None, divisori=[(-1.005, .030)]),
    maniglie=[(.165, .800), (.175, .818)], specchio=dict(p=(.965, .965, .74), l=(.215, .125, .155)),
    muso_ap=[
        dict(q=[('d', 0, .195), ('d', .5, .195), ('f', 1.80, .205), ('f', 1.80, .14), ('d', 0, .14)], col=PLAST, tutto=1),
        dict(q=[('d', .042, .660, .008), ('d', .414, .666, .010), ('d', .416, .620, .012), ('d', .368, .558, .012), ('d', .068, .550, .010)], col=METALLO, giu=-.003, lontana=1),
        dict(q=[('d', .056, .650, .006), ('d', .402, .656, .008), ('d', .404, .624, .010), ('d', .360, .569, .010), ('d', .080, .561, .008)], col=BOCCA, giu=.030, ombra=.7, lontana=1, stecche=[(.590, .008), (.620, .008)], scol=GRIGLIA, freccia=.006),
        dict(q=[('d', 0, .625), ('d', .062, .625), ('d', .062, .608), ('d', 0, .608)], col=METALLO, giu=-.004, vicina=1),
        dict(q=[('d', 0, .328), ('d', .40, .328, .03), ('d', .595, .335, .02), ('d', .605, .296, .02), ('d', .52, .262, .04), ('d', 0, .252)], col=BOCCA, giu=.030, ombra=.8, lontana=1, fendi=(.540, .300, .024), stecche=[(.290, .012)], scol=GRIGLIA, fino=.48),   # una fessura sola, larga e sottile, che si assottiglia sotto la piega delle guance
    ], targa_ant=(.445, .055),
    fari=[dict(q=[('d', .425, .667, .006), ('d', .600, .686, .05), ('d', .790, .708, .02), ('f', 1.950, .738, .015), ('f', 2.020, .660, .04), ('d', .790, .600, .05), ('d', .650, .578, .05), ('d', .425, .622, .006)], fondo='antracite', giu=.036, pezzi=[dict(t='lente', p=(.575, .630), r=.034), dict(t='lente', p=(.722, .650), r=.036, lontana=1), dict(t='guida', arco=(.575, .636, (.054, .050), 200, 340), largo=.012), dict(t='guida', arco=(.724, .656, (.054, .054), 200, 340), largo=.012)])],
    faro_dentro=None,
    coda_ap=[
        dict(q=[('r', 0, .310), ('r', .58, .310, .03), ('r', .69, .265, .04), ('r', .72, .14), ('r', 0, .14)], col=PLAST, giu=.010, lontana=1),
        dict(q=[('r', .56, .400, .01), ('r', .78, .408, .01), ('r', .78, .385, .01), ('r', .57, .377, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
    ], targa_post=dict(y=.715, tasca=[('r', 0, .806), ('r', .285, .804, .02), ('r', .31, .645, .02), ('r', 0, .642)], pm=1, col=BIANCO, listello=None),
    fanali=[dict(q=[('r', .400, .915, .02), ('r', .642, .945, .01), ('r', .642, .755, .01), ('r', .455, .770, .03)], sporge=.010, pezzo=8, col=(110, 9, 14), strisce=[
            dict(q=[('r', .430, .892, .01), ('r', .628, .912, .01), ('r', .628, .884, .01), ('r', .440, .866, .01)], col=(230, 32, 38)), dict(q=[('r', .455, .826, .01), ('r', .628, .826, .01), ('r', .628, .800, .01), ('r', .466, .800, .01)], col=(224, 220, 216), pm=0)]),
        dict(q=[('r', .662, .947, .01), ('f', -2.06, .955, .03), ('f', -2.00, .925, .03), ('f', -2.11, .770, .04), ('r', .662, .755, .01)], sporge=.010, pezzo=0, col=(110, 9, 14), strisce=[
            dict(q=[('r', .676, .915, .01), ('f', -2.10, .922, .01), ('f', -2.12, .894, .01), ('r', .676, .887, .01)], col=(230, 32, 38)), dict(q=[('r', .676, .828, .01), ('f', -2.14, .830, .01), ('f', -2.155, .804, .01), ('r', .676, .802, .01)], col=(204, 88, 18), pm=20)])],
    scarico=[dict(x=.50, y=.240, z=.052, r=.036), dict(x=.405, y=.240, z=.038, r=.036)], ruota='incroci_l')
# ---- la terza casa: fluida. Niente pieghe, solo un incavo basso; bocca a farfalla quasi a terra con una lama in piedi, fari sottili, vetri a goccia, coda corta e alta
TRATTI['ofelia'] = variante(_v,
    cintura=[(-2.33, 1.005), (-1.78, 1.005), (-1.1, .982), (-.4, .950), (.3, .926), (.98, .905), (1.6, .846), (2.33, .70)],
    fianco=[(.11, .905), (.15, .938), (.20, .962), (.25, .972), (.31, .973), (.38, .972), (.48, .977), (.60, .990), (.70, .998), (.78, 1.0), (.85, .994), (.91, .976), (.97, .946), (1.03, .908), (1.2, .812), (1.35, .728), (1.46, .665), (1.65, .555)],
    tetto_ap=(), pianta=[(-2.33, .90), (-1.9, .972), (-1.35, 1.0), (-.6, .984), (.2, .980), (1.0, .990), (1.6, 1.004), (1.95, .966), (2.33, .83)],
    # il muso: un becco. In mezzo la prua sporge sopra la targa, che le sta sotto all'ombra; le guance scappano tonde e il cofano scende addosso alla punta senza orlo, con due pieghe a V
    muso=[(.10, .13), (.14, .075), (.18, .046), (.23, .026), (.30, .014), (.36, .007), (.42, .002), (.46, 0), (.50, .008), (.56, .027), (.61, .050), (.66, .084), (.71, .13), (.77, .20), (.90, .42)],
    muso_curva=(.035, 2), muso_angolo=[(.2, .13), (.5, .16), (.8, .20)],
    muso_pianta=[(.20, [(0, .012, .10), (.30, .034, .08), (.64, .100, .05), (.88, .26)]), (.385, [(0, .010, .10), (.30, .040, .08), (.66, .114, .06), (.88, .28)]), (.45, [(0, -.034, .035), (.17, .024, .06), (.64, .120, .07), (.88, .30)]), (.56, [(0, -.028, .04), (.15, .028, .06), (.62, .130, .08), (.88, .32)]), (.68, [(0, -.010, .06), (.12, .026, .08), (.60, .150, .10), (.86, .37)])],
    muso_spigoli=creste((dict(p=[(0, .412), (.2235, .425), (.46, .478), (.63154, .497), (.90, .508)], forte=.026, su=.12, giu=.018), (.2235, .63154), (-.030, .050))),
    cofano=[(0, .590), (.04, .640), (.10, .690), (.22, .744), (.45, .802), (.76, .854), (1.08, .892), (1.35, .920), (1.6, .944)], cofano_bombe=.070, nervatura=dict(davanti=.13, dietro=.515, alta=.024, alta_vetro=.012),
    tetto=[(1.15, .826), (1.35, .924), (1.6, 1.062), (1.85, 1.198), (2.1, 1.316), (2.30, 1.393), (2.5, 1.431), (2.70, 1.442), (3.0, 1.432), (3.25, 1.400), (3.5, 1.346), (3.75, 1.258), (3.98, 1.160), (4.13, 1.106), (4.27, 1.084), (4.48, 1.080), (4.66, 1.076)],
    coda=[(.10, .11), (.15, .060), (.20, .032), (.28, .010), (.36, 0), (.46, .004), (.58, .020), (.68, .042), (.78, .060), (.88, .062), (.96, .046), (1.02, .024), (1.07, .010), (1.11, .02), (1.3, .30)], coda_piega=None, coda_curva=.23, coda_angolo=[(.2, .26), (.6, .28), (1.0, .24)],
    spigolo_coda=.022, smusso=[(-2.33, .040), (-1.6, .060), (-1.0, .070), (0, .065), (.4, .055), (.9, .055), (1.15, .085), (1.6, .13), (2.33, .14)],
    piega=dict(z=[(-1.4, .70), (1.6, .70)], forte=0, da=-1.3, a=1.5), solchi=[dict(z=[(-1.1, .40), (0, .40), (1.2, .45)], forte=-.024, alto=.100, da=-1.05, a=1.25, sfuma=.45)],
    cofano_filo=dict(d=[(.86, .070), (1.3, .085), (1.80, .100)], punti=[('t', .73, 1.93, .10), ('t', .60, 2.03, .10), ('t', .38, 2.125, .08), ('t', .18, 2.18, .10), ('t', 0, 2.205)], punta=1.74, angolo=('t', .60, 2.03)),
    faro=None, faro_giunto=None, faro_dentro=None, muso_fuga=(.012, 0, .024), guidata=dict(muso=(.22, .28, .345, .55, .62, .70, .79, .84)), vicina=dict(muso=(.30, .37, .40, .44, .48, .56, .67, .80)),
    coperchio=[('t', 0, -1.800), ('t', .50, -1.780, .05), ('t', .625, -1.90, .06), ('t', .640, -2.18)],
    portellone=[('f', -2.02, .975, .02), ('f', -2.09, .86)], portellone_giu=[('r', .600, .80, .05), ('r', .54, .640, .06), ('r', 0, .625)],
    coda_fuga=(.24, -.10), lunotto=[('t', 0, -1.060), ('t', .46, -1.075, .04), ('t', .545, -1.66, .06), ('t', .30, -1.760, .2), ('t', 0, -1.775)],
    vetri=dict(sopra=[(-1.6, .064), (-1.0, .052), (-.3, .044), (.2, .042), (.6, .046), (1.0, .046)], coda=[(-1.50, .13), (-1.12, 0)], filo=None, divisori=[(-1.010, .030)]),
    maniglie=[(.165, .830), (.175, .850)], specchio=dict(p=(.965, .965, .74), l=(.200, .140, .175)),
    muso_ap=[
        dict(q=[('d', 0, .185), ('d', .5, .185), ('f', 1.80, .195), ('f', 1.80, .14), ('d', 0, .14)], col=PLAST, tutto=1),
        dict(q=[('d', .325, .398, .03), ('d', .50, .446, .06), ('d', .735, .466, .03), ('d', .770, .385, .05), ('d', .665, .262, .05), ('d', .365, .236, .03)], col=(44, 46, 50), giu=.028, ombra=.7, lontana=1, rombi=(.092, .056, .0065)),   # le due prese a pinna: strette verso la targa, alte verso la ruota
        dict(q=[('d', 0, .258), ('d', .300, .258, .012), ('d', .285, .216, .012), ('d', 0, .214)], col=BOCCA, giu=.030, ombra=.7, lontana=1),   # e in mezzo, sotto la targa, una fessura
        dict(q=[('d', 0, .429), ('d', .2235, .4413), ('d', .46, .4938), ('d', .60, .5081), ('d', .77, .5125), ('d', .60, .5016), ('d', .46, .4838), ('d', .2235, .4303), ('d', 0, .417)], col=METALLO, giu=-.003, vicina=1),   # il filo chiaro sul becco, che sulla guancia muore a punta
    ], targa_ant=(.328, .055),
    fari=[dict(q=[('d', .305, .588, .005), ('d', .56, .656, .10), ('d', .70, .684, .05), ('f', 1.815, .738, .012), ('f', 1.880, .676, .03), ('d', .745, .590, .05), ('d', .56, .566, .08)], fondo='antracite', giu=.034, pezzi=[dict(t='lente', p=(.540, .614), r=.034, lati=12), dict(t='lente', p=(.645, .634), r=.034, lati=12),
        dict(t='guida', lungo=(('d', .325, .585), ('f', 1.840, .700), ('d', .56, .572)), dentro=.011, largo=.013, lontana=1), dict(t='zona', linea=[('f', 1.878, .56), ('f', 1.836, .78)], lato='fuori', fondo='ambra', giu=.012)])],
    coda_ap=[
        dict(q=[('r', 0, .345), ('r', .50, .330, .10), ('r', .70, .265, .05), ('r', .73, .14), ('r', 0, .14)], col=PLAST, giu=.012, lontana=1),
        dict(q=[('r', 0, .922), ('r', .385, .922), ('r', .385, .882), ('r', 0, .882)], col=LUCIDO, giu=.002, vicina=1),   # una lista nera, e dentro il filo rosso che unisce i fanali: si legge anche sul rosso
        dict(q=[('r', 0, .914), ('r', .385, .914), ('r', .385, .890), ('r', 0, .890)], pm=3, col=(214, 22, 30), giu=-.001, lontana=1),
    ], targa_post=dict(y=.745, tasca=[('r', 0, .815), ('r', .30, .813, .02), ('r', .318, .678, .03), ('r', 0, .674)], pm=1, col=BIANCO, listello=None),
    fanali=[dict(q=[('r', .36, .902, .01), ('r', .60, .945, .03), ('f', -2.02, .985, .02), ('f', -1.98, .955, .02), ('f', -2.07, .875, .04), ('r', .60, .845, .04)], sporge=.010, pezzo=0, col=(104, 8, 13), lontano=(196, 18, 26), strisce=[
            dict(lungo=(('r', .40, .905), ('f', -2.03, .982)), da=.009, a=.046, col=(236, 34, 40)), dict(q=[('r', .64, .885, .01), ('f', -2.10, .915, .01), ('f', -2.12, .893, .01), ('r', .64, .862, .01)], col=(204, 88, 18), pm=20)])],
    scarico=[dict(x=.52, y=.225, z=.068, r=.040, doppio=1)], ruota_dentro=(.128, .112), ruota='doppie_l')
# ---- le versioni cattive: più basse e più larghe, con un'altra faccia
# la prima: nera e larga, senza cromo. Due nervature sul cofano, bocca più alta, presa bassa a trapezio fra due lame, labbro sul baule, fascia nera con quattro uscite a trapezio
TRATTI['velluto_s'] = variante(TRATTI['signora'], archi=(.012, .032, .042), larga_ruota=(.235, .25), ruota_dentro=(.118, .125), luce=.034, gonna=dict(y=.245, fuori=.040, netta=1), porta=dict(y=.300), sottoporta=(.249, .247),
    # la cupola della sorella scavata sotto da due cunei scuri con un ciglio che fa ombra; il labbro davanti è alto in mezzo e a tre quarti scende di un gradino
    muso=[(.10, .07), (.13, .020), (.155, -.006), (.185, -.012), (.21, .004), (.24, .012), (.29, .008), (.34, .014), (.42, .032), (.50, .050), (.58, .068), (.64, .080), (.69, .090), (.73, .101), (.77, .124), (.82, .185), (.90, .36)],
    muso_pianta=[(.18, [(0, 0, .10), (.47, .026, .02), (.706, .070, .03), (.925, .19)]), (.32, [(0, 0, .10), (.37, .011, .02), (.626, .070, .03), (.925, .175)]), (.46, [(0, -.004, .12), (.42, .006, .03), (.624, .048, .03), (.925, .20)]), (.64, [(0, -.014, .14), (.43, 0, .03), (.79, .122, .04), (.925, .235)]), (.74, [(0, -.014, .14), (.43, .002, .03), (.81, .150, .04), (.925, .27)])],
    faro=[('f', 1.948, .728, .05), ('d', .790, .664, .07), ('d', .620, .606, .08), ('d', .464, .616, .015)],
    muso_spigoli=creste((dict(p=[(.41, .3752), (.521, .4041), (.62714, .433), (.753, .45523), (.855, .47747), (.93, .4997)], forte=.024, su=.092, giu=.023, sfuma=(.12, .06)), (.62714,), (-.035, .0489)),
        (dict(p=[(0, .290), (.39452, .289), (.4792, .288)], forte=.018, su=.02, giu=.047, sfuma=(0, .023)), (.39452,), (-.059,))),
    cofano=[(0, .640), (.03, .692), (.07, .730), (.14, .768), (.28, .806), (.55, .846), (.90, .878), (1.2, .902), (1.35, .912), (1.6, .928)], nervatura=[dict(davanti=.40, dietro=.567, alta=.028, alta_vetro=.018), dict(davanti=.20, dietro=.247, alta=.018, alta_vetro=.016)],
    muso_ap=[
        dict(q=[('d', 0, .174), ('d', .5, .174), ('f', 1.80, .186), ('f', 1.80, .14), ('d', 0, .14)], col=LUCIDO, tutto=1),
        dict(q=[('d', 0, .742), ('d', .32, .732, .05), ('d', .412, .690, .05), ('d', .378, .470, .07), ('d', 0, .454)], col=LUCIDO, giu=-.004, lontana=1),
        dict(q=[('d', 0, .727), ('d', .312, .717, .045), ('d', .393, .681, .04), ('d', .361, .486, .06), ('d', 0, .471)], col=BOCCA, giu=.040, ombra=.8, lontana=1, stecche=[(.672, .009), (.553, .009), (.517, .009)], scol=GRIGLIA),
        dict(q=[('d', 0, .625), ('d', .388, .618), ('d', .380, .584), ('d', 0, .586)], pm=1, mpm=1, col=BIANCO, giu=-.002, vicina=1),
        dict(ovale=(0, .605, .028, .028), col=LUCIDO, giu=-.008),
        dict(ovale=(.112, .604, .028, .028), col=LUCIDO, giu=-.008),
        dict(q=[('d', 0, .360), ('d', .37, .358, .02), ('d', .385, .320, .02), ('d', .33, .306, .02), ('d', 0, .308)], col=BOCCA, giu=.045, ombra=.85, lontana=1),
        dict(q=[('d', .450, .345, .02), ('d', .485, .362, .03), ('d', .66, .407, .10), ('d', .845, .443, .02), ('d', .840, .290, .04), ('d', .78, .226, .03), ('d', .565, .228, .02), ('d', .470, .285, .02)], col=BOCCA, giu=.040, ombra=.85, lontana=1),   # il cuneo sotto il ciglio
        dict(q=[('d', .520, .318, .01), ('d', .835, .352, .01), ('d', .835, .334, .01), ('d', .528, .298, .01)], pm=1, mpm=1, col=BIANCO, giu=.004, vicina=1),
    ], targa_ant=(.405, .055),
    faro_dentro=dict(fondo='antracite', giu=.036, pezzi=[dict(t='lente', p=(.560, .666), r=.042, lontana=1), dict(t='cubi', linea=[('d', .640, .680), ('d', .770, .708)], n=3, lato=(.017, .054), inclina=20, lontana=1), dict(t='guida', lungo=(('t', .470, 2.174), ('t', .595, 2.090)), dentro=.014, largo=.013), dict(t='guida', lungo=(('t', .628, 2.068), ('t', .744, 1.948)), dentro=.014, largo=.013)]),
    vetri=dict(filo=None), specchio=dict(col=LUCIDO),
    coda_ap=[
        dict(q=[('r', 0, .345), ('r', .66, .345, .04), ('r', .775, .300, .03), ('r', .79, .14), ('r', 0, .14)], col=LUCIDO, giu=.012, lontana=1),
        dict(q=[('r', .350, .300, .015), ('r', .470, .300, .015), ('r', .455, .215, .015), ('r', .335, .215, .015)], copie=[(0, 0), (.150, 0)], col=METALLO, giu=-.014, vicina=1),
        dict(q=[('r', .361, .290, .012), ('r', .458, .290, .012), ('r', .445, .225, .012), ('r', .348, .225, .012)], copie=[(0, 0), (.150, 0)], col=NERO, giu=.04, vicina=1),
        dict(q=[('r', .735, .560, .01), ('f', -2.03, .560, .01), ('f', -2.04, .440, .01), ('r', .750, .420, .01)], col=BOCCA, giu=.020, ombra=.6, vicina=1),
    ], estrattore=None, targa_post=dict(listello=None), alette=(.0, .12, .24), alette_su=.300,
    fianco_ap=[dict(q=[('f', 1.02, .690, .01), ('f', .915, .700, .01), ('f', .915, .672, .01), ('f', 1.02, .662, .01)], col=LUCIDO, giu=.006, vicina=1)],
    ruota='sette_s', vicina=dict(muso=(.539, .584, .746, .80)), guidata=dict(muso=(.53, .58, .63, .68, .74, .79, .84), torce=6., tol=.005, corda=.018, file=(.290, .36, .42, .52, .62, .72, .95)), lontana=dict(piatta=True, tol=.040), ala=dict(tipo='labbro', x=.60, lungo=.035, alto=.030, largo=.12, col=LUCIDO))
# la seconda: parafanghi gonfi, gobba sul cofano, tre bocche profonde e fessure nere, feritoia sul parafango, tetto nero (voce tettoNero in js/vehicles.js), labbro, quattro scarichi tondi, pinze azzurre
TRATTI['vaniglia_s'] = variante(TRATTI['vaniglia'], archi=(.016, .046, .056), larga_ruota=(.24, .26), ruota_dentro=(.110, .116), luce=.034, gonna=dict(y=.235, fuori=.044, netta=1), porta=dict(y=.300), sottoporta=(.239, .237),
    # l'orlo e i fari della sorella, ma la faccia sta ritta fino in basso: una mensola sola a M sopra le tre bocche, poi una lama in piedi per angolo
    gobbe=[dict(x=0, piatta=.14, largo=.26, alta=[(.95, 0), (1.35, .036), (1.75, .034), (2.12, 0)])], nervatura=[dict(davanti=.38, dietro=.637, alta=.026, alta_vetro=.018)], cofano=[(0, .690), (.03, .716), (.07, .742), (.14, .772), (.28, .806), (.55, .846), (.90, .874), (1.2, .906), (1.35, .922), (1.6, .946)],
    muso=[(.10, .07), (.13, .022), (.155, 0), (.185, -.004), (.21, .008), (.25, .022), (.30, .026), (.36, .034), (.44, .036), (.52, .028), (.58, .017), (.64, .006), (.69, 0), (.73, .010), (.76, .036), (.80, .10), (.86, .22), (.92, .36)],
    muso_pianta=[(.20, [(0, 0, .12), (.383, .014, .04), (.797, .096, .015), (.93, .205)]), (.32, [(0, 0, .12), (.383, .017, .04), (.797, .110, .015), (.93, .212)]), (.44, [(0, 0, .12), (.383, .019, .04), (.797, .120, .015), (.93, .22)]), (.575, [(0, 0, .12), (.383, .024, .04), (.797, .136, .02), (.93, .238)]), (.72, [(0, 0, .12), (.383, .037, .04), (.787, .200, .02), (.93, .315)])],
    muso_spigoli=creste((dict(p=[(0, .692), (.383, .713), (.78736, .737), (.90, .742)], forte=.024, su=.09, giu=.016), (.383, .78736), ()),
        (dict(p=[(0, .312), (.383, .321), (.614, .368), (.81, .4317)], forte=.026, su=.095, giu=.023, sfuma=(.08, .11), curva=.06), (.383,), (-.035, .095))),
    muso_ap=[
        dict(q=[('d', 0, .160), ('d', .5, .160), ('f', 1.80, .176), ('f', 1.80, .14), ('d', 0, .14)], col=LUCIDO, tutto=1),
        dict(q=[('d', .036, .664, .008), ('d', .418, .670, .010), ('d', .420, .616, .012), ('d', .368, .536, .012), ('d', .062, .530, .010)], col=LUCIDO, giu=-.003, lontana=1),
        dict(q=[('d', .050, .654, .006), ('d', .406, .660, .008), ('d', .408, .620, .010), ('d', .360, .547, .010), ('d', .074, .541, .008)], col=BOCCA, giu=.034, ombra=.8, lontana=1, stecche=[(.572, .009), (.612, .009)], scol=ANTRACITE, freccia=.006),
        dict(q=[('d', 0, .620), ('d', .058, .620), ('d', .058, .596), ('d', 0, .596)], col=LUCIDO, giu=-.004, solo='minuti'),
        dict(q=[('d', 0, .290), ('d', .395, .290, .015), ('d', .370, .206, .02), ('d', 0, .202)], col=BOCCA, giu=.045, ombra=.85, lontana=1, stecche=[(.232, .010), (.260, .010)], scol=GRIGLIA),
        dict(q=[('d', .535, .298, .015), ('d', .765, .398, .02), ('d', .768, .270, .03), ('d', .700, .222, .03), ('d', .555, .212, .02)], col=BOCCA, giu=.040, ombra=.85, lontana=1), dict(q=[('d', .548, .274), ('d', .768, .280), ('d', .768, .268), ('d', .548, .262)], col=GRIGLIA, giu=.018, solo='minuti'),
        dict(q=[('d', .826, .415, .008), ('d', .850, .418, .008), ('d', .852, .225, .008), ('d', .828, .215, .008)], col=BOCCA, giu=.022, ombra=.6, solo='minuti'),   # la fessura in piedi dietro la lama
    ], targa_ant=(.455, .055),
    fari=[dict(q=[('d', .425, .667, .006), ('d', .600, .686, .05), ('d', .790, .708, .02), ('f', 1.950, .738, .015), ('f', 2.020, .660, .04), ('d', .790, .600, .05), ('d', .650, .578, .05), ('d', .425, .622, .006)], fondo='nero', giu=.036, pezzi=[dict(t='lente', p=(.530, .641), r=.026, ghiera=None), dict(t='lente', p=(.636, .640), r=.030, ghiera=None, lontana=1), dict(t='lente', p=(.752, .658), r=.030, ghiera=None, lontana=1), dict(t='guida', arco=(.600, .655, (.110, .062), 200, 335), largo=.012), dict(t='guida', arco=(.756, .664, (.052, .056), 200, 340), largo=.012)])],
    fianco_ap=[dict(q=[('f', 1.085, .735, .01), ('f', .925, .720, .01), ('f', .925, .640, .01), ('f', .985, .655, .01)], col=BOCCA, giu=.018, ombra=.5, vicina=1)],
    coda_ap=[
        dict(q=[('r', 0, .395), ('r', .33, .395, .03), ('r', .40, .335, .03), ('r', .64, .335, .03), ('r', .74, .280, .04), ('r', .76, .14), ('r', 0, .14)], col=LUCIDO, giu=.012, lontana=1),
        dict(ovale=(.535, .255, .044, .044), col=(128, 130, 134), vicina=1), dict(ovale=(.418, .255, .044, .044), col=(128, 130, 134), vicina=1),
        dict(q=[('r', .60, .455, .01), ('r', .80, .470, .01), ('r', .80, .445, .01), ('r', .61, .430, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        dict(q=[('r', .74, .425, .01), ('f', -2.04, .425, .01), ('f', -2.06, .280, .02), ('r', .775, .255, .01)], col=BOCCA, giu=.022, ombra=.6, vicina=1),
    ], alette=(.0, .13, .25), alette_su=.365, specchio=dict(col=LUCIDO), scarico=[dict(x=.535, y=.255, z=.050, r=.045, doppio=1, vicina=1), dict(x=.418, y=.255, z=.034, r=.045, doppio=1, vicina=1)],
    ruota='incroci_s', vicina=dict(muso=(.20, .48, .64, .80)), guidata=dict(muso=(.185, .215, .27, .532, .597, .79, .84), torce=7., tol=.0062, corda=.021, file=(.279, .36, .42, .52, .62, .72, .95)), lontana=dict(piatta=True, tol=.040), ala=dict(tipo='labbro', x=.62, lungo=.030, alto=.026, largo=.12))
# la terza: due feritoie oblique sul cofano, sfogo sul parafango, sotto il becco una bocca nera sola da guancia a guancia con la targa dentro e due lame in tinta, labbro nero, estrattore con quattro scarichi, cerchi scuri, pinze gialle
TRATTI['ofelia_s'] = variante(TRATTI['ofelia'], fanali=[{**TRATTI['ofelia']['fanali'][0], 'col': (58, 8, 12)}], archi=(.012, .036, .046), larga_ruota=(.235, .26), ruota_dentro=(.126, .124), luce=.034, gonna=dict(y=.230, fuori=.036, netta=1), porta=dict(y=.295), sottoporta=(.234, .232),
    # lo stesso becco, ma lo spigolo sotto diventa un sopracciglio che esce di tre dita sopra la bocca, la guancia si ferma a uno spigolo in piedi e il labbro sotto sporge staccato
    muso=[(.10, .06), (.13, .010), (.155, -.020), (.18, -.026), (.202, -.004), (.23, .020), (.30, .016), (.36, .008), (.42, .002), (.46, 0), (.50, .008), (.56, .027), (.61, .050), (.66, .084), (.71, .13), (.77, .20), (.90, .42)],
    muso_pianta=[(.18, [(0, .012, .10), (.30, .030, .08), (.72, .092, .03), (.925, .25)]), (.385, [(0, .012, .10), (.30, .040, .08), (.72, .112, .03), (.925, .265)]), (.45, [(0, -.032, .035), (.17, .025, .06), (.70, .126, .04), (.925, .29)]), (.56, [(0, -.027, .04), (.15, .028, .06), (.64, .134, .06), (.925, .33)]), (.68, [(0, -.010, .06), (.12, .026, .08), (.61, .150, .10), (.92, .38)])],
    muso_spigoli=creste((dict(p=[(0, .414), (.21212, .433), (.46, .494), (.66163, .521), (.90, .514)], forte=.032, su=.11, giu=.018, sfuma=(.10, .06)), (.21212, .66163), (-.030, .050))),
    cofano_ap=[dict(q=[('t', .30, 1.62, .01), ('t', .44, 1.44, .01), ('t', .49, 1.44, .01), ('t', .37, 1.64, .01)], col=BOCCA, giu=.018)],
    muso_ap=[
        dict(q=[('d', 0, .204), ('d', .5, .204), ('f', 1.80, .216), ('f', 1.80, .14), ('d', 0, .14)], col=LUCIDO, tutto=1),
        dict(q=[('d', 0, .400), ('d', .290, .400), ('d', .290, .236), ('d', 0, .236)], col=LUCIDO, giu=.006, lontana=1),   # il mezzo della bocca, dove sta la targa
        dict(q=[('d', .290, .402), ('d', .47, .462, .05), ('d', .690, .490, .02), ('d', .722, .470, .02), ('d', .690, .270, .03), ('d', .62, .236, .03), ('d', .290, .236)], col=(40, 42, 46), giu=.030, ombra=.8, lontana=1, rombi=(.114, .068, .0065)),
        dict(q=[('d', .560, .476), ('d', .592, .480), ('d', .562, .236), ('d', .524, .236)], pm=1, mpm=1, col=BIANCO, giu=.004, vicina=1),   # la lama in tinta che taglia la bocca prima dell'angolo
        dict(q=[('d', 0, .432), ('d', .21212, .4503), ('d', .46, .5079), ('d', .60, .5269), ('d', .82, .5265), ('d', .60, .5199), ('d', .46, .4979), ('d', .21212, .4383), ('d', 0, .419)], col=LUCIDO, giu=-.003, vicina=1),   # un filo nero lucido sul ciglio, dove la sorella ce l'ha chiaro
    ], targa_ant=(.324, .055),
    fari=[dict(q=TRATTI['ofelia']['fari'][0]['q'], fondo='nero', giu=.034, pezzi=[dict(t='lente', p=(.560, .620), rx=.062, ry=.013, quadro=5), dict(t='lente', p=(.575, .590), rx=.062, ry=.013, quadro=5),
        dict(t='guida', lungo=(('d', .345, .603), ('f', 1.850, .716), ('d', .56, .655)), dentro=.012, largo=.012), dict(t='cubi', linea=[('d', .470, .616), ('d', .690, .660)], n=2, lato=(.095, .017), solo='lontana', lontana=1), dict(t='guida', linea=[('d', .690, .592), ('d', .728, .690)], largo=.013), dict(t='zona', linea=[('f', 1.876, .56), ('f', 1.840, .78)], lato='fuori', fondo='ambra', giu=.012)])],
    fianco_ap=[dict(q=[('f', 1.09, .640, .01), ('f', .960, .715, .02), ('f', .905, .700, .01), ('f', 1.00, .590, .01)], col=BOCCA, giu=.020, ombra=.5, vicina=1)],
    coda_ap=TRATTI['ofelia']['coda_ap'][1:] + [dict(q=[('r', .765, .585, .01), ('r', .800, .590, .01), ('r', .790, .400, .01), ('r', .745, .385, .01)], col=BOCCA, giu=.022, ombra=.6, vicina=1),
        dict(ovale=(.585, .238, .040, .040), col=(128, 130, 134), vicina=1), dict(ovale=(.480, .238, .040, .040), col=(128, 130, 134), vicina=1)],
    estrattore=dict(q=[('r', 0, .400), ('r', .42, .392, .05), ('r', .56, .320, .05), ('r', .74, .285, .04), ('r', .76, .13), ('r', 0, .13)], giu=.10, pinne=(.0, .15, .30), fuori=.02, col=NERO, pcol=PLAST),
    specchio=dict(col=LUCIDO), scarico=[dict(x=.585, y=.238, z=.085, r=.040, doppio=1, vicina=1), dict(x=.480, y=.238, z=.058, r=.040, doppio=1, vicina=1)],
    ruota='doppie_s', guidata=dict(torce=6., tol=.005, corda=.018, file=(.274, .36, .42, .52, .62, .72, .95)), lontana=dict(piatta=True, tol=.040), ala=dict(tipo='labbro', x=.62, lungo=.040, alto=.030, largo=.13, col=LUCIDO))
