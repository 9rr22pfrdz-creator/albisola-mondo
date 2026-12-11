"""Calibra lo spostamento del DTM (EPSG:3003) confrontandolo con le quote Z degli elementi stradali 3D a raso della Regione (data-src/dbt/strade.json)."""
import json, sys, numpy as np, tifffile; sys.path.insert(0,'.')
from pyproj import Transformer
from scipy import ndimage
t=tifffile.TiffFile('../data-src/dtm.tif'); pg=t.pages[0]; tr=pg.tags['ModelTransformationTag'].value
dem=pg.asarray().astype(float); ox,sx,oy,sy=tr[3],tr[0],tr[7],tr[5]
print('tags', {k.name: (str(k.value)[:80]) for k in pg.tags.values() if 'Geo' in k.name or 'Model' in k.name})
s=json.load(open('../data-src/dbt/strade.json'))['features']
P=[q for f in s if f['properties']['def_sede']=='A raso' and f['properties']['def_livello']=='Ne sottopasso/ne sovrapasso' for q in f['geometry']['coordinates']]
P=np.array(P); print(len(P))
for name, tf in (('pyproj default', Transformer.from_crs('EPSG:4326','EPSG:3003',always_xy=True)),):
    E,N=tf.transform(P[:,0],P[:,1]); E=np.array(E); N=np.array(N)
    best=None
    for dE in range(-150,151,10):
        for dN in range(-150,151,10):
            c=(E+dE-ox)/sx-0.5; r=(N+dN-oy)/sy-0.5
            v=ndimage.map_coordinates(dem,[r,c],order=1,mode='nearest'); ok=v>-1000
            e=np.median(np.abs(v[ok]-P[ok,2]))
            if best is None or e<best[0]: best=(e,dE,dN)
    print(name,'senza spostamento', end=' ')
    c=(E-ox)/sx-0.5; r=(N-oy)/sy-0.5; v=ndimage.map_coordinates(dem,[r,c],order=1); ok=v>-1000
    print('err mediano %.2f'%np.median(np.abs(v[ok]-P[ok,2])), 'migliore', best)
    e0,dE0,dN0=best
    for dE in np.arange(dE0-10,dE0+10.1,1):
        for dN in np.arange(dN0-10,dN0+10.1,1):
            c=(E+dE-ox)/sx-0.5; r=(N+dN-oy)/sy-0.5
            v=ndimage.map_coordinates(dem,[r,c],order=1,mode='nearest'); ok=v>-1000
            e=np.median(np.abs(v[ok]-P[ok,2]))
            if e<best[0]: best=(e,dE,dN)
    print('fine', best)
print(Transformer.from_crs('EPSG:4326','EPSG:3003',always_xy=True).description)
