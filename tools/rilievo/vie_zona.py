"""Tutte le vie a sezioni dritte insieme (gt83): ogni pezzo di paese ha il suo file vie_*.py con VIE, ALTRO, PALAZZI, NODI e TRATTI (formato in vie_dritte.py, istruzioni in GUIDA_VIE.md);
qui si uniscono, e da qui li leggono tools/pianta.py, tools/piante.py e tools/corsie.py. I nomi delle vie sono unici in tutta la mappa. GT_VIE=vie_capo,vie_nord ne prende solo alcuni;
quelle elencate in zona.json alla voce attesa (ancora in lavorazione) entrano solo se nominate li'."""
import glob, importlib, json, os
QUI = os.path.dirname(os.path.abspath(__file__)); FUORI = {'vie_dritte', 'vie_zona', 'vie_aiuto', *json.load(open(os.path.join(QUI, 'zona.json'))).get('attesa', [])}
MODULI = [m for m in os.environ.get('GT_VIE', '').split(',') if m] or sorted(os.path.basename(f)[:-3] for f in glob.glob(os.path.join(QUI, 'vie_*.py')) if os.path.basename(f)[:-3] not in FUORI)
L = [importlib.import_module(m) for m in MODULI]; VIE, PALAZZI, NODI, TRATTI, DI, NUOVI = [], set(), {}, {}, {}, []
for m in L:
    for d in m.VIE: assert d['n'] not in DI, f"via {d['n']} scritta due volte: {DI[d['n']]} e {m.__name__}"; DI[d['n']] = m.__name__; VIE.append(d)
    PALAZZI |= set(getattr(m, 'PALAZZI', ())); NUOVI += getattr(m, 'NUOVI', [])   # tratti che la rete non aveva: dict(da, a, indietro=[tratti che costeggia, nel verso opposto], punti, piu altre voci di TRATTI)
    for A, B in ((NODI, getattr(m, 'NODI', {})), (TRATTI, getattr(m, 'TRATTI', {}))):
        doppi = set(A) & set(B); assert not doppi, f'{m.__name__}: nodi o tratti gia\' scritti altrove {doppi}'; A.update(B)
def ALTRO(V):
    T = {}
    for m in L:
        for k, v in (m.ALTRO(V) if hasattr(m, 'ALTRO') else {}).items():
            if isinstance(v, list): T.setdefault(k, []).extend(v)
            elif callable(v): T[k] = (lambda f, g: lambda o: f(o) or g(o))(T[k], v) if k in T else v   # og_via: ogni file dice i suoi
            else: assert T.get(k, v) == v, (m.__name__, k); T[k] = v
    return T
