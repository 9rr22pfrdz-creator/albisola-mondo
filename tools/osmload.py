"""Carica e unisce i riquadri OSM scaricati (data-src/osm/*.xml) -> nodes, ways, relations."""
import glob, os
import xml.etree.ElementTree as ET

DATE = {}   # via -> giorno dell'ultima modifica in OSM (gt60: dice se un cantiere è più nuovo dell'ortofoto)

def load(src):
    nodes, ways, rels = {}, {}, {}
    for f in sorted(glob.glob(os.path.join(src, 'osm', '*.xml'))):
        root = ET.parse(f).getroot()
        for n in root.iter('node'):
            nid = int(n.get('id'))
            if nid in nodes: continue
            nodes[nid] = (float(n.get('lon')), float(n.get('lat')), {t.get('k'): t.get('v') for t in n.findall('tag')})
        for w in root.iter('way'):
            wid = int(w.get('id'))
            if wid in ways: continue
            DATE[wid] = (w.get('timestamp') or '')[:10]
            ways[wid] = ([int(nd.get('ref')) for nd in w.findall('nd')], {t.get('k'): t.get('v') for t in w.findall('tag')})
        for r in root.iter('relation'):
            rid = int(r.get('id'))
            if rid in rels: continue
            rels[rid] = ([(m.get('type'), int(m.get('ref')), m.get('role')) for m in r.findall('member')], {t.get('k'): t.get('v') for t in r.findall('tag')})
    return nodes, ways, rels
