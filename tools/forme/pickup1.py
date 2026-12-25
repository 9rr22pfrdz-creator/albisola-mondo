# Scocca `pickup1` (Mulattiera Lavoro): il pick-up da lavoro a cabina singola, due posti e cassone lungo. Muso basso e piatto con la faccia dritta: una fascia scura fa da cornice alla calandra a listelli e a due fari rettangolari piccoli,
# la freccia d'angolo gira sul fianco; sotto un paraurti a trave, staccato. Lamiera semplice con una piega sola, cerchi di ferro, telaietto dietro la cabina. Misure uguali a js/vehicles.js (SHAPES), tratti in tools/auto.py e tools/auto_letto.py.
from auto_tinte import *
GREZZO, FASCIA, FERRO, TUBO = (50, 51, 54), (40, 41, 44), (204, 203, 197), (36, 37, 40)
P = dict(L=5.0, W=.90, hr=1.66, hh=1.0, hb=1.10, fa=.86, ra=1.10, dA=1.20, dB=1.72, eC=2.36, eD=2.24, yD=1.14, wr=.36, y0=.28, nose=.10, tail=.04, tw=.82, bed=.44, box=True, cap=True, bz=-.02, zf=1.13)
F, H = P['L'] / 2, P['hr']; a = lambda d: round(F - d, 3); r = lambda e: round(e - F, 3)
SHAPES = {'pickup1': P}
gancio = lambda z: ([(z - .016, 1.040), (z - .016, 1.054), (z + .016, 1.054), (z + .016, 1.040)], .860, .897, NERO, 'minuti')   # i ganci per la corda del telo
TRATTI = {
    'pickup1': dict(
        base=dict(y0=.28, hr=H),
        cintura=[(-F, 1.095), (.2, 1.095), (a(1.5), 1.080), (a(1.0), 1.040), (F, .96)],
        fianco=[(.22, .915), (.30, .938), (.40, .956), (.52, .970), (.60, .978), (.72, .988), (.84, .990), (.90, .984), (.95, .970), (1.02, .952), (1.09, .930), (1.20, .888), (1.35, .828), (1.48, .772), (1.58, .720), (1.66, .650)],
        pianta=[(-F, .985), (-1.6, 1.0), (.2, 1.0), (1.2, 1.0), (1.7, .996), (2.1, .985), (F, .965)],
        pianta_alta=[(-F, .985), (-1.6, 1.0), (.2, 1.0), (.7, .990), (1.1, .975), (1.6, .955), (F, .925)],
        muso=[(.26, .240), (.34, .160), (.40, .050), (.44, .012), (.50, 0), (.60, .002), (.655, .008), (.680, .070), (.74, .074), (.84, .080), (.885, .088), (.915, .106), (.945, .160), (1.00, .280)],
        muso_curva=(.014, 2), muso_angolo=[(.2, .05), (.6, .05), (1.0, .055)],
        muso_pianta=[(.46, [(0, 0, .25), (.560, .016, .060), (.800, .075, .030), (.88, .260)]), (.80, [(0, 0, .25), (.560, .010, .060), (.745, .036, .020), (.845, .230)])],
        muso_spigoli=[dict(p=[(0, .908), (.55, .906), (.82, .890)], forte=.010, su=.050, giu=.012), dict(p=[(0, .664), (.55, .664), (.86, .664)], forte=.014, su=.012, giu=.12)],
        cofano=[(0, .84), (.075, .895), (.10, .924), (.14, .945), (.22, .962), (.45, .996), (.84, 1.036), (1.2, 1.070), (1.5, 1.095)],
        cofano_bombe=.022, nervatura=dict(davanti=.50, dietro=.60, alta=.020, cala=.30), mezzeria=1,
        tetto=[(1.0, .885), (1.2, 1.070), (1.33, 1.212), (1.46, 1.352), (1.58, 1.476), (1.68, 1.562), (1.76, 1.606), (1.86, 1.634), (2.05, 1.653), (2.3, 1.658), (2.55, 1.648), (2.72, 1.632), (5.2, 1.60)],
        tetto_bombe=.040, vetro_curva=.14, viste=(1.0, .35),
        coda=[(.24, 2.275), (.40, 2.262), (.80, 2.258), (1.08, 2.262), (1.25, 2.278), (1.40, 2.302), (1.50, 2.326), (1.58, 2.358), (1.66, 2.43)],
        coda_curva=(.018, 2.4), coda_angolo=[(.2, .035), (1.1, .040), (1.6, .06)],
        smusso=[(-F, .050), (-.2, .055), (.5, .055), (1.0, .046), (1.4, .050), (2.0, .055), (F, .050)],
        archi=(.012, .032, .036), labbro=(.016, .007),
        piega=dict(z=[(-2.5, .900), (0, .900), (1.3, .892), (2.2, .872)], forte=.010, da=-2.46, a=a(.30)),
        spigoli=[dict(z=[(-2.5, .565), (0, .565), (1.6, .570)], forte=.008, su=.08, giu=.05, da=-.10, a=1.16, sfuma=.12)],
        fondo=.330,
        cofano_filo=dict(fitto=.0015, d=[(.8, .070), (1.2, .074), (1.8, .080), (2.15, .086)], punti=[('t', .790, a(.30), .05), ('t', .778, a(.218), .03), ('t', .742, a(.156), .03), ('t', .70, a(.140), .05), ('t', .58, a(.116), .06), ('t', .30, a(.105), .2), ('t', 0, a(.101))], punta=a(.34), angolo=('t', .790, a(.30))),
        montante=[(-F, .060), (-.1, .058), (.4, .050), (1.1, .048)],
        faro=None, muso_giunto=48, muso_fuga=(.012, 0, .020),
        fari=[dict(q=[('d', .500, .868, .010), ('d', .718, .868, .010), ('d', .718, .726, .010), ('d', .500, .726, .010)], fondo='cromo', giu=.034, bombato=.005, pezzi=[   # rettangolo di vetro rigato
                dict(t='rigato', n=11, dentro=.005, bordo=(160, 164, 168), col=(228, 227, 222))]),
            dict(q=[('d', .730, .868, .010), ('f', a(.300), .868, .012), ('f', a(.310), .726, .012), ('d', .730, .726, .010)], fondo='chiara', giu=.016, bombato=.004, lontano=(206, 150, 96), pezzi=[   # la freccia d'angolo: vetro chiaro, con uno spicchio d'arancio in piedi verso il fianco
                dict(t='zona', q=[('f', a(.222), .858, .004), ('f', a(.291), .858, .006), ('f', a(.301), .736, .006), ('f', a(.180), .736, .004)], fondo='ambra', giu=.012)])],
        portellone=[('r', .688, 1.46), ('r', .735, 1.30), ('r', .780, 1.12)],
        fanale=None, fanale_giunto=2, coda_giunto=90, coda_fuga=(.006, -.40), fanali=[],
        lunotto=[('r', 0, 1.520), ('r', .50, 1.512, .05), ('r', .580, 1.190, .05), ('r', 0, 1.180)], tetto_fine=-.135,
        vetri=dict(sopra=[(-.4, .062), (0, .060), (.5, .054), (1.2, .050)], chiude=(.020, .048), spigolo=.035, cornice=(.014, .018), montante=.040, telaio=.013, specchio=1.02, inclina=.10, barra=.036),
        porta=dict(y=.440, raggio=.05, arco=.060), maniglie=[(.120, .985)], maniglia_col=NERO,
        sottoporta=(.380, .380),
        specchio=dict(p=(.955, 1.175, 1.04), l=(.180, .160, .110), col=NERO),
        muso_ap=[
            dict(q=[('d', 0, .668), ('d', .80, .668), ('f', a(.20), .668), ('f', a(.44), .660), ('f', a(.52), .56), ('f', a(.60), .10), ('d', 0, .10)], col=GREZZO, lontana=1),   # il paraurti a trave
            dict(q=[('d', 0, .888), ('d', .728, .884, .014), ('d', .728, .706, .014), ('d', 0, .706)], col=FASCIA, giu=-.004, lontana=1),   # la fascia che incornicia calandra e fari
            dict(q=[('d', 0, .868), ('d', .470, .866, .012), ('d', .448, .732, .012), ('d', 0, .730)], col=NERO, giu=.030, ombra=.5, stecche=[(.765, .014), (.800, .014), (.835, .014)], scol=(74, 76, 80), vicina=1),
            dict(q=[('d', 0, .610), ('d', .40, .610, .014), ('d', .40, .572, .014), ('d', 0, .572)], col=NERO, giu=.024, ombra=.7, vicina=1),   # la feritoia lunga in alto
            dict(q=[('d', 0, .478), ('d', .50, .478, .016), ('d', .46, .420, .016), ('d', 0, .418)], col=NERO, giu=.026, ombra=.7, vicina=1),
            dict(q=[('d', .565, .612, .006), ('d', .735, .612, .006), ('d', .735, .560, .006), ('d', .565, .560, .006)], pm=20, col=(212, 108, 24), giu=.008, vicina=1)],   # le frecce nel paraurti
        targa_ant=(.525, .055), targa_post=dict(y=.52),
        coda_ap=(), fianco_ap=(), tergilunotto=None, antenna=None, scarico=[dict(x=-.55, y=.352, z=.075, r=.024, giu=.08, libero=1)], sportellino=None,
        cassone=dict(chiude=-.212, cabina=.895, pareti=(1.205, -.20), letto=dict(viste=(.9, -1.2), da=-.262, orlo=1.092, angolo=.040, giu_angolo=.660, sponda=(.700, .612), spessa=.045, piano=.655, vasca=(.38, .545, .860), dentro=None, nervi=7, fondo=.400,
            coda=[(.05, .165), (.28, .160), (.38, .135), (.42, .020), (.46, 0), (.55, .002), (.578, .012), (.592, .062), (.610, .086), (.70, .090), (.90, .091), (1.05, .092), (1.10, .098), (1.2, .12)], coda_curva=(.012, 2.4),
            coda_piega=dict(y=1.046, alto=.014, fondo=0), coda_giunto=150, coda_fuga=(.030, -.080), coda_paraurti=[('r', .700, .600), ('r', .82, .600)], targa_post=dict(y=.505, tasca=[('r', 0, .572), ('r', .290, .572, .015), ('r', .290, .436, .015), ('r', 0, .436)], pm=0, col=NERO, giu=.006),
            fanali=[dict(q=[('r', .714, .930, .010), ('f', -2.362, .930, .010), ('f', -2.362, .690, .010), ('r', .714, .690, .010)], pezzo=0, col=(120, 10, 14), sporge=.010, strisce=[   # tre vetri uno sull'altro
                dict(q=[('r', .722, .922, .004), ('f', -2.370, .922, .004), ('f', -2.370, .850, .004), ('r', .722, .850, .004)], col=(212, 102, 22), pm=20),
                dict(q=[('r', .722, .842, .004), ('f', -2.370, .842, .004), ('f', -2.370, .768, .004), ('r', .722, .768, .004)], col=(228, 28, 34)),
                dict(q=[('r', .722, .760, .004), ('f', -2.370, .760, .004), ('f', -2.370, .698, .004), ('r', .722, .698, .004)], col=(220, 217, 212), pm=0)])],
            coda_ap=[dict(q=[('r', 0, .599), ('r', .80, .599), ('f', -2.390, .599), ('f', -2.330, .54), ('f', -2.270, .10), ('r', 0, .10)], col=GREZZO, lontana=1),
                dict(q=[('r', 0, 1.010), ('r', .110, 1.010, .012), ('r', .110, .955, .012), ('r', 0, .955)], col=NERO, giu=.016, ombra=.4, vicina=1),   # la maniglia
                dict(q=[('r', 0, .915), ('r', .610, .915, .02), ('r', .610, .690, .02), ('r', 0, .690)], pm=1, col=BIANCO, giu=.008, muro=(90, 92, 96), vicina=1)],
            prismi=[([(-.300, 1.092), (-.300, 1.640), (-.335, 1.640), (-.335, 1.092)], .560, .595, TUBO), *[gancio(z) for z in (-.45, -.95, -1.85, -2.25)],
                ([(-2.440, .600), (-2.440, .640), (-2.404, .640), (-2.404, .600)], .40, .47, (120, 121, 124), 'minuti')],   # telaietto, ganci, cerniere della sponda
            traverse=[([(-.300, 1.605), (-.300, 1.640), (-.335, 1.640), (-.335, 1.605)], .562, TUBO), ([(-.305, 1.330), (-.305, 1.360), (-.335, 1.360), (-.335, 1.330)], .562, TUBO, 'fuga')])),
        ruota='ferro_pickup1', larga_ruota=.215, ruota_dentro=.112, luce=.055, passaruota=(.42, .345), posti=2,
        guidata=dict(torce=7.5, corda=.021, passo=1.7, tol=.0055), vicina=dict(tol=.022, corda=.072, torce=23, angolo=.004, angolo_letto=.004), lontana=dict(tol=.044, piatta=True, corda=.11, angolo=.004, angolo_letto=.004),
        ),
}
CERCHI = {
    'ferro_pickup1': dict(n=10, lati=16, mozzo=.62, dentro=.24, fuori=.36, tappo=.32, col=FERRO, lato=(62, 62, 60), bordo=(196, 195, 190), piatta=True, misure=dict(r=.36, larg=.21, quota=.55)),   # ferro bianco, dieci fori piccoli e la coppetta in mezzo
}
