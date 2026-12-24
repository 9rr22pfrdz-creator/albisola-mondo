# Scocca `signorina`: la compatta di lusso, cinque porte: bassa e lunga, muso teso e basso, abitacolo a goccia, sedere tondo e largo, un'onda sola sul fianco. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
SHAPES = {
    'signorina': dict(L=4.3, W=.89, hr=1.435, hh=.81, hb=.96, fa=.84, yD=1.01, eD=.16, wr=.32, y0=.15, tw=.68, nose=.2, tail=.16, ra=.77, dA=1.18, dB=2.14, eC=.72, bz=-.19, zf=.85, zd=-1.42),
}
CERCHI = {
    'dieci_sig': dict(lati=16, n=10, mozzo=.27, dentro=.10, fuori=.20, gira=.05, cava=.014, tappo=.15, col=(194, 197, 201), lato=(66, 68, 72), bordo=(200, 203, 207), misure=dict(r=.32, larg=.22, quota=.73)),   # dieci razze che si allargano verso il bordo
}
TRATTI = {
    'signorina': dict(
        base=dict(y0=.15, hr=1.435),
        cintura=[(-2.15, 1.052), (-1.5, 1.022), (-1.1, 1.000), (-.6, .974), (-.07, .952), (.5, .932), (.97, .912), (1.6, .845), (2.15, .75)],
        fianco=[(.11, .880), (.15, .925), (.20, .955), (.25, .969), (.31, .974), (.38, .976), (.48, .983), (.60, .993), (.70, 1.0), (.80, .999), (.87, .988), (.93, .966), (.98, .938), (1.04, .902), (1.2, .806), (1.35, .714), (1.44, .660), (1.65, .54)],
        pianta=[(-2.15, .925), (-1.8, .980), (-1.42, 1.0), (-.7, .980), (0, .972), (.7, .980), (1.2, .994), (1.5, .990), (1.8, .966), (2.15, .915)],
        pianta_alta=[(-2.15, .79), (-1.7, .880), (-1.2, .938), (-.6, .984), (0, 1.0), (.5, .988), (1.0, .955), (1.5, .915), (2.15, .86)],
        muso=[(.10, .11), (.14, .050), (.18, .018), (.24, .003), (.32, 0), (.40, .002), (.48, .007), (.55, .015), (.61, .027), (.66, .042), (.70, .060), (.74, .092), (.78, .150), (.84, .27), (.92, .48)],
        muso_curva=(.185, 2.4), muso_angolo=[(.2, .20), (.5, .19), (.8, .17)],
        cofano=[(0, .628), (.03, .688), (.07, .728), (.14, .760), (.28, .795), (.52, .830), (.80, .862), (1.0, .885), (1.18, .907), (1.4, .932)],
        cofano_bombe=.046, nervatura=dict(davanti=.36, dietro=.66, alta=.020),
        tetto=[(.95, .784), (1.18, .907), (1.42, 1.042), (1.66, 1.176), (1.90, 1.297), (2.10, 1.378), (2.30, 1.418), (2.52, 1.434), (2.75, 1.434), (3.0, 1.423), (3.25, 1.401), (3.45, 1.374), (3.62, 1.342), (4.3, 1.20)],
        tetto_bombe=.050, vetro_curva=.18,
        coda=[(.12, .24), (.17, .155), (.22, .09), (.30, .035), (.40, .007), (.50, 0), (.58, .002), (.66, .010), (.74, .024), (.82, .042), (.90, .066), (.96, .098), (1.01, .150), (1.06, .220), (1.15, .350), (1.25, .500), (1.35, .660), (1.5, .90)],
        coda_piega=dict(y=.545, alto=.020, fondo=.018), coda_curva=.20, coda_angolo=[(.2, .24), (.6, .29), (.95, .22), (1.1, .14), (1.4, .10)],
        smusso=[(-2.15, .06), (-1.2, .07), (0, .065), (.3, .055), (.9, .050), (1.15, .056), (1.6, .062), (2.15, .062)],
        archi=(.010, .024, .042), labbro=(.016, .007),
        # l'onda: dal faro scende piano fin sulla porta dietro, poi risale svelta sopra la ruota e muore nel fanale
        piega=dict(z=[(-2.0, .862), (-1.6, .846), (-1.3, .790), (-1.05, .702), (-.80, .640), (-.50, .622), (-.1, .650), (.5, .708), (1.1, .752), (1.8, .790)], forte=.022, da=-2.1, a=1.85),
        solchi=[dict(z=[(-2.1, .905), (-1.5, .915), (-.9, .885)], forte=.024, alto=.105, da=-2.6, a=-.35, sfuma=.8)],
        fondo=.170,
        cofano_filo=dict(d=[(.86, .062), (1.25, .062), (1.80, .056)], punti=[('t', .715, 1.905, .08), ('t', .600, 1.990, .08), ('t', .425, 2.062, .02), ('t', .22, 2.088, .2), ('t', 0, 2.096)], punta=1.80, angolo=('t', .425, 2.062)),
        montante=[(-2.15, .078), (-1.0, .074), (0, .070), (.25, .054), (1.0, .054)],
        faro=[('f', 1.88, .705, .05), ('d', .75, .640, .06), ('d', .60, .618, .06), ('d', .425, .655, .015)],
        faro_giunto=1, muso_giunto=48,
        fanale=[('r', .618, .775, .03), ('r', .70, .752, .06), ('f', -1.93, .775, .07), ('f', -1.72, .866, .05), ('f', -1.82, .960, .07)],
        portellone=[('r', .545, 1.285), ('r', .625, 1.15, .1), ('r', .655, 1.05, .06), ('r', .640, .945)], portellone_giu=[('r', .600, .715, .07), ('r', .555, .622, .06), ('r', .38, .598, .08), ('r', 0, .594)],
        fanale_giunto=2, coda_giunto=126,
        lunotto=[('r', 0, 1.290), ('r', .42, 1.284, .1), ('r', .520, 1.262, .03), ('r', .612, 1.075, .05), ('r', .45, 1.036, .2), ('r', 0, 1.024)],
        tetto_fine=-1.47,
        vetri=dict(sopra=[(-1.6, .075), (-1.0, .056), (-.3, .048), (.2, .046), (.6, .048), (1.0, .048)], chiude=(-1.400, -1.120), spigolo=.055, cornice=(.013, .015), montante=.042, telaio=.013, specchio=.72, inclina=.13, barra=.038, divisori=[(-1.02, .026)]),
        porta=dict(y=.275, raggio=.05, arco=.05, cima=.20, stacco=62), maniglie=[(.165, .838), (.170, .866)],
        sottoporta=(.214, .206),
        specchio=dict(p=(.955, .975, .745), l=(.205, .130, .160)),
        muso_ap=[
            dict(q=[('d', 0, .195), ('d', .5, .195), ('f', 1.72, .205), ('f', 1.72, .13), ('d', 0, .13)], col=PLAST, tutto=1),
            # la bocca larga della casa: esagono coricato col filo satinato, tagliato da una barra in tinta coi tre bottoni
            dict(q=[('d', 0, .688), ('d', .335, .676, .03), ('d', .408, .606, .03), ('d', .325, .474, .05), ('d', 0, .460)], col=METALLO, giu=-.005, lontana=1),
            dict(q=[('d', 0, .674), ('d', .327, .663, .028), ('d', .390, .605, .026), ('d', .315, .488, .045), ('d', 0, .475)], col=BOCCA, giu=.034, ombra=.7, lontana=1, stecche=[(.505, .008), (.530, .008), (.640, .008)], scol=GRIGLIA),
            dict(q=[('d', 0, .604), ('d', .22, .606, .2), ('d', .388, .616), ('d', .380, .592), ('d', .22, .564, .2), ('d', 0, .558)], pm=1, mpm=1, col=BIANCO, giu=-.004, vicina=1),
            dict(ovale=(0, .581, .024, .024), col=LUCIDO, giu=-.008), dict(ovale=(.092, .582, .021, .021), col=LUCIDO, giu=-.008),
            # sotto: una fessura bassa che agli angoli sale, e due unghiate
            dict(q=[('d', 0, .318), ('d', .40, .318, .06), ('d', .535, .338, .012), ('d', .470, .236, .05), ('d', 0, .228)], col=BOCCA, giu=.028, ombra=.8, lontana=1, stecche=[(.258, .010), (.288, .010)], scol=GRIGLIA),
            dict(q=[('d', .590, .318, .02), ('d', .785, .400, .012), ('d', .790, .335, .03), ('d', .715, .262, .04), ('d', .600, .246, .03)], col=BOCCA, giu=.026, ombra=.8, lontana=1),
            dict(q=[('d', .590, .304, .006), ('d', .790, .374, .006), ('d', .790, .358, .006), ('d', .594, .286, .006)], col=METALLO, giu=.004, solo='fuga'),
        ], targa_ant=(.392, .055),
        # mandorla piccola con la punta verso la bocca: cromata, una lente e una parabola, sopra il sopracciglio spezzato in due
        faro_dentro=dict(fondo='cromo', giu=.034, pezzi=[
            dict(t='lente', p=(.585, .668), r=.036, lontana=1), dict(t='parabola', p=(.688, .688), r=.034),
            dict(t='guida', lungo=(('t', .475, 2.045), ('t', .615, 1.980)), dentro=.012, largo=.012), dict(t='guida', lungo=(('t', .655, 1.955), ('t', .765, 1.845)), dentro=.012, largo=.012)]),
        coda_ap=[
            dict(q=[('r', 0, .318), ('r', .50, .316, .10), ('r', .70, .262, .05), ('r', .74, .200, .03), ('r', .74, .14), ('r', 0, .14)], col=PLAST, giu=.012, lontana=1),
            dict(q=[('r', .56, .400, .01), ('r', .70, .412, .01), ('r', .705, .382, .01), ('r', .57, .368, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.745, tasca=[('r', 0, .832), ('r', .29, .830, .02), ('r', .305, .678, .02), ('r', 0, .675)], pm=1, col=BIANCO, listello=(.290, .838, .009, METALLO)),
        # il petalo: grosso e tondo sul fianco, una foglia di luce col filo chiaro in mezzo
        fanale_dentro=dict(col=(120, 9, 14), strisce=[
            dict(lungo=(('r', .640, .940), ('f', -1.76, .875)), da=.012, a=.040, col=(228, 28, 34))]),
        fanali=[dict(q=[('r', .632, .940), ('r', .50, .930, .05), ('r', .415, .890, .035), ('r', .455, .815, .05), ('r', .612, .782)], sporge=.010, col=(120, 9, 14), strisce=[
            dict(q=[('r', .615, .928, .006), ('r', .50, .918, .05), ('r', .435, .888, .010), ('r', .50, .890, .05), ('r', .612, .898, .006)], col=(228, 28, 34)),
            dict(q=[('r', .605, .850, .006), ('r', .600, .815, .006), ('r', .480, .838, .02), ('r', .462, .856, .006)], col=(224, 220, 216), pm=0)])],
        fianco_ap=[],
        tergilunotto=dict(y=1.050, su=.02, l=.34), antenna=dict(z=-1.30), scarico=[dict(x=.50, y=.240, z=.070, r=.030, giu=.25)], sportellino=(-1.62, .905, .062),
        ruota='dieci_sig', larga_ruota=.22, ruota_dentro=(.110, .088), luce=.042, vicina=None,
        ala=dict(x=.525, davanti=.10, lungo=.16, scende=.028, h=.024, sotto=1.290, stop=.15)),
}
