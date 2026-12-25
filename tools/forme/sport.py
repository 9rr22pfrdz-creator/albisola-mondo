# Scocca `sport`: sportiva col motore dietro. Tetto col colmo sopra chi guida e poi un arco solo fino alla coda, cabina che si stringe a goccia fra due fianchi larghi, cofano corto in una valle fra due parafanghi
# più alti, che corrono dritti dal parabrezza ai fari. Niente bocca davanti. Voci e unità come in utilitaria.py e in cima a tools/auto.py.
from auto_tinte import *
SHAPES = {
    'sport': dict(L=4.46, W=.91, hr=1.3, hh=.6, hb=.9, fa=1.04, ra=.97, dA=1.49, dB=2.15, eC=1.6, eD=.8, yD=.88, wr=.343, y0=.12, tw=.66, p3=True, nose=.12, tail=.1, bz=-.50, zf=.66),
}
SHAPES['lampo_s'] = {**SHAPES['sport'], 'W': .94, 'y0': .115, 'wr': .347}   # la larga col compressore: tre prese a spigoli davanti, prese sul fianco, ala alta
CERCHI = {
    'doppie5_p': dict(n=5, lati=16, coppia=.44, mozzo=.27, dentro=.165, fuori=.200, cava=.014, tappo=.15, col=(190, 193, 198), lato=(34, 36, 39), bordo=(156, 159, 164), smusso=(214, 217, 221), misure=dict(r=.343, larg=.26, quota=.75, pinza=(188, 24, 28))),   # cinque razze sdoppiate, larghe e piatte
    'lame10_p': dict(n=10, lati=16, mozzo=.30, dentro=.105, fuori=.175, gira=.11, tappo=.19, cava=.018, col=(70, 73, 78), lato=(26, 27, 30), bordo=(150, 153, 158), smusso=(196, 199, 204), misure=dict(r=.347, larg=.27, quota=.78, pinza=(214, 158, 20))),   # dieci lame scure girate, col dado solo in mezzo
}
import math
def palpebra(x, y, rx, ry, g0, g1, r=.012, n=15): return [('d', round(x + rx * math.cos(math.radians(g)), 4), round(y + ry * math.sin(math.radians(g)), 4), *([r] if g in (g0, g1) else [])) for g in (g0 + (g1 - g0) * i / n for i in range(n + 1))]   # un tondo da g0 a g1 gradi, chiuso sopra da una palpebra dritta
TRATTI = {
    'sport': dict(
        base=dict(y0=.12, hr=1.3),
        cintura=[(-2.23, .855), (-1.8, .905), (-1.26, .930), (-.7, .918), (-.1, .900), (.5, .888), (.85, .880), (1.19, .850), (1.6, .775), (1.9, .665), (2.23, .50)],
        fianco=[(.10, .87), (.14, .912), (.20, .942), (.28, .960), (.38, .974), (.50, .988), (.62, .997), (.74, 1.0), (.85, .990), (.92, .972), (.97, .948), (1.02, .915), (1.08, .872), (1.2, .800), (1.35, .715), (1.5, .630), (1.65, .54)],
        pianta=[(-2.23, .885), (-1.95, .945), (-1.6, .990), (-1.26, 1.0), (-.9, .985), (-.4, .945), (.1, .930), (.6, .945), (1.0, .972), (1.25, .985), (1.6, .975), (1.9, .945), (2.23, .88)],
        pianta_alta=[(-2.23, .84), (-1.5, .90), (-.8, .95), (-.2, 1.0), (.5, 1.0), (1.2, .98), (2.0, .92)],
        muso=[(.10, .09), (.13, .045), (.16, .018), (.20, .008), (.28, .003), (.38, 0), (.45, .006), (.50, .022), (.54, .048), (.58, .088), (.63, .145), (.68, .205), (.74, .285), (.80, .38), (.90, .55)], muso_curva=(.40, 2.5), muso_angolo=[(.1, .14), (.35, .17), (.55, .20), (.8, .2)],
        cofano=[(0, .490), (.05, .530), (.15, .572), (.30, .614), (.52, .664), (.80, .720), (1.04, .768), (1.30, .822), (1.49, .866), (1.7, .92)], cofano_bombe=.015,
        gobbe=[dict(x=.660, piatta=.015, largo=.285, alta=[(.45, 0), (1.40, .078), (1.76, .097), (2.16, 0)])],
        nervatura=None, mezzeria=1,
        tetto=[(1.25, .72), (1.49, .868), (1.66, .982), (1.82, 1.085), (1.98, 1.186), (2.12, 1.256), (2.26, 1.290), (2.40, 1.300), (2.62, 1.284), (2.9, 1.226), (3.2, 1.130), (3.5, 1.022), (3.8, .928), (4.05, .880), (4.25, .860), (4.46, .848)], tetto_bombe=.045, vetro_curva=.24,
        baule=[(2.4, .85), (2.9, .885), (3.3, .905), (3.6, .905), (3.9, .890), (4.2, .862), (4.46, .835)], baule_bombe=.02, cabina=dict(z=[(-2.2, .32), (-1.8, .42), (-1.4, .52), (-1.0, .60), (-.6, .67), (-.2, .76), (.3, .95), (.8, 1.1)], ripida=.60, sfuma=.10, gola=.14),
        coda=[(.10, .26), (.15, .185), (.22, .115), (.28, .070), (.335, .040), (.345, .018), (.42, .004), (.50, 0), (.60, .002), (.650, .010), (.685, .040), (.715, .062), (.775, .070), (.815, .056), (.845, .048), (.88, .07), (1.0, .30)], coda_curva=(.23, 2.5), coda_angolo=[(.2, .20), (.6, .22), (1.0, .20)],
        smusso=[(-2.23, .06), (-1.3, .08), (-.6, .055), (0, .045), (.7, .05), (1.1, .08), (1.6, .095), (1.95, .09), (2.23, .07)], spigolo_coda=.05, archi=(.008, .022, .032), labbro=(.016, .007),
        piega=dict(forte=0, z=[(-1.0, .60), (1.0, .56)], da=-1.0, a=1.0), fondo=.135,
        solchi=[dict(z=[(-.9, .46), (0, .44), (.8, .42)], forte=-.016, alto=.12, da=-.95, a=.85, sfuma=.5)],
        cofano_filo=dict(sopra=2, fitto=.0015, d=[(.90, .075), (1.2, .16), (1.5, .22)], punti=[('t', .605, 1.58, .05), ('t', .535, 1.72, .08), ('t', .480, 1.88, .10), ('t', .395, 2.005, .10), ('t', .22, 2.075, .2), ('t', 0, 2.090)], punta=1.50, angolo=('t', .605, 1.58)),
        montante=[(-2.23, .10), (-1.2, .10), (-.6, .065), (0, .05), (.25, .045), (.9, .045)], muso_giunto=48, coda_giunto=128, coda_fuga=(.12, -.10), muso_fuga=(.012, 0, .024),
        fari=[dict(q=palpebra(.662, .650, .116, .100, 168, 407), fondo='antracite', giu=.040, bombato=.012, pezzi=[
            dict(t='lente', p=(.660, .648), r=.048, sporge=.010, lontana=1),
            dict(t='guida', arco=(.662, .650, (.095, .081), 178, 396), largo=.013)]),
            dict(q=[('d', .400, .418, .006), ('d', .735, .440, .010), ('d', .738, .418, .010), ('d', .410, .396, .006)], fondo='nero', giu=.012, pezzi=[
                dict(t='guida', linea=[('d', .412, .408), ('d', .600, .420)], largo=.010), dict(t='guida', linea=[('d', .612, .421), ('d', .728, .429)], largo=.010, luce='ambra')])],
        dorso=1, tetto_fine=-.66, portellone=[('f', -2.00, .800)],
        lunotto=[('t', 0, -.70), ('t', .50, -.72, .04), ('t', .43, -1.30, .08), ('t', 0, -1.36)], coperchio=[('t', 0, -1.44), ('t', .455, -1.40, .05), ('t', .42, -1.93, .08), ('t', 0, -1.98)],
        dorso_ap=[dict(q=[('t', 0, -1.50), ('t', .37, -1.475, .02), ('t', .355, -1.735, .03), ('t', 0, -1.765)], col=NERO, giu=.03, lontana=1, stecche=[(-1.545 - .046 * i, .020) for i in range(5)], spm=1, scol=BIANCO, sgiu=.05, vicina=1)],
        vetri=dict(sopra=[(-1.2, .016), (-.3, .014), (.1, .014), (.45, .040), (1.0, .045)], chiude=(-1.07, -.84), spigolo=.03, cornice=(.013, .020), montante=.034, telaio=.008, divisori=[]),
        porta=dict(y=.235, raggio=.09, arco=.05), maniglie=[(.17, .74), (.17, .755)], sottoporta=(.205, .200), specchio=dict(p=(.955, .965, .60), l=(.205, .12, .16)),
        muso_ap=[
            dict(q=[('d', 0, .180), ('d', .62, .184), ('f', 1.66, .200), ('f', 1.52, .200), ('f', 1.52, .10), ('d', 0, .10)], col=PLAST, tutto=1),
            dict(q=[('d', .395, .392, .015), ('d', .725, .414, .02), ('d', .790, .300, .03), ('d', .72, .222, .02), ('d', .465, .212, .02)], col=BOCCA, giu=.06, ombra=.7, lontana=1, stecche=[(.252, .012), (.298, .012), (.344, .012)], scol=GRIGLIA, vicina=1),
            dict(q=[('d', 0, .252), ('d', .345, .252, .008), ('d', .395, .212, .008), ('d', 0, .212)], col=BOCCA, giu=.03, ombra=.7, solo='fuga')],
        targa_ant=(.315, .05),
        coda_ap=[dict(q=[('r', 0, .338), ('r', .60, .338, .03), ('r', .72, .270, .05), ('f', -1.80, .235, .03), ('f', -1.78, .13), ('r', 0, .13)], col=PLAST, lontana=1),
            dict(q=[('r', .575, .478, .008), ('r', .770, .492, .010), ('r', .800, .400, .012), ('r', .700, .372, .012), ('r', .600, .425, .010)], col=BOCCA, giu=.045, ombra=.6, vicina=1, stecche=[(.452, .010)], scol=GRIGLIA),
            dict(q=[('r', .33, .392, .005), ('r', .56, .392, .005), ('r', .545, .370, .005), ('r', .33, .370, .005)], pm=3, col=(116, 10, 15), giu=.003, vicina=1)],
        fanali=[dict(q=[('r', .055, .796, .006), ('r', .415, .796, .006), ('r', .415, .768, .006), ('r', .055, .768, .006)], sporge=.004, strisce=[], col=(190, 20, 28), lontano=(190, 20, 28), da_lontano=[('r', 0, .806), ('r', .428, .806, .004), ('r', .428, .752, .004), ('r', 0, .752)]),
            dict(q=[('r', .435, .796, .006), ('r', .66, .802, .03), ('f', -1.98, .800, .02), ('f', -1.82, .775, .008), ('f', -1.93, .738, .03), ('r', .68, .708, .05), ('r', .435, .766, .006)], sporge=.004, col=(104, 8, 13), lontano=(170, 16, 24), strisce=[
                dict(q=[('r', .440, .792, .004), ('r', .66, .797, .03), ('f', -1.98, .794, .02), ('f', -1.86, .775, .004), ('f', -1.96, .772, .02), ('r', .66, .776, .02), ('r', .440, .772, .004)], col=(232, 30, 36)),
                dict(q=[('r', .56, .756, .004), ('r', .72, .756, .01), ('r', .72, .728, .01), ('r', .60, .738, .004)], col=(204, 88, 18), pm=20)])],
        targa_post=dict(y=.555, pezzo=0, tasca=[('r', 0, .632), ('r', .285, .630, .02), ('r', .30, .485, .02), ('r', 0, .483)], pm=1, col=BIANCO),
        scarico=[dict(x=.33, y=.240, z=.075, r=.042, doppio=True, vicina=1), dict(x=.435, y=.240, z=.070, r=.042, doppio=True, vicina=1)],
        ruota='doppie5_p', larga_ruota=(.235, .285), ruota_dentro=(.142, .145), luce=.045, motore='post', canalina=0, sportellino=None, vicina=None, ala=None,
        lontana=dict(piatta=True, tol=.045, corda=.12),
        creste=1,
        muso_spigoli=[dict(p=[(0, .478), (.40, .474), (.72, .492), (.86, .520)], forte=.014, su=.045, giu=.14, sfuma=(.001, .16), vicina=1),   # il filo del paraurti sotto i fari: sopra la lamiera sale, sotto cade dritta
            dict(p=[(0, .205), (.62, .208), (.88, .238)], forte=.016, su=.08, giu=.03, sfuma=.12)]),
}
# Lampo S: più larga e più bassa, davanti è tutta presa d'aria (tre bocche a spigoli e la lama in fuori), una bocca ritta davanti alla ruota dietro, lastra di luce intera in coda e ala su due gambe
TRATTI['lampo_s'] = variante(TRATTI['sport'],
    pianta=[(-2.23, .895), (-1.95, .955), (-1.6, .995), (-1.26, 1.0), (-.9, .982), (-.4, .942), (.1, .932), (.6, .944), (1.0, .970), (1.25, .985), (1.6, .980), (1.9, .955), (2.23, .89)],
    muso=[(.10, .05), (.13, .012), (.16, -.020), (.19, -.026), (.215, .004), (.28, .010), (.38, .006), (.45, .006), (.50, .022), (.54, .048), (.58, .088), (.63, .145), (.68, .205), (.74, .285), (.80, .38), (.90, .55)],
    muso_spigoli=[dict(p=[(0, .470), (.34, .466), (.72, .500), (.86, .540)], forte=.020, su=.045, giu=.06, sfuma=(.001, .16), vicina=1),
        dict(p=[(.335, .47), (.300, .20)], forte=.020, dentro=.05, fuori=.05, sfuma=.05, vicina=1)],
    fari=[dict(q=palpebra(.664, .650, .118, .100, 182, 412), fondo='nero', giu=.040, bombato=.012, pezzi=[
            dict(t='cubi', linea=[('d', .592, .634), ('d', .735, .662)], n=3, lato=(.036, .036), inclina=0, file=1, lontana=1),
            dict(t='guida', arco=(.664, .650, (.097, .081), 192, 398), largo=.014)]),
        dict(q=[('d', .420, .408, .006), ('d', .765, .440, .010), ('d', .768, .420, .010), ('d', .428, .388, .006)], fondo='nero', giu=.012, pezzi=[dict(t='guida', linea=[('d', .440, .399), ('d', .752, .429)], largo=.010, luce='ambra')])],
    muso_ap=[
        dict(q=[('d', 0, .205), ('d', .66, .205), ('f', 1.66, .215), ('f', 1.52, .215), ('f', 1.52, .09), ('d', 0, .09)], col=PLAST, tutto=1),
        dict(q=[('d', .372, .382, .01), ('d', .755, .416, .012), ('d', .815, .330, .02), ('d', .770, .238, .012), ('d', .345, .226, .01)], col=BOCCA, giu=.07, ombra=.7, lontana=1, stecche=[(.288, .012), (.340, .012)], scol=GRIGLIA, vicina=1),
        dict(q=[('d', 0, .420), ('d', .290, .420, .012), ('d', .262, .226, .012), ('d', 0, .226)], col=BOCCA, giu=.07, ombra=.7, lontana=1, stecche=[(.262, .012)], scol=GRIGLIA, vicina=1)],
    targa_ant=(.345, .05),
    fianco_ap=[dict(q=[('f', -.690, .752, .012), ('f', -.872, .790, .018), ('f', -.890, .742, .025), ('f', -.812, .590, .05), ('f', -.782, .432, .012), ('f', -.742, .432, .012)], col=BOCCA, giu=.07, rampa=('z', -.68, -.87), ombra=.7, lontana=1, stecche=[(.655, .022)], spm=1, scol=BIANCO, sgiu=.30, vicina=1)],
    fanali=[dict(q=[('r', 0, .800), ('r', .40, .800, .006), ('r', .66, .806, .03), ('f', -1.98, .804, .02), ('f', -1.82, .780, .008), ('f', -1.93, .742, .03), ('r', .68, .716, .04), ('r', .52, .766, .03), ('r', 0, .766)], sporge=.004, col=(92, 7, 12), lontano=(170, 16, 24), strisce=[
            dict(q=[('r', 0, .792), ('r', .40, .792, .004), ('r', .66, .798, .03), ('f', -1.98, .796, .02), ('f', -1.86, .778, .004), ('f', -1.96, .775, .02), ('r', .66, .778, .02), ('r', 0, .774)], col=(232, 30, 36)),
            dict(q=[('r', .60, .756, .004), ('r', .74, .756, .01), ('r', .73, .734, .01), ('r', .635, .744, .004)], col=(204, 88, 18), pm=20)])],
    coda_ap=[dict(q=[('r', .640, .600, .012), ('r', .715, .620, .012), ('r', .770, .400, .02), ('r', .680, .386, .012)], col=BOCCA, giu=.05, ombra=.6, vicina=1, stecche=[(.455, .010), (.52, .010)], scol=GRIGLIA)],
    estrattore=dict(q=[('r', 0, .372), ('r', .50, .372, .03), ('r', .66, .335, .04), ('r', .74, .13), ('r', 0, .13)], giu=.09, pinne=(.0, .115), fuori=.02, col=NERO, pcol=PLAST),
    scarico=[dict(x=.285, y=.262, z=.070, r=.048, doppio=True, libero=1, vicina=1), dict(x=.410, y=.262, z=.070, r=.048, doppio=True, libero=1, vicina=1)],
    ala=dict(tipo='alta', x=.735, y=1.090, z=-1.885, corda=.265, spessa=.030, inclina=6, cala=.022, montanti=(.52,), sotto=.42, paratie=.060, mcol=LUCIDO, largo_m=.026),
    ruota='lame10_p', larga_ruota=(.240, .300), ruota_dentro=(.150, .152), luce=.036,
        passaruota=(.425, .405),
        guidata=dict(corda=.016, tol=.004))
