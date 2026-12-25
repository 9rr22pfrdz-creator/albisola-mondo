# Scocca `pickup` (Mulattiera): il pick-up a doppia cabina. Faccia alta e quadra, cofano alto e piano con due pieghe, calandra a rettangolo con una traversa in tinta fra due feritoie, paraurti a gradino, parafanghi larghi che escono dal muso.
# Dietro quattro porte il cassone staccato di un dito, vero e vuoto, con la sponda che si apre in giù e l'arco dietro la cabina (tratto cassone.letto, tools/auto_letto.py). Misure uguali a js/vehicles.js (SHAPES), tratti descritti in tools/auto.py.
from auto_tinte import *
GREZZO, PIASTRA, SATINO, ARCO = (42, 43, 46), (146, 149, 153), (120, 123, 128), (62, 64, 69)
P = dict(L=5.22, W=.935, hr=1.80, hh=1.10, hb=1.19, fa=.92, ra=1.16, dA=1.34, dB=2.02, eC=1.72, eD=1.60, yD=1.22, wr=.388, y0=.29, nose=.12, tail=.04, tw=.80, bed=.46, clad=True, doppia=True, bz=.17, zf=1.13, zd=-.73)
F, H = P['L'] / 2, P['hr']; a = lambda d: round(F - d, 3); r = lambda e: round(e - F, 3)
SHAPES = {'pickup': P}
TRATTI = {
    'pickup': dict(
        base=dict(y0=.29, hr=H),
        cintura=[(-F, 1.215), (-.9, 1.210), (.2, 1.200), (a(1.5), 1.175), (F, 1.08)],
        fianco=[(.22, .905), (.28, .930), (.36, .950), (.46, .962), (.60, .972), (.74, .980), (.86, .983), (.94, .978), (.99, .966), (1.04, .940), (1.10, .902), (1.20, .838), (1.30, .772), (1.38, .712), (1.46, .640)],
        pianta=[(-F, .962), (-2.0, .985), (-1.2, 1.0), (.3, .998), (1.2, 1.0), (1.8, .995), (2.2, .975), (F, .950)],
        pianta_alta=[(-F, .962), (-2.0, .985), (-1.2, .998), (.3, 1.0), (.8, .985), (1.2, .965), (1.7, .945), (F, .90)],
        muso=[(.26, .190), (.31, .115), (.37, .060), (.44, .022), (.52, .004), (.62, 0), (.71, .002), (.752, .010), (.778, .058), (.85, .064), (.95, .072), (1.02, .082), (1.06, .100), (1.10, .150), (1.17, .250)],
        muso_curva=(.020, 2), muso_angolo=[(.2, .05), (.6, .05), (1.0, .06)],
        muso_pianta=[(.32, [(0, 0, .15), (.505, .024, .04), (.560, .034, .040), (.800, .150, .040), (.92, .320)]), (.64, [(0, 0, .15), (.505, .012, .03), (.600, .024, .025), (.850, .115, .028), (.94, .300)]), (.86, [(0, 0, .15), (.505, .010, .010), (.545, .042, .012), (.810, .135, .040), (.92, .310)]), (1.02, [(0, 0, .15), (.505, .010, .010), (.545, .042, .012), (.810, .135, .040), (.92, .310)])],   # la calandra è uno scudo che sta davanti ai fari di tre dita
        muso_spigoli=[dict(p=[(0, 1.066), (.55, 1.070), (.88, 1.052)], forte=.022, su=.075, giu=.015), dict(p=[(0, .758), (.50, .760), (.90, .792)], forte=.026, su=.012, giu=.15)],   # l'orlo del cofano che copre la faccia, la mensola del paraurti
        cofano=[(0, .96), (.05, 1.040), (.09, 1.074), (.16, 1.096), (.30, 1.116), (.60, 1.140), (.95, 1.160), (1.34, 1.182), (1.6, 1.200)],
        cofano_bombe=.030, nervatura=[dict(davanti=.52, dietro=.62, alta=.042, cala=.24), dict(davanti=.22, dietro=.36, alta=.016, cala=.35)], mezzeria=1,
        tetto=[(1.12, 1.010), (1.34, 1.182), (1.52, 1.345), (1.70, 1.505), (1.86, 1.640), (1.98, 1.718), (2.12, 1.766), (2.40, 1.794), (2.75, 1.800), (3.15, 1.792), (3.45, 1.774), (3.66, 1.752), (5.3, 1.70)],
        tetto_bombe=.045, vetro_curva=.17,
        coda=[(.24, 1.690), (.40, 1.678), (.80, 1.675), (1.20, 1.678), (1.36, 1.694), (1.52, 1.722), (1.64, 1.752), (1.72, 1.788), (1.80, 1.86)],
        coda_curva=(.020, 2.4), coda_angolo=[(.2, .035), (1.2, .040), (1.7, .06)],
        viste=(1.0, -.25), smusso=[(-F, .055), (-.8, .060), (0, .065), (.6, .055), (1.1, .050), (1.5, .060), (2.1, .070), (F, .060)],
        archi=(.014, .058, .050), labbro=(.016, .007),
        piega=dict(z=[(-2.5, 1.040), (0, 1.030), (1.4, 1.010)], forte=.012, da=-2.56, a=a(.45)),
        spigoli=[dict(z=[(-2.5, .600), (0, .600), (1.6, .610)], forte=.010, su=.10, giu=.06, da=-.85, a=1.10, sfuma=.15)],
        fondo=.335,
        cofano_filo=dict(fitto=.0015, d=[(1.0, .075), (1.4, .080), (1.9, .090), (2.15, .100)], punti=[('t', .815, a(.42), .05), ('t', .760, a(.250), .05), ('t', .56, a(.150), .06), ('t', .30, a(.118), .2), ('t', 0, a(.112))], punta=a(.46), angolo=('t', .815, a(.42))),
        montante=[(-F, .070), (-.2, .066), (.4, .056), (1.2, .054)],
        faro=None, muso_giunto=48, muso_fuga=(.012, 0, .024),
        # il contorno a gancio: una gamba in dentro che scende lungo la calandra, poi il filo di sotto risale verso fuori e gira sul parafango
        fari=[dict(q=[('d', .556, 1.050, .012), ('d', .76, 1.052, .02), ('f', a(.40), 1.030, .012), ('f', a(.40), .985, .014), ('d', .840, .915, .03), ('d', .660, .880, .016), ('d', .632, .832, .014), ('d', .560, .828, .012)], da_lontano=[('d', .556, 1.050), ('f', a(.40), 1.020), ('d', .840, .915), ('d', .556, .845)], fondo='nero', giu=.036, bombato=.007, cornice=dict(larga=.007, sporge=.003, col=LUCIDO), pezzi=[
            dict(t='lente', p=(.655, .975), rx=.044, ry=.040, quadro=5, lati=14), dict(t='lente', p=(.765, .985), rx=.040, ry=.036, quadro=5, lati=14),
            dict(t='zona', q=[('d', .850, 1.018, .006), ('f', a(.375), 1.012, .008), ('f', a(.375), .985, .008), ('d', .850, .955, .006)], fondo='ambra', giu=.012),
            dict(t='guida', linea=[('d', .582, 1.030), ('d', .582, .850, .006), ('d', .622, .852, .008), ('d', .652, .900, .010), ('d', .835, .935)], largo=.013, lontana=1)])],
        portellone=[('r', .715, 1.56), ('r', .775, 1.42), ('r', .845, 1.26)],
        fanale=None, fanale_giunto=2, coda_giunto=90, coda_fuga=(.006, -.40), fanali=[],
        lunotto=[('r', 0, 1.640), ('r', .55, 1.634, .06), ('r', .640, 1.330, .06), ('r', 0, 1.318)], tetto_fine=-.840,
        vetri=dict(sopra=[(-1., .072), (0, .066), (.5, .058), (1.2, .054)], chiude=(-.695, -.660), spigolo=.040, cornice=(.013, .017), montante=.044, telaio=.013, specchio=.92, inclina=.12, barra=.040),
        porta=dict(y=.470, raggio=.07, arco=.065), maniglie=[(.165, 1.075), (.165, 1.085)], maniglia_col=NERO,
        sottoporta=(.420, .420),
        specchio=dict(p=(.990, 1.255, .98), l=(.225, .185, .175), col=LUCIDO),
        muso_ap=[
            dict(q=[('d', 0, .480), ('d', .56, .484, .03), ('d', .80, .545, .04), ('f', a(.40), .560, .03), ('f', a(.50), .480), ('f', a(.62), .10), ('d', 0, .10)], col=GREZZO),
            dict(q=[('d', 0, 1.022), ('d', .470, 1.015), ('d', .470, .930), ('d', 0, .930)], col=NERO, solo='lontana', lontana=1, fine_lontano=.4), dict(q=[('d', 0, .876), ('d', .460, .876), ('d', .445, .820), ('d', 0, .820)], col=NERO, solo='lontana', lontana=1, fine_lontano=.4),
            dict(q=[('d', 0, .485), ('d', .75, .520), ('f', a(.44), .540), ('f', a(.62), .10), ('d', 0, .10)], col=GREZZO, solo='lontana', lontana=1),
            dict(q=[('d', 0, 1.050), ('d', .455, 1.046, .03), ('d', .532, .975, .03), ('d', .470, .784, .03), ('d', 0, .778)], col=SATINO, giu=-.014),   # la cornice della calandra, grossa
            dict(q=[('d', 0, 1.026), ('d', .438, 1.022, .02), ('d', .492, .966, .02), ('d', .482, .925, .012), ('d', 0, .925)], col=NERO, giu=.030, ombra=.5, stecche=[(.976, .014)], scol=GRIGLIA, vicina=1),   # sopra la larga
            dict(q=[('d', 0, .872), ('d', .464, .872, .012), ('d', .442, .808, .02), ('d', 0, .804)], col=NERO, giu=.030, ombra=.5, stecche=[(.838, .014)], scol=GRIGLIA, vicina=1),   # sotto la stretta
            dict(q=[('d', 0, .925), ('d', .482, .925, .01), ('d', .464, .872, .01), ('d', 0, .872)], pm=1, col=BIANCO, giu=-.004),   # la traversa in tinta
            dict(q=[('d', 0, .600), ('d', .36, .600, .02), ('d', .40, .500, .02), ('d', 0, .496)], col=NERO, giu=.030, ombra=.7, stecche=[(.548, .012)], scol=GRIGLIA, vicina=1),
            dict(q=[('d', .560, .706, .015), ('d', .800, .722, .02), ('d', .815, .580, .02), ('d', .600, .560, .015)], col=SATINO, giu=-.003, solo='fuga'),   # la cornice chiara del fendinebbia
            dict(q=[('d', .582, .686, .010), ('d', .788, .700, .014), ('d', .798, .598, .014), ('d', .614, .580, .010)], col=NERO, giu=.022, ombra=.6, vicina=1),
            dict(q=[('d', .625, .668, .008), ('d', .770, .680, .008), ('d', .776, .620, .008), ('d', .640, .608, .008)], pm=2, col=(206, 208, 206), giu=.010, vicina=1),
            dict(q=[('d', 0, .440), ('d', .44, .446, .03), ('d', .52, .395, .03), ('d', .42, .345, .03), ('d', 0, .340)], col=PIASTRA, giu=-.010, vicina=1)],   # la piastra
        targa_ant=(.690, .055), targa_post=dict(y=.600),
        coda_ap=(), fianco_ap=[   # la branchia sul parafango, fra l'arco e la porta
            dict(q=[('f', 1.405, 1.085, .008), ('f', 1.165, 1.092, .008), ('f', 1.165, 1.030, .008), ('f', 1.300, 1.024, .014)], col=LUCIDO, giu=.005, solo='fuga'),
            dict(q=[('f', 1.375, 1.076, .004), ('f', 1.180, 1.082, .004), ('f', 1.180, 1.066, .004), ('f', 1.355, 1.061, .004)], col=SATINO, giu=-.002, solo='minuti')], tergilunotto=None, antenna=dict(z=-.55), scarico=[dict(x=-.60, y=.385, z=.080, r=.030, giu=.10, libero=1)], sportellino=None,
        clad=dict(largo=.052, sporge=.012, col=PLAST, quadro=2.5),
        pedana=dict(z=(1.03, -.84), y=.375, x=.965, larga=.125, alta=.040, col=GREZZO, pianta=(PIASTRA, .030), lontana=0),
        cassone=dict(chiude=-.905, cabina=.935, pareti=(1.225, -.895), letto=dict(viste=(1.0, -1.15), da=-.952, orlo=1.222, angolo=.050, giu_angolo=.790, sponda=(.740, .716), spessa=.050, piano=.740, vasca=(.41, .570, .960), col_orlo=PLAST, nervi=6, fondo=.400,
            coda=[(.05, .160), (.30, .155), (.39, .125), (.44, .050), (.485, .012), (.55, 0), (.64, .001), (.682, .008), (.698, .050), (.715, .092), (.80, .098), (1.0, .100), (1.16, .104), (1.215, .112), (1.3, .14)], coda_curva=(.030, 2.4),
            coda_piega=dict(y=1.176, alto=.014, fondo=0), coda_giunto=150, coda_fuga=(.030, -.100), coda_paraurti=[('r', .740, .702), ('r', .84, .702)], targa_post=dict(y=.592, tasca=[('r', 0, .668), ('r', .290, .668, .02), ('r', .310, .520, .02), ('r', 0, .516)], pm=0, col=NERO),
            fanali=[dict(q=[('r', .752, 1.150, .012), ('f', -2.420, 1.150, .02), ('f', -2.365, 1.080, .02), ('f', -2.400, .830, .02), ('r', .752, .815, .012)], pezzo=0, col=(104, 8, 13), sporge=.014, strisce=[   # la virgola rovesciata
                dict(q=[('r', .764, 1.138, .006), ('f', -2.430, 1.138, .01), ('f', -2.385, 1.080, .008), ('f', -2.400, 1.050, .006), ('r', .800, 1.090, .006), ('r', .800, .900, .006), ('r', .764, .900, .006)], col=(236, 32, 38)),
                dict(q=[('r', .812, 1.030, .006), ('f', -2.420, 1.020, .006), ('f', -2.425, .955, .006), ('r', .812, .955, .006)], col=(222, 218, 214), pm=0),
                dict(q=[('r', .812, .940, .006), ('f', -2.430, .940, .006), ('f', -2.435, .880, .006), ('r', .812, .880, .006)], col=(208, 98, 20), pm=20)])],
            coda_ap=[dict(q=[('r', 0, .701), ('r', .84, .701), ('f', -2.420, .701), ('f', -2.360, .60), ('f', -2.300, .10), ('r', 0, .10)], col=GREZZO, lontana=1),
                dict(q=[('r', .115, 1.150, .02), ('r', -.0, 1.150), ('r', -.0, 1.075), ('r', .115, 1.075, .02)][::-1], col=NERO, giu=.020, ombra=.4, vicina=1),   # la maniglia della sponda
                dict(q=[('r', 0, 1.020), ('r', .640, 1.020, .03), ('r', .640, .800, .03), ('r', 0, .800)], pm=1, col=BIANCO, giu=.006, muro=(90, 92, 96), vicina=1)],
            prismi=[([(-1.000, 1.215), (-1.000, 1.560), (-1.040, 1.630), (-1.110, 1.665), (-1.190, 1.640), (-1.560, 1.290), (-1.660, 1.215)], .690, .775, ARCO, 'fuga'), ([(-1.000, 1.215), (-1.040, 1.650), (-1.170, 1.650), (-1.600, 1.215)], .690, .775, ARCO, 'lontana'), ([(r(.42), .44), (r(.42), .50), (r(.30), .50), (r(.30), .44)], .20, .26, NERO, 'minuti')],
            traverse=[([(-1.050, 1.600), (-1.050, 1.640), (-1.110, 1.662), (-1.180, 1.640), (-1.180, 1.590)], .692, ARCO, 'fuga')])),
        ruota='tozze5_pickup', larga_ruota=.245, ruota_dentro=.125, luce=.055, passaruota=(.43, .345),
        guidata=dict(torce=7.5, corda=.021, passo=1.7, tol=.0055), vicina=dict(tol=.026, corda=.080, torce=26, angolo=.004, angolo_letto=.004), lontana=dict(tol=.070, piatta=True, corda=.15, arco=2, soglia=0, angolo=.004, rientro_letto=.12),
        ),
}
CERCHI = {
    'tozze5_pickup': dict(n=5, lati=16, mozzo=.32, dentro=.36, fuori=.46, tappo=.17, cava=.014, col=(150, 153, 158), lato=(44, 46, 50), bordo=(186, 189, 193), misure=dict(r=.388, larg=.21, quota=.60)),   # cinque razze tozze, gomma alta
}
