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
        muso=[(.26, .190), (.31, .115), (.37, .060), (.44, .022), (.52, .004), (.62, 0), (.71, .004), (.755, .014), (.785, .044), (.85, .050), (.95, .060), (1.02, .072), (1.06, .092), (1.10, .145), (1.17, .250)],
        muso_curva=(.020, 2), muso_angolo=[(.2, .07), (.6, .075), (1.0, .075)],
        muso_pianta=[(.32, [(0, 0, .15), (.560, .034, .040), (.800, .150, .040), (.92, .320)]), (.64, [(0, 0, .15), (.600, .030, .030), (.830, .130, .040), (.93, .290)]), (.98, [(0, 0, .15), (.560, .030, .030), (.810, .130, .040), (.92, .300)])],
        muso_spigoli=[dict(p=[(0, 1.066), (.55, 1.070), (.88, 1.052)], forte=.022, su=.075, giu=.015), dict(p=[(0, .764), (.50, .766), (.90, .800)], forte=.022, su=.015, giu=.17)],   # l'orlo del cofano che copre la faccia, la mensola del paraurti
        cofano=[(0, .96), (.05, 1.040), (.09, 1.074), (.16, 1.096), (.30, 1.116), (.60, 1.140), (.95, 1.160), (1.34, 1.182), (1.6, 1.200)],
        cofano_bombe=.030, nervatura=[dict(davanti=.56, dietro=.64, alta=.030, cala=.20), dict(davanti=.24, dietro=.36, alta=.014, cala=.35)], mezzeria=1,
        tetto=[(1.12, 1.010), (1.34, 1.182), (1.52, 1.345), (1.70, 1.505), (1.86, 1.640), (1.98, 1.718), (2.12, 1.766), (2.40, 1.794), (2.75, 1.800), (3.15, 1.792), (3.45, 1.774), (3.66, 1.752), (5.3, 1.70)],
        tetto_bombe=.045, vetro_curva=.17,
        coda=[(.24, 1.690), (.40, 1.678), (.80, 1.675), (1.20, 1.678), (1.36, 1.694), (1.52, 1.722), (1.64, 1.752), (1.72, 1.788), (1.80, 1.86)],
        coda_curva=(.020, 2.4), coda_angolo=[(.2, .035), (1.2, .040), (1.7, .06)],
        viste=(1.0, -.25), smusso=[(-F, .055), (-.8, .060), (0, .065), (.6, .055), (1.1, .050), (1.5, .060), (2.1, .070), (F, .060)],
        archi=(.012, .034, .030), labbro=(.016, .007),
        piega=dict(z=[(-2.5, 1.040), (0, 1.030), (1.4, 1.010)], forte=.012, da=-2.95, a=a(.45)),
        spigoli=[dict(z=[(-2.5, .600), (0, .600), (1.6, .610)], forte=.010, su=.10, giu=.06, da=-.85, a=1.10, sfuma=.15)],
        fondo=.335,
        cofano_filo=dict(fitto=.0015, d=[(1.0, .075), (1.4, .080), (1.9, .090), (2.15, .100)], punti=[('t', .815, a(.42), .05), ('t', .760, a(.250), .05), ('t', .56, a(.150), .06), ('t', .30, a(.118), .2), ('t', 0, a(.112))], punta=a(.46), angolo=('t', .815, a(.42))),
        montante=[(-F, .070), (-.2, .066), (.4, .056), (1.2, .054)],
        faro=None, muso_giunto=48, muso_fuga=(.012, 0, .024),
        # il contorno a gancio: largo in alto, che in fuori scende e rientra
        fari=[dict(q=[('d', .545, 1.048, .012), ('d', .74, 1.052, .02), ('f', a(.37), 1.040, .014), ('f', a(.39), .975, .02), ('d', .835, .890, .03), ('d', .660, .862, .02), ('d', .632, .930, .02), ('d', .545, .948, .012)], fondo='nero', giu=.036, bombato=.007, cornice=dict(larga=.007, sporge=.003, col=LUCIDO), pezzi=[
            dict(t='lente', p=(.700, .995), rx=.034, ry=.034, quadro=5), dict(t='lente', p=(.790, .990), rx=.034, ry=.034, quadro=5),
            dict(t='guida', linea=[('d', .560, .964), ('d', .646, .945, .01), ('d', .674, .882, .01), ('d', .815, .900)], largo=.014, lontana=1)])],
        portellone=[('r', .690, 1.660), ('r', .770, 1.44), ('r', .845, 1.26)],
        fanale=None, fanale_giunto=2, coda_giunto=90, coda_fuga=(.006, -.40), fanali=[],
        lunotto=[('r', 0, 1.640), ('r', .52, 1.632, .06), ('r', .600, 1.330, .06), ('r', 0, 1.318)], tetto_fine=-.860,
        vetri=dict(sopra=[(-1., .072), (0, .066), (.5, .058), (1.2, .054)], chiude=(-.695, -.660), spigolo=.040, cornice=(.013, .017), montante=.044, telaio=.013, specchio=.92, inclina=.12, barra=.040),
        porta=dict(y=.470, raggio=.07, arco=.065), maniglie=[(.165, 1.075), (.165, 1.085)], maniglia_col=NERO,
        sottoporta=(.420, .420),
        specchio=dict(p=(.990, 1.255, .98), l=(.225, .185, .175), col=LUCIDO),
        muso_ap=[
            dict(q=[('d', 0, .480), ('d', .56, .484, .03), ('d', .80, .545, .04), ('f', a(.40), .560, .03), ('f', a(.50), .480), ('f', a(.62), .10), ('d', 0, .10)], col=GREZZO, lontana=1),
            dict(q=[('d', 0, 1.046), ('d', .488, 1.042, .03), ('d', .520, .955, .03), ('d', .455, .782, .03), ('d', 0, .776)], col=SATINO, giu=-.004, lontana=1),   # la cornice della calandra
            dict(q=[('d', 0, 1.030), ('d', .470, 1.026, .02), ('d', .496, .945, .012), ('d', 0, .945)], col=NERO, giu=.030, ombra=.5, stecche=[(.988, .012)], scol=GRIGLIA, vicina=1, lontana=1),   # sopra la larga
            dict(q=[('d', 0, .880), ('d', .478, .880, .012), ('d', .440, .796, .02), ('d', 0, .792)], col=NERO, giu=.030, ombra=.5, stecche=[(.836, .012)], scol=GRIGLIA, vicina=1, lontana=1),   # sotto la stretta
            dict(q=[('d', 0, .945), ('d', .490, .945, .01), ('d', .482, .880, .01), ('d', 0, .880)], pm=1, col=BIANCO, giu=-.006, lontana=1),   # la traversa in tinta
            dict(q=[('d', 0, .600), ('d', .36, .600, .02), ('d', .40, .500, .02), ('d', 0, .496)], col=NERO, giu=.030, ombra=.7, stecche=[(.548, .012)], scol=GRIGLIA, vicina=1),
            dict(q=[('d', .585, .680, .015), ('d', .790, .700, .02), ('d', .800, .590, .02), ('d', .615, .570, .015)], col=NERO, giu=.022, ombra=.6, vicina=1),
            dict(q=[('d', .600, .610, .008), ('d', .745, .625, .008), ('d', .745, .592, .008), ('d', .610, .580, .008)], pm=2, col=(206, 208, 206), giu=.010, vicina=1),
            dict(q=[('d', 0, .440), ('d', .44, .446, .03), ('d', .52, .395, .03), ('d', .42, .345, .03), ('d', 0, .340)], col=PIASTRA, giu=-.010, vicina=1)],   # la piastra
        targa_ant=(.690, .055), targa_post=dict(y=.600),
        coda_ap=(), fianco_ap=(), tergilunotto=None, antenna=dict(z=-.55), scarico=[dict(x=-.60, y=.350, z=.080, r=.030, giu=.10, libero=1)], sportellino=None,
        clad=dict(largo=.052, sporge=.012, col=PLAST, quadro=2.5),
        pedana=dict(z=(1.03, -.84), y=.375, x=.965, larga=.125, alta=.040, col=GREZZO, pianta=(PIASTRA, .030), lontana=0),
        cassone=dict(chiude=-.905, cabina=.935, letto=dict(viste=(1.0, -1.15), da=-.952, orlo=1.222, angolo=.050, giu_angolo=.790, sponda=(.740, .716), spessa=.050, piano=.740, vasca=(.41, .580, .960), col_orlo=PLAST, nervi=6,
            coda=[(.05, .150), (.28, .145), (.34, .120), (.40, .050), (.46, .012), (.54, 0), (.64, .001), (.682, .008), (.698, .050), (.715, .092), (.80, .098), (1.0, .100), (1.16, .104), (1.215, .112), (1.3, .14)], coda_curva=(.030, 2.4),
            coda_giunto=150, coda_fuga=(.030, -.100), coda_paraurti=[('r', .740, .702), ('r', .84, .702)], targa_post=dict(y=.592, tasca=[('r', 0, .668), ('r', .290, .668, .02), ('r', .310, .520, .02), ('r', 0, .516)], pm=0, col=NERO),
            fanali=[dict(q=[('r', .752, 1.150, .012), ('f', -2.420, 1.150, .02), ('f', -2.365, 1.080, .02), ('f', -2.400, .830, .02), ('r', .752, .815, .012)], pezzo=0, col=(104, 8, 13), sporge=.014, strisce=[   # la virgola rovesciata
                dict(q=[('r', .764, 1.138, .006), ('f', -2.430, 1.138, .01), ('f', -2.385, 1.080, .008), ('f', -2.400, 1.050, .006), ('r', .800, 1.090, .006), ('r', .800, .900, .006), ('r', .764, .900, .006)], col=(236, 32, 38)),
                dict(q=[('r', .812, 1.030, .006), ('f', -2.420, 1.020, .006), ('f', -2.425, .955, .006), ('r', .812, .955, .006)], col=(222, 218, 214), pm=0),
                dict(q=[('r', .812, .940, .006), ('f', -2.430, .940, .006), ('f', -2.435, .880, .006), ('r', .812, .880, .006)], col=(208, 98, 20), pm=20)])],
            coda_ap=[dict(q=[('r', 0, .701), ('r', .84, .701), ('f', -2.420, .701), ('f', -2.360, .60), ('f', -2.300, .10), ('r', 0, .10)], col=GREZZO, lontana=1),
                dict(q=[('r', .115, 1.150, .02), ('r', -.0, 1.150), ('r', -.0, 1.075), ('r', .115, 1.075, .02)][::-1], col=NERO, giu=.020, ombra=.4, vicina=1),   # la maniglia della sponda
                dict(q=[('r', 0, 1.020), ('r', .640, 1.020, .03), ('r', .640, .800, .03), ('r', 0, .800)], pm=1, col=BIANCO, giu=.006, muro=(90, 92, 96), vicina=1)],
            prismi=[([(-1.000, 1.215), (-1.000, 1.560), (-1.040, 1.630), (-1.110, 1.665), (-1.190, 1.640), (-1.560, 1.290), (-1.660, 1.215)], .690, .775, ARCO), ([(r(.42), .44), (r(.42), .50), (r(.30), .50), (r(.30), .44)], .20, .26, NERO, 'minuti')],
            traverse=[([(-1.050, 1.600), (-1.050, 1.640), (-1.110, 1.662), (-1.180, 1.640), (-1.180, 1.590)], .692, ARCO)])),
        ruota='tozze5_pickup', larga_ruota=.245, ruota_dentro=.125, luce=.055, passaruota=.43,
        guidata=dict(torce=6.5, corda=.018, passo=1.5, tol=.0045), vicina=dict(tol=.020, corda=.065, torce=21), lontana=dict(tol=.040, piatta=True, corda=.10),
        ),
}
CERCHI = {
    'tozze5_pickup': dict(n=5, lati=16, mozzo=.32, dentro=.36, fuori=.46, tappo=.17, cava=.014, col=(150, 153, 158), lato=(44, 46, 50), bordo=(186, 189, 193), misure=dict(r=.388, larg=.21, quota=.60)),   # cinque razze tozze, gomma alta
}
