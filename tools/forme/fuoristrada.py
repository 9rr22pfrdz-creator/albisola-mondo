# Scocca `fuoristrada`: il fuoristrada piccolo di una volta (Camoscio), tre porte: lamiere piatte, vetro quasi dritto, cofano a coperchio stretto fra due parafanghi più bassi, mascherina nera coi fari tondi agli
# estremi e sei feritoie corte, paraurti di ferro a trave, ruota di scorta sulla porta che si apre di lato. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
FERRO, GREZZO, GOMMA, CERNIERA = (40, 41, 44), (44, 45, 48), (30, 31, 33), (52, 53, 56)   # la trave dei paraurti; plastica dei codolini; paracolpi; cerniere e fermi
SHAPES = {
    'fuoristrada': dict(L=3.9, W=.83, hr=1.8, hh=1.08, hb=1.15, fa=.72, ra=.74, dA=1.16, dB=1.46, eC=.27, eD=.21, yD=1.16, wr=.38, y0=.33, nose=.06, tail=.04, tw=.92, bz=-.21, zf=.71, p3=True, clad=True),
}
TRATTI = {
    'fuoristrada': dict(
        base=dict(y0=.33, hr=1.80),
        cintura=[(-1.95, 1.150), (-1.0, 1.150), (.1, 1.150), (.80, 1.140), (1.95, 1.05)],
        fianco=[(.33, .935), (.37, .950), (.44, .958), (.60, .962), (.75, .966), (.84, .968), (.90, .966), (1.0, .960), (1.1, .952), (1.16, .944), (1.3, .930), (1.5, .910), (1.7, .890), (1.85, .872)],
        pianta=[(-1.95, .985), (-1.2, 1.0), (.8, 1.0), (1.4, .995), (1.95, .985)],
        pianta_alta=[(-1.95, .98), (-.6, 1.0), (.5, 1.0), (.9, .985)],
        muso=[(.33, .150), (.40, .128), (.46, .116), (.52, .110), (.60, .108), (.80, .106), (.94, .106), (.99, .110), (1.03, .119), (1.08, .160), (1.15, .25)],
        muso_curva=(.012, 2), muso_angolo=[(.3, .035), (.9, .030)],
        muso_pianta=[(.44, [(0, 0), (.560, .004, .006), (.592, .040, .010), (.80, .045)]), (.60, [(0, 0), (.560, .004, .006), (.592, .066, .010), (.80, .078)]), (.96, [(0, 0), (.560, .004, .006), (.592, .066, .010), (.80, .078)])],
        muso_spigoli=[dict(p=[(0, .968), (.53, .968), (.590, .958)], forte=.024, su=.050, giu=.016, sfuma=.09)],   # l'orlo del cofano, a becco sulla mascherina
        cofano=[(0, .915), (.08, .930), (.14, .945), (.20, .953), (.45, .972), (.80, .995), (1.16, 1.020), (1.35, 1.035)],
        cofano_bombe=.010, nervatura=dict(davanti=.570, dietro=.600, alta=.082, nasce=(-.4, -.2), cala=.14), mezzeria=1,
        tetto=[(1.00, .90), (1.16, 1.095), (1.24, 1.290), (1.32, 1.480), (1.41, 1.680), (1.45, 1.742), (1.50, 1.775), (1.60, 1.790), (1.9, 1.798), (2.3, 1.800), (3.0, 1.800), (3.45, 1.796), (3.75, 1.788)],
        tetto_bombe=.024, vetro_curva=.030,
        coda=[(.33, .25), (.38, .222), (.44, .210), (.52, .206), (1.10, .206), (1.18, .210), (1.40, .224), (1.60, .236), (1.71, .246), (1.78, .268), (1.86, .33)],
        coda_curva=(.010, 2), coda_angolo=[(.3, .040), (1.0, .042), (1.8, .044)],
        smusso=[(-1.95, .036), (-1.0, .035), (0, .034), (.5, .032), (.85, .026), (1.2, .022), (1.95, .020)],
        archi=(.006, .004, .004), labbro=(.010, .004),
        piega=dict(z=[(-1.7, .905), (0, .905), (1.8, .905)], forte=.010, da=-1.90, a=1.80, coda=1),   # il filo piatto che corre dritto dal parafango alla coda
        solchi=(), fondo=.345,
        cofano_filo=dict(sopra=1, fitto=.0015, d=[(.9, .040), (1.05, .044), (1.25, .056), (1.70, .056)], punti=[('t', .729, 1.738, .010), ('t', .605, 1.748, .008), ('t', .570, 1.802, .008), ('t', .30, 1.816, .1), ('t', 0, 1.818)], punta=1.71, angolo=('t', .729, 1.738)),
        montante=[(-1.95, .060), (-1.0, .056), (0, .056), (.25, .050), (.9, .050)], angolo_vetro=.690,
        mezzo_punti=30, faro=None, muso_giunto=48, muso_fuga=(.05, -.10, .012),
        fari=[dict(ovale=(.415, .820, .088, .088), da_lontano=[('d', 0.507, 0.820), ('d', 0.461, 0.900), ('d', 0.369, 0.900), ('d', 0.323, 0.820), ('d', 0.369, 0.740), ('d', 0.461, 0.740)], fondo='cromo', giu=.030, bombato=.012, cornice=dict(larga=.012, sporge=.006, col=(150, 153, 157)), pezzi=[dict(t='rigato', n=9, dentro=.006, bordo=(226, 226, 222))]),
            dict(q=[('d', .640, .862, .008), ('d', .752, .862, .008), ('d', .752, .782, .008), ('d', .640, .782, .008)], da_lontano=[('d', .635, .866), ('d', .756, .866), ('d', .756, .778), ('d', .635, .778)], fondo='ambra', lontano=(206, 112, 26), giu=.006, bombato=.004, cornice=dict(larga=.010, sporge=.004, col=NERO), pezzi=[])],
        portellone=[('r', .698, 1.700), ('r', .682, 1.40), ('r', .660, 1.16)], portellone_giu=[('r', .650, .72, .03), ('r', .635, .612, .03), ('r', 0, .608)],
        fanale=None, fanale_giunto=1, coda_giunto=134, coda_fuga=(.06, -.10), paraurti_fuga=0,
        fanali=[dict(q=[('r', .668, .742, .008), ('r', .766, .742, .008), ('r', .766, .522, .008), ('r', .668, .522, .008)], da_lontano=[('r', .660, .745), ('r', .768, .745), ('r', .768, .520), ('r', .660, .520)], fine_lontano=.1, pezzo=0, col=(118, 10, 14), sporge=.016, strisce=[   # due quadri uno sopra l'altro, in piedi sull'angolo, e la retromarcia piccola sotto
            dict(q=[('r', .675, .735, .005), ('r', .759, .735, .005), ('r', .759, .660, .005), ('r', .675, .660, .005)], col=(208, 98, 20), pm=20),
            dict(q=[('r', .675, .652, .005), ('r', .759, .652, .005), ('r', .759, .572, .005), ('r', .675, .572, .005)], col=(214, 26, 32)),
            dict(q=[('r', .675, .564, .004), ('r', .759, .564, .004), ('r', .759, .530, .004), ('r', .675, .530, .004)], col=(222, 218, 214), pm=0)])],
        lunotto=[('r', 0, 1.685), ('r', .535, 1.677, .05), ('r', .570, 1.235, .05), ('r', 0, 1.225)], tetto_fine=-1.66,
        vetri=dict(sopra=[(-1.6, .075), (-.3, .075), (.3, .072), (.8, .060)], chiude=(-1.560, -1.535), spigolo=.05, divisori=[(-.215, .115, 1)], cornice=(.013, .015), montante=.046, telaio=.013),
        porta=dict(y=.440, raggio=.05, arco=.05), maniglie=[(.115, 1.030)], maniglia_col=NERO,
        sottoporta=(.440, .440),
        specchio=dict(p=(.925, 1.255, .640), l=(.105, .160, .055), col=NERO), canalina=dict(larga=.022, sporge=.012),
        paraurti=[dict(dove='muso', y=.560, alto=.130, sporge=.105, fino=1.745, raggio=.012, bombato=.0, punta=.02, col=FERRO, basso=2),
            dict(dove='coda', y=.420, alto=.090, sporge=.060, fino=-1.66, raggio=.012, bombato=0, punta=.02, col=FERRO, basso=2)],
        clad=dict(largo=.052, sporge=.045, col=GREZZO, quadro=2.6, corti=.430),
        muso_ap=[
            dict(q=[('d', 0, .515), ('d', .60, .515), ('f', 1.70, .515), ('f', 1.55, .515), ('f', 1.55, .15), ('d', 0, .15)], col=PLAST, tutto=1, lontana=1),
            dict(q=[('d', 0, .930), ('d', .535, .930, .012), ('d', .535, .712, .012), ('d', 0, .712)], col=LUCIDO, giu=.012, ombra=.25, lontana=1),
        ] + [dict(q=[('d', .040, y + .013, .005), ('d', .285, y + .013, .005), ('d', .285, y - .013, .005), ('d', .040, y - .013, .005)], col=BOCCA, giu=.034, ombra=.7) for y in (.765, .820, .875)],
        targa_ant=(.425, .055),
        fianco_ap=[dict(q=[('f', a, y + .022, .004), ('f', a + .055, y + .022, .004), ('f', a + .055, y - .022, .004), ('f', a, y - .022, .004)], col=CERNIERA, giu=-.014, solo='fuga') for a, y in ((.688, 1.02), (.688, .62))]   # le cerniere a vista
            + [dict(q=[('f', .800, y + .008, .003), ('f', .900, y + .008, .003), ('f', .900, y - .008, .003), ('f', .800, y - .008, .003)], col=NERO, giu=.008, solo='minuti') for y in (.925, .955, .985)],
        pedana=dict(z=(.68, -.66), y=.330, x=.850, larga=.120, alta=.030, col=FERRO, bracci=(.45, -.45), lontana=0),
        coda_ap=[dict(q=[('r', 0, .440), ('r', .70, .440), ('f', -1.62, .440), ('f', -1.40, .440), ('f', -1.40, .15), ('r', 0, .15)], col=PLAST, tutto=1, lontana=1)], targa_post=dict(y=.533, tasca=[('r', 0, .597), ('r', .275, .597, .006), ('r', .275, .470, .006), ('r', 0, .470)], giu=.006),
        tergilunotto=None, antenna=None, scarico=[dict(x=-.45, y=.365, z=.105, r=.022, giu=.25)], portellone_fuga=1, sportellino=(-1.42, 1.030, .056),
        scorta=dict(x=-.11, y=1.010, r=.345, larg=.175, su=.030, ferro='ferro_fuoristrada', cerniere=(1.09, .81), maniglia=1.00, cern_x=(.590, .700), man_x=(-.61, -.49)), cardine='lato',
        ruota='ferro_fuoristrada', larga_ruota=.185, ruota_dentro=.085, luce=.055,
        guidata=dict(torce=4, corda=.013), vicina=dict(tol=.022, corda=.075, torce=24), lontana=dict(piatta=True, stacchi=1, versi=1, vano=1, tol=.100, corda=.15, arco=2.5, passo=12),
        ),
}
CERCHI = {
    'ferro_fuoristrada': dict(n=8, lati=16, mozzo=.56, dentro=.20, fuori=.36, tappo=.24, tasselli=.010, col=(226, 226, 220), lato=(70, 71, 73), bordo=(232, 232, 226), piatta=True, misure=dict(r=.38, larg=.185, quota=.55)),   # acciaio bianco con otto finestre, gomma scolpita
}
