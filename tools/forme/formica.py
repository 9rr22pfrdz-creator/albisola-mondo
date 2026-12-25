# Scocca `formica` (Formica): un camioncino alto e stretto. La cabina sta sopra le ruote davanti, la faccia è quasi dritta con un nasetto di una spanna sotto il vetro, e un paraurti scuro alto che sporge.
# Dietro un cassoncino d'alluminio col telaietto portascale. La porta ha l'angolo mangiato dal passaruota. La pelle finisce dietro la cabina (tratto `cassone`). Misure uguali a js/vehicles.js (SHAPES), tratti descritti in tools/auto.py.
from auto_tinte import *
GREZZO, ALLUMINIO, TELAIO, FERRO = (46, 47, 50), (172, 174, 177), (42, 43, 46), (214, 215, 212)
P = dict(L=3.42, W=.71, hr=1.76, hh=1.0, hb=1.08, fa=.70, ra=.90, dA=.20, dB=.64, eC=1.98, eD=1.90, yD=.96, wr=.27, y0=.24, tw=.90, nose=.3, tail=.03, bed=.30, box=True, cap=True, bz=.35, zf=1.24)
F, H = P['L'] / 2, P['hr']; a = lambda d: round(F - d, 3); r = lambda e: round(e - F, 3)
SHAPES = {'formica': P}
montante = lambda z, l=.04, x=.700: (x - .006, x + .008, .690, .985, z - l / 2, z + l / 2, (128, 130, 134), 'fuga')   # i piantoncini agli angoli delle sponde
foro = lambda x, w: dict(q=[('d', x - w, .708, .020), ('d', x - w, .752, .020), ('d', x + w, .752, .020), ('d', x + w, .708, .020)] if x else [('d', 0, .708), ('d', 0, .752), ('d', w, .752, .020), ('d', w, .708, .020)], col=NERO, giu=.016, ombra=.4, vicina=1)
TRATTI = {
    'formica': dict(
        base=dict(y0=.24, hr=H),
        cintura=[(-F, 1.08), (.3, 1.08), (a(1.0), 1.075), (a(.60), 1.055), (a(.35), 1.030), (F, .94)],
        fianco=[(.22, .950), (.28, .968), (.40, .980), (.58, .986), (.80, .988), (.94, .984), (1.02, .974), (1.10, .956), (1.25, .922), (1.40, .886), (1.55, .845), (1.65, .800), (1.76, .72)],
        pianta=[(-F, .985), (.3, .990), (.8, 1.0), (a(.60), 1.0), (a(.35), .992), (a(.15), .975), (F, .950)],
        pianta_alta=[(-F, .980), (.3, .985), (.7, 1.0), (a(.80), .995), (a(.60), .965), (a(.35), .940), (a(.2), .925), (F, .90)],
        # il paraurti in fuori di mezza spanna, la faccia in piedi coi fari, e dalla piega in su il nasetto che si corica verso il vetro
        muso=[(.20, .110), (.24, .055), (.28, .024), (.34, .006), (.42, 0), (.54, .003), (.595, .010), (.620, .044), (.66, .052), (.74, .056), (.80, .062), (.84, .076), (.90, .106), (.97, .145), (1.04, .185), (1.12, .240)],
        muso_curva=(.012, 2), muso_pianta=[(.30, [(0, 0, .25), (.480, .030, .020), (.625, .105, .020), (.70, .25)]), (.70, [(0, 0, .25), (.500, .026, .020), (.640, .095, .020), (.70, .22)]), (1.0, [(0, 0, .25), (.560, .036, .030), (.650, .105, .030), (.70, .20)])],
        muso_angolo=[(.2, .05), (.6, .05), (1.0, .07)],
        muso_spigoli=[dict(p=[(0, .822), (.45, .820), (.64, .812)], forte=.009, su=.060, giu=.090, pieno=1, sfuma=(0, .06), curva=.03)],
        cofano=[(0, .72), (.045, .815), (.075, .880), (.115, .948), (.155, 1.005), (.200, 1.052), (.45, 1.20)],
        cofano_bombe=.022, nervatura=None,
        tetto=[(.12, .90), (.20, 1.052), (.31, 1.230), (.42, 1.405), (.53, 1.572), (.60, 1.660), (.68, 1.712), (.80, 1.742), (1.0, 1.757), (1.25, 1.760), (1.50, 1.750), (3.42, 1.70)],
        tetto_bombe=.050, vetro_curva=.115, viste=(1.25, .62),
        coda=[(.22, 1.965), (.35, 1.950), (.60, 1.945), (1.05, 1.945), (1.30, 1.955), (1.50, 1.968), (1.62, 1.988), (1.70, 2.020), (1.76, 2.09)],
        coda_curva=(.020, 2.5), coda_angolo=[(.2, .05), (1.0, .055), (1.7, .08)],
        smusso=[(-F, .07), (.4, .075), (a(.8), .080), (a(.45), .062), (a(.2), .050), (F, .06)],
        archi=(.010, .012, .010), labbro=(.014, .006),
        piega=dict(z=[(.3, .930), (a(.8), .930), (a(.3), .910)], forte=.007, da=.20, a=a(.22)),
        solchi=(), fondo=.27, mezzo_punti=40,
        cofano_filo=dict(d=[(a(.60), .085), (a(.30), .090), (a(.16), .105)], punti=[('t', .54, a(.114), .05), ('t', .30, a(.096), .08), ('t', 0, a(.090))], punta=a(.150), angolo=('t', .54, a(.114))), cofano_chiuso=1,
        montante=[(-F, .060), (.4, .060), (a(.75), .054), (a(.3), .050), (F, .050)],
        faro=None, muso_giunto=60, muso_fuga=(.012, 0, .016),
        fari=[dict(q=[('d', .385, .660, .018), ('d', .385, .800, .018), ('d', .622, .800, .018), ('d', .622, .660, .018)], fondo='antracite', giu=.034, bombato=.008, cornice=dict(larga=.008, sporge=.004, col=(34, 35, 38)), pezzi=[
            dict(t='parabola', p=(.500, .730), rx=.092, ry=.060, lontana=1)])],
        portellone=[('r', .560, 1.62), ('r', .600, 1.40), ('r', .620, 1.08)],
        fanale=None, fanale_giunto=2, coda_giunto=90, coda_fuga=(.008, -.50), fanali=[],
        lunotto=[('r', 0, 1.590), ('r', .430, 1.580, .05), ('r', .470, 1.200, .05), ('r', 0, 1.190)], tetto_fine=.330,
        vetri=dict(sopra=[(.3, .13), (.8, .125), (a(.62), .095), (a(.42), .072)], chiude=(.386, .414), davanti=a(.50), spigolo=.05, specchio=a(.62), inclina=.06, barra=.036, cornice=(.012, .014), montante=.036, telaio=.014),
        porta=dict(y=.340, raggio=.05, arco=.045), maniglie=[(.440, .930)], maniglia_col=NERO,
        sottoporta=None,
        specchio=dict(p=(.790, 1.220, a(.56)), l=(.120, .200, .080), col=NERO),
        muso_ap=[
            dict(q=[('d', 0, .606), ('d', .50, .606), ('f', a(.18), .606), ('f', a(.335), .600), ('f', a(.40), .20), ('d', 0, .20)], col=GREZZO, lontana=1),   # il paraurti scuro, alto, che gira fin quasi all'arco
            foro(0, .070), foro(.200, .070),   # i tre fori fra i fari
            dict(q=[('d', 0, .560), ('d', .285, .560, .015), ('d', .300, .500, .015), ('d', 0, .495)], col=NERO, giu=.026, ombra=.6, vicina=1, lontana=1, stecche=[(.528, .010)], scol=(60, 62, 66)),   # la presa bassa, una feritoia lunga
            dict(q=[('d', .425, .558, .012), ('d', .565, .558, .012), ('d', .565, .500, .012), ('d', .425, .500, .012)], pm=20, col=(214, 104, 22), giu=.006, vicina=1)],   # la freccia, a parte, nel paraurti
        targa_ant=(.395, .055), coda_ap=(), targa_post=dict(y=.44),
        fianco_ap=(), tergilunotto=None, antenna=None, scarico=[dict(x=-.28, y=.494, z=.085, r=.020, giu=.10, libero=1)], sportellino=None,
        cassone=dict(chiude=.325, da=.212, x=.700, y=.700, alto=.280, spessa=.024, gole=2, cava=.008, cabina=.655, pareti=(a(.52), .345), luci=(.400, .640, .550, .622), vetri_luci=((0, .26, 0, (206, 206, 202)), (.26, .64, 3, (196, 20, 28)), (.64, 1, 20, (208, 98, 20))), targa=.545, ganci=.600, sponda=1, col=ALLUMINIO, dentro=(118, 104, 86), ferro=TELAIO,
            scatole=[(.600, .636, .980, 1.700, .150, .186, ALLUMINIO), (0, .636, 1.700, 1.736, .150, .186, ALLUMINIO), (0, .600, 1.340, 1.366, .156, .180, ALLUMINIO, 'fuga'), (0, .600, 1.160, 1.186, .156, .180, ALLUMINIO, 'fuga'),   # il telaietto portascale dietro la cabina
                montante(.186), montante(-1.684),
                (.25, .31, .52, .68, -1.60, a(1.2), TELAIO, 'fuga'),   # i longheroni
                (.36, .640, .360, .600, -.36, -.02, (30, 31, 33), 'fuga'), (.38, .62, .400, .590, .02, .20, (58, 60, 64), 'fuga')]),   # serbatoio, cassetta
        vicina=dict(angolo=.004), lontana=dict(tol=.036, angolo=.004), ruota='ferro_formica', larga_ruota=(.155, .165), ruota_dentro=(.095, .100), luce=.050, posti=2, motore='cen',
        ),
}
CERCHI = {
    'ferro_formica': dict(n=8, lati=16, mozzo=.60, dentro=.29, fuori=.50, tappo=.30, col=FERRO, lato=(60, 61, 64), bordo=(206, 207, 204), piatta=True, misure=dict(r=.27, larg=.155, quota=.57)),   # acciaio chiaro da 13, otto fori
}
