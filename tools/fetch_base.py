"""Scarica le basi dell'area del mondo (geo.BBOX): DTM 5 m della Regione Liguria (WCS), edifici CTR (WFS), OpenStreetMap (API, a riquadri).
Uscita in data-src/: dtm.tif, ctr_L8178.json, osm/g<i>_<j>.xml.  Uso: python3 fetch_base.py [dtm] [ctr] [osm]
"""
import json, os, sys, time, subprocess, glob
from pyproj import Transformer
import geo

DS = os.path.join(os.path.dirname(__file__), '..', 'data-src'); os.makedirs(DS, exist_ok=True)
lo0, la0, lo1, la1 = geo.BBOX
want = set(sys.argv[1:]) or {'dtm', 'ctr', 'osm'}

def curl(url, out, tmo=300):
    for k in range(5):
        r = subprocess.run(['curl', '-s', '-m', str(tmo), '-A', 'albisola-3d-personal/0.2', '-o', out, '-w', '%{http_code}', url], capture_output=True, text=True)
        if r.stdout.strip() == '200' and os.path.exists(out) and os.path.getsize(out) > 200: return True
        print('  riprovo', r.stdout, url[:120]); time.sleep(4 * (k + 1))
    return False

if 'dtm' in want:   # DTM 5 m (EPSG:3003), con 300 m di margine
    t = Transformer.from_crs(4326, 3003, always_xy=True)
    xs, ys = zip(*[t.transform(lo, la) for lo in (lo0, lo1) for la in (la0, la1)])
    X0, X1, Y0, Y1 = int(min(xs)) - 300, int(max(xs)) + 300, int(min(ys)) - 300, int(max(ys)) + 300
    u = ('https://geoservizi.regione.liguria.it/geoserver/M2056/wcs?service=WCS&version=2.0.1&request=GetCoverage'
         f'&coverageId=M2056__L6952&format=image/tiff&subset=X({X0},{X1})&subset=Y({Y0},{Y1})')
    print('dtm', curl(u, os.path.join(DS, 'dtm.tif')), os.path.getsize(os.path.join(DS, 'dtm.tif')))

if 'ctr' in want:   # edifici CTR, a strisce per non superare i limiti del server, fino al bordo del mondo
    c0, d0, c1, d1 = geo.world_bbox()
    feats, seen = [], set(); n = 4
    for k in range(n):
        a, b = c0 + (c1 - c0) * k / n, c0 + (c1 - c0) * (k + 1) / n
        out = os.path.join(DS, f'_ctr{k}.json')
        u = ('https://geoservizi.regione.liguria.it/geoserver/M2237/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=M2237:L8178'
             f'&outputFormat=application/json&srsName=EPSG:4326&bbox={d0},{a},{d1},{b},urn:ogc:def:crs:EPSG::4326')
        if curl(u, out):
            for f in json.load(open(out))['features']:
                key = f.get('id') or json.dumps(f['geometry'])[:200]
                if key in seen: continue
                seen.add(key); feats.append(f)
        os.remove(out) if os.path.exists(out) else None
        print('ctr', k, len(feats))
    json.dump({'type': 'FeatureCollection', 'features': feats}, open(os.path.join(DS, 'ctr_L8178.json'), 'w'))

if 'osm' in want:   # API OSM: riquadri piccoli (Savona è densa)
    od = os.path.join(DS, 'osm'); os.makedirs(od, exist_ok=True)
    nx, ny = 14, 9
    for i in range(nx):
        for j in range(ny):
            a = lo0 + (lo1 - lo0) * i / nx; b = lo0 + (lo1 - lo0) * (i + 1) / nx; c = la0 + (la1 - la0) * j / ny; d = la0 + (la1 - la0) * (j + 1) / ny
            f = os.path.join(od, f'g{i}_{j}.xml')
            if os.path.exists(f) and os.path.getsize(f) > 1000: continue
            ok = curl(f'https://api.openstreetmap.org/api/0.6/map?bbox={a:.5f},{c:.5f},{b:.5f},{d:.5f}', f, 240)
            print(f, ok, os.path.getsize(f) if os.path.exists(f) else 0); time.sleep(1)
    for f in glob.glob(os.path.join(od, 't*_*.xml')): os.remove(f)   # vecchia griglia (solo Albisola)
    # bordo del mondo: la griglia dei riquadri arrotonda il BBOX per eccesso (fino a 200 m per lato). Senza dati OSM
    # lì le strade si interrompevano "misteriosamente" (Via Riccardo Poggi): si scaricano anche le strisce di margine
    x0, z0, ntx, ntz = geo.world_grid()
    wl = [geo.LL(x, z) for x in (x0, x0 + ntx * geo.TILE) for z in (z0, z0 + ntz * geo.TILE)]
    W0, W1 = min(q[0] for q in wl) - 0.001, max(q[0] for q in wl) + 0.001; A0, A1 = min(q[1] for q in wl) - 0.001, max(q[1] for q in wl) + 0.001
    strips = [(W0, A0, W1, la0), (W0, la1, W1, A1), (W0, la0, lo0, la1), (lo1, la0, W1, la1)]   # sud, nord, ovest, est
    k_ = 0
    for (a0, b0, a1, b1) in strips:
        if a1 - a0 < 1e-4 or b1 - b0 < 1e-4: continue
        nxs, nys = max(1, round((a1 - a0) / 0.0101)), max(1, round((b1 - b0) / 0.0081))
        for i in range(nxs):
            for j in range(nys):
                a = a0 + (a1 - a0) * i / nxs; b = a0 + (a1 - a0) * (i + 1) / nxs; c = b0 + (b1 - b0) * j / nys; d = b0 + (b1 - b0) * (j + 1) / nys
                f = os.path.join(od, f'm{k_}.xml'); k_ += 1
                if os.path.exists(f) and os.path.getsize(f) > 100: continue
                ok = curl(f'https://api.openstreetmap.org/api/0.6/map?bbox={a:.5f},{c:.5f},{b:.5f},{d:.5f}', f, 240)
                print(f, ok, os.path.getsize(f) if os.path.exists(f) else 0); time.sleep(1)
