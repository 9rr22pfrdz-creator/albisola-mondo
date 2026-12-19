#!/usr/bin/env python3
"""Nomi delle zone (data/zones.json) dai nodi `place` di OpenStreetMap già scaricati in data-src/osm.
Non serve ricostruire il mondo. Uso: python3 tools/build_zones.py"""
import glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
import geo
ROOT = os.path.join(os.path.dirname(__file__), '..')
RANK = {'city': 0, 'town': 0, 'village': 0, 'suburb': 1, 'quarter': 1, 'neighbourhood': 2, 'hamlet': 2}
meta = json.load(open(os.path.join(ROOT, 'data/meta.json')))
x1 = meta['x0'] + meta['ntx'] * meta['tile']; z1 = meta['z0'] + meta['ntz'] * meta['tile']
seen = {}
for f in sorted(glob.glob(os.path.join(ROOT, 'data-src/osm/*.xml'))):
    s = open(f, encoding='utf-8').read()
    for m in re.finditer(r'<node id="(\d+)"[^>]*?lat="([^"]+)" lon="([^"]+)"[^>]*>(.*?)</node>', s, re.S):
        body = m.group(4); p = re.search(r'k="place" v="([^"]+)"', body); n = re.search(r'k="name" v="([^"]+)"', body)
        if not p or not n or p.group(1) not in RANK: continue
        x, z = geo.L(float(m.group(3)), float(m.group(2)))
        if not (meta['x0'] - 1500 <= x <= x1 + 1500 and meta['z0'] - 1500 <= z <= z1 + 1500): continue
        name = n.group(1).replace('&apos;', "'").replace('&quot;', '"').replace('&amp;', '&')
        seen[m.group(1)] = {'n': name, 'x': round(x), 'z': round(z), 'r': RANK[p.group(1)]}
out = sorted(seen.values(), key=lambda q: (q['r'], q['n']))
json.dump(out, open(os.path.join(ROOT, 'data/zones.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'zone:', ', '.join('%s(%d)' % (q['n'], q['r']) for q in out))
