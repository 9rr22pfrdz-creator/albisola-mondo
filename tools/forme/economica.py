# Scocca `economica`: due volumi alti e semplici, cinque porte (Ciabatta e la rialzata). In fondo le due versioni della scocca `utilitaria`
# con faccia o porte loro: la Sagra a tre porte e la Passeggiata. Misure uguali a js/vehicles.js (SHAPES), tratti descritti in tools/auto.py.
import os, runpy
from auto_tinte import *
U = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'utilitaria.py'))
FERRO, PIASTRA, GREZZO = (166, 168, 170), (172, 175, 178), (43, 45, 49)   # GREZZO: la plastica non verniciata di paraurti, archi e soglie
# dieci fori piccoli col fondo grigio, in un riquadro appena scavato nella lamiera
FORI = [dict(q=[('d', 0, .764), ('d', .355, .765, .022), ('d', .392, .700, .05), ('d', .372, .626, .022), ('d', 0, .619)], pm=1, col=BIANCO, giu=.007, mpm=1, muro=BIANCO, vicina=1),
    dict(ovale=(0, .692, .033, .024, 2.4), copie=[(dx, dy) for dx in (0, .142, .284) for dy in (.033, -.033)], col=(74, 77, 82), muro=(22, 23, 25), giu=.018, ombra=.45)]
SHAPES = {
    'economica': dict(L=4.05, W=.87, hh=.91, hb=1.0, hr=1.535, dA=1.08, dB=1.91, eC=.56, eD=.13, yD=1.02, fa=.82, ra=.65, wr=.308, y0=.19, tw=.76, nose=.2, tail=.16, bz=-.145, zf=.82, zd=-1.235),
}
SHAPES['ciabatta_r'] = {**SHAPES['economica'], 'y0': .235, 'hr': 1.60, 'wr': .32, 'clad': True, 'rails': True}
SHAPES['maretta_3'] = {**U['SHAPES']['utilitaria'], 'p3': True, 'bz': -.42}
SHAPES['passeggiata'] = {**U['SHAPES']['utilitaria'], 'hr': 1.485, 'tw': .75, 'dA': .92, 'dB': 1.80}
CORNICE = (24, 25, 28)   # il nero attorno ai fari della rialzata
# faro: alto e dritto verso il centro, sotto l'orlo del cofano, poi il filo di sotto sale con il paraurti e finisce a punta sul parafango. Lo stesso per le due versioni: dentro sono diverse
CUNEO = [('d', .408, .788, .015), ('d', .63, .820, .06), ('f', 1.595, .850, .015), ('f', 1.68, .760, .10), ('d', .70, .704, .08), ('d', .446, .634, .015)]
# il muso delle due: larga e quadrata, l'orlo del cofano fa da visiera a una fascia arretrata con fari e fori; sotto cambia solo il paraurti
ORLO = dict(p=[(0, .800), (.4, .806), (.65, .842), (.86, .880)], forte=.034, su=.09, giu=.012)
MENSOLA = [(0, .586), (.42, .594), (.62, .648), (.88, .700)]   # il bordo alto del paraurti: una U larghissima, che agli angoli sale coi fari
FASCIA = [(.66, [(0, 0, .18), (.48, .022, .05), (.71, .08, .05), (.87, .215)]), (.82, [(0, 0, .18), (.46, .026, .05), (.71, .105, .05), (.87, .255)])]
TRATTI = {
    # alta e semplice: fianchi lisci, telai delle porte in tinta, terzo vetro dentro la porta e montante dietro largo; paraurti neri che salgono fino alle luci
    'economica': dict(
        base=dict(y0=.19, hr=1.535), vetro_lontano=0,
        cintura=[(-2.0, 1.055), (-1.2, 1.030), (-.3, .992), (.5, .965), (1.0, .945), (2.02, .87)],
        fianco=[(.13, .90), (.17, .938), (.215, .966), (.26, .980), (.31, .985), (.37, .984), (.46, .988), (.58, .996), (.70, 1.0), (.80, 1.0), (.88, .993), (.94, .978), (1.0, .955), (1.06, .928), (1.2, .866), (1.35, .800), (1.47, .748), (1.6, .690), (1.75, .60)],
        pianta=[(-2.025, .95), (-1.6, .984), (-1.2, 1.0), (-.3, 1.0), (.6, .998), (1.2, .988), (1.6, .960), (2.025, .905)],
        pianta_alta=[(-2.0, .85), (-1.6, .915), (-1.2, .96), (-.6, .990), (0, 1.0), (.5, .988), (1.0, .96), (1.5, .91)],
        muso=[(.13, .1), (.17, .03), (.205, -.008), (.235, -.014), (.265, 0), (.34, .010), (.44, .010), (.5, .010), (.56, .016), (.60, .030), (.68, .050), (.75, .060), (.8, .078), (.85, .124), (.9, .2), (.96, .32)],   # il paraurti è la punta, poi lo scalino, la fascia dei fari e l'orlo che torna fuori
        muso_pianta=[
            (.24, [(0, 0, .18), (.5, .026, .05), (.72, .09, .05), (.87, .19)]),
            (.56, [(0, 0, .18), (.52, .026, .05), (.73, .085, .05), (.87, .175)]), *FASCIA],
        muso_spigoli=[ORLO,
            dict(p=MENSOLA, forte=.036, su=.014, giu=.15),
            dict(p=[(.50, .398), (.68, .425), (.88, .465)], forte=.018, su=.09, giu=.016, sfuma=(.12, .06)),   # il ciglio sopra i fendinebbia
            dict(p=[(0, .222), (.46, .232), (.84, .29)], forte=.022, su=.05, giu=.03)],
        muso_curva=(.03, 2), muso_angolo=[(.2, .14), (.5, .15), (.8, .16)], muso_fuga=(.012, 0, .024),
        cofano=[(0, .770), (.05, .832), (.09, .858), (.14, .880), (.24, .905), (.4, .929), (.58, .945), (.78, .957), (1.08, .974), (1.35, .99)],
        cofano_bombe=.062, nervatura=dict(davanti=.46, dietro=.60, alta=.017, alta_vetro=.014),
        tetto=[(.88, .83), (1.08, .975), (1.28, 1.122), (1.5, 1.280), (1.70, 1.410), (1.87, 1.478), (2.07, 1.516), (2.32, 1.532), (2.75, 1.535), (3.15, 1.526), (3.5, 1.507), (3.75, 1.484), (4.1, 1.42)],
        tetto_bombe=.045, vetro_curva=.15,
        coda=[(.13, .16), (.18, .09), (.23, .045), (.30, .015), (.40, .002), (.54, 0), (.62, .010), (.70, .022), (.80, .034), (.90, .046), (1.0, .064), (1.06, .092), (1.2, .207), (1.36, .343), (1.5, .466)],
        coda_piega=dict(y=.585, alto=.024, fondo=.022), coda_curva=.11, coda_angolo=[(.2, .18), (.6, .18), (.95, .16), (1.1, .13), (1.4, .11)],
        smusso=[(-2, .06), (-1.2, .075), (0, .075), (.3, .062), (.8, .058), (1.0, .08), (1.4, .11), (2, .12)],
        archi=(.010, .014, .020), labbro=(.016, .007),
        piega=dict(z=[(-1.9, .86), (-.6, .83), (1.1, .80)], forte=0, da=-1.92, a=1.16),
        solchi=[dict(z=[(-1.0, .405), (.85, .400)], forte=-.012, alto=.055, da=-1.02, a=.86, sfuma=.35)],
        fondo=.205,
        cofano_filo=dict(d=[(.86, .085), (1.1, .092), (1.56, .097)], punti=[('t', .708, 1.690, .06), ('t', .655, 1.772, .08), ('t', .56, 1.842, .08), ('t', .42, 1.889, .08), ('t', .22, 1.914, .2), ('t', 0, 1.922)], punta=1.56, angolo=('t', .42, 1.889)),   # passa sopra i fari
        montante=[(-2, .085), (0, .085), (.25, .058), (.9, .058)],
        faro=None, muso_giunto=50,
        fari=[dict(q=CUNEO, fondo='antracite', giu=.034, pezzi=[   # riflettore a righe coricate con la lampadina in vista, le due barrette della casa verso il centro, freccia arancio nell'angolo
            dict(t='righe', linea=[('d', .570, .62), ('d', .563, .85)], lato='fuori', n=6, gira=90, dentro=.018), dict(t='perla', p=(.655, .728), r=.026, ghiera=(120, 123, 128), luce='calda', sotto=.008),
            dict(t='zona', linea=[('f', 1.745, .66), ('f', 1.735, .85)], lato='fuori', fondo='ambra', giu=.015),
            dict(t='guida', linea=[('d', .447, .750), ('d', .548, .762)], largo=.017, lontana=1), dict(t='guida', linea=[('d', .458, .682), ('d', .550, .688)], largo=.017, lontana=1)])],
        fanale=[('r', .62, .985, .02), ('r', .465, .975, .03), ('r', .452, .815, .03), ('r', .66, .795, .05), ('f', -1.80, .795, .05), ('f', -1.665, .820, .04), ('f', -1.655, .960, .04), ('f', -1.72, .985, .05)],
        portellone=[('r', .600, 1.400), ('r', .655, 1.22, .1), ('r', .668, .988)], portellone_giu=[('r', .642, .93, .05), ('r', .630, .80, .05), ('r', .605, .685, .06), ('r', .50, .612, .08), ('r', 0, .604)],
        fanale_giunto=4, coda_giunto=128,
        portellone_fuga=1, lunotto=[('r', 0, 1.408), ('r', .45, 1.402, .1), ('r', .562, 1.380, .035), ('r', .645, 1.135, .06), ('r', .50, 1.080, .2), ('r', 0, 1.070)],
        tetto_fine=-1.480,
        vetri=dict(sopra=[(-1.6, .085), (-.3, .072), (.2, .062), (.5, .050), (.8, .036), (1.0, .036)], coda=[(-1.203, .05), (-1.080, 0)], cornice=(.013, .013), montante=.044, telaio=.030, divisori=[(-.145, .11, 1), (-.885, .036)]),
        porta=dict(y=.305, raggio=.07, arco=.05), maniglie=[(.165, .880), (.165, .895)], maniglia_col=NERO,
        sottoporta=(.250, .240),
        specchio=dict(p=(.940, 1.035, .715), l=(.205, .150, .160), col=PLAST),
        muso_ap=[
            dict(q=[('d', 0, .586), ('d', .42, .594, .06), ('d', .62, .648, .06), ('d', .78, .682), ('f', 1.38, .700), ('f', 1.38, .10), ('d', 0, .14)], col=GREZZO, lontana=1),   # la plastica grezza finisce sullo spigolo del paraurti
            dict(q=[('d', 0, .778), ('d', .386, .781, .01), ('d', .424, .628, .01), ('d', 0, .612)], col=GREZZO, giu=.012, lontana=1), {**FORI[1], 'col': (20, 21, 23)},   # la mascherina è della stessa plastica, coi dieci fori
            dict(q=[('d', 0, .404), ('d', .40, .402, .03), ('d', .475, .285, .03), ('d', 0, .280)], col=NERO, giu=.030, ombra=.8, lontana=1, stecche=[(.311, .012), (.342, .012), (.373, .012)], scol=(60, 62, 66)),
            dict(q=[('d', .556, .384, .02), ('d', .780, .424, .02), ('d', .770, .318, .03), ('d', .596, .296, .04)], col=NERO, giu=.014, ombra=.6),   # tasche a cuneo, col fendinebbia cieco
            dict(ovale=(.688, .356, .037, .035), col=(66, 68, 72), giu=.008, solo='minuti'),
        ], targa_ant=(.488, .055),
        coda_ap=[
            dict(q=[('r', 0, .604), ('r', .50, .612, .08), ('r', .605, .685, .06), ('r', .630, .80), ('f', -1.62, .81), ('f', -1.50, .60), ('f', -1.50, .10), ('r', 0, .14)], col=GREZZO, lontana=1),
            dict(q=[('r', .56, .372, .01), ('r', .70, .378, .01), ('r', .70, .340, .01), ('r', .57, .336, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
            dict(q=[('r', 0, 1.438), ('r', .14, 1.436, .005), ('r', .14, 1.420, .005), ('r', 0, 1.422)], pm=3, col=(150, 12, 18), solo='fuga'),
        ], targa_post=dict(y=.878, tasca=[('r', 0, .965), ('r', .285, .962, .02), ('r', .297, .800, .02), ('r', 0, .797)], listello=(.250, .950, .010, PLAST)),
        fanale_dentro=dict(col=(116, 9, 14), bordo=.0045, sporge=.012, strisce=[
            dict(q=[('r', .485, .955, .01), ('r', .64, .960, .02), ('f', -1.70, .955, .02), ('f', -1.70, .900, .01), ('r', .64, .902, .02), ('r', .480, .898, .01)], col=(206, 24, 30)),
            dict(q=[('r', .474, .880, .01), ('r', .590, .880, .01), ('r', .590, .832, .01), ('r', .470, .834, .01)], col=(224, 220, 216), pm=0),
            dict(q=[('r', .612, .880, .01), ('f', -1.70, .876, .01), ('f', -1.70, .832, .01), ('r', .612, .830, .01)], col=(204, 88, 18), pm=20)]),
        tergilunotto=dict(y=1.100, su=.02, l=.36), antenna=-.02, sportellino=(-1.45, .905, .066),
        ruota='ferro_grigio', larga_ruota=.19, ruota_dentro=.105, luce=.045,
        ),
}
# rialzata: paraurti in tinta con la fascia bassa nera e la piastra argento, archi squadrati e sottoporta di plastica, inserto sulle porte, barre dritte, cinque razze larghe
TRATTI['ciabatta_r'] = variante(TRATTI['economica'], muso_fuga=(.012, 0, .024, 1),
    muso=[(.13, .10), (.165, .03), (.195, -.010), (.235, -.016), (.268, -.006), (.29, .001), (.32, .004), (.37, .001), (.42, -.004), (.455, -.007), (.495, -.008), (.535, -.007), (.565, -.003), (.585, .005), (.605, .022), (.64, .040), (.68, .050), (.75, .060), (.8, .078), (.85, .124), (.9, .2), (.96, .32)],
    muso_angolo=[(.2, .12), (.5, .13), (.8, .16)],
    muso_pianta=dict(curva=.022, sezioni=[   # il guscio in tinta sta in piedi fin sotto i fari anche agli angoli, poi rientra di sei centimetri nella fascia, che è quella della sorella
        (.25, [(0, 0, .2), (.5, .018, .05), (.72, .08, .05), (.88, .23)]),
        (.44, [(0, 0, .2), (.5, .014, .05), (.735, .070, .05), (.88, .205)]),
        (.58, [(0, 0, .2), (.495, .008, .05), (.735, .057, .05), (.88, .180)]),
        (.60, [(0, 0, .2), (.492, 0, .05), (.732, .050, .05), (.88, .172)]),
        (.65, [(0, 0, .2), (.482, .0215, .05), (.72, .036, .05), (.875, .158)]),
        (.70, [(0, 0, .18), (.475, .023, .05), (.71, .086, .05), (.87, .225)]), FASCIA[1]]),
    muso_spigoli=[ORLO,   # tre piani a scala: la fascia, il guscio in tinta e la plastica nera, che sta dentro di quasi due centimetri: lo scalino lo fa `giu` in muso_ap, proprio sul cambio di colore (con uno spigolo accanto al contorno il bordo veniva coi denti)
        dict(p=[(0, .586), (.38, .5925), (.418, .5935), (.422, .5943), (.46, .603), (.88, .700)], forte=.0119, su=.012, giu=.09, curva=.004)],   # il filo sotto i fari: dritto fra un gomito e l'altro, se no fra due punti la luce fa le macchie
    clad=dict(largo=.060, sporge=.014, quadro=3.2, col=GREZZO), barre=dict(col=(176, 178, 182), alte=.076, larghe=.032), sottoporta=(.335, .335),
    fianco_ap=[dict(q=[('f', -1.10, .28, .01), ('f', .80, .28, .01), ('f', .80, .395, .02), ('f', -.10, .470, .10), ('f', -.90, .520, .03), ('f', -.99, .50, .03)], col=GREZZO, giu=-.007, vicina=1)],
    muso_ap=[
        dict(q=[('d', 0, .562), ('d', .300, .560, .03), ('d', .440, .420, .04), ('d', .72, .473, .05), ('f', 1.40, .500), ('f', 1.40, .10), ('d', 0, .14)], col=GREZZO, giu=.018, rampa=('y', .24, .34), lontana=1),   # la plastica nera: dentro di due centimetri sotto il guscio, in basso torna a filo; in mezzo sale a trapezio attorno alla targa
        dict(q=[('d', 0, .780), ('d', .384, .783, .01), ('d', .418, .640, .02), ('d', .355, .608, .03), ('d', 0, .602)], col=NERO, giu=.024, ombra=.7, lontana=1, stecche=[(.660, .020), (.722, .020)], scol=PIASTRA),   # la mascherina: scura, larga da faro a faro, con due barre chiare
        dict(q=[('d', 0, .418), ('d', .375, .416, .03), ('d', .448, .312, .03), ('d', 0, .306)], col=NERO, giu=.040, sgiu=.55, ombra=.8, stecche=[(.343, .012), (.380, .012)], scol=(60, 62, 66)),
        dict(q=[('d', 0, .284), ('d', .45, .286, .02), ('d', .56, .288, .02), ('d', .43, .200, .03), ('d', 0, .196)], col=PIASTRA, giu=-.004, lontana=1),
        dict(q=[('d', .545, .426, .02), ('d', .775, .458, .02), ('d', .765, .352, .03), ('d', .655, .332, .03)], col=PIASTRA, giu=.0155, rampa=('y', .24, .34), solo='fuga'), dict(ovale=(.690, .392, .050, .046), col=NERO, giu=.022, ombra=.5, fendi=(.690, .392, .040)),   # il fendinebbia in una placca chiara a punta, a filo della plastica (più fondo il catino bucherebbe il fondo verso l'angolo)
    ], targa_ant=(.496, .053), maniglia_col=None,
    fari=[dict(q=CUNEO, fondo='cromo', giu=.038, cornice=dict(larga=.015, sporge=0, col=CORNICE), bordo=False, filo=None, pezzi=[   # cromo dentro una cornice nera: due moduli quadri verso il centro, le due barrette fuori, su una piastra scura che gira sul parafango, e la freccia lunga sotto
        *[dict(t='lente', p=p, rx=.050, ry=.040, quadro=5, ghiera=(66, 68, 73), lati=10) for p in ((.512, .732), (.642, .758))],
        dict(t='zona', q=[('d', .712, .820), ('f', 1.668, .834), ('f', 1.690, .782), ('d', .712, .738)], fondo='nero', giu=.014),
        *[dict(t='guida', linea=[('d', .722, a), ('f', 1.690, b)], largo=.013) for a, b in ((.803, .818), (.759, .790))],
        dict(t='zona', linea=[('d', .40, .648), ('d', .70, .724, .05), ('f', 1.60, .80)], lato='giu', fondo='ambra', giu=.008)])],
    coda_ap=[
        dict(q=[('r', 0, .430), ('r', .50, .430, .05), ('r', .60, .490, .05), ('f', -1.70, .505), ('f', -1.50, .505), ('f', -1.50, .10), ('r', 0, .14)], col=GREZZO, lontana=1),
        dict(q=[('r', 0, .325), ('r', .42, .325, .02), ('r', .50, .300, .02), ('r', .40, .205, .03), ('r', 0, .200)], col=PIASTRA, giu=-.008, vicina=1),
        dict(q=[('r', .56, .425, .01), ('r', .70, .431, .01), ('r', .70, .393, .01), ('r', .57, .389, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        dict(q=[('r', 0, 1.438), ('r', .14, 1.436, .005), ('r', .14, 1.420, .005), ('r', 0, 1.422)], pm=3, col=(150, 12, 18), solo='fuga'),
    ], ruota='razze5', larga_ruota=.205, ruota_dentro=.100, guidata=dict(tol=.0042, muso=(.265, .34, .39, .46, .53, .69, .78)), vicina=dict(muso=(.46, .54, .61, .66)), lontana=dict(tol=.040, piatta=True))

# Sagra a tre porte: una porta lunga, dietro un vetro solo che scende a punta seguendo il tetto; paracolpi nero e copricerchio
TRATTI['maretta_3'] = variante(U['TRATTI']['utilitaria'], vicina=None,
    tetto=[(.80, .842), (1.0, .978), (1.2, 1.116), (1.45, 1.272), (1.63, 1.363), (1.78, 1.412), (2.0, 1.446), (2.3, 1.464), (2.6, 1.462), (2.9, 1.446), (3.2, 1.417), (3.45, 1.384), (3.7, 1.342), (4.1, 1.26)],
    vetri=dict(sopra=[(-1.70, .37), (-1.55, .265), (-1.45, .204), (-1.30, .134), (-1.10, .078), (-.90, .058), (-.3, .050), (.2, .048), (.6, .050), (1.0, .050)], coda=[(-1.75, -.235), (-1.25, 0)]),
    portellone=[('r', .580, 1.316), ('r', .614, 1.215, .1), ('r', .655, 1.105)], ala=dict(x=.555, davanti=.10, lungo=.16, scende=.020, h=.026, sotto=1.320, stop=.15),   # il tetto piu' basso porta giu' anche filo del portellone, lunotto e alettone
    lunotto=[('r', 0, 1.310), ('r', .45, 1.305, .1), ('r', .522, 1.288, .03), ('r', .598, 1.108, .06), ('r', .45, 1.080, .2), ('r', 0, 1.072)],
    # la foglia della Sagra col fondo grigio fumo: una lente sola e una virgola di luce, grossa verso il mezzo e sottile fino in punta (dentro c'è anche la freccia)
    fari=[dict(q=U['VELA'], giu=.040, fondo='fumo', pezzi=[
        dict(t='lente', p=(.648, .728), r=.046), dict(t='guida', lontana=1, linea=[('d', .455, .655), ('d', .54, .648, .06), ('d', .70, .682, .08), ('f', 1.60, .752, .08), ('f', 1.50, .80)], largo=(.024, .020, .013, .008, .004), giu=.008)])],
    # allestimento sportivo: il labbro in tinta sporge due centimetri sotto la bocca e davanti alla ruota sale con un gradino; i fendinebbia stanno in tasche ovali
    muso=[(.1, .07), (.14, .014), (.175, -.02), (.21, -.024), (.24, -.006), (.27, .016), (.31, .024), (.4, .026), (.5, .016), (.57, .005), (.615, 0), (.645, .008), (.67, .026), (.7, .062), (.75, .15), (.85, .38), (1.4, 1.05)],
    muso_spigoli=strette(U['TRATTI']['utilitaria']['muso_spigoli'][0],
        dict(p=[(.36, .268), (.50, .285), (.62, .325), (.74, .385), (.87, .455)], forte=.022, su=.10, giu=.022, sfuma=(.2, .1))), nervatura=dict(alta=.020),
    muso_ap=[*U['TRATTI']['utilitaria']['muso_ap'][:2],
        dict(q=[('d', 0, .532), ('d', .296, .528, .02), ('d', .366, .432, .05), ('d', .486, .352, .04), ('d', .474, .308, .03), ('d', .38, .288, .05), ('d', 0, .284)], col=(92, 95, 100), giu=.004),   # la cornice di plastica grigia
        dict(q=[('d', 0, .518), ('d', .288, .514, .02), ('d', .353, .420, .05), ('d', .468, .346, .03), ('d', .462, .318, .02), ('d', .38, .301, .05), ('d', 0, .297)], col=BOCCA, giu=.032, ombra=.85, lontana=1, stecche=[(.328, .012), (.358, .012)], scol=GRIGLIA),
        dict(ovale=(.684, .430, .062, .046), col=BOCCA, giu=.022, ombra=.7, lontana=1, fendi=(.684, .430, .036))],
    fianco_ap=[dict(q=[('f', -.93, .492, .010), ('f', .745, .478, .010), ('f', .745, .520, .010), ('f', -.95, .534, .010)], col=PLAST, giu=-.009)],
    maniglie=[(.165, .872)], ruota='coppa_sette')

# Passeggiata: la stessa scocca coi fianchi lisci e tondi, il tetto ad arco e una faccia sua: bocca ovale schiacciata con due righe di puntini, una perla di luce nei fari a goccia, fanali ad arco con la perla dentro
TRATTI['passeggiata'] = variante(U['TRATTI']['utilitaria'], vicina=None, guidata=None, base=dict(y0=.17, hr=1.485),
    cintura=[(-1.95, 1.070), (-1.3, 1.050), (-.32, .998), (.5, .952), (1.0, .925), (2.0, .85)],
    fianco=[(.13, .87), (.17, .915), (.215, .948), (.26, .966), (.31, .973), (.37, .978), (.46, .987), (.58, .997), (.66, 1.0), (.76, .996), (.86, .980), (.94, .953), (1.0, .924), (1.06, .890), (1.2, .826), (1.35, .762), (1.47, .705), (1.65, .60)],
    pianta=[(-2.01, .93), (-1.6, .975), (-1.2, .998), (-.3, 1.0), (.6, .994), (1.2, .982), (1.6, .955), (2.01, .885)],
    muso=[(.11, .08), (.15, .024), (.19, .001), (.25, 0), (.32, .008), (.42, .022), (.52, .038), (.6, .053), (.67, .07), (.72, .09), (.76, .118), (.81, .18), (.88, .32), (1.4, 1.05)],   # uno scivolo: la punta è il mento, e da lì la faccia pende sempre indietro
    muso_pianta=[
        (.2, [(0, 0, .2), (.54, .056, .1), (.86, .215)]),
        (.45, [(0, 0, .2), (.50, .060, .1), (.86, .245)]),
        (.72, [(0, 0, .2), (.4, .05, .08), (.86, .33)])],
    muso_spigoli=[dict(p=[(.38, .405), (.6, .44), (.85, .54)], forte=.022, su=.12, giu=.024, sfuma=(.14, .1))],
    muso_curva=(.03, 2), muso_angolo=[(.2, .17), (.5, .20), (.8, .28)],
    cofano=[(0, .56), (.05, .665), (.09, .73), (.15, .786), (.26, .838), (.42, .888), (.62, .936), (.76, .966), (.92, .976), (1.3, .99)], cofano_bombe=.105, nervatura=dict(davanti=.3, dietro=.56, alta=.010, alta_vetro=.016),
    tetto=[(.72, .855), (.92, .985), (1.14, 1.128), (1.4, 1.284), (1.60, 1.380), (1.77, 1.434), (1.98, 1.470), (2.2, 1.485), (2.45, 1.482), (2.75, 1.466), (3.05, 1.440), (3.35, 1.404), (3.65, 1.354), (4.05, 1.264)], tetto_bombe=.065,
    coda=[(.12, .19), (.17, .11), (.22, .06), (.30, .022), (.42, .002), (.50, 0), (.58, .006), (.66, .020), (.75, .040), (.88, .070), (1.0, .112), (1.06, .145), (1.2, .250), (1.36, .395), (1.5, .55)],
    coda_piega=None, coda_curva=.17, coda_angolo=[(.2, .26), (.6, .28), (.95, .26), (1.1, .20), (1.4, .14)], piega=dict(forte=0),
    cofano_filo=dict(d=[(.86, .075), (1.1, .085), (1.16, .088), (1.34, .125)], punti=[('t', .648, 1.48, .1), ('t', .595, 1.61, .1), ('t', .515, 1.715, .1), ('t', .43, 1.808, .1), ('t', .33, 1.862, .08), ('t', .18, 1.876, .2), ('t', 0, 1.880)], punta=1.34, angolo=('t', .33, 1.862)),
    # una mandorla inclinata che sale sul parafango, staccata dal cofano e bordata di metallo come la bocca: una lente, una parabola e la perla verso il mezzo; sotto, la freccia arancio
    muso_giunto=50, fari=[dict(q=[('d', .436, .694, .03), ('t', .542, 1.757, .1), ('t', .622, 1.640, .1), ('t', .706, 1.425, .03), ('f', 1.44, .792, .04), ('d', .772, .706, .10), ('d', .66, .640, .08), ('d', .478, .628, .035)],
        fondo='cromo', giu=.034, cornice=dict(larga=.011, sporge=.006), bombato=.010, pezzi=[
        dict(t='zona', linea=[('d', .60, .60), ('d', .66, .668, .06), ('d', .735, .735, .05), ('f', 1.45, .83)], lato='fuori', fondo='ambra', giu=.010),
        dict(t='lente', p=(.652, .742), r=.046), dict(t='parabola', p=(.560, .700), r=.038), dict(t='perla', p=(.490, .664), r=.016)])],
    fanale=[('r', .53, 1.020, .10), ('r', .472, .90, .08), ('r', .472, .800, .03), ('r', .62, .785, .05), ('f', -1.80, .785, .04), ('f', -1.66, .80, .04), ('f', -1.63, .92, .08), ('f', -1.70, 1.03, .08)], fanale_giunto=4,
    portellone=[('r', .558, 1.30), ('r', .598, 1.18, .1), ('r', .620, 1.045)], portellone_giu=[('r', .62, .94, .1), ('r', .612, .80, .05), ('r', .575, .665, .07), ('r', .38, .632, .1), ('r', 0, .626)],
    fanale_dentro=dict(anelli=[(.590, .880, .052)], strisce=[dict(lungo=(('r', .610, 1.044), ('r', .478, .85)), da=.010, a=.046, col=(214, 26, 32)), dict(lungo=(('f', -1.66, .81), ('f', -1.70, 1.03)), da=.010, a=.046, col=(214, 26, 32))]),
    portellone_fuga=1, lunotto=[('r', 0, 1.300), ('r', .40, 1.292, .1), ('r', .485, 1.272, .05), ('r', .575, 1.115, .07), ('r', .43, 1.060, .2), ('r', 0, 1.035)], tetto_fine=-1.555,
    vetri=dict(sopra=[(-1.70, .50), (-1.52, .290), (-1.42, .195), (-1.32, .120), (-1.18, .068), (-.9, .055), (-.3, .050), (.45, .050), (.80, .080), (1.0, .11)], coda=[(-1.75, -.352), (-1.22, 0)]),
    muso_ap=[
        dict(q=[('d', 0, .222), ('d', .5, .222), ('f', 1.50, .232), ('f', 1.50, .165), ('d', 0, .165)], col=PLAST),
        dict(ovale=(0, .608, .402, .088), col=METALLO, lontana=1),
        dict(ovale=(0, .608, .389, .076), col=BOCCA, giu=.024, ombra=.5, lontana=1),
        dict(ovale=(0, .608, .0150, .0150), copie=[(k * .066, dy) for k in range(5) for dy in (.025, -.025)], col=METALLO, giu=.010, muro=NERO),
        dict(q=[('d', 0, .355), ('d', .46, .350, .03), ('d', .53, .300, .03), ('d', .44, .262, .03), ('d', 0, .256)], col=BOCCA, giu=.028, ombra=.85, lontana=1, stecche=[(.290, .012), (.320, .012)], scol=GRIGLIA),
        dict(q=[('d', .548, .398, .015), ('d', .70, .443, .05), ('d', .80, .482, .012), ('d', .760, .388, .05), ('d', .69, .326, .05), ('d', .556, .322, .03)], col=BOCCA, giu=.024, ombra=.6, lontana=1, stecche=[(.352, .010), (.384, .010)], scol=GRIGLIA, fino=.63, fendi=(.692, .386, .036)),
    ], targa_ant=(.438, .055),
    coda_ap=[dict(q=[('r', 0, .340), ('r', .46, .336, .08), ('r', .60, .300, .06), ('r', .70, .230, .03), ('r', .72, .165), ('r', 0, .165)], col=PLAST, giu=.010, lontana=1),
        dict(ovale=(0, .700, .082, .020, 3), col=NERO, giu=.014)],
    targa_post=dict(pezzo=7, y=.480, tasca=[('r', 0, .575), ('r', .285, .572, .02), ('r', .30, .408, .02), ('r', 0, .405)], listello=None),
    maniglie=[(.165, .850), (.165, .880)], sportellino=(-1.46, .90, .064), tergilunotto=dict(y=1.070, su=.03, l=.34), antenna=-1.36, ala=None, ruota='coppa_fiore')
CERCHI = {
    # ferro grigio a vista: disco pieno, corona di fori vicino al bordo, coprimozzo
    'ferro_grigio': dict(n=10, mozzo=.64, dentro=.27, fuori=.37, tappo=.30, col=FERRO, lato=(70, 71, 73), bordo=(166, 168, 170), piatta=True, lati=16, misure=dict(r=.308, larg=.19, quota=.66)),
    'razze5': dict(n=5, mozzo=.30, dentro=.30, fuori=.42, col=(186, 189, 193), lato=(84, 86, 90), bordo=(188, 191, 195), lati=16, misure=dict(r=.32, larg=.205, quota=.70)),
    'coppa_sette': dict(n=7, mozzo=.44, dentro=.30, fuori=.62, tappo=.20, col=(172, 175, 179), lato=(108, 110, 114), bordo=(168, 171, 175), piatta=True, lati=16, misure=dict(quota=.68)),
    'coppa_fiore': dict(n=9, mozzo=.42, dentro=.20, fuori=.50, tappo=.22, col=(178, 181, 184), lato=(112, 114, 118), bordo=(174, 177, 180), piatta=True, lati=16, misure=dict(quota=.68)),
}
