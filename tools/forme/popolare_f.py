# Scocca `popolare_f`: la compatta popolare con la coda lunga: +21 cm dietro l'asse, terzo vetro largo, portellone quasi in piedi fino al paraurti, barre nere. La faccia è quella della cinque porte (sorriso, feritoie in piedi,
# trattino sotto il faro) col muso più teso e i fari più piccoli. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
SHAPES = {
    'popolare_f': dict(L=4.57, W=.9, hr=1.51, hh=.87, hb=1, fa=.9, yD=1.03, eD=.14, wr=.318, y0=.17, tw=.74, rails=True, nose=.2, tail=.16, ra=1.03, dA=1.15, dB=2.14, eC=.5, bz=-.035, zf=.99, zd=-1.15),
}
CERCHI = {
    'ipsilon_semp': dict(lati=16, n=5, coppia=.34, mozzo=.32, dentro=.17, fuori=.20, tappo=.17, cava=.014, col=(178, 181, 185), lato=(70, 72, 76), bordo=(186, 189, 193), misure=dict(r=.318, larg=.21, quota=.68)),   # cinque razze a ipsilon larga
}
TRATTI = {
    'popolare_f': dict(
        base=dict(y0=.17, hr=1.51),
        guidata=dict(torce=5., corda=.016, tol=.004),
        cintura=[(-2.28, 1.082), (-1.6, 1.056), (-1.1, 1.032), (-.6, 1.006), (0, .978), (.6, .954), (1.14, .932), (2.285, .84)],
        fianco=[(.13, .890), (.17, .934), (.215, .966), (.26, .981), (.31, .985), (.37, .983), (.46, .985), (.58, .995), (.70, 1.0), (.80, .999), (.88, .990), (.94, .970), (1.0, .938), (1.06, .904), (1.2, .836), (1.35, .762), (1.51, .685), (1.65, .59)],
        pianta=[(-2.285, .935), (-1.8, .982), (-1.3, 1.0), (-.7, .996), (.1, .992), (.7, .994), (1.3, .994), (1.7, .980), (2.0, .952), (2.285, .905)],
        pianta_alta=[(-2.285, .865), (-1.7, .925), (-1.2, .958), (-.6, .987), (.1, 1.0), (.6, .985), (1.1, .955), (1.6, .915), (2.285, .86)],
        muso=[(.12, .17), (.16, .095), (.20, .045), (.26, .015), (.34, .003), (.42, 0), (.52, 0), (.60, .003), (.66, .009), (.71, .018), (.75, .030), (.79, .051), (.83, .094), (.88, .19), (.95, .40)],
        muso_piega=dict(y=.600, alto=.016, fondo=.013), muso_curva=(.150, 2.5), muso_angolo=[(.2, .20), (.5, .19), (.8, .16)],
        cofano=[(0, .712), (.03, .778), (.07, .814), (.14, .840), (.28, .866), (.55, .899), (.85, .932), (1.15, .964), (1.4, .988)],
        cofano_bombe=.050, nervatura=dict(davanti=.44, dietro=.66, alta=.034),
        tetto=[(.92, .842), (1.15, .964), (1.40, 1.110), (1.65, 1.250), (1.90, 1.382), (2.12, 1.471), (2.32, 1.502), (2.6, 1.511), (3.0, 1.509), (3.4, 1.500), (3.75, 1.486), (4.05, 1.465), (4.57, 1.41)],
        tetto_bombe=.050, vetro_curva=.17,
        coda=[(.12, .20), (.17, .12), (.22, .062), (.30, .022), (.42, .002), (.52, 0), (.62, .006), (.72, .017), (.82, .030), (.92, .048), (1.00, .070), (1.06, .104), (1.12, .150), (1.22, .234), (1.32, .322), (1.42, .417), (1.50, .500), (1.65, .67)],
        coda_piega=dict(y=.520, alto=.018, fondo=.020), coda_curva=.13, coda_angolo=[(.2, .20), (.6, .20), (.95, .17), (1.1, .13), (1.4, .10)],
        smusso=[(-2.28, .06), (-1.2, .07), (0, .07), (.4, .058), (.9, .052), (1.15, .058), (1.6, .056), (2.28, .052)],
        archi=(.012, .022, .030), labbro=(.016, .007),
        # la nervatura profonda da un capo all'altro, sopra le maniglie, e il secondo solco basso: come la cinque porte
        piega=dict(z=[(-2.1, .930), (-1.3, .912), (-.3, .890), (.5, .868), (1.4, .838), (1.9, .820)], forte=.030, da=-2.22, a=1.86),
        spigoli=[dict(z=[(-1.0, .452), (-.2, .420), (.95, .398)], forte=.022, su=.10, giu=.08, da=-1.0, a=1.0, sfuma=.35)],
        fondo=.188,
        cofano_filo=dict(d=[(.88, .066), (1.2, .066), (1.93, .056)], punti=[('t', .720, 2.035, .06), ('t', .600, 2.112, .08), ('t', .405, 2.178, .02), ('t', .20, 2.204, .2), ('t', 0, 2.211)], punta=1.93, angolo=('t', .405, 2.178)),
        montante=[(-2.28, .080), (0, .078), (.3, .054), (1.0, .054)],
        faro=[('f', 1.980, .784, .03), ('d', .785, .722, .04), ('d', .62, .708, .08), ('d', .418, .757, .010)],
        faro_giunto=1, muso_giunto=50,
        fanale=[('r', .650, .905, .02), ('r', .655, .820, .03), ('r', .74, .800, .05), ('f', -2.10, .820, .05), ('f', -1.930, .930, .03), ('f', -1.975, 1.040, .05)],
        portellone=[('r', .605, 1.430), ('r', .690, 1.22, .1), ('r', .708, 1.10, .06), ('r', .668, 1.000)], portellone_giu=[('r', .640, .700, .05), ('r', .600, .562, .05), ('r', .42, .546, .08), ('r', 0, .543)],
        fanale_giunto=3, coda_giunto=124,
        lunotto=[('r', 0, 1.428), ('r', .50, 1.422, .1), ('r', .582, 1.400, .03), ('r', .672, 1.150, .04), ('r', .62, 1.106, .05), ('r', .45, 1.090, .2), ('r', 0, 1.082)],
        tetto_fine=-1.785,
        vetri=dict(sopra=[(-1.9, .070), (-1.4, .056), (-.3, .050), (.2, .048), (.6, .050), (1.1, .050)], chiude=(-1.880, -1.690), spigolo=.095, cornice=(.013, .017), montante=.042, telaio=.013, specchio=.84, inclina=.13, barra=.040, divisori=[(-1.20, .070, 1)]),
        porta=dict(y=.295, raggio=.05, arco=.05, stacco=50), maniglie=[(.165, .826), (.190, .846)],
        sottoporta=(.244, .232),
        specchio=dict(p=(.960, 1.010, .865), l=(.205, .145, .165), col=PLAST),
        muso_ap=[
            dict(q=[('d', 0, .225), ('d', .5, .225), ('f', 1.73, .235), ('f', 1.73, .170), ('d', 0, .170)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .728), ('d', .13, .729, .12), ('d', .27, .741, .12), ('d', .398, .766, .008), ('d', .390, .730, .02), ('d', .27, .692, .12), ('d', .13, .675, .12), ('d', 0, .673)], col=BOCCA, giu=.026, ombra=.6, lontana=1, stecche=[(.700, .009)], scol=GRIGLIA),
            dict(q=[('d', 0, .478), ('d', .54, .472, .05), ('d', .60, .440, .05), ('d', .56, .290, .06), ('d', .48, .262, .06), ('d', 0, .255)], col=PLAST, giu=.010, lontana=1),
            dict(q=[('d', .024, .448, .012), ('d', .080, .448, .012), ('d', .080, .286, .012), ('d', .024, .286, .012)], col=FILO, giu=.030, ombra=.8, copie=[(.104 * i, 0) for i in range(5)], solo='fuga'),
            dict(q=[('d', .650, .462, .02), ('d', .788, .488, .02), ('d', .792, .404, .03), ('d', .725, .358, .04), ('d', .642, .366, .02)], col=PLAST, giu=.014, lontana=1, fendi=(.716, .420, .032)),
        ], targa_ant=(.560, .055),
        # triangolo piccolo che sale verso fuori: cromato, quattro cubetti in fila, la freccia è la fascia di sotto
        faro_dentro=dict(fondo='cromo', giu=.034, pezzi=[
            dict(t='zona', linea=[('d', .42, .720), ('d', .62, .722), ('d', .77, .736), ('f', 1.99, .796)], lato='giu', fondo='ambra', giu=.012),
            dict(t='cubi', linea=[('d', .520, .765), ('d', .755, .785)], n=4, lato=(.036, .030), base=(40, 42, 46), lontana=1)]),
        fari=[dict(q=[('d', .600, .668, .010), ('d', .745, .678, .010), ('d', .745, .644, .010), ('d', .600, .634, .010)], fondo='nero', giu=.006, filo=None, pezzi=[dict(t='guida', lontana=1, linea=[('d', .620, .652), ('d', .725, .660)], largo=.014)])],
        coda_ap=[
            dict(q=[('r', 0, .345), ('r', .52, .345, .05), ('r', .60, .402, .05), ('r', .78, .408, .03), ('f', -1.96, .398, .05), ('f', -1.84, .28, .05), ('f', -1.74, .16), ('r', 0, .16)], col=PLAST, giu=.006, lontana=1),
            dict(q=[('r', 0, .536), ('r', .56, .538, .02), ('r', .54, .508, .02), ('r', 0, .506)], col=PLAST, giu=-.003, solo='fuga'),   # la soglia di carico, di plastica
            dict(q=[('r', .62, .380, .01), ('r', .77, .388, .01), ('r', .77, .350, .01), ('r', .63, .342, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.790, tasca=[('r', 0, .880), ('r', .29, .877, .02), ('r', .305, .720, .02), ('r', 0, .717)], listello=(.255, .864, .010, METALLO)),
        # nell'angolo un blocco alto con tre feritoie rosse in piedi, come la presa davanti; sul portellone un tassello con freccia e retromarcia
        fanale_dentro=dict(col=(104, 8, 13), strisce=[
            dict(q=[('r', .672, .978, .006), ('r', .708, .984, .006), ('r', .708, .838, .006), ('r', .672, .840, .006)], col=(230, 30, 36)),
            dict(q=[('r', .738, .992, .006), ('r', .774, 1.000, .006), ('r', .774, .842, .006), ('r', .738, .838, .006)], col=(230, 30, 36)),
            dict(q=[('f', -2.060, 1.010, .006), ('f', -2.010, 1.006, .006), ('f', -2.010, .880, .006), ('f', -2.060, .856, .006)], col=(230, 30, 36))]),
        fanali=[dict(q=[('r', .650, .988), ('r', .46, .974, .02), ('r', .345, .936, .012), ('r', .385, .872, .02), ('r', .640, .836)], sporge=.010, col=(104, 8, 13), strisce=[
            dict(q=[('r', .632, .972, .006), ('r', .468, .960, .012), ('r', .372, .930, .006), ('r', .632, .932, .006)], col=(204, 88, 18), pm=20),
            dict(q=[('r', .630, .912, .006), ('r', .384, .914, .006), ('r', .404, .885, .010), ('r', .624, .854, .006)], col=(224, 220, 216), pm=0)])],
        fianco_ap=[dict(q=[('f', .97, .9372), ('f', .6, .9525, .3), ('f', 0, .9765, .3), ('f', -.6, 1.0045, .3), ('f', -1.1, 1.0305, .3), ('f', -1.86, 1.0640), ('f', -1.86, 1.0495), ('f', -1.1, 1.0165, .3), ('f', -.6, .9905, .3), ('f', 0, .9625, .3), ('f', .6, .9385, .3), ('f', .97, .9232)], col=METALLO, giu=-.003, solo='fuga')],   # il filo chiaro solo alla base dei vetri
        barre=dict(col=(34, 35, 38), alte=.056, larghe=.034),
        tergilunotto=dict(y=1.112, su=.02, l=.38), antenna=-1.62, scarico=[dict(x=-.46, y=.246, z=.060, r=.025, giu=.25)], sportellino=(-1.70, .800, .064),
        ruota='ipsilon_semp', larga_ruota=.21, ruota_dentro=(.108, .098), luce=.045, vicina=None,
        ala=dict(x=.590, davanti=.10, lungo=.17, scende=.026, h=.026, sotto=1.425, stop=.15)),
}
