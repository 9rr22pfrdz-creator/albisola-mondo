# Scocca `berlina`: la berlina di tutti, a trazione davanti. Tre volumi composti: sbalzo davanti lungo, cofano corto, tetto ad arco, terzo finestrino, montante dietro largo, coda corta e alta col becco.
# Un solo segno sul fianco: uno spigolo vivo da faro a fanale, che sale appena sopra le ruote. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
SHAPES = {
    'berlina': dict(L=4.6, W=.9, hr=1.44, hh=.81, hb=.96, fa=.88, yD=1.02, eD=.55, wr=.322, y0=.16, tw=.7, nose=.2, tail=.16, ra=1.02, dA=1.16, dB=2.09, eC=1.27, bz=-.06, zf=1.02, zd=-1.02),
}
CERCHI = {
    'dieci_b': dict(n=5, lati=16, mozzo=.24, dentro=.17, fuori=.36, tappo=.15, cava=.020, col=(192, 195, 199), lato=(48, 50, 54), bordo=(198, 201, 205), misure=dict(r=.322, larg=.22, quota=.69)),
    'coppa_berlina': dict(n=8, lati=16, mozzo=.46, dentro=.30, fuori=.54, tappo=.19, col=(170, 173, 177), lato=(84, 86, 90), bordo=(166, 169, 173), piatta=True, misure=dict(r=.322, larg=.22, quota=.67)),   # copricerchio di plastica, otto finestre
    'ferro_berlina': dict(n=12, lati=16, mozzo=.66, dentro=.20, fuori=.30, tappo=.30, col=(64, 66, 70), lato=(30, 31, 33), bordo=(74, 76, 80), piatta=True, misure=dict(r=.322, larg=.22, quota=.67)),   # acciaio scuro da flotta, dodici fori
}
FARO = [('d', .425, .737, .010), ('d', .620, .735, .02), ('d', .800, .745, .02), ('f', 1.935, .762, .015), ('f', 1.995, .704, .03), ('d', .800, .656, .05), ('d', .60, .631, .06), ('d', .425, .625, .010)]   # sotto il labbro del cofano, dalla griglia all'angolo
TRATTI = {
    'berlina': dict(
        base=dict(y0=.16, hr=1.44),
        cintura=[(-2.3, .985), (-1.75, .985), (-1.1, .970), (-.4, .954), (.3, .940), (1.14, .920), (1.6, .868), (2.3, .76)],
        fianco=[(.11, .900), (.15, .935), (.20, .962), (.25, .975), (.31, .980), (.38, .981), (.48, .985), (.60, .992), (.70, .998), (.80, 1.0), (.86, .996), (.91, .981), (.96, .956), (1.02, .922), (1.2, .834), (1.35, .760), (1.46, .702), (1.65, .60)],
        pianta=[(-2.3, .935), (-1.85, .978), (-1.35, 1.0), (-.6, .994), (.2, .992), (1.0, .994), (1.45, .996), (1.8, .985), (2.3, .945)],
        pianta_alta=[(-2.3, .82), (-1.7, .905), (-1.2, .952), (-.6, .988), (0, 1.0), (.5, .988), (1.0, .957), (1.6, .915), (2.3, .84)],
        muso=[(.10, .12), (.14, .060), (.18, .026), (.23, .010), (.32, .004), (.42, .002), (.54, .004), (.61, .012), (.68, .026), (.73, .032), (.77, .036), (.81, .056), (.86, .130), (.93, .30)],   # dal paraurti alla griglia si sdraia un filo, poi il labbro del cofano torna avanti
        muso_curva=(.030, 2), muso_angolo=[(.2, .060), (.5, .070), (.8, .055)],
        muso_pianta=[(.20, [(0, 0, .10), (.58, .030), (.86, .185)]), (.45, [(0, 0, .10), (.66, .036), (.86, .150)]), (.74, [(0, 0, .10), (.62, .040), (.86, .200)])],   # faccia larga e dritta, e gli angoli tagliati di sbieco
        muso_spigoli=[dict(p=[(0, .757), (.62, .755), (.86, .772)], forte=.024, su=.075, giu=.016), dict(p=[(0, .601), (.62, .607), (.88, .628)], forte=.018, su=.014, giu=.20), dict(p=[(0, .244), (.60, .250), (.88, .290)], forte=.016, su=.09, giu=.035)],   # il labbro del cofano che copre griglia e fari, la mensola del paraurti, la lama in basso
        cofano=[(0, .728), (.03, .757), (.07, .782), (.14, .801), (.28, .828), (.50, .857), (.80, .891), (1.0, .915), (1.16, .934), (1.4, .955)],
        cofano_bombe=.050, mezzeria=1, nervatura=dict(davanti=.46, dietro=.66, alta=.018),
        tetto=[(.95, .828), (1.16, .936), (1.4, 1.080), (1.64, 1.216), (1.86, 1.326), (2.04, 1.395), (2.22, 1.428), (2.46, 1.441), (2.75, 1.440), (3.0, 1.430), (3.25, 1.405), (3.45, 1.365), (3.65, 1.292), (3.82, 1.204), (3.96, 1.124), (4.07, 1.066), (4.17, 1.038), (4.30, 1.024), (4.44, 1.023), (4.53, 1.031), (4.60, 1.030)],
        tetto_bombe=.046, vetro_curva=.18,
        coda=[(.10, .13), (.15, .078), (.20, .044), (.28, .016), (.38, .003), (.50, 0), (.60, .004), (.68, .014), (.76, .026), (.84, .032), (.90, .028), (.95, .018), (1.00, .014), (1.05, .035), (1.10, .09), (1.3, .36)],
        coda_piega=dict(y=.560, alto=.014, fondo=.024), coda_curva=(.115, 2.6), coda_angolo=[(.2, .12), (.6, .115), (1.0, .10)],
        smusso=[(-2.3, .040), (-1.6, .055), (-1.0, .062), (0, .062), (.4, .055), (.9, .050), (1.15, .058), (1.6, .062), (2.0, .050), (2.3, .022)], spigolo_coda=.015,
        archi=(.010, .018, .024), labbro=(.016, .007),
        piega=dict(z=[(-1.1, .400), (-.4, .378), (.3, .362), (1.2, .350)], forte=.010, da=-1.28, a=1.42),   # in basso, una luce sola lungo le porte
        spigoli=[dict(z=[(-2.2, .884), (-1.7, .888), (-1.28, .886), (-.5, .862), (.3, .840), (1.0, .824), (1.42, .818), (1.75, .804), (2.0, .790)], forte=.015, su=.075, giu=.050, da=-2.20, a=2.02, sfuma=.20)],   # il filo vivo da faro a fanale
        fondo=.18,
        cofano_filo=dict(d=[(.86, .060), (1.25, .060), (1.72, .054), (2.02, .052)], punti=[('t', .806, 2.020, .03), ('t', .752, 2.100, .03), ('t', .615, 2.202, .03), ('t', .425, 2.224, .10), ('t', .22, 2.243, .2), ('t', 0, 2.254)], punta=1.98, angolo=('t', .806, 2.020)),
        montante=[(-2.3, .078), (-1.0, .072), (0, .066), (.25, .054), (1.0, .054)],
        muso_giunto=36, muso_fuga=(.012, 0, .024),
        dorso=1, tetto_fine=-.98, viste=(1.2, -1.2),
        coperchio=[('t', 0, -1.745), ('t', .50, -1.725, .05), ('t', .632, -1.86, .06), ('t', .645, -2.15)],
        portellone=[('f', -2.03, .940, .02), ('f', -2.10, .775)], portellone_giu=[('r', .640, .72, .05), ('r', .600, .590, .05), ('r', 0, .580)],
        coda_giunto=128, coda_fuga=(.30, -.04),
        lunotto=[('t', 0, -1.045), ('t', .47, -1.060, .04), ('t', .555, -1.585, .05), ('t', .30, -1.685, .2), ('t', 0, -1.700)],
        vetri=dict(sopra=[(-1.5, .066), (-1.0, .052), (-.3, .046), (.2, .044), (.6, .048), (1.0, .048)], chiude=(-1.60, -1.30), spigolo=.012, sul_dorso=1, filo=(.012, METALLO), cornice=(.013, .013), montante=.042, telaio=.013, specchio=.80, inclina=.13, barra=.038),
        porta=dict(y=.285, raggio=.05, arco=.05, stacco=40), maniglie=[(.165, .790), (.175, .802)],
        sottoporta=(.222, .216),
        specchio=dict(p=(.965, .965, .87), l=(.205, .130, .160)),
        muso_ap=[
            dict(q=[('d', 0, .212), ('d', .5, .212), ('f', 1.74, .222), ('f', 1.74, .15), ('d', 0, .15)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .742), ('d', .124, .741, .006), ('d', .124, .626, .006), ('d', 0, .626)], col=BOCCA, giu=.030, ombra=.7, lontana=1, stecche=[(.653, .013), (.683, .013), (.713, .013)], scol=METALLO),
            dict(q=[('d', .142, .741, .006), ('d', .408, .737, .006), ('d', .408, .628, .006), ('d', .142, .626, .006)], col=BOCCA, giu=.030, ombra=.7, lontana=1, stecche=[(.653, .013), (.683, .013), (.713, .013)], scol=METALLO),
            dict(q=[('d', 0, .404), ('d', .555, .408, .012), ('d', .600, .300, .02), ('d', .560, .272, .02), ('d', 0, .268)], col=BOCCA, giu=.032, ombra=.85, lontana=1, stecche=[(.300, .011), (.332, .011), (.364, .011)], scol=GRIGLIA),
            dict(q=[('d', .640, .418, .015), ('d', .775, .428, .02), ('d', .772, .345, .02), ('d', .700, .335, .02)], col=BOCCA, giu=.020, ombra=.6),
            dict(q=[('d', .632, .432, .006), ('d', .790, .443, .012), ('d', .790, .335, .006), ('d', .778, .335, .006), ('d', .778, .431, .006), ('d', .632, .420, .006)], col=METALLO, giu=-.004, vicina=1),
            dict(q=[('d', 0, .753), ('d', .62, .751, .01), ('d', .805, .762), ('d', .805, .754), ('d', .62, .743, .01), ('d', 0, .745)], col=METALLO, giu=-.002, vicina=1),   # il filo chiaro sotto il labbro del cofano, da un faro all'altro
            dict(q=[('d', 0, .250), ('d', .60, .256, .01), ('d', .80, .284), ('d', .80, .275), ('d', .60, .247, .01), ('d', 0, .241)], col=METALLO, giu=-.002),
        ], targa_ant=(.515, .055),
        fari=[dict(q=FARO, fondo='cromo', giu=.034, pezzi=[
            dict(t='zona', linea=[('d', .575, .62), ('d', .600, .82)], lato='fuori', fondo='nero'),
            dict(t='lente', p=(.514, .688), rx=.040, ry=.034, quadro=5), dict(t='lente', p=(.650, .693), rx=.040, ry=.034, quadro=5, lontana=1),
            dict(t='zona', linea=[('f', 2.130, .640), ('f', 2.095, .748)], lato='fuori', fondo='antracite', giu=.016),   # dietro lo spigolo il faro si fa scuro, e gira sul fianco come una lama
            dict(t='guida', lungo=(('d', .440, .625), ('f', 1.960, .738), ('d', .60, .630)), dentro=.011, largo=.012)])],
        coda_ap=[
            dict(q=[('r', 0, .292), ('r', .62, .292, .04), ('r', .76, .252, .03), ('f', -1.95, .222, .03), ('f', -1.50, .218), ('f', -1.50, .15), ('r', 0, .15)], col=PLAST, lontana=1),
            dict(q=[('r', 0, .338), ('r', .770, .350, .006), ('r', .770, .336, .006), ('r', 0, .324)], col=METALLO, giu=-.004, vicina=1),
            dict(q=[('r', .58, .392, .01), ('r', .775, .400, .01), ('r', .775, .372, .01), ('r', .59, .364, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
            dict(q=[('r', 0, .816), ('r', .300, .818, .004), ('r', .300, .804, .004), ('r', 0, .802)], col=METALLO, giu=-.003, vicina=1),
        ], targa_post=dict(y=.470, tasca=[('r', 0, .545), ('r', .295, .543, .02), ('r', .312, .398, .02), ('r', 0, .396)], pm=1, col=BIANCO),
        fanali=[
            dict(q=[('r', .325, .892, .012), ('r', .628, .918, .008), ('r', .628, .806, .008), ('r', .345, .800, .02)], sporge=.010, pezzo=8, col=(104, 8, 13), strisce=[
                dict(q=[('r', .622, .907, .004), ('r', .342, .882, .012), ('r', .358, .811, .012), ('r', .622, .816, .004), ('r', .622, .834, .004), ('r', .376, .828, .006), ('r', .366, .866, .006), ('r', .622, .888, .004)], col=(232, 30, 36)),
                dict(q=[('r', .614, .876, .004), ('r', .510, .868, .004), ('r', .512, .846, .004), ('r', .614, .848, .004)], col=(224, 220, 216), pm=0, solo='minuti')]),   # la retromarcia
            dict(q=[('r', .646, .920, .008), ('f', -2.05, .925, .03), ('f', -1.93, .895, .012), ('f', -2.03, .805, .03), ('r', .646, .805, .008)], sporge=.010, pezzo=0, col=(104, 8, 13), strisce=[
                dict(q=[('r', .652, .909, .004), ('f', -2.06, .914, .02), ('f', -1.965, .894, .004), ('f', -2.06, .893, .02), ('r', .652, .890, .004)], col=(232, 30, 36)),
                dict(q=[('r', .652, .834, .004), ('f', -2.07, .834, .01), ('f', -2.06, .814, .01), ('r', .652, .816, .004)], col=(232, 30, 36)),
                dict(q=[('r', .656, .880, .004), ('f', -2.05, .884, .01), ('f', -2.04, .845, .01), ('r', .656, .843, .004)], col=(204, 88, 18), pm=20)])],
        scarico=[dict(x=-.50, y=.232, z=.066, r=.026, giu=.25)], sportellino=None, antenna=dict(z=-1.00),
        ruota='dieci_b', larga_ruota=.22, ruota_dentro=.112, luce=.040, guidata=dict(torce=6.4, corda=.0182, tol=.0048, file=(.265, .50, .61, .72, .82, .955), piega=(.045, -.045), coda=(.215, .26, .32, .38, .505, .55, .60, .67, .74, .81, .87, .915, .955, 1.00, 1.14)), vicina=dict(file=(.42, .66, .955), piega=()), lontana=dict(tol=.038), ala=None),
}
NOLO, SCURO = (242, 194, 58), (30, 31, 34)
senza = lambda L, *via: [v for i, v in enumerate(L) if i not in via]   # le stesse aperture, tolte quelle ai posti dati
grigie = lambda L: [{**v, 'scol': GRIGLIA} if v.get('scol') == METALLO else v for v in L]   # listelli della bocca di plastica
banda = lambda z0, z1, a, b: [('f', z0, a(z0)), ('f', z1, a(z1)), ('f', z1, b(z1)), ('f', z0, b(z0))]
# da piazza: bianca senza un filo chiaro, fascia gialla a dadi sotto le porte, insegna a dadi sopra il parabrezza, copricerchi, fari a una parabola sola con la freccia ambra
B = TRATTI['berlina']; GIU, MEZZO, SU = [lambda z, y=y: y + .010 * z for y in (.440, .480, .520)]
SHAPES['taxi'] = dict(SHAPES['berlina'])
TRATTI['taxi'] = variante(B, vetri=dict(filo=None), lontana=dict(tol=.045),
    muso_ap=senza(grigie(B['muso_ap']), 5, 6, 7), coda_ap=senza(B['coda_ap'], 1, 3),
    fianco_ap=[
        dict(q=banda(.92, -1.02, GIU, SU), col=NOLO, vicina=1, lontana=1),
        *[dict(q=banda(z, z - .080, *((GIU, MEZZO) if i % 2 else (MEZZO, SU))), col=SCURO, solo='minuti' if i % 2 else 'fuga') for i, z in enumerate(.90 - .08 * j for j in range(24))],
        # 181 sulla porta: cifre che si leggono uguali anche allo specchio (l'altro fianco è questo rovesciato)
        *[dict(q=banda(z + .009, z - .009, lambda z: .600, lambda z: .690), col=SCURO, solo='fuga') for z in (.44, .28)],
        *[dict(q=[('f', .388, a), ('f', .332, a), ('f', .332, b), ('f', .388, b)], col=SCURO, solo='fuga') for a, b in ((.600, .690),)],
        *[dict(q=[('f', .373, a), ('f', .347, a), ('f', .347, b), ('f', .373, b)], col=BIANCO, pm=1, solo='fuga') for a, b in ((.614, .638), (.652, .676))]],
    fari=[dict(q=FARO, fondo='cromo', giu=.030, pezzi=[
        dict(t='zona', linea=[('f', 2.150, .640), ('f', 2.110, .748)], lato='fuori', fondo='ambra', giu=.014),
        dict(t='parabola', p=(.560, .690), r=.048),
        dict(t='guida', lungo=(('d', .440, .625), ('f', 2.03, .712), ('d', .60, .630)), dentro=.011, largo=.012)])],
    insegna=dict(z=-.04, x=.215, alta=.098, lunga=.13, col=NOLO, scol=SCURO, segni=[(-.72 + .24 * i, (.50, .14)[i % 2], -.72 + .24 * i, (.86, .50)[i % 2], .050) for i in range(7)]),
    ruota='coppa_berlina', larga_ruota=.215)
# in servizio: bianca, una fascia blu alta sul fianco spezzata davanti da due tagli obliqui, sotto un filo verde acqua che corre da un arco all'altro; barra bassa sul tetto, ferro scuro, due lenti tonde su fondo opaco
BLU, ACQUA = (24, 58, 140), (40, 182, 168)
A1, A2 = (lambda z: .560 - .012 * z), (lambda z: .775 - .030 * z)
def fetta(z0, z1, a=A1, b=A2, pende=.30): return [('f', z0 - pende * (b(z0) - a(z0)), a(z0)), ('f', z1 - pende * (b(z1) - a(z1)), a(z1)), ('f', z1, b(z1)), ('f', z0, b(z0))]
SHAPES['volante'] = {**SHAPES['berlina'], 'hr': 1.45, 'bar': True}
TRATTI['volante'] = variante(B, vetri=dict(filo=None), muso_ap=senza(grigie(B['muso_ap']), 5, 6, 7),
    coda_ap=[*senza(B['coda_ap'], 1, 3), dict(q=[('r', 0, .782), ('r', .628, .782), ('r', .628, .700), ('r', 0, .700)], col=BLU, vicina=1)],
    fianco_ap=[
        dict(q=fetta(.98, .87), col=BLU, vicina=1), dict(q=fetta(.80, .61), col=BLU, vicina=1),
        dict(q=[*fetta(.54, -1.10)[:1], ('f', -1.00, A1(-1.0)), ('f', -1.10, .800), ('f', .54, A2(.54))], col=BLU, vicina=1),
        dict(q=banda(.62, -1.00, lambda z: .500, lambda z: .530), col=ACQUA, vicina=1),
        dict(q=[('f', .95, .53), ('f', -1.0, .53), ('f', -1.10, .800), ('f', .98, .745)], col=BLU, solo='lontana', lontana=1)],
    cofano_ap=[dict(q=[('t', .360, 1.10), ('t', .455, 1.10), ('t', .405, 2.200), ('t', .200, 2.226)], col=BLU, solo='fuga'), dict(q=[('t', .355, 1.12), ('t', .465, 1.12), ('t', .410, 2.190), ('t', .195, 2.215)], col=BLU, solo='lontana', lontana=1)],
    fari=[dict(q=FARO, fondo='antracite', giu=.030, pezzi=[
        dict(t='zona', linea=[('f', 2.130, .640), ('f', 2.095, .748)], lato='fuori', fondo='fumo', giu=.014),
        dict(t='lente', p=(.515, .689), r=.040), dict(t='lente', p=(.645, .694), r=.040, lontana=1),
        dict(t='guida', lungo=(('d', .440, .625), ('f', 1.960, .738), ('d', .60, .630)), dentro=.011, largo=.012)])],
    barra_luci=dict(z=-.20, x=.52, alta=.060, luce=.014, lunga=.24), ruota='ferro_berlina', larga_ruota=.22, lontana=dict(tol=.052))
