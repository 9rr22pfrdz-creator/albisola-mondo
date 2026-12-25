# Scocca `suv`: crossover medio, cinque porte (Colle) e la stessa in servizio (Pattuglia). Compatta sulle punte dei piedi: cintura alta, spalla gonfia sopra la ruota dietro,
# archi, soglie e paraurti bassi di plastica nera, barre sul tetto. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
GREZZO, PIASTRA, BARRA = (42, 44, 48), (150, 153, 157), (176, 179, 183)   # plastica non verniciata; piastre basse e traverse della mascherina; barre sul tetto
SHAPES = {
    'suv': dict(L=4.42, W=.915, hh=.99, hb=1.11, hr=1.64, dA=1.19, dB=2.13, eC=.67, eD=.15, yD=1.12, fa=.88, ra=.88, wr=.348, y0=.21, tw=.72, nose=.2, tail=.16, bz=-.11, zf=.90, zd=-1.32, clad=True, rails=True),
}
TRATTI = {
    'suv': dict(
        base=dict(y0=.21, hr=1.64), vetro_lontano=0,
        cintura=[(-2.2, 1.215), (-1.6, 1.180), (-1.1, 1.150), (-.11, 1.105), (.5, 1.080), (1.02, 1.055), (2.2, .96)],
        fianco=[(.17, .90), (.21, .930), (.26, .955), (.31, .970), (.37, .976), (.46, .979), (.58, .988), (.70, .998), (.78, 1.0), (.86, .996), (.93, .980), (1.0, .948), (1.06, .912), (1.2, .842), (1.35, .762), (1.47, .692), (1.65, .57)],
        pianta=[(-2.21, .925), (-1.8, .972), (-1.33, 1.0), (-.4, .994), (.5, .992), (1.2, .985), (1.7, .955), (2.21, .88)],
        pianta_alta=[(-2.2, .785), (-1.75, .868), (-1.3, .936), (-.6, .985), (0, 1.0), (.5, .985), (1.0, .955), (1.5, .91)],
        muso=[(.16, .16), (.20, .10), (.24, .055), (.30, .022), (.38, .005), (.47, 0), (.60, .001), (.70, .008), (.78, .020), (.84, .040), (.90, .082), (.96, .165), (1.02, .30)],
        muso_curva=.185, muso_angolo=[(.2, .26), (.5, .30), (.9, .34)],
        cofano=[(0, .800), (.05, .868), (.11, .916), (.20, .956), (.34, .990), (.54, 1.018), (.80, 1.043), (1.19, 1.072), (1.5, 1.09)],
        cofano_bombe=.070, nervatura=dict(davanti=.36, dietro=.60, alta=.022),
        tetto=[(.98, .935), (1.19, 1.080), (1.42, 1.240), (1.66, 1.398), (1.88, 1.522), (2.08, 1.598), (2.3, 1.626), (2.6, 1.638), (2.95, 1.640), (3.3, 1.626), (3.55, 1.605), (3.75, 1.578), (4.3, 1.47)],
        tetto_bombe=.050, vetro_curva=.17,
        coda=[(.17, .19), (.21, .125), (.26, .070), (.34, .026), (.44, .004), (.54, 0), (.64, .006), (.72, .016), (.85, .030), (1.0, .048), (1.08, .070), (1.15, .118), (1.30, .262), (1.45, .412), (1.6, .565)],
        coda_piega=dict(y=.640, alto=.024, fondo=.014), coda_curva=.13, coda_angolo=[(.2, .22), (.6, .22), (1.0, .20), (1.15, .15), (1.5, .11)],
        smusso=[(-2.2, .06), (-1.3, .07), (0, .07), (.3, .058), (.8, .055), (1.0, .080), (1.4, .115), (2.2, .13)],
        archi=(.012, .024, .042), labbro=(.016, .007),
        piega=dict(z=[(-2.0, 1.010), (-1.3, .985), (-.5, .945), (.3, .915), (1.25, .880)], forte=.014, da=-2.02, a=1.35),
        solchi=[dict(z=[(-1.0, .500), (.85, .500)], forte=-.013, alto=.055, da=-1.00, a=.92, sfuma=.22)],   # basso, stretto e in piano come le file di punti: largo o di sbieco faceva macchie in mezzo alle porte
        fondo=.225,
        cofano_filo=dict(d=[(.9, .080), (1.3, .088), (1.62, .092)], punti=[('t', .705, 1.76, .1), ('t', .640, 1.88, .1), ('t', .545, 1.985, .08), ('t', .425, 2.050, .03), ('t', .22, 2.084, .2), ('t', 0, 2.096)], punta=1.62, angolo=('t', .425, 2.050)),
        montante=[(-2.2, .080), (0, .080), (.25, .058), (1.02, .056)],
        faro=[('f', 1.70, .958, .02), ('f', 1.815, .862, .06), ('f', 1.905, .700, .03), ('d', .770, .690, .03), ('d', .742, .800, .03), ('d', .440, .826, .015)], faro_giunto=1, muso_giunto=50,
        faro_dentro=dict(fondo='fumo', giu=.034, pezzi=[
            dict(t='zona', linea=[('f', 1.850, .770), ('f', 1.815, .930)], lato='fuori', fondo='ambra', giu=.012),
            dict(t='lente', p=(.545, .868), r=.032), dict(t='parabola', p=(.660, .878), r=.040),
            dict(t='guida', linea=[('d', .460, .838), ('d', .745, .812, .02), ('d', .785, .715)], largo=.012, lontana=1)]),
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
            dict(q=[('d', 0, .432), ('d', .50, .432, .05), ('d', .635, .590, .05), ('d', .76, .612, .03), ('f', 1.80, .612), ('f', 1.60, .600), ('f', 1.60, .10), ('d', 0, .14)], col=GREZZO, lontana=1),
            dict(q=[('d', 0, .872), ('d', .350, .862, .012), ('d', .245, .604, .03), ('d', 0, .598)], col=BOCCA, giu=.034, ombra=.7, lontana=1, stecche=[(.785, .030), (.690, .030)], scol=PIASTRA),
            dict(q=[('d', 0, .405), ('d', .46, .405, .03), ('d', .53, .310, .03), ('d', 0, .305)], col=NERO, giu=.030, ombra=.8, stecche=[(.335, .012), (.370, .012)], scol=(60, 62, 66)),
            dict(q=[('d', 0, .292), ('d', .44, .296, .02), ('d', .53, .272, .02), ('d', .42, .214, .03), ('d', 0, .210)], col=PIASTRA, giu=-.008, vicina=1),
            dict(q=[('d', .625, .530, .02), ('d', .750, .548, .02), ('d', .750, .440, .02), ('d', .600, .420, .02)], col=NERO, giu=.022, ombra=.5, fendi=(.690, .485, .034)),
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
        guidata=dict(passo=1.65, anelli=(.030, .060, .110, .180, .265), file=(.26, .34, .44, .50, .56, .66, .95)), lontana=dict(tol=.052, piatta=True, coda=(1.33,)),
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
    cofano_ap=[dict(q=[('t', .275, 1.05), ('t', .520, 1.05), ('t', .330, 2.005), ('t', .235, 2.020)], col=BLU, solo='fuga'), dict(q=[('t', .205, 1.05), ('t', .248, 1.05), ('t', .216, 2.022), ('t', .182, 2.026)], col=ACQUA, solo='minuti')])
SHAPES['pattuglia'] = {**SHAPES['suv'], 'bar': True}
TRATTI['pattuglia'] = variante(TRATTI['suv'], **LIVREA,
    coda_ap=[*TRATTI['suv']['coda_ap'], dict(q=[('r', 0, .762), ('r', .600, .762), ('r', .600, .690), ('r', 0, .690)], col=BLU, vicina=1)],
    faro_dentro=dict(fondo='antracite', pezzi=[   # stesso contorno, una parabola sola su fondo antracite: l'allestimento da flotta
        dict(t='zona', linea=[('f', 1.850, .770), ('f', 1.815, .930)], lato='fuori', fondo='ambra', giu=.012),
        dict(t='parabola', p=(.625, .874), r=.046), dict(t='guida', linea=[('d', .460, .838), ('d', .745, .812, .02), ('d', .785, .715)], largo=.012, lontana=1)]),
    barra_luci=dict(z=-.28), barre=dict(lontana=0), maniglie=[(.165, .975), (.165, 1.005, BLU)], maniglia_col=NERO, specchio=dict(col=PLAST), ruota='servizio', antenna=-1.10)
CERCHI = {
    'servizio': dict(n=10, lati=16, mozzo=.62, dentro=.22, fuori=.34, tappo=.34, col=(58, 60, 64), lato=(30, 31, 33), bordo=(66, 68, 72), piatta=True, misure=dict(r=.348, larg=.22, quota=.66)),   # acciaio scuro, dieci fori, coprimozzo largo
    'doppie5c': dict(n=5, lati=16, coppia=.40, mozzo=.25, dentro=.165, fuori=.225, tappo=.15, col=(182, 185, 189), lato=(56, 58, 62), bordo=(190, 193, 197), misure=dict(r=.348, larg=.22, quota=.70)),   # cinque razze doppie, chiare
}
