# Scocca `treruote`: il furgoncino a tre ruote. Una cabina stretta a uovo che davanti si stringe sul parafango dell'unica ruota, e dietro un cassoncino a sponde più largo di lei. Le misure sono gli stessi numeri di
# js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
FERRO, GOMMA_ = (52, 53, 57), (34, 35, 38)
SHAPES = {
    'treruote': dict(L=2.9, W=.66, hh=.92, hb=1.0, hr=1.62, dA=.22, dB=.52, eC=1.62, eD=1.55, yD=.92, fa=.38, ra=.62, wr=.225, y0=.22, tw=.88, nose=.3, tail=.03, bed=.28, box=True, bz=.17, zf=.71, cap=True),
}
ALTO = [(.78, .845), (.90, .890), (1.0, .892), (1.12, .872), (1.30, .838), (1.50, .795), (1.66, .752), (1.80, .700), (1.95, .625)]   # la cabina sopra la cintura: uguale da un capo all'altro
TRATTI = {
    'treruote': dict(
        base=dict(y0=.22, hr=1.62),
        cintura=[(-1.45, 1.0), (.2, 1.0), (.8, .995), (1.1, .985), (1.45, .96)],
        fianco=[(.18, .810), (.24, .826), (.34, .838), (.46, .846), (.60, .858), *ALTO],
        fianchi=[(.70, [(.18, .790), (.24, .812), (.34, .828), (.46, .842), (.60, .856), *ALTO]),
                 (.80, [(.18, .150), (.26, .158), (.36, .172), (.45, .196), (.505, .250), (.545, .420), (.58, .640), (.62, .765), (.68, .812), *ALTO])],   # davanti la lamiera si stringe sul parafango
        pianta=[(-1.45, .985), (.1, .985), (.3, 1.0), (.7, 1.0), (.95, .985), (1.15, .950), (1.30, .905), (1.45, .84)],
        pianta_alta=[(-1.45, .97), (.1, .97), (.3, 1.0), (.7, 1.0), (.95, .98), (1.15, .94), (1.45, .86)],
        muso=[(.18, .150), (.22, .108), (.28, .080), (.36, .062), (.46, .048), (.525, .030), (.560, .006), (.590, 0), (.66, .004), (.74, .016), (.82, .034), (.90, .056), (.96, .080), (1.02, .118), (1.08, .160), (1.15, .190), (1.7, .200)],
        muso_curva=(.020, 2), muso_pianta=[(.30, [(0, 0, .06), (.34, .020, .03), (.62, .120)]), (.58, [(0, 0, .08), (.40, .020, .012), (.62, .200)]), (.96, [(0, 0, .10), (.37, .028, .015), (.62, .215)])], muso_angolo=[(.2, .05), (.46, .06), (.58, .07), (.8, .09), (1.0, .12)],
        cofano=[(0, .690), (.03, .790), (.06, .855), (.10, .912), (.145, .950), (.19, .968), (.40, 1.02)],
        cofano_bombe=.040, nervatura=None,
        tetto=[(.12, .760), (.19, .955), (.26, 1.150), (.33, 1.345), (.385, 1.490), (.43, 1.548), (.51, 1.588), (.70, 1.612), (1.0, 1.620), (1.25, 1.612), (1.45, 1.590), (2.9, 1.40)],
        tetto_bombe=.075, vetro_curva=.250, viste=(1.07, .50),
        coda=[(.18, 1.378), (.30, 1.372), (.60, 1.372), (1.0, 1.372), (1.20, 1.384), (1.40, 1.402), (1.52, 1.426), (1.60, 1.470), (1.70, 1.56)],
        coda_curva=(.030, 2.5), coda_angolo=[(.2, .06), (.8, .07), (1.6, .09)],
        smusso=[(-1.45, .08), (.2, .08), (.8, .08), (1.1, .09), (1.45, .12)],
        archi=(.004, .002, .002), labbro=(.014, .006),
        piega=dict(z=[(-.2, .900), (.6, .900), (1.3, .880)], forte=.007, da=.05, a=1.0),
        solchi=(), fondo=.265,
        cofano_filo=dict(d=[(.8, .080), (1.1, .085), (1.30, .100)], punti=[('t', .34, 1.372, .06), ('t', .20, 1.398, .08), ('t', 0, 1.404)], punta=1.29, angolo=('t', .34, 1.372)), cofano_chiuso=1,
        montante=[(-1.5, .060), (.2, .060), (.7, .052), (1.2, .050)], angolo_vetro=.470,
        faro=None, muso_giunto=112, muso_fuga=(.012, 0, .010),
        fari=[dict(ovale=(.322, .705, .053, .053), fondo='cromo', giu=.026, bombato=.012, cornice=dict(larga=.012, sporge=.010, col=(196, 199, 203)), pezzi=[dict(t='rigato', n=7, dentro=.004, bordo=(196, 198, 198))]),
            dict(ovale=(.466, .705, .013, .017), fondo='ambra', giu=.004, bombato=.006, lontano=(190, 104, 26), pezzi=[])],
        portellone=[('r', .455, 1.500), ('r', .500, 1.30), ('r', .530, .98)],
        fanale=None, fanale_giunto=2, coda_giunto=90, coda_fuga=(.008, -.40), fanali=[],
        lunotto=[('r', 0, 1.440), ('r', .380, 1.430, .05), ('r', .430, 1.080, .05), ('r', 0, 1.070)], tetto_fine=.040,
        vetri=dict(sopra=[(0, .085), (.7, .080), (1.2, .060)], chiude=(.205, .235), spigolo=.05, specchio=.705, inclina=0, barra=.036, cornice=(.012, .014), montante=.030, telaio=.012),
        porta=dict(y=.300, raggio=.05, arco=.045), maniglie=[(.140, .830)], maniglia_col=NERO,
        sottoporta=None,
        specchio=dict(p=(.715, 1.090, .650), l=(.110, .150, .060), col=NERO),
        muso_ap=[dict(q=[('d', 0, .632), ('d', .40, .632), ('f', 1.16, .640), ('f', 1.02, .640), ('f', 1.02, .16), ('d', 0, .16)], col=FERRO, giu=.003, lontana=1),   # la fascia scura in basso e il parafango della ruota
            dict(ovale=(0, .738, .024, .024, 4), col=(196, 199, 203), giu=-.005, vicina=1), dict(ovale=(0, .738, .016, .016, 4), col=(30, 44, 92), giu=-.004, solo='minuti')],   # il quadretto di casa
        cofano_ap=[dict(q=[('t', x - .055, 1.332, .008), ('t', x + .055, 1.330, .008), ('t', x + .055, 1.354, .008), ('t', x - .055, 1.356, .008)][::1] if x else [('t', 0, 1.334), ('t', .055, 1.333, .008), ('t', .055, 1.357, .008), ('t', 0, 1.358)], col=NERO, giu=.010, ombra=.3, vicina=1) for x in (0, .160)],   # le tre feritoie sotto il parabrezza
        targa_ant=None, coda_ap=(), targa_post=dict(y=.44),
        fianco_ap=(), tergilunotto=None, antenna=None, scarico=[dict(x=-.30, y=.400, z=.020, r=.018, giu=.10, libero=1)], sportellino=None,
        tergicristalli=((.26, .36, -.22, .075),),
        cassone=dict(chiude=.125, da=.040, x=.655, y=.550, alto=.28, gole=2, cabina=.585, pareti=(.700, .115), luci=(.440, .580, .425, .495), targa=.450, ganci=.555),
        passaruota=(.66, .405), lontana=dict(piatta=True, tol=.041), ruota='ferro_treruote', larga_ruota=(.075, .13), ruota_dentro=(.638, .115), luce=.050, posti=2, motore='cen',
        ),
}
CERCHI = {
    'ferro_treruote': dict(n=6, lati=16, mozzo=.62, dentro=.26, fuori=.40, tappo=.30, col=(186, 187, 184), lato=(60, 62, 65), bordo=(176, 178, 177), piatta=True, misure=dict(r=.225, larg=.13, quota=.56)),   # cerchio di ferro chiaro, sei asole
}
