# Aggiunge (o rifà) una o più forme dentro data/auto.bin e data/auto/ senza ricostruire le altre: il giro intero (tools/auto.py) dura un'ora e mezza, questo un minuto (gt101).
#   python tools/aggiungi_auto.py carroattrezzi [altra] [--memoria /cartella]      serve bpy, come tools/auto.py
# La ruota dev'essere già nel pacchetto. I dati nuovi si accodano: le forme di prima restano byte per byte com'erano (rifacendo una forma la vecchia resta come peso morto fino al prossimo giro intero).
import gzip, json, os, struct, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import auto as A
from auto_base import File, scrivi
from pacchi import cuci, VER
def apri(f):
    b = gzip.open(f).read(); assert b[:4] == b'AUTO'; n = struct.unpack('<I', b[4:8])[0]; F = File(); F.buf = bytearray(b[8 + n:]); return F, json.loads(b[8:8 + n])
if __name__ == '__main__':
    a = sys.argv[1:]; mem = a.pop(a.index('--memoria') + 1) if '--memoria' in a else None; a = [k for k in a if k != '--memoria']; A.raccogli(()); OUT = A.OUT; d = os.path.splitext(OUT)[0]; F, J = apri(OUT); assert J['ver'] == VER, 'il pacchetto è di un\'altra versione: serve il giro intero'
    for k in a:
        q, L, detto = A.lavoro('forma', k, (), mem); print('\n'.join(detto)); r = q['ruota']; assert r in J['ruote'], f'manca la ruota {r}: serve il giro intero'; R = A.lavoro('ruota', r, (), mem)[1]
        for l, nome in (('vicina', 'vicine/' + k), ('guidata', k)): G = File(); scrivi(os.path.join(d, *nome.split('/')) + '.bin', G, dict(ver=VER, forma=k, impronta=q['impronta'], livelli=G.unisci(*L[l])['livelli'], ruota=dict(nome=r, **G.unisci(*R[l]))))
        J['forme'][k] = cuci(F, q, L, ['lontana'])
    scrivi(OUT, F, J)
