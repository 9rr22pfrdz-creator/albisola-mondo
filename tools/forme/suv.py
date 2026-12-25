# Scocca `suv`: crossover medio, cinque porte (Colle) e la stessa in servizio (Pattuglia). Compatta sulle punte dei piedi: cintura alta, spalla gonfia sopra la ruota dietro,
# archi, soglie e paraurti bassi di plastica nera, barre sul tetto. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
import math
from auto_tinte import *
GREZZO, PIASTRA, BARRA = (42, 44, 48), (150, 153, 157), (176, 179, 183)   # plastica non verniciata; piastre basse e traverse della mascherina; barre sul tetto
SHAPES = {
    'suv': dict(L=4.42, W=.915, hh=.99, hb=1.11, hr=1.64, dA=1.19, dB=2.13, eC=.67, eD=.15, yD=1.12, fa=.88, ra=.88, wr=.348, y0=.21, tw=.72, nose=.2, tail=.16, bz=-.11, zf=.90, zd=-1.32, clad=True, rails=True),
}
FARO = [('d', .415, .862, .006), ('d', .600, .878, .04), ('d', .740, .894, .03), ('f', 1.80, .936, .012), ('f', 1.88, .850, .03), ('d', .780, .770, .04), ('d', .600, .742, .02), ('d', .505, .795, .03)]   # il contorno del faro, uguale per le due
TONDO = lambda r: [('d', round(.700 + r * math.cos(a), 4), round(.446 + .96 * r * math.sin(a), 4)) for a in [math.pi * (.25 + i / 8) for i in range(16)]]   # il fendinebbia tondo, a sedici lati; nel modello vicino ne restano otto (lo dice `fine`), e un ovale coi suoi pezzi pesa quattro volte tanto
TRATTI = {
    'suv': dict(
        base=dict(y0=.21, hr=1.64), vetro_lontano=0,
        cintura=[(-2.2, 1.215), (-1.6, 1.180), (-1.1, 1.150), (-.11, 1.105), (.5, 1.080), (1.02, 1.055), (2.2, .96)],
        fianco=[(.17, .90), (.21, .930), (.26, .955), (.31, .970), (.37, .976), (.46, .979), (.58, .988), (.70, .998), (.78, 1.0), (.86, .996), (.93, .980), (1.0, .948), (1.06, .912), (1.2, .842), (1.35, .762), (1.47, .692), (1.65, .57)],
        pianta=[(-2.21, .925), (-1.8, .972), (-1.33, 1.0), (-.4, .994), (.5, .992), (1.2, .985), (1.7, .955), (2.21, .88)],
        pianta_alta=[(-2.2, .785), (-1.75, .868), (-1.3, .936), (-.6, .985), (0, 1.0), (.5, .985), (1.0, .955), (1.5, .91)],
        # il davanti è a facce: il mezzo stretto, una faccia lunga di sbieco fino a uno spigolo quasi vivo, poi l'angolo. Il cofano finisce in un labbro a onda, più basso in mezzo e più alto sui fari; da sotto il faro una guancia tesa scende verso la bocca bassa
        muso=[(.16, .15), (.20, .088), (.24, .050), (.30, .030), (.36, .026), (.42, .021), (.48, .012), (.54, .004), (.60, 0), (.68, .010), (.76, .032), (.83, .050), (.88, .062), (.91, .078), (.94, .115), (.98, .200), (1.03, .330)],
        muso_curva=(.03, 2), muso_angolo=[(.2, .10), (.5, .12), (.9, .14)],
        muso_pianta=[
            (.24, [(0, 0, .12), (.48, .036, .04), (.735, .118, .025), (.915, .262)]),
            (.50, [(0, 0, .12), (.40, .032, .03), (.710, .128, .018), (.915, .285)]),
            (.72, [(0, 0, .10), (.30, .024, .03), (.700, .140, .018), (.915, .290)]),
            (.92, [(0, 0, .10), (.30, .022, .03), (.705, .165, .025), (.910, .340)])],
        muso_spigoli=creste(
            (dict(p=[(0, .888), (.28, .894), (.60, .918), (.90, .950)], forte=.028, su=.10, giu=.012), (), (-.012,)),   # il labbro a onda del cofano
            (dict(p=[(.24, .606), (.46, .662), (.70, .714), (.92, .765)], forte=.030, su=.03, giu=.19, sfuma=(.16, .08)), (), (-.022,))),   # la guancia: sopra è spalla, sotto rientra e si spegne piano sul fendinebbia (un versante piano, col piede netto a metà guancia, ci lasciava tre ammaccature)
        muso_fuga=(.012, 0, .024),
        cofano=[(0, .820), (.04, .880), (.08, .922), (.14, .956), (.24, .984), (.42, 1.010), (.70, 1.038), (1.00, 1.060), (1.19, 1.072), (1.5, 1.09)],
        cofano_bombe=.070, nervatura=dict(davanti=.36, dietro=.60, alta=.030, alta_vetro=.022),
        tetto=[(.98, .935), (1.19, 1.080), (1.42, 1.240), (1.66, 1.398), (1.88, 1.522), (2.08, 1.598), (2.3, 1.626), (2.6, 1.638), (2.95, 1.640), (3.3, 1.626), (3.55, 1.605), (3.75, 1.578), (4.3, 1.47)],
        tetto_bombe=.050, vetro_curva=.17,
        coda=[(.17, .19), (.21, .125), (.26, .070), (.34, .026), (.44, .004), (.54, 0), (.64, .006), (.72, .016), (.85, .030), (1.0, .048), (1.08, .070), (1.15, .118), (1.30, .262), (1.45, .412), (1.6, .565)],
        coda_piega=dict(y=.640, alto=.024, fondo=.014), coda_curva=.13, coda_angolo=[(.2, .22), (.6, .22), (1.0, .20), (1.15, .15), (1.5, .11)],
        smusso=[(-2.2, .06), (-1.3, .07), (0, .07), (.3, .058), (.8, .055), (1.0, .080), (1.4, .115), (2.2, .13)],
        archi=(.012, .024, .042), labbro=(.016, .007),
        piega=dict(z=[(-2.0, 1.010), (-1.3, .985), (-.5, .945), (.3, .915), (1.25, .880)], forte=.014, da=-2.02, a=1.35),
        solchi=[dict(z=[(-1.0, .500), (.85, .500)], forte=-.013, alto=.055, da=-1.00, a=.92, sfuma=.22)],   # basso, stretto e in piano come le file di punti: largo o di sbieco faceva macchie in mezzo alle porte
        fondo=.225,
        cofano_filo=dict(d=[(.9, .080), (1.3, .084), (1.70, .074)], punti=[('t', .735, 1.80, .05), ('t', .690, 1.890, .06), ('t', .600, 1.958, .10), ('t', .430, 2.040, .08), ('t', .22, 2.085, .2), ('t', 0, 2.088)], punta=1.70, angolo=('t', .690, 1.890)),
        montante=[(-2.2, .080), (0, .080), (.25, .058), (1.02, .056)],
        muso_giunto=50,
        # una freccia coricata: dritta sotto il labbro, la punta verso il mezzo, e gira sul fianco una spanna
        fari=[dict(q=FARO, fondo='fumo', giu=.034, pezzi=[
            dict(t='zona', linea=[('f', 1.915, .790), ('f', 1.862, .940)], lato='fuori', fondo='ambra', giu=.012),
            dict(t='lente', p=(.566, .812), r=.034, lati=12), dict(t='parabola', p=(.680, .834), r=.042, lati=12),
            dict(t='guida', linea=[('d', .458, .838), ('d', .600, .760, .03), ('d', .770, .790)], largo=.013, lontana=1)])],
        portellone=[('r', .585, 1.500), ('r', .640, 1.33, .1), ('r', .670, 1.135)], portellone_giu=[('r', .660, .90, .05), ('r', .650, .79, .05), ('r', .620, .690, .05), ('r', .50, .655, .08), ('r', 0, .648)],
        # il gomito spezzato della casa: una barra bassa sul portellone che allo spigolo scende di colpo
        fanale=[('r', .600, 1.085, .02), ('r', .375, 1.056, .012), ('r', .385, .985, .015), ('r', .630, .968, .02), ('r', .672, .800, .03), ('f', -2.03, .800, .04), ('f', -1.94, .955, .06), ('f', -1.715, 1.035, .012), ('f', -1.86, 1.105, .05), ('f', -1.93, 1.130, .02)],
        fanale_giunto=4, coda_giunto=134, coda_fuga=(.050, -.130), coda_paraurti=[('r', .600, .668), ('r', .72, .652)],
        fanale_dentro=dict(col=(104, 9, 14), anelli=(), strisce=[
            dict(q=[('r', .400, 1.042, .008), ('r', .690, 1.064, .02), ('f', -1.90, 1.066, .03), ('f', -2.02, .835, .008), ('f', -2.045, .835, .008), ('f', -1.96, 1.032, .03), ('r', .690, 1.036, .02), ('r', .400, 1.014, .008)], col=(226, 26, 32)),
            dict(q=[('r', .403, 1.008, .003), ('r', .530, 1.008, .003), ('r', .530, .982, .003), ('r', .403, .992, .003)], col=(224, 220, 216), pm=0, solo='minuti')]),
        lunotto=[('r', 0, 1.520), ('r', .45, 1.514, .1), ('r', .556, 1.490, .03), ('r', .655, 1.205, .035), ('r', .600, 1.160, .05), ('r', 0, 1.148)], tetto_fine=-1.54,
        vetri=dict(sopra=[(-1.7, .062), (-.3, .056), (.3, .052), (1.0, .052)], coda=[(-1.66, .03), (-1.26, 0)], cornice=(.013, .017), montante=.042, telaio=.013, specchio=.74, inclina=.13, barra=.040),
        porta=dict(y=.395, raggio=.06, arco=.065), maniglie=[(.165, .975), (.165, 1.005)],
        sottoporta=(.375, .375),
        specchio=dict(p=(.975, 1.150, .80), l=(.205, .160, .170)),
        muso_ap=[
            dict(q=[('d', 0, .492), ('d', .37, .492, .04), ('d', .520, .345, .06), ('d', .76, .392, .05), ('f', 1.80, .425), ('f', 1.60, .450), ('f', 1.60, .10), ('d', 0, .14)], col=GREZZO),   # la plastica sta bassa, e in mezzo sale a trapezio
            dict(q=[('d', 0, .452), ('d', .76, .396), ('f', 1.60, .450), ('f', 1.60, .10), ('d', 0, .14)], col=GREZZO, solo='lontana', lontana=1),
            dict(q=[('d', 0, .864), ('d', .372, .870, .010), ('d', .452, .790, .03), ('d', .255, .700, .04), ('d', 0, .690)], col=BOCCA, giu=.030, ombra=.7, lontana=1, stecche=[(.812, .018), (.752, .018)], scol=PIASTRA),
            dict(q=[('d', 0, .444), ('d', .345, .444, .03), ('d', .430, .345, .03), ('d', 0, .335)], col=NERO, giu=.030, ombra=.8, stecche=[(.392, .013)], scol=(60, 62, 66)),
            dict(q=TONDO(.064), col=METALLO, solo='minuti', fine=.8), dict(q=TONDO(.050), col=NERO, giu=.018, fine=.8), dict(q=TONDO(.034), pm=2, col=(226, 227, 229), giu=.010, fine=.6),   # il fendinebbia cerchiato
            dict(q=[('d', 0, .312), ('d', .42, .314, .02), ('d', .50, .292, .02), ('d', .42, .252, .02), ('d', 0, .248)], col=PIASTRA, giu=-.008, vicina=1),
            
        ], targa_ant=(.520, .055),
        coda_ap=[
            dict(q=[('r', 0, .648), ('r', .50, .655, .08), ('r', .600, .668), ('r', .72, .652), ('f', -1.95, .652), ('f', -1.50, .640), ('f', -1.50, .10), ('r', 0, .14)], col=GREZZO, lontana=1),
            dict(q=[('r', 0, .340), ('r', .42, .340, .02), ('r', .50, .315, .02), ('r', .40, .222, .03), ('r', 0, .218)], col=PIASTRA, giu=-.008, vicina=1),
            dict(q=[('r', .56, .515, .01), ('r', .74, .520, .01), ('r', .74, .482, .01), ('r', .58, .478, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.850, tasca=[('r', 0, .950), ('r', .285, .947, .02), ('r', .30, .782, .02), ('r', 0, .779)], listello=(.250, .926, .010, PLAST)),
        clad=dict(largo=.052, sporge=.012, col=GREZZO), barre=dict(col=BARRA, alte=.050, larghe=.036, dentro=.045),
        ala=dict(x=.575, davanti=.10, lungo=.20, scende=.012, h=.034, sotto=1.52, stop=.15),
        tergilunotto=dict(y=1.165, su=.02, l=.36), antenna=-1.36, sportellino=(-1.60, .905, .066),
        ruota='doppie5c', larga_ruota=.22, ruota_dentro=(.118, .100), luce=.050,
        guidata=dict(passo=1.65, anelli=(.030, .060, .110, .180, .265), file=(.26, .34, .44, .50, .56, .66, .95), muso=(.42, .50, .58, .82)), vicina=dict(muso=(.33, .56, .82)), lontana=dict(tol=.052, piatta=True, coda=(1.33,), versi=1),   # versi: sotto il labbro del cofano un triangolo si girava e da lontano restava un cuneo nero sopra il faro
        ),
}
# in servizio: vernice bianca, livrea sua (tagli obliqui blu che crescono verso la coda e uno verde acqua), barra dei lampeggianti, plastiche e ferro da flotta
BLU, ACQUA = (24, 58, 140), (40, 182, 168)
def taglio(z, largo, y0, y1, pende=.24): return [('f', z, y0), ('f', z - largo, y0), ('f', z - largo + pende * (y1 - y0) / .68, y1), ('f', z + pende * (y1 - y0) / .68, y1)]   # una fetta della fiancata coi lati che salendo vanno avanti
LIVREA = dict(
    fianco_ap=[
        dict(q=[('f', 1.70, .848, .01), ('f', .90, .800), ('f', -.42, .735), ('f', -.37, .905), ('f', .90, .902), ('f', 1.68, .872, .01)], col=BLU, vicina=1),
        dict(q=taglio(-.47, .17, .400, 1.080), col=BLU, vicina=1), dict(q=taglio(-.71, .13, .400, 1.092), col=BLU, vicina=1), dict(q=taglio(-.90, .060, .400, 1.102), col=ACQUA, vicina=1),
        dict(q=[('f', -1.02, .560), ('f', -.835, 1.112), ('f', -1.615, 1.150), ('f', -1.80, .650), ('f', -1.30, .650)], col=BLU, vicina=1),
        dict(q=[('f', 1.00, .82), ('f', -.42, .74), ('f', -1.70, .84), ('f', -1.62, 1.13), ('f', -.30, 1.06), ('f', 1.00, .90)], col=BLU, solo='lontana', lontana=1)],   # da lontano una sola macchia che cresce verso la coda
    cofano_ap=[dict(q=[('t', .275, 1.05), ('t', .520, 1.05), ('t', .330, 2.052), ('t', .235, 2.070)], col=BLU, solo='fuga'), dict(q=[('t', .205, 1.05), ('t', .248, 1.05), ('t', .216, 2.072), ('t', .182, 2.074)], col=ACQUA, solo='minuti')])
SHAPES['pattuglia'] = {**SHAPES['suv'], 'bar': True}
TRATTI['pattuglia'] = variante(TRATTI['suv'], **LIVREA,
    coda_ap=[*TRATTI['suv']['coda_ap'], dict(q=[('r', 0, .762), ('r', .600, .762), ('r', .600, .690), ('r', 0, .690)], col=BLU, vicina=1)],
    fari=[dict(q=FARO, fondo='antracite', giu=.034, pezzi=[   # stesso contorno, una parabola sola su fondo antracite: l'allestimento da flotta
        dict(t='zona', linea=[('f', 1.915, .790), ('f', 1.862, .940)], lato='fuori', fondo='ambra', giu=.012),
        dict(t='parabola', p=(.635, .826), r=.047, lati=14), dict(t='guida', linea=[('d', .458, .838), ('d', .600, .760, .03), ('d', .770, .790)], largo=.013, lontana=1)])],
    barra_luci=dict(z=-.28), barre=dict(lontana=0), maniglie=[(.165, .975), (.165, 1.005, BLU)], maniglia_col=NERO, specchio=dict(col=PLAST), ruota='servizio', antenna=-1.10)
CERCHI = {
    'servizio': dict(n=10, lati=16, mozzo=.62, dentro=.22, fuori=.34, tappo=.34, col=(58, 60, 64), lato=(30, 31, 33), bordo=(66, 68, 72), piatta=True, misure=dict(r=.348, larg=.22, quota=.66)),   # acciaio scuro, dieci fori, coprimozzo largo
    'doppie5c': dict(n=5, lati=16, coppia=.40, mozzo=.25, dentro=.165, fuori=.225, tappo=.15, col=(182, 185, 189), lato=(56, 58, 62), bordo=(190, 193, 197), misure=dict(r=.348, larg=.22, quota=.70)),   # cinque razze doppie, chiare
}
