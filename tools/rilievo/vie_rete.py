"""Traffico nelle vie dei sette settori della gt83, dove il centraggio automatico di tools/corsie.py non basta: qui niente disegno, solo NODI e TRATTI."""
VIE = []
CORTILE = dict(bandiere=128 | 64)   # corsia di parcheggio: ci si guida, ma il traffico non ci passa
NODI = {3364: (-30.2, 539.6), 3363: (-27.6, 534.4), 3143: (-239.6, 551.6), 3354: (17.9, 428)}
TRATTI = {
 4190: ('Via dei Pescetto', [(-30.9, 545), (-26.2, 556), (-22.4, 564.6)]),
 4210: ('Via delle Fornaci', [('cn_fornaci', 5, 1.6), ('cn_fornaci', 38, 1.6)], CORTILE),
 4262: ('Corso Filippo Ferrari', [('me_contro', 12, .3), ('me_contro', 19, .9), ('me_contro', 61, .9), ('me_contro', 74, .3)], dict(senso=1)),
 4151: ('Via San Pietro', [(21.4, 429.6), ('co_pietro2', 3, -.1), ('co_pietro2', 20, -.1)]),
 3834: ('Via dei Levantino', None, CORTILE), 3786: ('Via dei Conradi', None, CORTILE), 3787: ('Via dei Conradi', None, CORTILE), 3785: ('Via dei Conradi', None, CORTILE), 4209: ('Via dei Conradi', None, CORTILE),
 3886: ('Via Giuseppe Garibaldi', [(-249.4, 570.5), (-246.5, 565.2), (-242.3, 559)]),
 4181: ('Via San Pietro', [(72.6, 606.5), (61.6, 623.4)], dict(hw=2.6)), 4245: ('Via San Pietro', [('le_trasv', 5, .3), ('le_trasv', 12, -.3), ('le_trasv', 20, 1.0), ('le_trasv', 42, 0)], CORTILE), 4246: ('Via San Pietro', [('le_trasv', 48, -.6), ('le_trasv', 60, -.6)]),
 4265: ('Via Venticinque Aprile', None, CORTILE), 4280: ('Via Papa Sisto Quarto', [(-19.2, 369.8)]), 4150: ('Via San Pietro', [(9, 412), (16.6, 418.6), (18, 423)]),
 4208: ('Via dei Conradi', [('cn_cort2_a', 6, 1.9), ('cn_cort2_a', 40, 1.9), (-107.6, 566.5)], CORTILE),
}
