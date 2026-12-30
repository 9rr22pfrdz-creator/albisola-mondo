# una zona dall'inizio alla fine, senza guardarla: zona.py CARTELLA [CARTELLA ...]     (in ogni cartella serve contorno.json; il resto lo prende da qui)
# Il lettore di macOS apre solo i nomi in .mp4: con .insv resta fermo senza dire niente, da qui i collegamenti v_*.mp4
# Ogni passo finito lascia un segno in fatti/ : se il computer si ferma, si rilancia e riparte da li'.
import sys, os, json, subprocess, shutil, time
QUI = os.path.dirname(os.path.abspath(__file__)); PY = sys.executable
GIRO = {'20261227_1[0-2]': -16., '20261227_1[5-6]': -4., '20261229': 4.}   # gradi: camera montata un po' girata, video per video
PASSI = [('elenco', 'elenco.py'), ('scatti', None), ('tinta', 'tinta.py'), ('punti', 'sfm1.py'), ('coppie', 'sfm2.py'), ('calcolo1', 'sfm3.py'), ('c1', 'esito esito1'), ('terra1', 'sfm1b.py'), ('coppie_b', 'sfm2b.py'), ('calcolo2', 'sfm4.py'), ('c2', 'esito esito4'), ('terra2', 'sfm1c.py'), ('coppie_c', 'sfm2c.py'), ('calcolo3', 'sfm7.py'), ('coppie_d', 'sfm2d.py'),
         ('grafo1', 'sfm9.py prova', 'coppie_d'), ('rifatte1', 'sfm2e.py'), ('grafo2', 'sfm9.py prova', 'coppie_e'), ('rifatte2', 'sfm2f.py'), ('calcolo4', 'sfm10.py'), ('diag2', 'diag2.py esito10'), ('diag3', 'diag3.py esito10 esito7 coppie_f'), ('affida', 'affida.py esito10 coppie_f esito7'),
         ('suolo_a', 'suolo1.py esito10 suolo10', 'affida'), ('suolo_b', 'suolo2.py esito10 suolo10 esito11'), ('suolo_c', 'suolo1.py esito11 suolo11'), ('suolo_d', 'suolo2.py esito11 suolo11 esito12'), ('suolo_e', 'suolo1.py esito12 suolo12'), ('lati', 'schede3.py elenco')]
def scatti(DD=('.',)):   # tira fuori solo gli scatti che mancano, una lettura sola di ogni video per tutte le zone insieme; gli occhi stanno in occhi/
    P = {v['n']: v['f'] for v in json.load(open(QUI + '/pose.json'))}; C = []
    for n, f in P.items():
        L = sorted({int(k) for D in DD for k in open('%s/l_%s.txt' % (D, n)).read().split()}); L = [k for k in L if not all(os.path.exists('%s/occhi/%s_%d_%d.jpg' % (QUI, n, o, k)) for o in (0, 1))]
        if L:
            open('%s/m_%s.txt' % (QUI, n), 'w').write(' '.join(map(str, L))); o = os.environ['VIDEO360'] + '/' + f; mp = '%s/v_%s.mp4' % (QUI, n); os.path.lexists(mp) or os.symlink(o, mp); C.append((os.path.getsize(o), [QUI + '/tira', mp, QUI + '/occhi/' + n, '%s/m_%s.txt' % (QUI, n)]))
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(2) as p: assert not any(p.map(lambda c: subprocess.call(c[1]), sorted(C, reverse=True))), 'scatti: errore'
def prepara(D):
    for f in ('occhi', 't', 'pose.json', 'net.json', 'incl.json'):
        if not os.path.lexists(D + '/' + f): os.symlink('%s/%s' % (QUI, f), D + '/' + f)
    subprocess.check_call([PY, QUI + '/elenco.py'], cwd=D)
def zona(D):
    os.chdir(D); os.makedirs('fatti', exist_ok=True); os.makedirs('sfm', exist_ok=True); t0 = time.time()
    for nome, com, *mod in PASSI:
        if os.path.exists('fatti/' + nome): continue
        a = time.time(); print(time.strftime('%H:%M:%S'), os.path.basename(D), nome, flush=True)
        with open('fatti/%s.log' % nome, 'w') as L:
            if com is None:
                r = subprocess.run([PY, __file__, '--scatti'], stdout=L, stderr=L).returncode
            elif com.startswith('esito '): shutil.copy('sfm/esito.pkl', 'sfm/%s.pkl' % com.split()[1]); r = 0
            else:
                e = dict(os.environ, VECLIB_MAXIMUM_THREADS='1' if com[:4] in ('sfm1', 'sfm2') else '6')
                if mod and mod[0].startswith('coppie'): e['COPPIE'] = mod[0]
                if mod and mod[0] == 'affida': shutil.copy('sfm/affida.pkl', 'sfm/affida_esito10.pkl')
                if nome.startswith('suolo'): e['ESITO'] = [w for w in com.split() if w.startswith('esito')][0]
                r = subprocess.run([PY, QUI + '/' + com.split()[0]] + com.split()[1:], stdout=L, stderr=L, env=e).returncode
        if r: print('ERRORE in', nome, open('fatti/%s.log' % nome).read()[-600:], flush=True); return
        if nome == 'elenco':   # giro della camera, da cui parte tutto
            import re; json.dump({'%s_%s' % (v['n'], k): [0, 0, next((g for p, g in GIRO.items() if re.match(p, v['n'])), 0.) * 3.141592653589793 / 180] for v in json.load(open('pose.json')) for k in open('l_%s.txt' % v['n']).read().split()}, open('corr.json', 'w'))
        open('fatti/' + nome, 'w').write(str(round(time.time() - a))); print('   ', round(time.time() - a), 's', open('fatti/%s.log' % nome).read().strip().split('\n')[-1][:400], flush=True)
    print('ZONA FINITA', os.path.basename(D), round(time.time() - t0), 's', flush=True)
if __name__ == '__main__':
    if sys.argv[1] == '--scatti': scatti()
    else:
        DD = [os.path.abspath(D) for D in sys.argv[1:]]; [prepara(D) for D in DD]; print('scatti', time.strftime('%H:%M:%S'), flush=True); scatti(DD)
        for D in DD: zona(D)
