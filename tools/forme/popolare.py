# Scocca `popolare`: due volumi grossa per la categoria, cinque porte, fianchi alti con una nervatura profonda da un capo all'altro, vetri che si chiudono a punta col terzo vetrino. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
SHAPES = {
    'popolare': dict(L=4.36, W=.9, hh=.87, hb=1, hr=1.49, dA=1.15, dB=2.1, eC=.59, eD=.16, yD=1.04, fa=.9, ra=.82, wr=.318, y0=.17, tw=.7, nose=.2, tail=.16, bz=-.14, zf=.88),
}
# copricerchio a dieci fessure
CERCHI = {
    'coppa10f': dict(lati=16, n=10, mozzo=.48, dentro=.18, fuori=.37, gira=.07, tappo=.17, col=(172, 175, 179), lato=(104, 106, 110), bordo=(166, 169, 173), piatta=True, misure=dict(r=.318, larg=.205, quota=.68)),
}
TRATTI = {
    'popolare': dict(
        base=dict(y0=.17, hr=1.49), vetro_lontano=0,
        guidata=dict(torce=2.8, file=(.26, .34, .41, .47, .53, .62, .72, .95)),
        cintura=[(-2.1, 1.118), (-1.5, 1.086), (-1.1, 1.052), (-.6, 1.012), (-.04, .980), (.5, .956), (1.03, .934), (2.18, .85)],
        fianco=[(.13, .885), (.17, .930), (.215, .964), (.26, .980), (.31, .984), (.37, .982), (.46, .985), (.58, .995), (.70, 1.0), (.80, .999), (.88, .990), (.94, .970), (1.0, .938), (1.06, .904), (1.2, .830), (1.35, .745), (1.49, .660), (1.65, .55)],
        pianta=[(-2.18, .935), (-1.8, .980), (-1.4, 1.0), (-.8, .996), (0, .992), (.6, .994), (1.2, .990), (1.6, .965), (1.9, .925), (2.18, .87)],
        pianta_alta=[(-2.18, .80), (-1.7, .89), (-1.2, .950), (-.6, .986), (0, 1.0), (.5, .985), (1.0, .95), (1.5, .90), (2.1, .85)],
        muso=[(.11, .11), (.15, .048), (.19, .01), (.23, 0), (.27, .01), (.36, .014), (.46, .008), (.54, 0), (.58, .002), (.62, .014), (.68, .034), (.74, .058), (.78, .084), (.83, .15), (.9, .3)],
        muso_pianta=[   # larga e quasi piatta, poi l'angolo a tre quarti; in alto gira prima
            (.22, [(0, 0, .14), (.58, .04, .06), (.9, .22)]),
            (.46, [(0, 0, .14), (.55, .044, .08), (.9, .25)]),
            (.6, [(0, 0, .14), (.46, .038, .06), (.9, .275)]),
            (.76, [(0, 0, .14), (.4, .04, .03), (.89, .33)])],
        muso_spigoli=strette(   # il sorriso: la punta dell'auto sta lì, basso in mezzo e su sotto i fari; il ciglio sopra i fendinebbia; la lama del mento
            dict(p=[(0, .56), (.22, .572), (.38, .626), (.6, .66), (.88, .7)], forte=.02, su=.014, giu=.17),
            dict(p=[(.53, .418), (.66, .458), (.86, .480)], forte=.016, su=.10, giu=.016, sfuma=(.16, .1)),
            dict(p=[(0, .232), (.58, .24), (.86, .29)], forte=.014, su=.06, giu=.03)),
        muso_curva=(.03, 2), muso_angolo=[(.2, .14), (.5, .15), (.8, .18)], muso_fuga=(.012, 0, .024),
        cofano=[(0, .69), (.04, .735), (.08, .772), (.14, .806), (.25, .842), (.42, .879), (.65, .915), (.9, .946), (1.15, .971), (1.4, .995)],
        cofano_bombe=.078, nervatura=[dict(davanti=.42, dietro=.611, alta=.018, alta_vetro=.018), dict(davanti=.2, dietro=.36, alta=.008, alta_vetro=0)],
        tetto=[(.92, .848), (1.15, .971), (1.38, 1.098), (1.62, 1.228), (1.86, 1.348), (2.08, 1.444), (2.3, 1.488), (2.55, 1.498), (2.85, 1.491), (3.15, 1.480), (3.4, 1.462), (3.6, 1.441), (3.8, 1.412), (4.36, 1.32)],
        tetto_bombe=.050, vetro_curva=.17,
        coda=[(.12, .20), (.17, .12), (.22, .062), (.30, .022), (.42, .002), (.52, 0), (.60, .010), (.66, .026), (.74, .040), (.84, .056), (.92, .072), (.98, .090), (1.04, .122), (1.10, .180), (1.2, .285), (1.32, .410), (1.42, .515), (1.5, .60)],
        coda_piega=dict(y=.560, alto=.020, fondo=.014), coda_curva=.14, coda_angolo=[(.2, .22), (.6, .22), (.95, .16), (1.1, .12), (1.4, .10)],
        smusso=[(-2, .06), (-1.2, .07), (0, .07), (.3, .058), (.8, .055), (1.0, .085), (1.4, .13), (2, .14)],
        archi=(.012, .022, .030), labbro=(.016, .007),
        # la nervatura: dal parafango davanti al fanale, sopra le maniglie, e la lamiera sotto rientra; in basso un secondo solco
        piega=dict(z=[(-2.0, .925), (-1.2, .908), (-.4, .889), (.4, .868), (1.3, .838)], forte=.022, da=-2.12, a=1.74),
        solchi=[dict(z=[(-1.0, .470), (.9, .470)], forte=-.014, alto=.075, da=-1.10, a=1.0, sfuma=.4)],
        fondo=.188,
        cofano_filo=dict(d=[(.88, .074), (1.08, .082), (1.34, .094), (1.62, .112)], punti=[('t', .732, 1.700, .08), ('t', .672, 1.808, .08), ('t', .535, 1.935, .08), ('t', .385, 2.018, .06), ('t', .20, 2.043, .2), ('t', 0, 2.050)], punta=1.62, angolo=('t', .385, 2.018)),
        montante=[(-2, .080), (0, .078), (.25, .054), (.9, .054)],
        muso_giunto=50,
        fanale=[('r', .628, .775, .02), ('r', .72, .762, .05), ('f', -1.99, .780, .04), ('f', -1.76, .912, .015), ('f', -1.93, 1.010, .05)],
        portellone=[('r', .565, 1.365), ('r', .640, 1.19, .1), ('r', .665, 1.08, .05), ('r', .655, .985)], portellone_giu=[('r', .618, .700, .05), ('r', .590, .600, .05), ('r', .40, .580, .1), ('r', 0, .576)],
        fanale_giunto=2, coda_giunto=124,
        lunotto=[('r', 0, 1.350), ('r', .45, 1.344, .1), ('r', .535, 1.326, .03), ('r', .610, 1.130, .05), ('r', .47, 1.078, .2), ('r', 0, 1.068)],
        tetto_fine=-1.60,
        vetri=dict(sopra=[(-1.6, .056), (-.3, .050), (.2, .048), (.6, .050), (1.0, .050)], coda=[(-1.72, .050), (-1.36, 0)], cornice=(.013, .017), montante=.042, telaio=.013, specchio=.73, inclina=.13, barra=.040),
        porta=dict(y=.295, raggio=.05, arco=.05, stacco=40), maniglie=[(.165, .826), (.345, .842)],
        sottoporta=(.244, .232),
        specchio=dict(p=(.960, 1.012, .76), l=(.205, .145, .165)),
        muso_ap=[
            dict(q=[('d', 0, .225), ('d', .5, .225), ('f', 1.62, .235), ('f', 1.62, .170), ('d', 0, .170)], col=PLAST, tutto=1),
            # il sorriso della casa: basso in mezzo, con gli angoli che salgono fino ai fari
            dict(q=[('d', 0, .706), ('d', .16, .707, .12), ('d', .28, .720, .12), ('d', .387, .745, .008), ('d', .400, .668, .02), ('d', .27, .608, .12), ('d', .14, .584, .12), ('d', 0, .582)], col=BOCCA, giu=.026, ombra=.6, lontana=1, stecche=[(.664, .010)], scol=GRIGLIA),
            # in basso una fessura larga, con le feritoie in piedi; ai lati i fendinebbia, in una losanga coricata sotto il suo ciglio
            dict(q=[('d', 0, .384), ('d', .465, .380, .03), ('d', .520, .318, .04), ('d', .480, .278, .04), ('d', 0, .270)], col=PLAST, giu=.010, lontana=1),
            dict(q=[('d', .020, .368, .012), ('d', .072, .368, .012), ('d', .072, .290, .012), ('d', .020, .290, .012)], col=FILO, giu=.030, ombra=.8, copie=[(.092 * i, 0) for i in range(5)], solo='fuga'),
            dict(q=[('d', .575, .392, .03), ('d', .66, .436, .03), ('d', .795, .452, .02), ('d', .800, .392, .03), ('d', .715, .328, .04), ('d', .600, .322, .04)], col=PLAST, giu=.012, lontana=1),
            dict(ovale=(.695, .388, .044, .043), col=NERO, giu=.012, fendi=(.695, .388, .035)),
            dict(q=[('d', .590, .616, .010), ('d', .765, .634, .010), ('d', .765, .600, .010), ('d', .590, .582, .010)], col=NERO),   # la cornice del trattino di luce
            ], targa_ant=(.500, .055),
        fari=[   # sottile e attaccato alla griglia: grigio fumo, una lente e una parabola, la freccia è tutta la fascia di sotto; e il trattino di luce staccato, sotto il sorriso
            dict(q=[('d', .4, .738, .012), ('d', .62, .772, .06), ('f', 1.735, .802, .015), ('f', 1.79, .742, .04), ('d', .74, .690, .08), ('d', .42, .664, .02)], fondo='fumo', giu=.036, pezzi=[
                dict(t='zona', linea=[('d', .39, .682), ('d', .60, .694), ('d', .75, .714), ('f', 1.76, .752)], lato='giu', fondo='ambra', giu=.010),
                dict(t='lente', p=(.668, .742), r=.037, lontana=1), dict(t='parabola', p=(.560, .727), r=.033)]),
            dict(q=[('d', .598, .614), ('d', .757, .6305), ('d', .757, .6025), ('d', .598, .586)], fine=.2, fondo='led', filo=None, bordo=False, giu=.003, lontano=(228, 239, 255), pezzo=6, pezzi=[])],   # la luce è il fondo stesso, non una striscia posata dentro: nel modello vicino il fondo la copriva
        coda_ap=[
            dict(q=[('r', 0, .330), ('r', .50, .330, .06), ('r', .66, .300, .05), ('r', .74, .215, .03), ('r', .74, .170), ('r', 0, .170)], col=PLAST, giu=.012, lontana=1),
            dict(q=[('r', .56, .405, .01), ('r', .72, .412, .01), ('r', .725, .378, .01), ('r', .57, .370, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.755, tasca=[('r', 0, .845), ('r', .29, .842, .02), ('r', .305, .685, .02), ('r', 0, .682)], listello=(.255, .828, .010, METALLO)),
        fanale_dentro=dict(col=(120, 9, 14), strisce=[
            dict(lungo=(('r', .64, .775), ('f', -1.82, .875)), da=.014, a=.044, col=(224, 34, 38))]),
        fanali=[dict(q=[('r', .647, .968), ('r', .47, .945, .03), ('r', .365, .905, .02), ('r', .44, .862, .03), ('r', .636, .845)], sporge=.010, col=(120, 9, 14), strisce=[
            dict(q=[('r', .625, .890, .006), ('r', .625, .864, .006), ('r', .47, .876, .006), ('r', .435, .896, .006)], col=(224, 220, 216), pm=0)])],
        tergilunotto=dict(y=1.090, su=.02, l=.36), antenna=-1.40, scarico=[dict(x=-.46, y=.246, z=.060, r=.025, giu=.25)], sportellino=(-1.55, .800, .064),
        ruota='coppa10f', larga_ruota=.205, ruota_dentro=(.108, .098), luce=.045,
        ala=dict(x=.555, davanti=.10, lungo=.13, scende=.020, h=.026, sotto=1.350, stop=.15)),
}
