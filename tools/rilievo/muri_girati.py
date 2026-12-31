#!/usr/bin/env python3
"""Muri di sostegno disegnati al contrario nella carta regionale (gt88): confronta la cima con le quote misurate dei due lati (strade, ferrovia, punti al suolo), poi col versante del terreno di partenza (gt87, da git).
Quelli dove le due prove concordano vanno in GIRATI di tools/terreno.py. Uso: python3 tools/rilievo/muri_girati.py"""
import sys, os, math,numpy as np; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import terreno as T, shapely
from shapely.geometry import *; from shapely import STRtree
I=T.I; Z=(-1700,-1900,800,1000)
P=[(o[0],o[1],o[3],'q') for o in I.cerca(*Z,S=-1)[0] if o[5]=='punto']
for n in ('aree_str','misto','ferrovia'):
    for e in I.carta(n):
        c=e['geometry']['coordinates']; ty=e['geometry']['type']
        for r in I.anelli([c] if ty=='LineString' else c):
            q=[(*I.mx(a[0],a[1]),a[2]) for a in r if len(a)>2]
            if len(q)<2 or not any(Z[0]<a[0]<Z[2] and Z[1]<a[1]<Z[3] for a in q): continue
            pol=None
            if n!='ferrovia' and len(q)>3:
                pol=Polygon([a[:2] for a in q]).buffer(0)
            for a,b in zip(q,q[1:]):
                l=math.dist(a[:2],b[:2])
                if l<.3: continue
                nx,nz=-(b[1]-a[1])/l,(b[0]-a[0])/l
                for k in range(max(1,int(l//4))):
                    t=(k+.5)/max(1,int(l//4)); x,z,y=(a[i]+(b[i]-a[i])*t for i in range(3))
                    if pol is not None:
                        s=1 if pol.contains(Point(x+nx*.7,z+nz*.7)) else -1; x+=nx*.7*s; z+=nz*.7*s
                    P.append((x,z,y,n))
U=T.Muri(Z); A=np.array([p[:3] for p in P]); pt=shapely.points(A[:,:2]); TP=STRtree(pt); out=[]
for l,y,t in U.M:
    d0=np.r_[0,np.cumsum([math.dist(a,b) for a,b in zip(l.coords,l.coords[1:])])]; S,G=[],[]
    for i in TP.query(l,predicate='dwithin',distance=7):
        x,z,h=A[i]; d=l.project(pt[i]); o=l.interpolate(d); e=math.dist((x,z),(o.x,o.y))
        if e<.25: continue
        if d<.3 or d>l.length-.3: continue
        n=np.array([x-o.x,z-o.y])/e; qx=o.x+n[0]*.15; qz=o.y+n[1]*.15
        if len(U.T.query(LineString([(qx,qz),(x,z)]),predicate='intersects')): continue
        a=l.interpolate(max(0,d-.2)); b=l.interpolate(min(l.length,d+.2)); cr=(b.x-a.x)*(z-o.y)-(b.y-a.y)*(x-o.x)
        (S if cr>0 else G).append(h-float(np.interp(d,d0,y)))
    m=lambda v: round(float(np.median(v)),1) if v else None
    out.append((l,y,t,m(S),len(S),m(G),len(G)))
ok=sum(1 for o in out if o[3] is not None and o[3]>-1 ); print('muri',len(out),'sopra confermato',ok,'sotto confermato',sum(1 for o in out if o[5] is not None and o[5]<-1))
for l,y,t,s,ns,g,ng in out:
    if s is not None and s<-1.2 and (g is None or g>s+.8): print(round(l.length),'m',[(round(a),round(b)) for a,b in l.coords][:6],'cima',round(y[0],1),round(y[-1],1),'| sopra',s,ns,'| sotto',g,ng,t[:12])
print('=== versante gt87')
import json,subprocess
C={}
def h87(x,z):
    i,j=int((x+6800)//200),int((z+2800)//200)
    if (i,j) not in C:
        r=subprocess.run(['git','-C',os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'),'show',f'ddf4a2be:data/t/{i}_{j}.json'],capture_output=True).stdout; C[i,j]=json.loads(r) if r else None
    t=C[i,j]
    if not t: return None
    c,r=min(79,int((x-t['ox'])/2.5)),min(79,int((z-t['oz'])/2.5)); f,g=(x-t['ox'])/2.5-c,(z-t['oz'])/2.5-r; h=t['h']; q=lambda a,b:h[b*81+a]*.05
    return (q(c,r)*(1-f)+q(c+1,r)*f)*(1-g)+(q(c,r+1)*(1-f)+q(c+1,r+1)*f)*g
for l,y,t,s,ns,g,ng in out:
    if not(s is not None and s<-1.2 and (g is None or g>s+.8)) or s<-20: continue
    a=[];b=[]
    for k in range(9):
        d=l.length*(k+.5)/9; p=l.interpolate(d); u,v=l.interpolate(max(0,d-.3)),l.interpolate(min(l.length,d+.3)); L=math.dist((u.x,u.y),(v.x,v.y)) or 1; n=(-(v.y-u.y)/L,(v.x-u.x)/L)
        q=h87(p.x+n[0]*7,p.y+n[1]*7),h87(p.x-n[0]*7,p.y-n[1]*7)
        if None not in q: a.append(q[0]-q[1])
    if a and np.median(a)<-.5: print('GIRATO?',round(l.length),'m',tuple(round(v) for v in l.interpolate(.5,normalized=True).coords[0]),'dislivello',round(float(np.median(a)),1),'sopra',s,ns,'sotto',g,ng)
