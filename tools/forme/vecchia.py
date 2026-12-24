# Scocca `vecchia`: la berlina di famiglia a cavallo fra gli anni settanta e gli ottanta, tre scatole dritte con gli spigoli vivi: cofano piatto, abitacolo alto coi vetri grandi, baule squadrato.
# Lamiera stretta e gomme magre, cromature sottili, paraurti a barra staccati dalla lamiera. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
CROMO, GOMMA, QUADRETTI = (198, 201, 205), (34, 35, 38), (70, 72, 76)   # profili lucidi; la barra dei paraurti; i quadretti della mascherina
SHAPES = {
    'vecchia': dict(L=4.18, W=.81, hh=.84, hb=.93, hr=1.41, dA=1.17, dB=1.65, eC=1.34, eD=.98, yD=.93, fa=.70, ra=1.0, wr=.29, y0=.2, tw=.82, nose=.1, tail=.08, bz=-.05, zf=.80, zd=-.93),
}
TRATTI = {
    'vecchia': dict(
        base=dict(y0=.20, hr=1.41),
        cintura=[(-2.09, .895), (-1.1, .915), (-.5, .918), (.2, .912), (.8, .900), (2.09, .80)],
        fianco=[(.17, .925), (.21, .945), (.26, .960), (.34, .972), (.46, .982), (.58, .990), (.68, .997), (.76, .999), (.855, 1.0), (.92, .982), (1.0, .962), (1.06, .945), (1.2, .912), (1.4, .858), (1.6, .806), (1.8, .75)],
        pianta=[(-2.09, .955), (-1.6, .985), (-1.0, 1.0), (1.0, 1.0), (1.5, .992), (1.8, .978), (2.09, .955)],
        pianta_alta=[(-2.09, .92), (-1.2, .965), (-.6, .99), (0, 1.0), (.5, .992), (.9, .975)],
        muso=[(.17, .165), (.21, .132), (.26, .116), (.34, .100), (.42, .086), (.50, .070), (.57, .058), (.66, .050), (.72, .047), (.750, .052), (.78, .070), (.86, .13)],
        muso_curva=(.045, 2.5), muso_angolo=[(.2, .055), (.5, .050), (.9, .045)],
        cofano=[(0, .700), (.05, .754), (.10, .780), (.20, .797), (.41, .819), (.82, .852), (1.17, .880), (1.35, .895)],
        cofano_bombe=.018, nervatura=dict(davanti=.50, dietro=.54, alta=.010),
        tetto=[(.95, .69), (1.17, .885), (1.32, 1.038), (1.50, 1.220), (1.60, 1.314), (1.655, 1.358), (1.72, 1.382), (1.9, 1.397), (2.2, 1.408), (2.5, 1.410), (2.76, 1.402), (2.86, 1.386), (2.905, 1.350), (2.97, 1.270), (3.05, 1.162), (3.15, 1.026), (3.215, .942), (3.25, .922), (3.35, .914), (3.7, .908), (4.0, .902), (4.18, .894)],
        tetto_bombe=.032, vetro_curva=.055,
        coda=[(.17, .165), (.21, .132), (.26, .116), (.34, .100), (.42, .086), (.50, .072), (.60, .060), (.75, .048), (.86, .040), (.90, .044), (.95, .08), (1.2, .35)],
        coda_curva=(.040, 2.5), coda_angolo=[(.2, .055), (.5, .050), (.9, .045)],
        smusso=[(-2.09, .020), (-1.2, .022), (-.9, .030), (0, .034), (.4, .034), (.85, .026), (1.2, .024), (2.09, .026)], spigolo_coda=.020,
        archi=(.012, .008, .008), labbro=(.014, .006),
        piega=dict(z=[(-2.05, .856), (-1.0, .866), (0, .860), (.8, .838), (1.2, .812), (1.6, .782), (2.0, .738)], forte=.017, da=-2.26, a=2.03),
        solchi=(), fondo=.215,
        cofano_filo=dict(fitto=.0015, sopra=1, d=[(.86, .036), (1.3, .036), (1.94, .036)], punti=[('t', .731, 1.945, .012), ('t', .718, 1.958, .012), ('t', .40, 1.984, .1), ('t', 0, 1.990)], punta=1.938, angolo=('t', .718, 1.958)),
        montante=[(-2.09, .040), (-1.0, .050), (0, .048), (.25, .042), (.95, .042)], angolo_vetro=.700,
        faro=None, muso_giunto=48, muso_fuga=(.10, -.10, .010),
        fari=[dict(q=[('d', .408, .720, .008), ('d', .548, .720, .008), ('d', .548, .600, .008), ('d', .408, .600, .008)], copie=[(0, 0), (.154, 0)], fondo='cromo', lontano=(240, 240, 234), giu=.024, bombato=.004, cornice=dict(larga=.006, sporge=.004, col=CROMO), pezzi=[dict(t='rigato', n=9, dentro=.004, bordo=(242, 242, 238), col=(255, 252, 242))])],
        dorso=1, tetto_fine=-.745, viste=(1.2, -1.2),
        coperchio=[('t', 0, -1.155), ('t', .600, -1.170, .03), ('t', .650, -1.215, .03), ('t', .655, -2.02)],
        portellone=[('f', -1.955, .850, .02), ('f', -1.955, .600)], portellone_giu=[('r', .655, .800, .02), ('r', .385, .790, .02), ('r', .380, .600, .02), ('r', 0, .598)],
        fanale=None, fanale_giunto=1, coda_giunto=141, coda_fuga=(.05, -.04), paraurti_fuga=0,
        fanali=[dict(q=[('r', .400, .775, .010), ('f', -1.975, .775, .012), ('f', -1.975, .630, .012), ('r', .400, .630, .010)], pezzo=0, lontano=(200, 40, 26), col=(120, 9, 15), sporge=.010, strisce=[
            dict(q=[('r', .408, .767, .006), ('r', .475, .767, .006), ('r', .475, .638, .006), ('r', .408, .638, .006)], col=(222, 218, 214), pm=0),
            dict(q=[('r', .483, .767, .006), ('r', .630, .767, .006), ('r', .630, .638, .006), ('r', .483, .638, .006)], col=(210, 26, 32)),
            dict(q=[('r', .638, .767, .006), ('f', -1.984, .767, .006), ('f', -1.984, .638, .006), ('r', .638, .638, .006)], col=(208, 98, 20), pm=20)])],
        lunotto=[('t', 0, -.790), ('t', .500, -.800, .03), ('t', .580, -1.085, .03), ('t', 0, -1.095)],
        vetri=dict(sopra=[(-1.6, .060), (-.8, .050), (0, .046), (.9, .040)], chiude=(-.915, -.795), spigolo=.02, divisori=[(.520, .016)], cornice=(.010, .012), montante=.036, telaio=.012, filo=(.013, CROMO)),
        porta=dict(y=.270, raggio=.04, arco=.045, cima=.11), maniglie=[(.120, .800), (.120, .805)], maniglia_col=NERO,
        sottoporta=(.250, .250),
        specchio=dict(p=(.900, .985, .590), l=(.140, .105, .080), col=NERO, uno=1), canalina=dict(larga=.022, col=CROMO, sporge=.008), lunotto_bordo=.020,
        paraurti=[dict(dove='muso', y=.475, alto=.105, sporge=.060, fino=1.735, col=GOMMA, fascia=(.016, CROMO, .003), luci=[dict(x=(.49, .65), y=(-.030, .030))]),
            dict(dove='coda', y=.475, alto=.105, sporge=.060, fino=-1.52, col=GOMMA, fascia=(.016, CROMO, .003))],
        muso_ap=[
            dict(q=[('d', 0, .742), ('d', .722, .742, .010), ('d', .722, .580, .010), ('d', 0, .580)], col=CROMO, giu=-.004, vicina=1),
            dict(q=[('d', 0, .733), ('d', .713, .733, .008), ('d', .713, .589, .008), ('d', 0, .589)], col=NERO, giu=.014, ombra=.3, lontana=1),
            dict(q=[('d', 0, .727), ('d', .395, .727, .004), ('d', .395, .595, .004), ('d', 0, .595)], col=NERO, giu=.022, ombra=.35, stecche=[(.6135 + .0318 * i, .006) for i in range(4)], pali=[(.0005 + .0436 * i, .006) for i in range(9)], scol=QUADRETTI),
            dict(q=[('d', .300, .372, .008), ('d', .620, .372, .008), ('d', .600, .300, .008), ('d', .300, .300, .008)], col=NERO, giu=.020, ombra=.6, lontana=1, stecche=[(.336, .010)], scol=(60, 62, 66)),
        ], targa_ant=(.325, .055),
        coda_ap=[
            dict(q=[('r', 0, .820), ('r', .60, .820), ('f', -1.975, .820), ('f', -1.975, .808), ('r', .60, .808), ('r', 0, .808)], col=CROMO, giu=-.004, solo='fuga'),
        ], targa_post=dict(y=.690, tasca=[('r', 0, .770), ('r', .300, .770, .010), ('r', .300, .625, .010), ('r', 0, .625)], giu=.008),
        fianco_ap=[dict(q=[('f', a, .548, .004), ('f', b, .548, .004), ('f', b, .516, .004), ('f', a, .516, .004)], col=GOMMA, giu=-.010, solo='fuga') for a, b in ((-.66, -.075), (-.025, .775))],
        tergilunotto=None, antenna=None, scarico=[dict(x=-.42, y=.235, z=.080, r=.020, giu=.25)], sportellino=(-1.62, .700, .060), interni=dict(sedile=(122, 88, 58), bordi=(84, 60, 40), plancia=(42, 38, 35), pannello=(104, 78, 54), inserto=(134, 100, 68), bracciolo=(60, 46, 36)),
        ruota='ferro_vecchia', larga_ruota=.17, ruota_dentro=.095, luce=.050, passaruota=(.405, .176, .405), giri_archi=.17, lontana=dict(vano=1),
        ),
}
CERCHI = {
    'ferro_vecchia': dict(n=12, lati=16, mozzo=.60, dentro=.20, fuori=.30, tappo=.33, col=(158, 161, 165), lato=(48, 49, 52), bordo=(176, 179, 183), piatta=True, misure=dict(r=.29, larg=.17, quota=.62)),   # acciaio argento con dodici asole strette e la coppetta in mezzo
}
