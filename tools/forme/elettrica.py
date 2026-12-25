# Scocca `elettrica`: berlina elettrica, un arco unico dal cofano corto alla coda, cinque porte col portellone di vetro. Nessuna bocca: sul muso solo una linea di luce da un faro
# all'altro e una fessura bassa; tetto e lunotto neri in un pezzo solo fra due archi in tinta. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
SHAPES = {
    'elettrica': dict(L=4.72, W=.925, hr=1.44, hh=.74, hb=.98, fa=.83, ra=1, dA=1.2, dB=2.12, eC=1.46, eD=.47, yD=1.03, wr=.342, y0=.14, tw=.66, nose=.2, tail=.16, bz=-.04, zf=1.04, zd=-1.08),
}
SHAPES['camomilla_s'] = {**SHAPES['elettrica'], 'y0': .125, 'wr': .346}
CERCHI = {
    # turbina quasi piena: dodici lame larghe girate, coi canali scuri stretti
    'turbina12': dict(n=12, lati=16, mozzo=.40, dentro=.215, fuori=.375, gira=.34, tappo=.15, cava=.008, col=(178, 181, 186), lato=(46, 47, 50), bordo=(192, 195, 199), misure=dict(r=.342, larg=.24, quota=.74)),
    # la stessa famiglia, aperta e scura: nove lame sottili girate
    'turbina9': dict(n=9, lati=16, mozzo=.27, dentro=.155, fuori=.265, gira=.30, tappo=.15, cava=.016, col=(66, 68, 73), lato=(26, 27, 29), bordo=(88, 90, 95), misure=dict(r=.346, larg=.24, quota=.78, pinza=(176, 20, 26))),
}
TRATTI = {
    'elettrica': dict(
        base=dict(y0=.14, hr=1.44), vetro_lontano=0,
        cintura=[(-2.36, 1.03), (-1.89, 1.02), (-.97, 1.0), (.09, .98), (1.16, .955), (1.7, .87), (2.36, .68)],
        fianco=[(.08, .87), (.12, .915), (.18, .95), (.26, .972), (.38, .985), (.55, .995), (.72, 1.0), (.86, .992), (.95, .972), (1.0, .952), (1.06, .925), (1.2, .850), (1.35, .765), (1.5, .675), (1.65, .58)],
        pianta=[(-2.36, .885), (-1.95, .955), (-1.4, 1.0), (-.6, .992), (.3, .992), (1.15, 1.018), (1.75, 1.015), (2.1, .95), (2.36, .86)],
        pianta_alta=[(-2.36, .80), (-1.6, .92), (-.8, .985), (0, 1.0), (.5, 1.0), (1.2, .97), (2.0, .9)],
        muso=[(.13, .105), (.18, .050), (.26, .028), (.36, .014), (.46, .004), (.54, 0), (.60, .010), (.66, .045), (.72, .13), (.8, .35)], muso_curva=.24, muso_angolo=[(.1, .16), (.5, .18), (.9, .2)],
        cofano=[(0, .50), (.06, .595), (.15, .665), (.42, .775), (.84, .865), (1.2, .945), (1.4, .99)], cofano_bombe=.045, gobbe=[dict(x=.80, piatta=.05, largo=.34, alta=[(.55, 0), (1.15, .020), (1.55, .028), (2.15, 0)])],
        tetto=[(1.0, .82), (1.2, .945), (1.66, 1.205), (1.92, 1.335), (2.12, 1.40), (2.46, 1.44), (2.92, 1.41), (3.26, 1.345), (3.75, 1.205), (4.22, 1.065), (4.48, 1.022), (4.64, 1.020), (4.72, 1.024)], tetto_bombe=.035, vetro_curva=.20,
        coda=[(.13, .20), (.20, .11), (.28, .055), (.40, .015), (.52, 0), (.64, .008), (.76, .034), (.84, .048), (.90, .040), (.97, .010), (1.02, 0), (1.08, .05), (1.3, .3)], coda_curva=.20, coda_angolo=[(.2, .19), (.6, .20), (.86, .175), (1.0, .14), (1.2, .13)],
        smusso=[(-2.36, .035), (-1.2, .045), (0, .045), (.8, .045), (1.2, .055), (2.3, .05)], spigolo_coda=.014, archi=(.008, .014, .018), labbro=(.014, .006),
        piega=dict(z=[(-1.9, .905), (-.95, .845), (.3, .70), (1.15, .60)], forte=.012, da=-1.35, a=1.2), solchi=[dict(z=[(1.0, .335), (-1.0, .375)], forte=-.010, alto=.075, da=-.98, a=1.05)], fondo=.15,
        cofano_filo=dict(d=[(.9, .15), (1.1, .14), (1.4, .13)], punti=[('t', .765, 1.86, .12), ('d', .67, .716, .10), ('d', .45, .690, .3), ('d', .22, .678, .3), ('d', 0, .675)], punta=1.6, angolo=('d', .67, .716)),
        montante=[(-2.36, .06), (-1.0, .055), (0, .045), (.9, .045)], muso_giunto=52, coda_giunto=126, coda_fuga=(.045, -.12),
        fari=[dict(q=[('d', 0, .650), ('d', .58, .654, .3), ('f', 2.02, .694, .01), ('f', 2.02, .660, .01), ('d', .58, .619, .3), ('d', 0, .615)], fondo='antracite', giu=.014, pezzi=[
                  dict(t='guida', linea=[('d', 0, .6345), ('d', .58, .6385, .3), ('f', 2.035, .679)], largo=.012, lontana=1)]),
              dict(q=[('d', .52, .560, .015), ('d', .70, .572, .02), ('f', 2.02, .575, .01), ('f', 2.03, .505, .01), ('d', .62, .492, .02)], fondo='antracite', giu=.035, pezzo=6, pezzi=[
                  dict(t='lente', p=(.655, .533), r=.026), dict(t='guida', linea=[('d', .63, .499), ('f', 2.04, .513)], largo=.006, luce='ambra')])],
        portellone=[('f', -1.90, .960), ('f', -1.935, .905, .01), ('f', -1.948, .838)], portellone_giu=[('r', .63, .585, .05), ('r', 0, .575)], tetto_fine=-1.02,
        dorso=1, coperchio=[('t', 0, -1.055), ('t', .605, -1.065, .04), ('t', .610, -1.45, .2), ('t', .675, -1.90, .2), ('t', .710, -2.222)],
        dorso_ap=[dict(q=[('t', 0, -.98), ('t', .668, -.98), ('t', .672, -1.10, .3), ('t', .655, -1.45, .3), ('t', .615, -1.70, .09), ('t', .45, -1.755, .2), ('t', .22, -1.782, .2), ('t', 0, -1.79)], col=LUCIDO, prima=1, lontana=1)],
        tetto_ap=[dict(q=[('t', 0, .40), ('t', .72, .40), ('t', .72, -1.10), ('t', 0, -1.10)], col=LUCIDO, lontana=1), dict(q=[('t', 0, .185), ('t', .47, .13, .05), ('t', .53, -.93, .05), ('t', 0, -.975)], pm=16, col=VETRO)],
        lunotto=[('t', 0, -1.10), ('t', .575, -1.11, .03), ('t', .580, -1.40, .2), ('t', .560, -1.655, .06), ('t', .42, -1.700, .2), ('t', .20, -1.727, .2), ('t', 0, -1.735)], lunotto_bordo=.012,
        vetri=dict(sopra=[(-1.75, .05), (-1.2, .05), (-.3, .045), (.2, .045), (.6, .045), (1.1, .045)], chiude=(-1.50, -1.22), spigolo=.03, cornice=(.012, .012), montante=.03, telaio=.012, divisori=[]),
        porta=dict(y=.27, raggio=.05, arco=.05), maniglie=[dict(filo=(.13, .855, .20, .026)), dict(filo=(.13, .870, .20, .026))], sottoporta=(.20, .20), specchio=dict(p=(.93, 1.02, .66), l=(.22, .115, .13)), interni=dict(sedile=(118, 115, 110), bordi=(150, 146, 140), plancia=(44, 45, 48), pannello=(92, 90, 87), inserto=(140, 136, 130)),
        fianco_ap=[], muso_ap=[dict(q=[('d', 0, .262), ('d', .64, .268, .03), ('d', .60, .205, .02), ('d', 0, .195)], col=BOCCA, giu=.04, ombra=.7, lontana=1)], targa_ant=(.40, .055), coda_piega=dict(y=.475, alto=.05, fondo=.014), coda_ap=[dict(q=[('r', 0, .315), ('r', .58, .320, .03), ('r', .67, .12), ('r', 0, .11)], col=PLAST, lontana=1), dict(q=[('r', .52, .405, .006), ('f', -2.10, .418, .006), ('f', -2.10, .398, .006), ('r', .52, .385, .006)], pm=3, col=(120, 12, 18), giu=.003)],
        fanali=[dict(q=[('r', 0, .870), ('r', .60, .874, .2), ('f', -1.941, .894, .006), ('f', -1.951, .840, .006), ('r', .60, .812, .2), ('r', 0, .806)], sporge=.0, col=(24, 7, 10), lontano=(150, 10, 16), strisce=[
            dict(q=[('r', 0, .857), ('r', .60, .861, .2), ('f', -1.955, .882, .004), ('f', -1.959, .862, .004), ('r', .60, .837, .2), ('r', 0, .832)], pm=3, col=(168, 9, 15))])],
        targa_post=dict(y=.68, pezzo=8, giu=.008, tasca=[('r', 0, .748), ('r', .280, .747, .012), ('r', .280, .614, .012), ('r', 0, .613)]), scarico=[],
        ruota='turbina12', larga_ruota=.24, ruota_dentro=.13, luce=.04, motore='ele', canalina=0, mezzeria=1, ala=None, guidata=dict(muso=(.215, .25, .31, .38, .46, .53, .57, .60, .665, .70, .74, .80), coda=(.215, .26, .32, .38, .43, .55, .60, .65, .70, .75, .80, .89, .92, .95, .98, 1.02)), vicina=dict(coda=(.28, .385, .54, .66, .74, .89, .95, 1.0)), lontana=dict(piatta=True, tol=.045, corda=.11, vano=1)),
}
TRATTI['elettrica'] = {k: v for k, v in TRATTI['elettrica'].items() if v is not None}
TRATTI['camomilla_s'] = variante(TRATTI['elettrica'],
    fari=[TRATTI['elettrica']['fari'][0] | dict(fondo='nero'), dict(q=[('d', .47, .552, .012), ('d', .70, .572, .02), ('f', 2.02, .575, .01), ('f', 2.03, .500, .01), ('d', .56, .482, .02)], fondo='nero', giu=.035, pezzo=6, pezzi=[
        dict(t='lente', p=(.588, .526), rx=.030, ry=.019, quadro=5), dict(t='lente', p=(.668, .530), rx=.030, ry=.019, quadro=5), dict(t='guida', linea=[('d', .57, .491), ('f', 2.04, .508)], largo=.006, luce='ambra')])],
    muso_ap=[dict(q=[('d', 0, .285), ('d', .56, .292, .02), ('d', .655, .350, .02), ('f', 2.00, .345, .02), ('f', 2.02, .200, .03), ('d', .60, .180, .02), ('d', 0, .172)], col=BOCCA, giu=.045, ombra=.7, lontana=1, stecche=[(.228, .012)], scol=LUCIDO)],
    fanali=[TRATTI['elettrica']['fanali'][0] | dict(lontano=(104, 5, 10))], coda_ap=[TRATTI['elettrica']['coda_ap'][1]], estrattore=dict(q=[('r', 0, .345), ('r', .54, .350, .03), ('r', .66, .17), ('r', 0, .165)], giu=.10, pinne=(0., .18, .36), fuori=.02, col=NERO, pcol=LUCIDO),
    gonna=dict(y=.215, fuori=.018), interni=dict(sedile=(52, 52, 54), bordi=(150, 24, 28)), specchio=dict(col=LUCIDO), ruota='turbina9', ala=dict(tipo='labbro', x=.68, lungo=.030, alto=.030, largo=.075, col=LUCIDO))
