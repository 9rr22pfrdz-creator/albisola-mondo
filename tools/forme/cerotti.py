# Scocca `cerotti`: due volumi corto e tondo, cinque porte, muso alto e spuntato, cupola di vetro in piedi, lunotto e coda in una curva sola fino al paraurti. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
import math
from auto_tinte import *
SHAPES = {
    'cerotti': dict(L=3.96, W=.87, hr=1.47, hh=.89, hb=.99, fa=.78, yD=1.06, eD=.22, wr=.305, y0=.165, tw=.73, nose=.16, tail=.36, ra=.64, dA=.91, dB=1.7, eC=.58, bz=-.08, zf=.82),
}
# cinque petali larghi e tondi
CERCHI = {
    'margherita5': dict(lati=16, n=5, mozzo=.34, dentro=.27, fuori=.40, pancia=.12, cava=.012, tappo=.18, col=(186, 189, 193), lato=(82, 84, 88), bordo=(190, 193, 197), misure=dict(r=.305, larg=.19, quota=.69)),
}
def punto(x, y, l=.090, s=.018, g=25):   # un punto della cucitura: un bastoncino inclinato di g gradi, coi capi tondi
    a = math.radians(g); u, v = (math.sin(a) * l / 2, math.cos(a) * l / 2), (math.cos(a) * s / 2, -math.sin(a) * s / 2)
    return [('d', x + i * u[0] + j * v[0], y + i * u[1] + j * v[1], s * .45) for i, j in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
TRATTI = {
    'cerotti': dict(
        base=dict(y0=.165, hr=1.47),
        guidata=dict(torce=4.5, file=(.26, .34, .42, .52, .62, .72, .80, .88, .95)),
        cintura=[(-1.95, 1.062), (-1.3, 1.030), (-.91, 1.010), (-.4, .984), (.08, .962), (.6, .942), (1.07, .922), (1.98, .86)],
        fianco=[(.13, .865), (.17, .914), (.215, .950), (.26, .970), (.31, .979), (.37, .984), (.46, .991), (.58, .998), (.68, 1.0), (.78, .998), (.87, .987), (.94, .966), (1.0, .938), (1.06, .908), (1.2, .840), (1.35, .762), (1.47, .690), (1.65, .57)],
        pianta=[(-1.98, .905), (-1.65, .976), (-1.3, 1.0), (-.7, .996), (0, .992), (.6, .994), (1.1, .986), (1.45, .955), (1.7, .905), (1.98, .83)],
        pianta_alta=[(-1.98, .72), (-1.6, .835), (-1.2, .920), (-.6, .980), (0, 1.0), (.5, .985), (1.0, .950), (1.5, .90)],
        muso=[(.12, .20), (.16, .13), (.20, .072), (.26, .030), (.34, .008), (.44, 0), (.56, 0), (.64, .006), (.70, .020), (.75, .042), (.80, .080), (.86, .150), (.94, .30)],
        muso_curva=.215, muso_angolo=[(.2, .30), (.5, .38), (.8, .38)],
        cofano=[(0, .690), (.06, .770), (.15, .834), (.32, .890), (.64, .930), (.91, .950), (1.2, .97)],
        cofano_bombe=.088, nervatura=dict(davanti=.34, dietro=.52, alta=.010),
        tetto=[(.70, .800), (.91, .950), (1.1, 1.086), (1.3, 1.222), (1.5, 1.342), (1.68, 1.420), (1.9, 1.456), (2.15, 1.470), (2.45, 1.466), (2.75, 1.450), (3.0, 1.430), (3.2, 1.408), (3.38, 1.370), (3.55, 1.312), (3.96, 1.12)],
        tetto_bombe=.056, vetro_curva=.17,
        coda=[(.12, .22), (.17, .140), (.22, .088), (.30, .046), (.40, .018), (.50, .004), (.60, 0), (.70, .006), (.80, .030), (.88, .064), (.96, .112), (1.04, .182), (1.12, .262), (1.22, .366), (1.30, .460), (1.38, .570), (1.5, .76)],
        coda_curva=.20, coda_angolo=[(.2, .28), (.6, .36), (.95, .30), (1.1, .20), (1.4, .13)],
        smusso=[(-2, .16), (-1.45, .16), (-1.2, .10), (0, .075), (.3, .060), (.8, .057), (1.0, .090), (1.4, .13), (2, .15)],
        archi=(.012, .024, .042), labbro=(.016, .007),
        # fianco liscio e pieno: una piega tonda appena sotto le maniglie, e in basso la porta che rientra morbida prima del sottoporta
        piega=dict(z=[(-1.9, .82), (0, .80), (1.1, .78)], forte=0, da=-1.92, a=1.16),
        solchi=[dict(z=[(-1.9, .800), (-.8, .792), (.2, .776), (1.3, .752)], forte=-.011, alto=.055, da=-1.25, a=1.35, sfuma=.6), dict(z=[(-1.0, .395), (0, .400), (1.0, .395)], forte=-.014, alto=.105, da=-1.05, a=.95, sfuma=.35)],
        fondo=.186,
        cofano_filo=dict(d=[(.86, .072), (1.0, .080), (1.25, .100)], punti=[('t', .725, 1.38, .12), ('t', .650, 1.53, .14), ('t', .53, 1.675, .14), ('t', .38, 1.795, .04), ('t', .20, 1.846, .2), ('t', 0, 1.862)], punta=1.25, angolo=('t', .38, 1.795)),
        montante=[(-2, .090), (0, .080), (.25, .054), (.9, .054)],
        # mandorla: la punta verso il centro
        faro=[('f', 1.35, .770, .10), ('f', 1.52, .700, .10), ('d', .66, .662, .12), ('d', .52, .690, .12), ('d', .365, .762, .010)],
        faro_giunto=1, muso_giunto=50,
        faro_dentro=dict(fondo='cromo', fume=.45, giu=.040, pezzi=[   # due lenti; fuori il punto croce, girato a X, e l'angolo arancio dietro di lui
            dict(t='zona', linea=[('f', 1.405, .70), ('f', 1.355, .90)], lato='fuori', fondo='ambra', giu=.012),
            dict(t='lente', p=(.500, .755), r=.034), dict(t='lente', p=(.592, .758), r=.042, lontana=1),
            dict(t='guida', linea=[('d', .709, .751), ('d', .714, .805)], largo=.015), dict(t='guida', linea=[('d', .751, .751), ('d', .670, .805)], largo=.015)]),
        fanale=[('r', .606, .806), ('r', .757, .883, .012), ('r', .772, .901, .012), ('r', .780, .930, .012), ('r', .777, .962, .012), ('f', -1.588, .988, .012), ('f', -1.599, 1.002, .012), ('r', .729, .999, .012)],
        portellone=[('r', .558, 1.242), ('r', .612, 1.145, .10), ('r', .645, 1.045, .08), ('r', .634, .953)], portellone_giu=[('r', .578, .740, .08), ('r', .520, .640, .08), ('r', .38, .606, .1), ('r', 0, .600)],
        fanale_giunto=2, coda_giunto=126, portellone_fuga=1,
        lunotto=[('r', 0, 1.332), ('r', .36, 1.322, .1), ('r', .482, 1.288, .09), ('r', .578, 1.105, .10), ('r', .43, 1.060, .2), ('r', 0, 1.045)],
        tetto_fine=-1.415,
        vetri=dict(sopra=[(-1.6, .60), (-1.18, .190), (-1.08, .100), (-.96, .064), (-.3, .056), (.2, .050), (.6, .050), (1.0, .050)], chiude=(-1.160, -1.140), spigolo=.03, cornice=(.013, .015), montante=.042, telaio=.015, specchio=.66, inclina=.13, barra=.040),
        porta=dict(y=.300, raggio=.06, arco=.05), maniglie=[(.165, .842), (.165, .858)],
        sottoporta=(.242, .232),
        specchio=dict(p=(.930, 1.005, .72), l=(.200, .145, .160)),
        muso_ap=[
            dict(q=[('d', 0, .244), ('d', .5, .244), ('f', 1.42, .252), ('f', 1.42, .165), ('d', 0, .165)], col=PLAST, tutto=1),
            dict(q=[('d', 0, .632), ('d', .300, .632, .016), ('d', .314, .612), ('d', .300, .592, .016), ('d', 0, .592)], col=BOCCA, giu=.024, ombra=.7, lontana=1),
            *[dict(q=punto(x, .612), col=METALLO, giu=-.008, solo='fuga') for x in (.112, .224)], dict(q=[('d', 0, .653), ('d', .009, .653, .006), ('d', .009, .571, .006), ('d', 0, .571)], col=METALLO, giu=-.008, solo='fuga'),
            dict(q=[('d', 0, .388), ('d', .430, .388, .042), ('d', .430, .300, .042), ('d', 0, .300)], col=BOCCA, giu=.028, ombra=.8, lontana=1, stecche=[(.344, .012)], scol=GRIGLIA),
        ], targa_ant=(.470, .055),
        coda_ap=[
            dict(q=[('r', 0, .285), ('r', .48, .285, .06), ('r', .64, .265, .05), ('r', .70, .165), ('r', 0, .165)], col=PLAST, giu=.012, lontana=1),
            dict(q=[('r', .46, .392, .01), ('r', .62, .398, .01), ('r', .62, .368, .01), ('r', .47, .362, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.760, tasca=[('r', 0, .848), ('r', .285, .845, .02), ('r', .30, .690, .02), ('r', 0, .687)]),
        # il cerotto: capi tondi, un filo di luce tutto attorno, il quadretto chiaro in mezzo
        fanale_dentro=dict(lontano=(100, 7, 12), col=(104, 7, 11), sporge=.012, strisce=[
            dict(lungo=(('r', .650, .829), ('r', .670, .970)), da=.011, a=.027, col=(228, 32, 38)),
            dict(q=[('r', .663, .859, .010), ('r', .718, .885, .010), ('r', .701, .958, .010), ('r', .646, .932, .010)], col=(226, 222, 212), pm=0)]),
        fanali=[dict(q=[('r', .619, .946), ('r', .576, .927), ('r', .552, .909), ('r', .539, .880), ('r', .541, .848), ('r', .558, .822), ('r', .574, .810), ('r', .592, .802)], sporge=.012, lontano=(100, 7, 12), col=(104, 7, 11), strisce=[
            dict(lungo=(('r', .597, .936), ('r', .580, .807)), da=.011, a=.027, col=(228, 32, 38))])],
        tergilunotto=dict(y=1.075, su=.02, l=.34), antenna=-1.22, scarico=[dict(x=-.44, y=.240, z=.070, r=.025, giu=.25)], sportellino=(-1.42, .870, .062),
        ruota='margherita5', larga_ruota=.19, ruota_dentro=(.098, .103), luce=.045),
}
