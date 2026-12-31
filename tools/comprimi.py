# I file binari di data/ si tengono compressi con gzip (js/comprimi.js li apre): il sito li manda così come sono, senza comprimerli da sé.
#   python3 tools/comprimi.py            comprime quelli che non lo sono ancora
# Gli strumenti che li scrivono o li rileggono passano da scrivi e leggi.
import gzip, os, sys
FILE = ('lontano.bin', 'alberi.bin', 'gente.bin', 'persona.bin', 'mosse.bin', 'mappa3d_luoghi.bin')

def leggi(f):
    b = open(f, 'rb').read(); return gzip.decompress(b) if b[:2] == b'\x1f\x8b' else b

def scrivi(f, b):
    with open(f, 'wb') as o: o.write(gzip.compress(b, 9, mtime=0))

if __name__ == '__main__':
    D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
    for n in FILE:
        f = os.path.join(D, n); a = os.path.getsize(f); b = leggi(f)
        if a == len(b): scrivi(f, b)
        print(f'{n}: {len(b)} byte, compressi {os.path.getsize(f)}')
