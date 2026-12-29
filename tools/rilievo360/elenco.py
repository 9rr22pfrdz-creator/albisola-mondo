import json
Z=[(-300,392),(-235,392),(-140,368),(-25,345),(35,395),(100,520),(125,572),(165,690),(215,700),(235,860),(60,900),(-100,915),(-255,905),(-235,850),(-290,690),(-320,560)]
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
if __name__=='__main__':
    tot=0
    for v in json.load(open('pose.json')):
        L=[]; u=None
        for p in v['p']:
            if not(dentro(Z,p[1],p[2]) or dist(Z,p[1],p[2])<30): continue
            if u and abs(p[1]-u[1])+abs(p[2]-u[2])<1.2: continue   # fermo: basta uno scatto
            L.append(p[0]); u=p
        open('l_%s.txt'%v['n'],'w').write(' '.join(map(str,L))); tot+=len(L); print(v['n'],len(L),end=' | ')
    print('totale',tot)
