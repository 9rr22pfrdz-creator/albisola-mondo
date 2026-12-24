# Colori delle auto disegnate e attrezzi delle tabelle in tools/forme/: li usano la ricetta (tools/auto.py) e le forme.
# colori dei dettagli, come li legge il materiale dei veicoli (js/models.js): sotto #0b0b0c nero lucido, da #0f1012 in su plastica opaca, grigio neutro chiaro metallo
LUCIDO, NERO, PLAST, FUGA, METALLO, BOCCA = (8, 9, 11), (17, 17, 19), (29, 30, 33), (15, 15, 17), (194, 197, 201), (44, 45, 49)   # BOCCA: il fondo di griglie e prese, antracite: il nero in alto lo fa il buio
TARGA, SEGNI = (222, 223, 219), ((62, 64, 68), (122, 124, 126), (78, 80, 84), (164, 165, 165), (66, 68, 72), (100, 102, 106), (70, 72, 76))   # fondo e segni delle targhe: js/damage.js li riconosce dal colore
SOTTO, VANO = (44, 45, 47), (27, 28, 30)   # fondo della scocca e passaruota: grigi, non neri: sotto la ruota si deve leggere una forma
POR, INS, BRA, MOQ = (66, 66, 68), (124, 120, 113), (82, 82, 84), (104, 102, 98)   # pannello delle porte, inserto, bracciolo, moquette del baule
VETRO, LAMPADA, PARABOLA, GRIGLIA, FILO = (16, 19, 23), (255, 251, 232), (226, 227, 229), (88, 90, 95), (30, 31, 33)
BIANCO = (255, 255, 255)   # coi codici della vernice (1, 15): è la tinta dell'auto
ROSSO, ANTRACITE, ALETTA = (176, 20, 26), (66, 68, 73), (96, 98, 103)
def variante(base, /, **k):   # una versione: gli stessi tratti con qualche tabella cambiata (i dizionari si fondono, None toglie la voce)
    T = dict(base)
    for a, b in k.items(): T[a] = {**T[a], **b} if isinstance(b, dict) and isinstance(T.get(a), dict) else b
    return {a: b for a, b in T.items() if b is not None}
