import pickle, numpy as np, viste
E=pickle.load(open('sfm/esito5.pkl','rb')); print({k:(getattr(v,'shape',None) or type(v).__name__) for k,v in E.items()})
K=E['K']; Q=E['Q']; nb=np.bincount(E['cam'],E['vivo'],len(K)).astype(int)
# gruppi: componenti di scatti che condividono punti vivi
import collections
p={}
def f(a):
    while p.setdefault(a,a)!=a: p[a]=p[p[a]]; a=p[a]
    return a
viv=E['vivo'].astype(bool); cam=E['cam'][viv]; pt=E['tr'][viv]
o=np.argsort(pt); cam,pt=cam[o],pt[o]; W=collections.Counter()
i=0
while i<len(pt):
    j=i
    while j<len(pt) and pt[j]==pt[i]: j+=1
    c=sorted(set(cam[i:j]))
    for a in range(len(c)):
        for b in range(a+1,len(c)): W[c[a],c[b]]+=1
    i=j
for (a,b),n in W.items():
    if n>=12: p[f(a)]=f(b)
G=np.array([f(i) for i in range(len(K))]); cont=collections.Counter(G); print(cont.most_common(8))
g0=np.array([viste.POSE[k][:3] if hasattr(viste.POSE[k],'__len__') else 0 for k in K],float)
print('forma POSE',np.round(viste.POSE[K[0]],2).tolist()[:9] if True else '')
sel=[i for i in range(len(K)) if -75<Q[i][0]<15 and 600<Q[i][2]<760]
sel.sort(key=lambda i:K[i])
prec=None
for i in sel:
    s='' if prec is None or K[prec][0]!=K[i][0] or K[i][1]-K[prec][1]>3 else 'passo %.1f gps %.1f'%(np.hypot(*(Q[i]-Q[prec])[[0,2]]),np.hypot(*(g0[i]-g0[prec])[[0,2]]) if g0.shape[1]>2 else 0)
    print(K[i],'g',G[i],'n',nb[i],np.round(Q[i][[0,2]],1),'gps',np.round(g0[i],1),s); prec=i
