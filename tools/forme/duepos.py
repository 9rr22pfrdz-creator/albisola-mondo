# Scocca `duepos`: due posti da città, più corta di tre metri e alta come una berlina intera: muso cortissimo, parabrezza quasi sopra la ruota, coda in piedi, motore dietro. La parte bassa
# è di plastica scura tutto attorno, a fascia. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
SHAPES = {
    'duepos': dict(L=2.78, W=.79, hr=1.53, hh=.88, hb=.96, fa=.49, yD=.98, eD=.08, wr=.288, y0=.18, tw=.76, p3=True, nose=.2, tail=.12, ra=.46, dA=.55, dB=1.25, eC=.19, bz=-.23, zf=.57),
}
CERCHI = {   # tre razze doppie
    'doppie3': dict(n=3, lati=16, coppia=.62, mozzo=.30, dentro=.150, fuori=.200, tappo=.18, cava=.012, col=(188, 191, 195), lato=(66, 68, 72), bordo=(196, 199, 203), misure=dict(r=.288, larg=.19, quota=.69)),
}
FASCIA = (52, 54, 58)   # la plastica scura della parte bassa
TRATTI = {
    'duepos': dict(
        base=dict(y0=.18, hr=1.53),
        cintura=[(-1.39, 1.010), (-1.0, 1.000), (-.5, .985), (0, .968), (.5, .950), (.84, .935), (1.39, .87)],
        fianco=[(.13, .90), (.17, .940), (.215, .966), (.26, .980), (.31, .986), (.37, .988), (.46, .992), (.58, .998), (.70, 1.0), (.80, .996), (.88, .986), (.94, .970), (1.0, .946), (1.06, .920), (1.2, .862), (1.35, .800), (1.47, .748), (1.6, .68)],
        pianta=[(-1.39, .940), (-1.15, .984), (-.9, 1.0), (-.4, 1.0), (.2, .992), (.7, .992), (1.0, .986), (1.2, .964), (1.39, .915)],
        pianta_alta=[(-1.39, .87), (-1.1, .920), (-.7, .965), (-.2, .995), (.2, 1.0), (.5, .985), (.8, .950), (1.2, .90)],
        muso=[(.12, .080), (.16, .036), (.20, .012), (.26, 0), (.50, .002), (.60, .006), (.66, .012), (.70, .024), (.74, .050), (.80, .11), (.90, .24)],
        muso_curva=(.030, 2), muso_pianta=[(.20, [(0, 0, .12), (.56, .012, .015), (.80, .120)]), (.72, [(0, 0, .12), (.50, .012, .015), (.80, .140)])],
        muso_spigoli=[dict(p=[(0, .436), (.22, .438), (.38, .445), (.52, .458), (.66, .476)], forte=.020, su=.012, giu=.24), dict(p=[(0, .728), (.30, .732), (.52, .745)], forte=.016, su=.08, giu=.07, sfuma=.06)], muso_angolo=[(.2, .09), (.45, .10), (.8, .13)],
        cofano=[(0, .700), (.03, .735), (.08, .772), (.16, .816), (.28, .872), (.40, .920), (.55, .960), (.8, .99)],
        cofano_bombe=.060, nervatura=dict(davanti=.38, dietro=.46, alta=.014),
        tetto=[(.32, .775), (.55, .948), (.72, 1.080), (.90, 1.215), (1.08, 1.340), (1.25, 1.436), (1.40, 1.490), (1.58, 1.520), (1.82, 1.530), (2.1, 1.527), (2.35, 1.512), (2.56, 1.486), (2.78, 1.44)],
        tetto_bombe=.048, vetro_curva=.15,
        coda=[(.12, .15), (.17, .085), (.22, .045), (.30, .014), (.40, .001), (.50, 0), (.60, .005), (.72, .013), (.84, .023), (.95, .035), (1.05, .050), (1.15, .070), (1.25, .097), (1.35, .134), (1.44, .180), (1.53, .25)],
        coda_piega=dict(y=.520, alto=.016, fondo=.028), coda_curva=(.075, 2.4), coda_angolo=[(.2, .10), (.45, .11), (.65, .12), (.95, .12), (1.1, .12), (1.45, .11)],
        smusso=[(-2, .075), (-1.1, .080), (0, .078), (.3, .060), (.6, .055), (.8, .060), (1.1, .050), (1.3, .034), (1.5, .030)],
        archi=(.010, .018, .024), labbro=(.016, .007),
        piega=dict(z=[(-1.3, .800), (0, .772), (1.0, .745)], forte=.010, da=-1.30, a=1.16),
        fondo=.195,
        cofano_filo=dict(d=[(.40, .070), (.6, .076), (.80, .082)], punti=[('t', .640, .88, .08), ('t', .570, 1.03, .08), ('t', .44, 1.165, .08), ('t', .26, 1.240, .12), ('t', 0, 1.262)], punta=.80, angolo=('t', .570, 1.03)),
        montante=[(-2, .078), (0, .078), (.25, .054), (.7, .052)],
        faro=None, muso_giunto=52, muso_fuga=(.012, 0, .024),
        # goccia corta: tonda verso il centro, la punta in fuori e in su. Dentro è in tinta, con una parabola sola nella sua ghiera e un filo di luce sotto
        fari=[dict(curva=[('d', .440, .672), ('d', .452, .722), ('d', .500, .764), ('d', .580, .793), ('d', .660, .812), ('d', .722, .820), ('d', .750, .805), ('d', .755, .765), ('d', .743, .705), ('d', .715, .655), ('d', .660, .630), ('d', .590, .618), ('d', .510, .618), ('d', .458, .636)], fondo='tinta', giu=.036, bombato=.008, pezzi=[
            dict(t='parabola', p=(.522, .692), r=.054, lontana=1),
            dict(t='guida', lungo=(('d', .590, .628), ('d', .745, .770)), dentro=.014, largo=.012),
            dict(t='perla', p=(.640, .735), r=.026, ghiera=METALLO, luce='ambra')])],
        fanale=[('r', .672, 1.045, .04), ('r', .585, 1.020, .05), ('r', .580, .690, .05), ('r', .655, .670, .04), ('f', -1.245, .690, .04), ('f', -1.195, .735, .05), ('f', -1.170, 1.010, .05), ('f', -1.215, 1.055, .04)], fanale_giunto=3, coda_giunto=134, portellone_fuga=1, coda_fuga=(.04, -.14),
        fanale_dentro=dict(col=(86, 8, 13), bordo=.0045, sporge=.012, anelli=[(.645, .960, .034), (.645, .860, .034)], strisce=[
            dict(q=[('r', .602, .800, .02), ('f', -1.215, .800, .02), ('f', -1.218, .762, .02), ('r', .602, .758, .02)], col=(204, 88, 18), pm=20),
            dict(q=[('r', .602, .742, .02), ('f', -1.220, .744, .02), ('f', -1.226, .708, .02), ('r', .602, .704, .02)], col=(226, 222, 216), pm=0)]),
        portellone=[('r', .525, 1.390), ('r', .555, 1.26, .1), ('r', .572, 1.10, .05), ('r', .625, 1.052)], portellone_giu=[('r', .570, .80, .05), ('r', .566, .62, .05), ('r', .52, .560, .05), ('r', .30, .550, .1), ('r', 0, .548)],
        lunotto=[('r', 0, 1.402), ('r', .36, 1.396, .1), ('r', .480, 1.370, .04), ('r', .540, 1.10, .05), ('r', .46, 1.012, .06), ('r', .20, .998, .1), ('r', 0, .996)], tetto_fine=-1.185,
        vetri=dict(sopra=[(-1.6, .062), (-.9, .056), (-.3, .050), (.2, .048), (.7, .050)], chiude=(-.70, -.56), spigolo=.055, cornice=(.013, .016), montante=.060, telaio=.014, specchio=.36, inclina=.13, barra=.038),
        porta=dict(y=.300, raggio=.06, arco=.05), maniglie=[(.150, .850)], sottoporta=(.440, .440),
        specchio=dict(p=(.862, 1.010, .355), l=(.185, .140, .155), pm=15),
        muso_ap=[
            dict(q=[('d', 0, .436), ('d', .22, .438, .1), ('d', .38, .445, .1), ('d', .52, .458, .1), ('d', .66, .476, .1), ('f', 1.10, .492), ('f', 1.05, .165), ('d', 0, .165)], col=FASCIA, lontana=1),
            dict(q=[('d', 0, .590), ('d', .24, .600, .10), ('d', .405, .640, .012), ('d', .385, .580, .05), ('d', .25, .520, .10), ('d', 0, .505)], col=BOCCA, giu=.026, ombra=.7, lontana=1, stecche=[(.548, .013)], scol=METALLO),   # il sorriso da un faro all'altro, con una stecca sola
            dict(q=[('d', 0, .300), ('d', .36, .300, .02), ('d', .40, .275, .02), ('d', .35, .238, .02), ('d', 0, .236)], col=BOCCA, giu=.022, ombra=.8),
            dict(ovale=(.560, .340, .042, .042), col=NERO, giu=.016, ombra=.7, vicina=1, fendi=(.560, .340, .032)),
        ], targa_ant=(.375, .055),
        coda_ap=[
            dict(q=[('r', 0, .436), ('r', .22, .438, .1), ('r', .38, .445, .1), ('r', .52, .458, .1), ('r', .66, .476, .06), ('f', -1.12, .492), ('f', -1.05, .165), ('r', 0, .165)], col=FASCIA, lontana=1),
            dict(q=[('r', 0, .300), ('r', .36, .300, .04), ('r', .42, .225, .04), ('r', 0, .225)], col=PLAST, giu=.014),
            dict(q=[('r', .50, .405, .01), ('r', .62, .410, .01), ('r', .625, .378, .01), ('r', .51, .372, .01)], pm=3, col=(116, 10, 15), giu=-.005, vicina=1),
            dict(q=[('r', 0, .948), ('r', .568, .955), ('r', .568, .949), ('r', 0, .942)], col=FUGA, giu=.004, solo='fuga'),   # sotto il lunotto che si alza comincia lo sportellino
        ], targa_post=dict(y=.760, tasca=[('r', 0, .840), ('r', .278, .838, .02), ('r', .292, .682, .02), ('r', 0, .680)], pm=1, col=BIANCO),
        fianco_ap=[dict(q=[('f', .75, .300), ('f', .70, .440, .03), ('f', -.72, .440, .03), ('f', -.77, .300), ('f', -.77, .165), ('f', .75, .165)], col=FASCIA, lontana=1),
            dict(q=[('f', -.660, .905, .012), ('f', -.560, .905, .012), ('f', -.600, .765, .012), ('f', -.700, .765, .012)], col=BOCCA, giu=.018, ombra=.7, vicina=1, stecche=[(.798, .010), (.834, .010), (.870, .010)], scol=GRIGLIA)],   # la presa del motore, dietro la porta
        tergilunotto=dict(y=1.030, su=.02, l=.34), antenna=-.90, scarico=[dict(x=0, y=.262, z=.055, r=.024, giu=.25)], scarico_comprato=[dict(x=0, y=.262, r=.030)], posti=2, motore='ele',   # il motore è sotto il piano del bagagliaio: non si vede, e davanti c'è un vano di moquette
        ruota='doppie3', larga_ruota=(.19, .21), ruota_dentro=(.108, .116), luce=.047, vicina=dict(tol=.019, corda=.058, torce=20), lontana=dict(piatta=True),
        ala=dict(x=.50, davanti=.08, lungo=.10, scende=.014, h=.024, sotto=1.412, stop=.14)),
}
