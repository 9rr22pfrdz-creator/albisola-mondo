import json, os, numpy as np
Z=[(-300,392),(-235,392),(-140,368),(-25,345),(35,395),(100,520),(125,572),(165,690),(215,700),(235,860),(60,900),(-100,915),(-255,905),(-235,850),(-290,690),(-320,560)]
if os.path.exists('contorno.json'): Z=[tuple(p) for p in json.load(open('contorno.json'))]   # una cartella per zona: il suo contorno
def dentro(P,x,z):
    c=False
    for (a,b),(d,e) in zip(P,P[1:]+P[:1]):
        if (b>z)!=(e>z) and x<(d-a)*(z-b)/(e-b)+a: c=not c
    return c
def dist(P,x,z):
    m=1e9
    for (a,b),(d,e) in zip(P,P[1:]+P[:1]):
        t=max(0,min(1,((x-a)*(d-a)+(z-b)*(e-b))/((d-a)**2+(e-b)**2))); m=min(m,((a+t*(d-a)-x)**2+(b+t*(e-b)-z)**2)**.5)
    return m
NET=None
def rete():   # tratti di strada senza autostrada: (ax,az,bx,bz,ay,by,galleria)
    global NET
    if NET is None:
        n=json.load(open('net.json')); L=[]
        for e in n['edges']:
            if 'utostrada' in (n['names'][e[2]] or ''): continue
            p=np.array(e[9],float).reshape(-1,3); L.append(np.c_[p[:-1,:2],p[1:,:2],p[:-1,2],p[1:,2],np.full(len(p)-1,bool(e[7]&2))])
        NET=np.concatenate(L)
    return NET
def strada(x,z):   # (distanza, quota, galleria) della strada piu' vicina
    N=rete(); d=N[:,2:4]-N[:,:2]; t=np.clip(((np.array([x,z])-N[:,:2])*d).sum(1)/np.maximum((d*d).sum(1),1e-6),0,1); r=np.hypot(*(N[:,:2]+t[:,None]*d-[x,z]).T); i=int(r.argmin()); return float(r[i]),float(N[i,4]*(1-t[i])+N[i,5]*t[i]),bool(N[i,6])
if __name__=='__main__':
    tot=0
    for v in json.load(open('pose.json')):
        L=[]; u=None
        for p in v['p']:
            if not(dentro(Z,p[1],p[2]) or dist(Z,p[1],p[2])<30): continue
            if os.path.exists('net.json') and strada(p[1],p[2])[2]: continue   # in galleria non si vede niente
            if u and abs(p[1]-u[1])+abs(p[2]-u[2])<1.2: continue   # fermo: basta uno scatto
            L.append(p[0]); u=p
        open('l_%s.txt'%v['n'],'w').write(' '.join(map(str,L))); tot+=len(L); print(v['n'],len(L),end=' | ')
    print('totale',tot)
