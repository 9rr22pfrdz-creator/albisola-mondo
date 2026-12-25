# Scocca `suvxl`: il SUV enorme (Beigua), cinque porte: un palazzo coi fianchi tesi, cofano a conchiglia piatto come un tavolo, cintura dritta da un capo all'altro, montante di dietro largo e in tinta che pende in avanti.
# Davanti tre fasce coricate: calandra a cinque barre coi fari larghi a un angolo tagliato, paraurti pieno, mento scuro. Le misure sono gli stessi numeri di js/vehicles.js (SHAPES), i tratti sono descritti in tools/auto.py.
from auto_tinte import *
GREZZO, PIASTRA, SATINO = (40, 42, 45), (150, 153, 157), (128, 131, 136)   # plastica non verniciata; piastre basse e pedana; le barre della calandra
SHAPES = {
    'suvxl': dict(L=4.86, W=.985, hr=1.78, hh=1.10, hb=1.21, fa=.88, ra=1.06, dA=1.36, dB=2.23, eC=.43, eD=.12, yD=1.22, wr=.39, y0=.24, nose=.14, tail=.12, tw=.78, bz=-.09, zf=.95, zd=-1.16),
}
TRATTI = {
    'suvxl': dict(
        base=dict(y0=.24, hr=1.78),
        cintura=[(-2.43, 1.222), (-1.3, 1.215), (-.1, 1.208), (.6, 1.198), (1.1, 1.180), (2.43, 1.06)],
        fianco=[(.24, .915), (.28, .940), (.33, .958), (.40, .968), (.50, .976), (.64, .986), (.78, .995), (.90, 1.0), (1.0, .996), (1.05, .984), (1.10, .962), (1.2, .915), (1.35, .850), (1.5, .786), (1.65, .72), (1.8, .65)],
        pianta=[(-2.43, .950), (-2.0, .982), (-1.4, 1.0), (0, .998), (1.2, 1.0), (1.7, .992), (2.1, .970), (2.43, .940)],
        pianta_alta=[(-2.43, .86), (-2.0, .905), (-1.4, .955), (-.6, .992), (.1, 1.0), (.6, .992), (1.1, .965), (1.6, .93), (2.43, .86)],
        muso=[(.24, .20), (.28, .125), (.33, .070), (.40, .028), (.48, .008), (.58, 0), (.68, .002), (.76, .010), (.84, .026), (.92, .044), (.98, .064), (1.02, .096), (1.08, .19)],   # sopra la mensola la faccia pende indietro
        muso_curva=(.030, 2), muso_angolo=[(.2, .10), (.5, .115), (.9, .105)],
        muso_pianta=[(.30, [(0, 0, .12), (.60, .034, .05), (.88, .185)]), (.62, [(0, 0, .12), (.68, .030, .05), (.90, .140)]), (.95, [(0, 0, .12), (.64, .036, .05), (.90, .190)])],
        muso_spigoli=[dict(p=[(0, .988), (.62, .980), (.93, .955)], forte=.020, su=.080, giu=.014), dict(p=[(0, .772), (.62, .768), (.93, .776)], forte=.018, su=.014, giu=.16)],   # l'orlo del cofano sopra fari e calandra; la mensola del paraurti
        cofano=[(0, .925), (.05, .985), (.10, 1.012), (.18, 1.034), (.32, 1.056), (.60, 1.084), (.95, 1.112), (1.36, 1.145), (1.6, 1.165)],
        cofano_bombe=.036, nervatura=dict(davanti=.52, dietro=.60, alta=.034, cala=.30), mezzeria=1,
        tetto=[(1.14, .975), (1.36, 1.145), (1.58, 1.312), (1.80, 1.472), (2.02, 1.622), (2.18, 1.706), (2.34, 1.750), (2.55, 1.771), (2.89, 1.780), (3.40, 1.777), (3.80, 1.768), (4.15, 1.754), (4.42, 1.738), (4.75, 1.715)],
        tetto_bombe=.040, vetro_curva=.16,
        coda=[(.24, .20), (.28, .125), (.33, .070), (.40, .026), (.50, .004), (.60, 0), (.72, .006), (.85, .018), (1.00, .034), (1.12, .052), (1.19, .072), (1.27, .112), (1.42, .196), (1.56, .276), (1.68, .345), (1.80, .42)],
        coda_curva=(.075, 2.4), coda_angolo=[(.2, .12), (.6, .12), (1.0, .11), (1.2, .10), (1.6, .09)],
        smusso=[(-2.43, .055), (-1.4, .062), (0, .062), (.5, .055), (1.0, .050), (1.4, .058), (2.0, .065), (2.43, .050)],
        archi=(.012, .016, .022), labbro=(.016, .007),
        piega=dict(z=[(-2.2, .640), (0, .610), (1.2, .600)], forte=.010, da=-1.04, a=1.24),   # bassa, sopra le soglie
        spigoli=[dict(z=[(-2.4, 1.070), (-1.2, 1.072), (0, 1.066), (1.2, 1.045), (2.3, .985)], forte=.012, su=.050, giu=.10, da=-2.42, a=2.12, sfuma=.20)],   # il filo dritto che corre da faro a fanale
        fondo=.255,
        cofano_filo=dict(fitto=.0015, d=[(1.0, .070), (1.4, .072), (1.9, .078), (2.10, .080)], punti=[('t', .862, 2.10, .05), ('t', .800, 2.235, .05), ('t', .640, 2.318, .04), ('t', .30, 2.350, .2), ('t', 0, 2.356)], punta=2.08, angolo=('t', .862, 2.10)),
        montante=[(-2.43, .080), (0, .076), (.25, .060), (1.1, .058)],
        faro=None, muso_giunto=38, muso_fuga=(.012, 0, .024),
        fari=[dict(q=[('d', .462, .948, .010), ('d', .80, .944, .03), ('f', 2.130, .930, .014), ('f', 2.120, .880, .014), ('d', .855, .806, .02), ('d', .462, .806, .010)], fondo='nero', lontano=(240, 240, 234), giu=.034, bombato=.006, cornice=dict(larga=.006, sporge=.002, col=LUCIDO), pezzi=[
            dict(t='lente', p=(.590, .874), rx=.060, ry=.036, quadro=5), dict(t='lente', p=(.735, .876), rx=.060, ry=.036, quadro=5),
            dict(t='guida', linea=[('d', .478, .936), ('d', .478, .820, .006), ('d', .845, .820)], largo=.014, lontana=1)])],
        portellone=[('r', .660, 1.640), ('r', .690, 1.42, .08), ('r', .700, 1.20)], portellone_giu=[('r', .690, .92, .04), ('r', .675, .70, .04), ('r', .640, .640, .05), ('r', .45, .628, .06), ('r', 0, .624)],
        fanale=None, fanale_giunto=1, coda_giunto=152, coda_fuga=(.050, -.130), coda_paraurti=[('r', .640, .640), ('r', .76, .640)],
        fanali=[dict(q=[('r', .712, 1.085, .012), ('f', -2.235, 1.085, .02), ('f', -2.150, 1.020, .012), ('f', -2.165, .820, .012), ('r', .712, .812, .012)], pezzo=0, col=(96, 8, 13), sporge=.012, strisce=[
            dict(q=[('r', .722, 1.076, .006), ('f', -2.250, 1.076, .01), ('f', -2.170, 1.018, .008), ('f', -2.172, .990, .006), ('f', -2.255, 1.046, .01), ('r', .752, 1.046, .006), ('r', .752, .826, .006), ('r', .722, .824, .006)], col=(236, 32, 38)),
            dict(q=[('r', .764, .866, .006), ('f', -2.180, .868, .006), ('f', -2.180, .832, .006), ('r', .764, .828, .006)], col=(222, 218, 214), pm=0),
            dict(q=[('r', .764, .908, .006), ('f', -2.180, .910, .006), ('f', -2.180, .876, .006), ('r', .764, .874, .006)], col=(208, 98, 20), pm=20)])],
        lunotto=[('r', 0, 1.655), ('r', .50, 1.648, .08), ('r', .600, 1.625, .03), ('r', .655, 1.245, .045), ('r', .55, 1.222, .10), ('r', 0, 1.215)], tetto_fine=-2.010,
        vetri=dict(sopra=[(-2.0, .070), (-.3, .062), (.3, .054), (1.1, .050)], chiude=(-1.965, -1.640), spigolo=.030, cornice=(.013, .017), montante=.042, telaio=.013, specchio=.76, inclina=.12, barra=.040),
        porta=dict(y=.440, raggio=.06, arco=.065, stacco=40), maniglie=[(.165, 1.020), (.165, 1.028)],
        sottoporta=(.415, .415),
        specchio=dict(p=(.965, 1.245, .85), l=(.215, .165, .170), col=LUCIDO),
        muso_ap=[
            dict(q=[('d', 0, .375), ('d', .62, .385, .04), ('d', .80, .420, .04), ('f', 2.06, .425), ('f', 1.80, .420), ('f', 1.80, .10), ('d', 0, .10)], col=GREZZO, lontana=1),
            dict(q=[('d', 0, .958), ('d', .448, .955, .010), ('d', .448, .800, .010), ('d', 0, .797)], col=LUCIDO, giu=.004, lontana=1),
            dict(q=[('d', 0, .948), ('d', .436, .945, .008), ('d', .436, .809, .008), ('d', 0, .807)], col=BOCCA, giu=.032, ombra=.6, stecche=[(.821, .012), (.8495, .012), (.878, .012), (.9065, .012), (.935, .012)], scol=SATINO, sgiu=.1),
            dict(q=[('d', 0, .575), ('d', .500, .578, .03), ('d', .540, .455, .03), ('d', 0, .448)], col=BOCCA, giu=.034, ombra=.8, lontana=1, stecche=[(.480, .010), (.512, .010), (.544, .010)], scol=GRIGLIA),
            dict(q=[('d', .660, .600, .012), ('d', .860, .612, .02), ('d', .860, .470, .02), ('d', .680, .455, .012)], col=BOCCA, giu=.024, ombra=.7, lontana=1),
            dict(q=[('d', .672, .590, .004), ('d', .850, .600, .006), ('d', .850, .570, .006), ('d', .674, .560, .004)], pm=20, col=(206, 112, 26), giu=.008, vicina=1),   # la freccia, a parte nel paraurti
            dict(q=[('d', 0, .352), ('d', .50, .356, .03), ('d', .56, .316, .03), ('d', .46, .268, .03), ('d', 0, .266)], col=PIASTRA, giu=-.008, vicina=1),
        ], targa_ant=(.660, .055),
        coda_ap=[
            dict(q=[('r', 0, .505), ('r', .50, .508, .05), ('r', .70, .470, .05), ('r', .84, .465), ('f', -2.10, .440), ('f', -1.60, .425), ('f', -1.60, .10), ('r', 0, .10)], col=GREZZO, lontana=1),
            dict(q=[('r', 0, 1.085), ('r', .702, 1.085), ('r', .702, 1.048), ('r', 0, 1.048)], col=LUCIDO, giu=.006, lontana=1),   # la barra nera da un fanale all'altro
            dict(q=[('r', 0, .380), ('r', .40, .380, .02), ('r', .46, .340, .02), ('r', .40, .268, .02), ('r', 0, .266)], col=PIASTRA, giu=-.008, vicina=1),
            dict(q=[('r', .60, .555, .01), ('r', .80, .555, .01), ('r', .80, .528, .01), ('r', .61, .528, .01)], pm=3, col=(116, 10, 15), giu=.003, vicina=1),
        ], targa_post=dict(y=.905, tasca=[('r', 0, 1.010), ('r', .295, 1.008, .015), ('r', .310, .830, .015), ('r', 0, .827)], listello=(.250, .986, .010, PLAST)),
        fianco_ap=[   # la feritoia a L sul parafango, a lamelle
            dict(q=[('f', .990, .985, .006), ('f', 1.180, .985, .006), ('f', 1.170, .945, .006), ('f', 1.040, .935, .010), ('f', 1.030, .760, .006), ('f', .990, .760, .006)], col=LUCIDO, giu=.006, solo='fuga'),
        ] + [dict(q=[('f', .998, y + .006, .002), ('f', 1.026, y + .006, .002), ('f', 1.026, y - .006, .002), ('f', .998, y - .006, .002)], col=SATINO, giu=-.001, solo='minuti') for y in (.785, .815, .845, .875, .905)],
        ala=dict(x=.660, davanti=.10, lungo=.17, scende=.014, h=.036, sotto=1.660, stop=.17),
        pedana=dict(z=(1.05, -.86), y=.330, x=.975, larga=.110, alta=.034, col=GREZZO, pianta=(PIASTRA, .030), lontana=0),
        tergilunotto=dict(y=1.236, su=.02, l=.40), portellone_fuga=1, antenna=dict(z=-1.70), scarico=[dict(x=.56, y=.300, z=.045, r=.036, ovale=1.5, doppio=True)], sportellino=(-1.86, .930, .068),
        ruota='razze_suvxl', larga_ruota=.25, ruota_dentro=.128, luce=.048, passaruota=.43,
        guidata=dict(torce=5.5, corda=.020, passo=1.5, anelli=(.030, .060, .110, .180, .265)), vicina=dict(tol=.021, corda=.070, torce=22), lontana=dict(tol=.046, piatta=True, corda=.11),
        ),
}
CERCHI = {
    'razze_suvxl': dict(n=5, lati=16, coppia=.42, mozzo=.26, dentro=.150, fuori=.205, tappo=.15, cava=.012, col=(170, 173, 178), lato=(44, 46, 50), bordo=(196, 199, 203), smusso=(188, 191, 196), misure=dict(r=.39, larg=.25, quota=.73)),   # cinque razze doppie grosse
}
