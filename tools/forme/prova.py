# Scocca `prova`: la compatta squadrata coi parafanghi larghi, nata per le prove speciali e finita in garage: due volumi, portellone inclinato, aletta su due gambe. I muscoli sono a scalino: un filo vivo parte dal faro,
# passa sopra la ruota e muore a metà porta, e lo stesso fa dietro. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
CROMO, GREZZO = (192, 195, 199), (36, 37, 40)   # il filo della griglia; la plastica bassa
SHAPES = {
    'prova': dict(L=3.9, W=.87, hh=.84, hb=.90, hr=1.37, dA=1.10, dB=1.74, eC=.68, eD=.10, yD=.90, fa=.91, ra=.51, wr=.31, y0=.16, tw=.80, nose=.08, tail=.08, bz=-.15, zf=.65, zd=-1.0),
}
TRATTI = {
    'prova': dict(
        base=dict(y0=.16, hr=1.37),
        cintura=[(-1.95, .912), (-1.0, .902), (-.1, .900), (.65, .892), (.95, .880), (1.95, .80)],
        fianco=[(.13, .930), (.17, .955), (.22, .968), (.30, .976), (.46, .984), (.60, .992), (.72, .999), (.84, 1.0), (.92, .986), (1.0, .964), (1.06, .944), (1.2, .905), (1.4, .845), (1.6, .785), (1.8, .725)],
        pianta=[(-1.95, .932), (-1.5, .946), (-1.0, .949), (.8, .949), (1.4, .943), (1.7, .934), (1.95, .915)],
        pianta_alta=[(-1.95, .925), (-1.2, .945), (-.6, .953), (.1, .955), (.6, .948), (1.0, .93)],
        muso=[(.11, .115), (.15, .070), (.19, .038), (.25, .014), (.33, .002), (.42, 0), (.50, .002), (.545, .008), (.62, .016), (.70, .026), (.735, .038), (.77, .064), (.86, .16)],
        muso_piega=dict(y=.538, alto=.012, fondo=.036), muso_curva=(.060, 2.6), muso_angolo=[(.2, .075), (.5, .070), (.56, .055), (.9, .048)],
        cofano=[(0, .690), (.06, .752), (.11, .775), (.20, .795), (.39, .820), (.77, .850), (1.10, .868), (1.35, .885)],
        cofano_bombe=.020, nervatura=dict(davanti=.310, dietro=.345, alta=.026),
        tetto=[(.88, .70), (1.10, .872), (1.27, 1.005), (1.45, 1.143), (1.62, 1.268), (1.70, 1.313), (1.79, 1.338), (1.95, 1.354), (2.2, 1.366), (2.5, 1.370), (2.8, 1.364), (3.05, 1.352), (3.22, 1.340), (3.9, 1.29)],
        tetto_bombe=.032, vetro_curva=.060,
        coda=[(.11, .13), (.15, .085), (.19, .050), (.25, .022), (.33, .004), (.42, 0), (.50, .002), (.56, .006), (.70, .016), (.82, .030), (.865, .042), (.895, .072), (.94, .130), (1.05, .272), (1.20, .468), (1.34, .650), (1.5, .86)],
        coda_piega=dict(y=.528, alto=.012, fondo=.030), coda_curva=(.050, 2.6), coda_angolo=[(.2, .075), (.5, .070), (.56, .050), (.9, .045), (1.4, .045)],
        smusso=[(-1.95, .026), (-1.2, .034), (0, .036), (.4, .034), (.8, .026), (1.1, .022), (1.95, .026)],
        archi=(.012, .004, .004), labbro=(.014, .006),
        piega=dict(z=[(-1.4, .735), (-.6, .702), (0, .692), (.4, .698), (1.2, .73)], forte=.012, da=-.80, a=.46),
        spigoli=[dict(z=[(.30, .688), (.55, .706), (.80, .728), (1.05, .738), (1.35, .728), (1.65, .705), (2.0, .676)], forte=.070, su=.036, giu=1.6, da=.34, a=2.6, sfuma=.30),
            dict(z=[(-2.0, .800), (-1.70, .800), (-1.40, .774), (-1.10, .744), (-.85, .720), (-.55, .698)], forte=.070, su=.036, giu=1.6, da=-2.6, a=-.70, sfuma=.34)],
        solchi=(), giri_archi=.05, fondo=.176,
        cofano_filo=dict(fitto=.0015, d=[(.8, .036), (1.3, .036), (1.80, .036)], punti=[('t', .745, 1.795, .012), ('t', .722, 1.812, .012), ('t', .40, 1.838, .1), ('t', 0, 1.844)], punta=1.775, angolo=('t', .722, 1.812)),
        montante=[(-1.95, .044), (-1.0, .046), (0, .044), (.25, .040), (.9, .040)], angolo_vetro=.700,
        faro=None, muso_giunto=52, muso_fuga=(.20, -.13, .016),
        fari=[dict(q=[('d', .520, .464, .006), ('d', .640, .464, .006), ('d', .640, .410, .006), ('d', .520, .410, .006)], pezzo=6, fondo='cromo', giu=.012, bombato=.003, pezzi=[dict(t='rigato', n=6, dentro=.004, bordo=(242, 242, 238), col=(255, 252, 242))]),
            dict(ovale=(.655, .642, .062, .062), fondo='cromo', lontano=(240, 240, 234), giu=.034, bombato=.008, filo=None, cornice=dict(larga=.008, sporge=.005, col=CROMO), pezzi=[dict(t='parabola', p=(.655, .642), r=.050), dict(t='perla', p=(.655, .642), r=.017)]),
            dict(ovale=(.519, .642, .046, .046), fondo='cromo', lontano=(240, 240, 234), giu=.030, bombato=.008, filo=None, cornice=dict(larga=.007, sporge=.005, col=CROMO), pezzi=[dict(t='lente', p=(.519, .642), r=.034)]),
            dict(q=[('d', .742, .684, .010), ('f', 1.760, .680, .012), ('f', 1.760, .604, .012), ('d', .742, .600, .010)], fondo='ambra', lontano=(200, 106, 26), giu=.008, bombato=.004, pezzi=[])],
        portellone=[('r', .630, 1.290), ('r', .664, 1.10), ('r', .690, .925)], portellone_giu=[('r', .690, .810, .02), ('r', .405, .800, .02), ('r', .400, .600, .02), ('r', 0, .597)],
        fanale=None, fanale_giunto=1, coda_giunto=131, coda_fuga=(-.030, -.400), coda_paraurti=[('r', .400, .600), ('r', .72, .572)],
        fanali=[dict(q=[('r', .418, .778, .010), ('f', -1.832, .778, .012), ('f', -1.832, .610, .012), ('r', .418, .610, .010)], pezzo=0, lontano=(200, 40, 26), col=(110, 9, 14), sporge=.010, strisce=[
            dict(q=[('r', .428, .768, .006), ('r', .560, .768, .006), ('r', .500, .620, .006), ('r', .428, .620, .006)], col=(222, 218, 214), pm=0),
            dict(q=[('r', .572, .768, .006), ('f', -1.840, .768, .006), ('f', -1.840, .712, .006), ('r', .548, .712, .006)], col=(208, 98, 20), pm=20),
            dict(q=[('r', .544, .702, .006), ('f', -1.840, .702, .006), ('f', -1.840, .620, .006), ('r', .512, .620, .006)], col=(214, 26, 32))])],
        lunotto=[('r', 0, 1.300), ('r', .545, 1.288, .025), ('r', .630, .965, .03), ('r', 0, .950)], tetto_fine=-1.235,
        vetri=dict(sopra=[(-1.6, .050), (-.8, .046), (0, .042), (.9, .038)], chiude=(-1.255, -1.030), spigolo=.02, divisori=[(.430, .014), (-1.005, .040, 1)], cornice=(.012, .014), montante=.040, telaio=.012),
        porta=dict(y=.262, raggio=.04, arco=.045, cima=.075), maniglie=[(.115, .795), (.115, .800)], maniglia_col=NERO,
        sottoporta=(.262, .262),
        specchio=dict(p=(.900, .965, .470), l=(.165, .125, .100), col=NERO),
        muso_ap=[
            dict(q=[('d', 0, .270), ('d', .60, .270), ('f', 1.66, .270), ('f', 1.30, .262), ('f', 1.30, .10), ('d', 0, .10)], col=GREZZO, lontana=1),
            dict(q=[('d', .446, .716, .055), ('d', .730, .716, .030), ('d', .730, .568, .030), ('d', .446, .568, .055)], col=NERO, giu=.012, ombra=.3, lontana=1),
            dict(ovale=(0, .642, .412, .066, 3.2), col=CROMO, giu=-.005, vicina=1),
            dict(q=[('d', 0, .694), ('d', .390, .694), ('d', .390, .590), ('d', 0, .590)], col=NERO, solo='lontana', lontana=1),
            dict(ovale=(0, .642, .402, .057, 3.2), col=NERO, giu=.026, ombra=.5, pali=[(.0005, .007)] + [(.080 * i, .007) for i in range(1, 5)], scol=(104, 107, 111)),
            dict(q=[('d', 0, .345), ('d', .50, .345, .012), ('d', .47, .235, .012), ('d', 0, .235)], col=NERO, giu=.030, ombra=.8, lontana=1, stecche=[(.272, .010), (.308, .010)], scol=(58, 60, 64)),
            dict(q=[('d', .325, .474, .010), ('d', .660, .474, .010), ('d', .660, .400, .010), ('d', .325, .400, .010)], col=NERO, giu=.018, ombra=.5, lontana=1, stecche=[(.437, .009)], scol=(58, 60, 64)),
            dict(q=[('d', 0, .532), ('d', .60, .532), ('f', 1.70, .532), ('f', 1.334, .532), ('f', 1.334, .514), ('f', 1.70, .514), ('d', .60, .514), ('d', 0, .514)], col=GREZZO, giu=-.004, solo='fuga'),
        ], targa_ant=(.438, .055),
        cofano_ap=[dict(q=[('t', 0, 1.700), ('t', .235, 1.692, .012), ('t', .235, 1.640, .012), ('t', 0, 1.648)], col=NERO, giu=.018, ombra=.6, lontana=0)]
            + [dict(q=[('t', .06, 1.36 - .040 * i, .004), ('t', .235, 1.36 - .040 * i, .004), ('t', .235, 1.342 - .040 * i, .004), ('t', .06, 1.342 - .040 * i, .004)], col=NERO, giu=.008, solo='minuti', lontana=0) for i in range(4)],
        coda_ap=[
            dict(q=[('r', 0, .285), ('r', .60, .285), ('f', -1.66, .285), ('f', -1.55, .262), ('f', -1.55, .10), ('r', 0, .10)], col=GREZZO, lontana=1),
            dict(q=[('r', 0, .522), ('r', .60, .522), ('f', -1.70, .522), ('f', -1.70, .504), ('r', .60, .504), ('r', 0, .504)], col=GREZZO, giu=-.004, solo='fuga'),
        ], targa_post=dict(y=.690, tasca=[('r', 0, .772), ('r', .300, .772, .010), ('r', .300, .625, .010), ('r', 0, .625)], giu=.008, listello=(.120, .845, .014, NERO)),
        fianco_ap=[dict(q=[('f', a, .985, .004), ('f', a - .020, .985, .004), ('f', a + .072, 1.200, .004), ('f', a + .092, 1.200, .004)][::-1], col=NERO, giu=.010, solo='fuga') for a in (-1.325, -1.365, -1.405)],   # le feritoie sul montante
        tergilunotto=dict(y=.985, su=.03, l=.40), portellone_fuga=1, antenna=.30, scarico=[dict(x=-.50, y=.225, z=.020, r=.034, giu=.25)], sportellino=None,
        interni=dict(sportivi=1, sedile=(146, 92, 50), bordi=(112, 70, 38), pannello=(128, 80, 44), inserto=(150, 96, 54), bracciolo=(52, 48, 45), plancia=(44, 43, 43)),
        ala=dict(tipo='alta', x=.575, y=1.384, z=-1.275, corda=.190, spessa=.022, inclina=9, cala=.022, montanti=(.40,), sotto=.10),
        ruota='raggi_prova', larga_ruota=.255, ruota_dentro=.132, luce=.045, passaruota=.43, guidata=dict(torce=7.2, tol=.0062, corda=.027, passo=1.8), vicina=dict(tol=.036, corda=.105, torce=32), lontana=dict(piatta=True, tol=.050, corda=.12),
        ),
}
CERCHI = {
    'raggi_prova': dict(n=16, lati=14, piatta=True, mozzo=.30, dentro=.060, fuori=.085, tappo=.17, col=(172, 175, 179), lato=(64, 66, 70), bordo=(186, 189, 193), misure=dict(r=.31, larg=.255, quota=.68)),   # sedici raggi fitti, argento
}
