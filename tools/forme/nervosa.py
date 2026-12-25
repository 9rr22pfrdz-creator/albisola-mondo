# Scocca `nervosa`: due volumi basso e gonfio, cinque porte che ne finge tre, parafanghi dietro larghi, lunotto piccolo sotto l'aletta. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
SHAPES = {
    'nervosa': dict(L=4.33, W=.895, hh=.86, hb=1, hr=1.465, dA=1.14, dB=2.08, eC=.64, eD=.15, yD=1.05, fa=.9, ra=.8, wr=.32, y0=.15, tw=.68, nose=.2, tail=.16, bz=-.135, zf=.87),
}
# disegni di ruota: dodici razze a ventaglio, girate; la Tragica ha dieci razze sottili scure su cerchio grande
CERCHI = {
    'girandola12': dict(lati=16, n=12, mozzo=.30, dentro=.110, fuori=.175, gira=.26, cava=.012, col=(190, 193, 197), lato=(74, 76, 80), bordo=(196, 199, 203), misure=dict(r=.32, larg=.205, quota=.72)),
}
TRATTI = {
    'nervosa': dict(
        base=dict(y0=.15, hr=1.465), vetro_lontano=0,
        guidata=dict(torce=6.2, file=(.26, .36, .47, .58, .68, .78, .87, .95), muso=(.275, .33, .39, .45, .52, .60, .68, .76, .84)),
        cintura=[(-2.1, 1.170), (-1.5, 1.118), (-1.1, 1.062), (-.6, 1.004), (-.04, .974), (.5, .952), (1.03, .930), (2.17, .84)],
        fianco=[(.13, .845), (.17, .900), (.215, .940), (.26, .960), (.31, .966), (.37, .966), (.46, .976), (.58, .994), (.68, 1.0), (.77, .997), (.85, .982), (.92, .954), (1.0, .908), (1.06, .868), (1.2, .782), (1.35, .688), (1.47, .608), (1.65, .49)],
        pianta=[(-2.165, .90), (-1.8, .970), (-1.4, 1.0), (-.8, .980), (0, .966), (.6, .972), (1.2, .990), (1.55, .970), (1.85, .915), (2.165, .83)],
        pianta_alta=[(-2.165, .73), (-1.7, .84), (-1.2, .920), (-.6, .976), (0, 1.0), (.5, .985), (1.0, .945), (1.5, .89), (2.1, .82)],
        # il davanti: il mento basso è la punta, poi la faccia si corica sempre di più. In mezzo una lama piatta che si stringe verso il basso, ai suoi lati due conche che scappano verso i fari
        muso=[(.12, .14), (.16, .075), (.20, .030), (.25, .004), (.30, 0), (.38, .004), (.48, .010), (.56, .020), (.62, .034), (.68, .058), (.73, .095), (.78, .150), (.84, .240), (.94, .42)],
        muso_curva=(.04, 2.2), muso_angolo=[(.2, .20), (.5, .26), (.8, .30)],
        muso_pianta=dict(curva=.05, sezioni=[
            (.262, [(0, 0, .14), (.050, .003, .014), (.105, .037, .035), (.6015, .111, .16), (.90, .284)]),
            (.38, [(0, -.008, .14), (.135, -.002, .014), (.190, .034, .035), (.6015, .126, .16), (.90, .320)]),
            (.54, [(0, -.024, .16), (.275, -.012, .014), (.330, .024, .035), (.6015, .144, .14), (.90, .375)]),
            (.66, [(0, -.028, .16), (.325, -.012, .014), (.380, .024, .035), (.6015, .160, .14), (.90, .420)]),
            (.80, [(0, -.026, .16), (.360, .002, .014), (.420, .036, .035), (.64, .200, .14), (.90, .480)])]),
        muso_spigoli=strette(
            dict(p=[(0, .224), (.50, .230), (.80, .264), (.92, .296)], forte=.024, su=.030, giu=.02, sfuma=.36),   # il labbro a prua, che agli angoli sale e si spegne
            dict(p=[(.27, .5588), (.42, .5868), (.56, .6088), (.72, .6368), (.90, .6708)], forte=.036, su=.026, giu=.13, sfuma=(.10, .24))),   # la spalla: parte dal bordo della lama, passa sopra le ali e sotto il faro, e muore sul parafango. Incrocia il vertice a x .60 della pianta proprio su un suo punto: due centimetri più in là il riflesso fa una tacca
        muso_fuga=(.012, 0, .024),
        cofano=[(0, .610), (.05, .682), (.11, .741), (.20, .797), (.36, .854), (.60, .906), (.85, .940), (1.14, .969), (1.4, .993)],
        cofano_bombe=.095, nervatura=dict(davanti=.34, dietro=.572, alta=.045, alta_vetro=.026), gobbe=[dict(x=.66, largo=.22, alta=[(1.0, 0), (1.35, .024), (1.75, .024), (2.05, 0)])],   # i parafanghi stanno più alti del cofano: due creste che si vedono anche da dietro il volante
        tetto=[(.90, .838), (1.14, .964), (1.38, 1.095), (1.62, 1.223), (1.86, 1.338), (2.08, 1.417), (2.3, 1.459), (2.52, 1.471), (2.75, 1.468), (3.0, 1.452), (3.25, 1.427), (3.5, 1.392), (3.7, 1.356), (4.33, 1.215)],
        tetto_bombe=.056, vetro_curva=.18,
        coda=[(.12, .24), (.17, .155), (.22, .09), (.30, .036), (.40, .007), (.50, 0), (.58, .003), (.66, .015), (.74, .032), (.84, .056), (.92, .082), (.98, .110), (1.04, .152), (1.10, .215), (1.2, .340), (1.32, .495), (1.44, .650), (1.55, .79)],
        coda_piega=dict(y=.560, alto=.022, fondo=.010), coda_curva=.20, coda_angolo=[(.2, .24), (.6, .30), (.95, .22), (1.1, .14), (1.4, .10)],
        smusso=[(-2, .07), (-1.2, .08), (0, .075), (.3, .060), (.8, .057), (1.0, .095), (1.4, .15), (2, .16)],
        archi=(.012, .038, .056), labbro=(.016, .007),
        piega=dict(z=[(-1.0, .500), (0, .470), (.8, .450)], forte=0, da=-1.35, a=1.10),
        # niente spigoli: un muscolo che nasce dal faro e muore sulla porta davanti, uno più largo che cresce fino al fanale, e in basso la lamiera scavata
        solchi=[dict(z=[(2.0, .800), (1.3, .850), (.4, .872)], forte=.020, alto=.095, da=-.2, a=2.3, sfuma=.9), dict(z=[(-2.1, .935), (-1.5, .945), (-.9, .915), (0, .85)], forte=.042, alto=.125, da=-2.6, a=.10, sfuma=1.2), dict(z=[(-1.0, .500), (.9, .450)], forte=-.018, alto=.125, da=-1.15, a=1.05, sfuma=.7)],
        fondo=.172,
        cofano_filo=dict(d=[(.86, .072), (1.05, .078), (1.28, .098)], punti=[('t', .705, 1.42, .14), ('t', .655, 1.58, .14), ('t', .56, 1.765, .14), ('t', .40, 1.900, .16), ('t', .20, 1.955, .20), ('t', 0, 1.970)], punta=1.28, angolo=('t', .40, 1.900)),
        montante=[(-2, .078), (0, .076), (.25, .054), (.9, .054)],
        faro_giunto=1, muso_giunto=50,
        # goccia coricata: due lenti affiancate e, verso il parafango, due tacche di luce di sbieco che fanno anche da freccia
        fari=[dict(curva=[('d', .505, .648), ('d', .600, .644), ('f', 1.745, .690), ('f', 1.62, .768), ('f', 1.545, .848), ('d', .655, .824), ('d', .550, .762), ('d', .480, .700)], giu=.040, fondo='fumo', pezzi=[
            dict(t='lente', p=(.540, .701), r=.042, lati=12, lontana=1), dict(t='lente', p=(.632, .737), r=.042, lati=12),
            dict(t='guida', linea=[('d', .688, .706), ('d', .688, .796)], largo=.015), dict(t='guida', linea=[('d', .718, .728), ('d', .710, .806)], largo=.014)])],
        fanale=[('r', .600, .790, .02), ('r', .690, .772, .06), ('f', -1.94, .790, .06), ('f', -1.70, .895, .03), ('f', -1.85, .978, .10)],
        portellone=[('r', .545, 1.300), ('r', .625, 1.16, .1), ('r', .650, 1.08, .06), ('r', .640, .950)], portellone_giu=[('r', .610, .760, .08), ('r', .560, .640, .08), ('r', .38, .612, .1), ('r', 0, .606)],
        fanale_giunto=2, coda_giunto=124,
        lunotto=[('r', 0, 1.300), ('r', .42, 1.294, .1), ('r', .505, 1.272, .04), ('r', .580, 1.140, .06), ('r', .43, 1.090, .2), ('r', 0, 1.078)],
        tetto_fine=-1.55,
        vetri=dict(sopra=[(-1.6, .058), (-.3, .050), (.2, .048), (.6, .050), (1.0, .050)], coda=[(-1.52, .055), (-1.02, 0)], cornice=(.013, .017), montante=.042, telaio=.013, specchio=.72, inclina=.13, barra=.040, divisori=[(-1.25, .110)]),
        porta=dict(y=.275, raggio=.05, arco=.05, stacco=38), maniglie=[(.160, .860), dict(q=[('f', -1.225, 1.180, .012), ('f', -1.236, 1.285, .015), ('f', -1.288, 1.280, .015), ('f', -1.272, 1.195, .015)], col=NERO, giu=.014, ombra=.6, solo='minuti')],
        sottoporta=(.225, .215),
        specchio=dict(p=(.955, 1.000, .74), l=(.205, .145, .165)),
        muso_ap=[
            dict(q=[('d', 0, .203), ('d', .5, .208), ('d', .80, .222), ('f', 1.61, .232), ('f', 1.56, .150), ('d', 0, .150)], col=PLAST, tutto=1),
            # la bocca a farfalla: due ali, una per lato della lama, che da sotto la targa salgono verso fuori. La lama è lamiera: arriva fino al labbro e le divide
            # un filo satinato solo sul bordo di sopra delle ali
            dict(q=[('d', .285, .491, .003), ('d', .40, .520, .20), ('d', .560, .582, .003), ('d', .542, .562, .003), ('d', .40, .505, .20), ('d', .275, .475, .003)], col=METALLO, giu=-.003, solo='fuga'),
            dict(q=[('d', .276, .478, .012), ('d', .40, .508, .20), ('d', .540, .564, .010), ('d', .508, .420, .10), ('d', .430, .312, .05), ('d', .30, .297, .10), ('d', .162, .296, .015)], col=BOCCA, giu=.036, ombra=.8, lontana=1, stecche=[(.345, .012), (.402, .012), (.459, .012)], scol=GRIGLIA),
            dict(q=[('d', .605, .400, .03), ('d', .655, .455, .05), ('d', .775, .478, .02), ('d', .790, .400, .05), ('d', .705, .335, .05)], col=BOCCA, giu=.026, ombra=.8, lontana=1, fendi=(.702, .402, .034)),
        ], targa_ant=(.605, .055),
        
        coda_ap=[
            dict(q=[('r', 0, .899), ('r', .360, .899, .004), ('r', .360, .869, .004), ('r', 0, .869)], col=LUCIDO, giu=.004, solo='fuga'),
            dict(q=[('r', 0, .893), ('r', .355, .893, .003), ('r', .355, .875, .003), ('r', 0, .875)], pm=3, col=(226, 28, 34), giu=.003, lontana=1),
            dict(q=[('r', .52, .372, .01), ('r', .70, .392, .01), ('r', .715, .362, .01), ('r', .54, .340, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
            dict(q=[('r', 0, .395), ('r', .40, .390, .10), ('r', .62, .330, .06), ('r', .74, .230, .03), ('r', .74, .150), ('r', 0, .150)], col=PLAST, giu=.012, lontana=1),
        ], targa_post=dict(y=.480, tasca=[('r', 0, .555), ('r', .29, .553, .02), ('r', .30, .410, .02), ('r', 0, .408)], pm=1, col=BIANCO),
        # il filo rosso: una riga sola da un capo all'altro, che passa dentro i fanali
        fanale_dentro=dict(col=(140, 10, 16), strisce=[
            dict(q=[('r', .612, .879, .004), ('r', .70, .884, .10), ('f', -1.76, .902, .004), ('f', -1.76, .888, .004), ('r', .70, .866, .10), ('r', .612, .861, .004)], col=(230, 30, 36)),
            dict(lungo=(('r', .62, .780), ('f', -1.86, .820)), da=.012, a=.032, col=(204, 88, 18), pm=20)]),
        fanali=[dict(q=[('r', .632, .945), ('r', .50, .922, .08), ('r', .34, .884, .015), ('r', .48, .828, .08), ('r', .596, .796)], sporge=.010, col=(140, 10, 16), strisce=[
            dict(q=[('r', .610, .879, .004), ('r', .50, .884, .05), ('r', .372, .890, .004), ('r', .372, .876, .004), ('r', .50, .866, .05), ('r', .610, .861, .004)], col=(230, 30, 36)),
            dict(q=[('r', .585, .838, .006), ('r', .585, .815, .006), ('r', .505, .832, .006), ('r', .478, .848, .006)], col=(224, 220, 216), pm=0)])],
        tergilunotto=dict(y=1.095, su=.02, l=.32), antenna=-1.39, scarico=[dict(x=.44, y=.235, z=.070, r=.034, giu=.25)], sportellino=(-1.55, .930, .062),
        ruota='girandola12', larga_ruota=.205, ruota_dentro=(.108, .080), luce=.045,
        ala=dict(x=.525, davanti=.10, lungo=.215, scende=.045, h=.026, sotto=1.300, stop=.15)),
}
# la Tragica: più bassa e più larga, un'altra faccia. Ali della bocca che scendono fino al labbro nero, branchie in piedi agli angoli, tetto nero lucido, minigonne, due scarichi ai lati di un estrattore scuro, specchi satinati, cerchi grandi scuri
SHAPES['capuleta_s'] = {**SHAPES['nervosa'], 'y0': .135, 'wr': .323}
CERCHI['raggiera15'] = dict(lati=16, n=15, mozzo=.26, dentro=.070, fuori=.120, cava=.016, tappo=.15, col=(58, 60, 64), lato=(24, 25, 27), bordo=(150, 153, 158), misure=dict(r=.323, larg=.225, quota=.77, pinza=ROSSO))
TRATTI['capuleta_s'] = variante(TRATTI['nervosa'],
    # stessa goccia, ma nera, coi cubetti in fila; le due tacche stanno coricate lungo il bordo di sotto
    fari=[{**TRATTI['nervosa']['fari'][0], 'fondo': 'nero', 'pezzi': [
        dict(t='cubi', lontana=1, linea=[('d', .522, .704), ('d', .615, .750), ('d', .694, .812)], n=6, lato=(.026, .030), inclina=14),
        dict(t='guida', linea=[('d', .522, .664), ('d', .612, .661)], largo=.012), dict(t='guida', linea=[('d', .632, .668), ('d', .706, .706)], largo=.012)]}],
    porta=dict(y=.300), guidata=dict(torce=4.5, muso=(.215, .31, .38, .46, .54, .60, .68, .74, .79, .84)),
    luce=.042, archi=(.016, .052, .072), gonna=dict(y=.262, fuori=.040), sottoporta=(.262, .262),
    # sopra, la faccia della sorella; sotto le guance si scavano in una valle chiusa fuori da una lama in piedi, e il mento è un vassoio più avanti e più basso
    muso=[(.12, .06), (.16, .018), (.20, -.016), (.232, -.024), (.26, -.004), (.30, .006), (.38, .006), (.48, .010), (.56, .020), (.62, .034), (.68, .058), (.73, .095), (.78, .150), (.84, .240), (.94, .42)],
    muso_angolo=[(.2, .08), (.5, .16), (.8, .30)],
    muso_pianta=dict(curva=.05, sezioni=[
        (.25, [(0, 0, .14), (.050, .003, .014), (.105, .037, .035), (.580, .088, .05), (.80, .118, .03), (.92, .240)]),
        (.40, [(0, -.008, .14), (.145, -.002, .014), (.200, .034, .035), (.580, .146, .05), (.80, .152, .03), (.92, .285)]),
        (.54, [(0, -.024, .16), (.275, -.012, .014), (.330, .024, .035), (.600, .152, .05), (.80, .240, .03), (.92, .380)]),
        (.66, [(0, -.028, .16), (.325, -.012, .014), (.380, .024, .035), (.620, .172, .05), (.80, .324, .03), (.92, .440)]),
        (.80, [(0, -.026, .16), (.360, .002, .014), (.420, .036, .035), (.640, .200, .05), (.80, .366, .03), (.92, .510)])]),
    muso_spigoli=[dict(p=[(0, .214), (.55, .218), (.80, .240), (.93, .262)], forte=.026, su=.03, giu=.025, sfuma=.20, pieno=1)],
    muso_fuga=(.012, 0, .024, 1), nervatura=dict(davanti=.34, dietro=.572, alta=.034, alta_vetro=.022),
    muso_ap=[
        dict(q=[('d', 0, .246), ('d', .55, .249), ('d', .80, .272), ('f', 1.75, .290), ('f', 1.61, .290), ('f', 1.56, .150), ('d', 0, .150)], col=LUCIDO, tutto=1),   # il vassoio, nero fino al piede del suo scalino
        # le ali scendono fino al vassoio; la lama in tinta le divide. Il fondo sta a due centimetri: più in dentro, dopo un colpo, ci passava davanti la traversa dietro il paraurti
        dict(q=[('d', .280, .474, .012), ('d', .40, .510, .30), ('d', .582, .592, .008), ('d', .512, .268, .02), ('d', .150, .264, .012)], col=BOCCA, giu=.022, ombra=.9, lontana=1, stecche=[(.302, .012), (.348, .012), (.394, .012), (.440, .012), (.486, .012)], scol=NERO),
        # le branchie: in piedi nella valle, contro la lama d'angolo
        dict(q=[('d', .628, .512, .015), ('d', .776, .536, .02), ('d', .782, .306, .04), ('d', .600, .280, .03)], col=BOCCA, giu=.034, ombra=.85, lontana=1),
        dict(q=[('d', .616, .408, .006), ('d', .780, .432, .006), ('d', .780, .406, .006), ('d', .614, .382, .006)], pm=1, mpm=1, col=BIANCO, giu=.002, solo='fuga'),
    ],
    cofano_ap=[dict(q=[('t', .275, 1.575, .02), ('t', .375, 1.485, .02), ('t', .400, 1.360, .02), ('t', .300, 1.450, .02)], col=NERO, giu=.012, solo='fuga')],
    tetto_ap=[dict(q=[('t', 0, .10), ('t', .40, .05, .04), ('t', .53, -.05, .05), ('t', .50, -1.45, .05), ('t', 0, -1.50)], col=LUCIDO, giu=.0, lontana=1)],
    coda_ap=[*TRATTI['nervosa']['coda_ap'][:2],
        dict(q=[('r', 0, .400), ('r', .50, .392, .08), ('r', .76, .290, .04), ('r', .76, .150), ('r', 0, .150)], col=FILO, giu=.014, lontana=1, pali=[(.10, .012), (.22, .012), (.34, .012)], scol=PLAST),
        dict(q=[('r', .60, .430, .01), ('r', .74, .455, .01), ('r', .75, .425, .01), ('r', .62, .400, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1)],
    scarico=[dict(x=.50, y=.245, z=.060, r=.042, giu=.25, doppio=1, vicina=1)],
    fanale_dentro=dict(col=(72, 6, 10)), fanali=[{**TRATTI['nervosa']['fanali'][0], 'col': (72, 6, 10)}],
    specchio=dict(col=(176, 179, 184)),
    ruota='raggiera15', larga_ruota=.225, ruota_dentro=(.108, .080),
    ala=dict(x=.545, lungo=.27, scende=.040, h=.030))
