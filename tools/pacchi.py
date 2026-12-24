# Come le auto costruite da tools/auto.py si dividono nei file che il gioco scarica (js/auto.js). All'avvio arriva solo data/auto.bin; il resto si
# chiede un file per volta quando serve, quindi un'auto in più pesa sull'avvio quattro o cinque KB e non una trentina:
#   data/auto.bin                  di tutte: misure, punti di attacco, altezza interna, la forma lontana; di ogni ruota la lontana
#   data/auto/vicine/<forma>.bin   la vicina di una forma (sosta e traffico a pochi metri), con la sua ruota
#   data/auto/<forma>.bin          la guidata di una forma, con la sua ruota e la pinza del freno
#   data/auto/cerchi.bin           le ruote guidate che l'officina monta su qualunque auto
# Il nome di questo file non comincia per auto: cambiando solo la divisione, le forme tenute in --memoria restano buone.
import os
from auto_base import File, scrivi
VER = 2   # come sono fatti i file: chi ha in mano la pagina di prima non li legge a metà, resta alle forme del generatore
OFFICINA = 'razze10 razze7 doppie5 coppa ferro petali5 raggi disco'.split()   # i disegni di DISEGNI in js/tuning.js (tools/auto.mjs controlla che ci siano tutti)

def somma(a, b):   # le voci di b dentro a, dizionario per dizionario
    for k, v in b.items(): a[k] = somma(dict(a[k]), v) if isinstance(v, dict) and isinstance(a.get(k), dict) else v
    return a
def cuci(F, q, pezzi, livelli):   # in F i livelli chiesti di una forma o di una ruota (q: le sue voci senza dati; pezzi: {livello: (File, descrizione)}); rende la descrizione
    q = dict(q)
    for l in livelli: somma(q, F.unisci(*pezzi[l]))
    return q
def impacca(out, forme, ruote, solo=False):   # forme, ruote: {nome: (q, pezzi)}
    F = File(); di = ['lontana'] if not solo else ['guidata', 'vicina', 'lontana']   # nel file di prova sta tutto insieme
    J = dict(ver=VER, forme={k: cuci(F, *r, di) for k, r in forme.items()}, ruote={k: cuci(F, *r, di) for k, r in ruote.items()})
    if solo: return scrivi(out, F, J)
    d = os.path.splitext(out)[0]; fatti = {out}
    def pezzo(nome, J, G): f = os.path.join(d, *nome.split('/')) + '.bin'; fatti.add(f); scrivi(f, G, dict(ver=VER, **J))
    for k, (q, L) in forme.items():
        for l, nome in (('vicina', 'vicine/' + k), ('guidata', k)): G = File(); pezzo(nome, dict(forma=k, impronta=q['impronta'], livelli=G.unisci(*L[l])['livelli'], ruota=dict(nome=q['ruota'], **G.unisci(*ruote[q['ruota']][1][l]))), G)
    G = File(); pezzo('cerchi', dict(ruote={k: cuci(G, *ruote[k], ['guidata']) for k in OFFICINA}), G)
    scrivi(out, F, J)
    for c in (d, os.path.join(d, 'vicine')):   # via i file di forme che non ci sono più
        for f in os.listdir(c):
            if f.endswith('.bin') and os.path.join(c, f) not in fatti: os.remove(os.path.join(c, f))
