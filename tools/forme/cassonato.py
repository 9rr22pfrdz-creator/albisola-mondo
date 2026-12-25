# Scocca `cassonato` (Facchino): cabina corta e alta, squadrata, con gli spigoli in piedi agli angoli del muso, e dietro un cassone a sponde d'alluminio più largo della cabina.
# Il cofano scende dal vetro fino a una fascia nera coricata che unisce i due fari; sotto, tutto paraurti scuro. Telaio, serbatoio, paraciclisti e ruote gemelle si vedono.
# La pelle finisce dietro la cabina (tratto `cassone`). Misure uguali a js/vehicles.js (SHAPES), tratti descritti in tools/auto.py.
from auto_tinte import *
GREZZO, ALLUMINIO, FERRO, TELAIO, FERRO_SCURO = (43, 44, 47), (176, 178, 181), (224, 224, 219), (40, 41, 44), (72, 74, 78)
P = dict(L=5.6, W=1.0, hr=2.2, hh=1.1, hb=1.30, fa=1.0, ra=1.25, dA=.80, dB=1.50, eC=3.40, eD=3.30, yD=1.30, wr=.348, y0=.26, tw=.88, nose=.2, tail=.03, bed=.40, box=True, cap=True, bz=.70, zf=1.70)
F, H = P['L'] / 2, P['hr']; a = lambda d: round(F - d, 3); r = lambda e: round(e - F, 3)
SHAPES = {'cassonato': P}
maniglia = lambda z, y: dict(q=[('f', z - .022, y - .080, .02), ('f', z + .022, y - .080, .02), ('f', z + .022, y + .080, .02), ('f', z - .022, y + .080, .02)], col=NERO, giu=.012, vicina=1)
montante = lambda z, l=.05: (.985, 1.006, .905, 1.305, z - l / 2, z + l / 2, (120, 122, 126), 'fuga')   # i piantoni fra una sponda e l'altra
TRATTI = {
    'cassonato': dict(
        base=dict(y0=.26, hr=H),
        cintura=[(-F, 1.30), (.7, 1.30), (a(1.75), 1.295), (a(1.40), 1.265), (a(1.10), 1.225), (a(.80), 1.19), (F, 1.0)],
        fianco=[(.24, .900), (.30, .922), (.42, .938), (.60, .947), (.80, .953), (.92, .954), (1.0, .948), (1.08, .938), (1.2, .915), (1.32, .885), (1.42, .855), (1.5, .825), (1.62, .78)],
        pianta=[(-F, .985), (.4, .990), (1.0, 1.0), (a(1.0), 1.0), (a(.6), .995), (a(.3), .985), (F, .965)],
        pianta_alta=[(-F, .985), (.6, .990), (1.1, 1.0), (a(1.5), .995), (a(1.1), .975), (a(.8), .955), (F, .92)],
        # la faccia in piedi: paraurti in fuori con la mensola, fascia incassata coi fari, labbro del cofano che la copre
        muso=[(.20, .150), (.25, .085), (.30, .040), (.36, .014), (.44, .002), (.54, 0), (.64, .006), (.70, .030), (.75, .050), (.82, .056), (.90, .062), (.97, .072), (1.02, .092), (1.08, .135), (1.15, .22)],
        muso_curva=(.014, 2), muso_pianta=[(.30, [(0, 0, .20), (.700, .040, .008), (.875, .160, .012), (.95, .300)]), (.62, [(0, 0, .20), (.735, .036, .008), (.890, .150, .012), (.95, .290)]), (1.02, [(0, 0, .20), (.735, .040, .008), (.880, .170, .012), (.95, .310)])],   # larga e dritta, e uno spigolo in piedi per parte
        muso_angolo=[(.2, .05), (.7, .05), (1.0, .07)],
        muso_spigoli=[dict(p=[(0, .700), (.60, .702), (.90, .716)], forte=.040, su=.018, giu=.26, pieno=1, sfuma=(0, .08), curva=.03)],
        cofano=[(0, .84), (.05, .960), (.09, 1.005), (.16, 1.048), (.28, 1.098), (.45, 1.160), (.64, 1.225), (.80, 1.280), (1.2, 1.42)],
        cofano_bombe=.045, nervatura=dict(davanti=.44, dietro=.60, alta=.022),
        tetto=[(.60, 1.02), (.80, 1.280), (1.00, 1.545), (1.20, 1.800), (1.36, 1.995), (1.47, 2.095), (1.58, 2.152), (1.72, 2.182), (1.95, 2.196), (2.25, 2.20), (5.6, 2.20)],
        tetto_bombe=.040, vetro_curva=.140, viste=(1.5, 1.35),
        coda=[(0.24, 3.315), (0.45, 3.302), (0.8, 3.3), (1.3, 3.302), (1.7, 3.31), (1.95, 3.32), (2.08, 3.336), (2.15, 3.362), (2.2, 3.42)],
        coda_curva=(.022, 2.5), coda_angolo=[(.2, .05), (1.2, .055), (2.1, .07)],
        smusso=[(-F, .07), (.7, .075), (a(1.6), .085), (a(1.2), .080), (a(.8), .080), (a(.45), .105), (F, .11)],
        archi=(.016, .022, .022), labbro=(.018, .008),
        piega=dict(z=[(.5, 1.10), (1.5, 1.09), (a(.7), 1.04)], forte=.008, da=.75, a=a(.95)),
        solchi=(), fondo=.29, mezzo_punti=50,
        cofano_filo=dict(d=[(a(1.0), .075), (a(.60), .085), (a(.34), .110)], punti=[('t', .70, a(.300), .04), ('t', .55, a(.200), .05), ('t', .45, a(.098), .04), ('t', .2, a(.082), .2), ('t', 0, a(.080))], punta=a(.34), angolo=('t', .45, a(.098))),
        montante=[(-F, .070), (.72, .070), (a(1.5), .064), (a(1.0), .056), (F, .052)],
        # corto e in piedi, dentro la fascia: due parabole una sull'altra
        faro=None, muso_giunto=60, muso_fuga=(.012, 0, .024),
        fari=[dict(q=[('d', .520, .755, .02), ('d', .510, .985, .03), ('d', .60, 1.012, .04), ('d', .722, 1.020, .02), ('d', .722, .755, .02)], fondo='nero', giu=.036, cornice=None, pezzi=[
            dict(t='parabola', p=(.622, .820), r=.052, lontana=1), dict(t='parabola', p=(.622, .942), r=.052, lontana=1)])],
        portellone=[('r', .800, 2.03), ('r', .855, 1.70), ('r', .905, 1.30)],
        fanale=None, fanale_giunto=2, coda_giunto=90, coda_fuga=(.008, -.60), fanali=[],
        lunotto=[('r', 0, 1.96), ('r', .52, 1.95, .05), ('r', .56, 1.50, .05), ('r', 0, 1.49)], tetto_fine=.590,
        vetri=dict(sopra=[(.6, .20), (1.2, .19), (a(1.62), .135), (a(1.42), .090), (a(1.0), .066)], chiude=(.735, .765), davanti=a(1.16), spigolo=.05, specchio=a(1.36), inclina=.10, barra=.036, cornice=(.013, .015), montante=.045, telaio=.018),
        porta=dict(y=.520, raggio=.06, arco=.045), maniglie=[maniglia(P['bz'] + .085, 1.150)],
        sottoporta=None,
        specchio=dict(p=(1.055, 1.500, a(1.17)), l=(.200, .370, .165), col=PLAST),
        muso_ap=[
            dict(q=[('d', 0, .722), ('d', .60, .724), ('d', .80, .732), ('f', a(.50), .738), ('f', a(.80), .60), ('f', a(.80), .16), ('d', 0, .20)], col=GREZZO, lontana=1),
            dict(q=[('d', 0, .925), ('d', .505, .925, .01), ('d', .512, .775, .01), ('d', 0, .775)], col=NERO, giu=.020, lontana=1, ombra=.4, stecche=[(.825, .012), (.875, .012)], scol=(66, 68, 72)),   # la fascia nera che unisce i fari
            dict(q=[('d', 0, .610), ('d', .46, .610, .03), ('d', .52, .420, .04), ('d', 0, .410)], col=(104, 106, 110), giu=.034, ombra=.6, lontana=1, rombi=(.056, .038, .007)),   # la griglia bassa, a rete
            dict(q=[('d', .580, .640, .015), ('d', .720, .643, .015), ('d', .720, .600, .015), ('d', .585, .597, .015)], pm=20, col=(214, 104, 22), giu=.006, vicina=1),   # le frecce, a parte, nel paraurti
            dict(q=[('d', .590, .540, .02), ('d', .715, .545, .02), ('d', .700, .420, .02), ('d', .610, .415, .02)], col=NERO, giu=.022, ombra=.6, vicina=1)],
        targa_ant=(.350, .055), coda_ap=(), targa_post=dict(y=.60),
        fianco_ap=[dict(q=[('f', .60, .462), ('f', a(1.30), .462), ('f', a(1.30), .20), ('f', .60, .20)], col=GREZZO, lontana=1)], tergilunotto=None, antenna=None, scarico=(), sportellino=None,
        cassone=dict(chiude=.590, da=.480, x=.995, y=.900, alto=.40, spessa=.028, gole=3, cava=.008, cabina=.945, pareti=(a(.88), .61), luci=(.600, .880, .680, .785), targa=.600, ganci=.80, sponda=1, col=ALLUMINIO, dentro=(98, 80, 64), ferro=TELAIO,
            scatole=[(.895, .945, 1.30, 2.09, .420, .465, FERRO_SCURO), (0, .945, 2.09, 2.135, .420, .465, FERRO_SCURO), (0, .895, 1.70, 1.735, .430, .455, FERRO_SCURO, 'fuga'),   # il cavalletto portascale dietro la cabina
                montante(.455), montante(-1.15), montante(-2.775),
                (.36, .43, .60, .80, r(.06), .95, TELAIO, 'fuga'), (0, .36, .62, .74, r(.10), r(.04), TELAIO, 'fuga'), (0, .36, .62, .74, r(2.4), r(2.32), TELAIO, 'minuti'),   # longheroni e traverse
                (.50, .86, .46, .80, -.62, -.02, (30, 31, 33), 'fuga'), (.52, .84, .52, .80, .06, .40, (58, 60, 64), 'fuga'),   # serbatoio, cassetta della batteria
                (.905, .930, .690, .760, -.98, .42, ALLUMINIO, 'fuga'), (.905, .930, .500, .570, -.98, .42, ALLUMINIO, 'fuga'), (.88, .906, .47, .88, -.80, -.76, TELAIO, 'fuga'), (.88, .906, .47, .88, .20, .24, TELAIO, 'fuga'),   # paraciclisti
                (0, .92, .470, .560, r(.10), r(.05), TELAIO, 'fuga', 7), (.50, .54, .54, .86, r(.10), r(.06), TELAIO, 'fuga', 7),   # la barra paraincastro: è il paraurti dietro
                *[(x, x + .06, .868, .935, -2.822, -2.800, FERRO_SCURO, 'fuga', 8) for x in (.16, .72)],   # le cerniere della sponda dietro
                (.52, .925, .230, .480, r(.795), r(.785), (26, 27, 28), 'fuga'),   # il paraspruzzi
                *[(.94, .972, .820, .855, z, z + .10, (206, 112, 26), 'fuga') for z in (-2.45, -.35)],   # i catadiottri di lato
                (.36, .93, .46, .80, -.98, .40, TELAIO, 'lontana')]),
        lontana=dict(tol=.036), ruota='ferro_cassonato', larga_ruota=(.215, .42), ruota_dentro=(.158, .280), luce=.050, posti=2,
        ),
}
CERCHI = {
    'ferro_cassonato': dict(n=8, lati=16, mozzo=.58, dentro=.30, fuori=.44, tappo=.30, col=FERRO, lato=(60, 61, 64), bordo=(228, 228, 223), piatta=True, misure=dict(r=.348, larg=.205, quota=.58)),   # acciaio bianco, otto fori
}
