# Scocca `scoperta`: la piccola due posti senza tetto. Cofano basso fra due parafanghi a onda, muso a punta morbida con la bocca a sorriso, abitacolo in vista coi due archetti dietro i sedili e la
# capote piegata, coda corta e alta. Voci e unità come in utilitaria.py e in cima a tools/auto.py; le misure sono gli stessi numeri di js/vehicles.js.
from auto_tinte import *
SHAPES = {
    'scoperta': dict(L=3.98, W=.87, hr=1.23, hh=.66, hb=.87, fa=.8, ra=.86, dA=1.46, dB=1.86, eC=1.35, eD=.8, yD=.9, wr=.31, y0=.14, nose=.16, tail=.14, tw=.74, aperta=True, p3=True, bz=-.43, zf=.41),
}
CERCHI = {
    'fini5_scoperta': dict(n=5, lati=16, mozzo=.20, dentro=.13, fuori=.085, cava=.014, tappo=.13, col=(176, 179, 184), lato=(70, 72, 76), bordo=(190, 193, 197), misure=dict(r=.31, larg=.23, quota=.72)),   # cinque razze sottili chiare
}
TESTA = (88, 60, 46)   # la capote, testa di moro
TRATTI = {
    'scoperta': dict(
        base=dict(y0=.14, hr=1.23),
        cintura=[(-1.99, .80), (-1.6, .875), (-1.13, .895), (-.67, .880), (-.07, .868), (.53, .860), (.95, .835), (1.3, .775), (1.6, .675), (1.99, .48)],
        fianco=[(.12, .865), (.16, .915), (.22, .950), (.32, .970), (.44, .983), (.56, .995), (.66, 1.0), (.74, .994), (.80, .977), (.85, .950), (.90, .910), (.98, .855), (1.2, .765), (1.5, .665), (1.7, .60)],
        pianta=[(-1.99, .84), (-1.7, .925), (-1.2, 1.0), (-.7, .985), (0, .955), (.5, .955), (.9, .985), (1.2, 1.0), (1.5, .975), (1.8, .90), (1.99, .80)],
        pianta_alta=[(-1.99, .76), (-1.5, .88), (-1.1, .94), (-.4, .98), (.2, 1.0), (.8, .985), (1.3, .96), (1.99, .86)],
        muso=[(.10, .20), (.14, .125), (.18, .080), (.24, .060), (.32, .036), (.39, .008), (.43, 0), (.47, .006), (.52, .034), (.57, .090), (.62, .185), (.68, .36)], muso_curva=(.30, 2.3), muso_angolo=[(.2, .20), (.45, .24), (.7, .26)],
        cofano=[(0, .43), (.06, .525), (.15, .590), (.32, .642), (.51, .682), (1.02, .757), (1.46, .825), (1.7, .865)], cofano_bombe=.010, muso_spigoli=[dict(p=[(.63, .515), (.735, .40), (.79, .25)], forte=.020, dentro=.13, fuori=.05, sfuma=.09)],
        gobbe=[dict(x=.70, piatta=.015, largo=.25, alta=[(.40, 0), (1.16, .108), (1.92, 0)]), dict(x=.70, piatta=.02, largo=.28, alta=[(-1.95, 0), (-1.15, .066), (-.45, 0)])],
        tetto=[(1.28, .665), (1.46, .825), (1.66, 1.035), (1.86, 1.228), (2.1, 1.270), (2.6, 1.15), (3.18, .90), (3.98, .84)], tetto_bombe=.030, vetro_curva=.17,
        coda=[(.12, .30), (.17, .19), (.24, .105), (.33, .048), (.43, .014), (.52, 0), (.60, .004), (.68, .022), (.75, .038), (.80, .032), (.845, .004), (.862, .006), (.90, .05), (1.05, .26)], coda_curva=(.17, 2.3), coda_angolo=[(.2, .18), (.6, .20), (1.0, .15)],
        smusso=[(-1.99, .045), (-1.2, .065), (-.5, .050), (0, .045), (.6, .05), (1.1, .065), (1.5, .060), (1.99, .045)], spigolo_coda=.016,
        archi=(.010, .022, .038), labbro=(.015, .007),
        piega=dict(z=[(-1.2, .46), (-.4, .37), (.4, .33), (1.0, .36)], forte=.010, da=-1.0, a=1.0),
        spigoli=[dict(z=[(-1.75, .800), (-1.2, .822), (-.8, .800), (-.35, .745)], forte=.012, su=.055, giu=.070, da=-1.85, a=-.25, sfuma=.40)],
        fondo=.155,
        nervatura=dict(davanti=.42, dietro=.56, alta=0),   # non si vede: mette le file del cofano per lungo sulla scarpa del parafango, dove i riflessi facevano le punte
        cofano_filo=dict(fitto=.002, trama=(13, 1.42), d=[(.53, .085), (.9, .120), (1.3, .160)], punti=[('t', .655, 1.36, .05), ('t', .56, 1.58, .12), ('t', .41, 1.735, .16), ('t', .17, 1.822, .2), ('t', 0, 1.835)], punta=1.28, angolo=('t', .56, 1.58)),
        montante=[(-1.99, .10), (-.9, .09), (-.4, .06), (0, .05), (.25, .045), (.9, .045)], muso_giunto=48, muso_fuga=(.012, 0, .024), coda_giunto=128, coda_fuga=(.10, -.06),
        tetto_fine=-.625, dorso=1, viste=((-.7, 3.1), -1.1), creste=1,
        aperta=dict(bordo=[(1.20, .785), (1.46, .825), (1.8, .848), (2.4, .866), (2.9, .884), (3.2, .893), (3.5, .890), (3.8, .876), (3.98, .868)], bombe=.012, montante=[(-1.99, .10), (-.9, .09), (-.5, .065), (0, .035), (1.0, .035)],
            vasca=[('t', 0, .30), ('t', .50, .275, .06), ('t', .665, .17, .09), ('t', .665, -.50, .10), ('t', .50, -.605, .06), ('t', 0, -.615)], gobbe=[dict(x=0, piatta=.50, largo=.15, alta=[(-1.02, 0), (-.86, .044), (-.68, .050), (-.626, 0)])],
            telaio=dict(largo=.044, alto=.028, piede=.012, col=NERO), archi=[dict(x=.385, z=-.655, larga=.30, alta=1.055, r=.017, tondo=.10, inclina=.14, lunga=1.9, col=(30, 30, 32), dentro=(16, 16, 17))]),
        coperchio=[('t', 0, -1.035), ('t', .44, -1.015, .08), ('t', .555, -1.16, .12), ('t', .510, -1.72)], portellone=[('f', -1.80, .82)], portellone_giu=[('r', .492, .76, .03), ('r', .465, .665, .05), ('r', 0, .655)],
        dorso_ap=[dict(q=[('t', 0, -.630), ('t', .56, -.630, .03), ('t', .655, -.655, .04), ('t', .63, -.88, .10), ('t', .45, -.975, .15), ('t', 0, -1.0)], col=TESTA, giu=-.008, lontana=1, fine=.5),
            dict(q=[('t', 0, -.800), ('t', .40, -.795, .1), ('t', .60, -.765), ('t', .60, -.777), ('t', .40, -.809, .1), ('t', 0, -.814)], col=(52, 35, 27), giu=-.010, solo='minuti')],
        vetri=dict(sopra=[(-1.2, .05), (-.4, .05), (.1, .045), (.45, .040), (1.0, .040)], cornice=(.013, .013), montante=.03, telaio=.004, divisori=[]),
        porta=dict(y=.235, raggio=.09, arco=.05), maniglie=[(.165, .755)], sottoporta=(.205, .200), gonna=dict(y=.210, fuori=.014),
        specchio=dict(p=(.875, .945, .33), l=(.175, .115, .150)),
        fianco_ap=[dict(ovale=(.665, .640, .034, .015, 3.), pm=20, col=(222, 122, 28), giu=-.002, solo='minuti')],
        muso_ap=[
            dict(q=[('d', 0, .165), ('d', .50, .165), ('f', 1.60, .185), ('f', 1.60, .11), ('d', 0, .11)], col=PLAST),
            dict(q=[('d', 0, .388), ('d', .32, .396, .20), ('d', .575, .438, .02), ('d', .585, .390, .04), ('d', .43, .275, .16), ('d', 0, .235)], col=BOCCA, giu=.055, ombra=.8, lontana=1, stecche=[(.280, .012), (.320, .012), (.360, .012)], scol=GRIGLIA)], targa_ant=(.315, .050),
        fari=[dict(q=[('d', .450, .553, .012), ('d', .60, .612, .10), ('d', .790, .668, .02), ('d', .806, .640, .02), ('d', .72, .566, .10), ('d', .56, .526, .10)], fondo='cromo', giu=.030, pezzi=[
            dict(t='lente', p=(.690, .606), r=.031, lontana=1), dict(t='guida', linea=[('d', .485, .550), ('d', .60, .552, .08), ('d', .715, .588, .06), ('d', .782, .640)], largo=.009), dict(t='perla', p=(.765, .648), r=.012, col=(222, 122, 28))])],
        coda_ap=[dict(q=[('r', 0, .330), ('r', .46, .330, .05), ('r', .60, .250, .06), ('f', -1.62, .215), ('f', -1.62, .11), ('r', 0, .11)], col=PLAST, giu=.012, lontana=1)],
        fanali=[dict(ovale=(.585, .728, .080, .066, 4.), sporge=.014, pezzo=0, col=(110, 8, 14), strisce=[dict(ovale=(.585, .728, .064, .050, 4.), col=(236, 34, 40)), dict(ovale=(.585, .728, .042, .029, 4.), col=(70, 7, 11), filo=0), dict(ovale=(.585, .728, .026, .014, 4.), col=(206, 208, 211), pm=0, filo=0)]),
            dict(q=[('r', .55, .392, .012), ('r', .70, .410, .012), ('r', .69, .374, .012), ('r', .57, .354, .012)], sporge=.004, col=(150, 12, 18), pezzo=7)],   # i catarifrangenti stanno nel paraurti e cadono con lui
        targa_post=dict(y=.520, tasca=[('r', 0, .600), ('r', .29, .598, .02), ('r', .305, .445, .02), ('r', 0, .443)], pm=1, col=BIANCO),
        scarico=[dict(x=-.40, y=.225, z=.040, r=.034, vicina=1), dict(x=-.31, y=.225, z=.040, r=.034, vicina=1)], sportellino=(-1.30, .79, .055),
        interni=dict(sportivi=1, sedile=(164, 156, 142), bordi=(196, 188, 172), pannello=(62, 58, 55), inserto=(164, 156, 142), bracciolo=(50, 48, 47), plancia=(47, 46, 45), fondo=(36, 35, 35), volante=(44, 43, 43)),
        ruota='fini5_scoperta', larga_ruota=(.205, .23), ruota_dentro=(.128, .110), luce=.056, posti=2, canalina=0,
        guidata=dict(torce=6, corda=.016, tol=.003, passo=1.5, arco=17, file=(.26, .36, .48, .62, .75, .88)), vicina=dict(torce=22, corda=.058), lontana=dict(piatta=True, tol=.055, corda=.14)),
}
