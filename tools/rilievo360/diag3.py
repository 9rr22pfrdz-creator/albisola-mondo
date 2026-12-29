# le coppie di scatti agganciate (solide) contro le posizioni finali: quanto spostate di traverso; e scatti vicini senza nessun legame buono
import pickle,sys,numpy as np,collections
E=pickle.load(open('sfm/%s.pkl'%sys.argv[1],'rb')); B=pickle.load(open('sfm/%s.pkl'%sys.argv[2],'rb')); C=pickle.load(open('sfm/%s.pkl'%sys.argv[3],'rb')); I={k:i for i,k in enumerate(E['K'])}; IB={k:i for i,k in enumerate(B['K'])}
Q=E['Q'][:,[0,2]]; nb=np.bincount(E['cam'],E['vivo'],len(Q)); bad=[]; ok=0; leg=collections.defaultdict(int)
for c in C:
    if c[4]<35 or c[6]<15: continue
    i,j=I[c[0]],I[c[1]]; Da=E['R'][i]@B['R'][IB[c[0]]].T; t=Da@c[3]; t=t[[0,2]]/np.hypot(t[0],t[2]); d=Q[j]-Q[i]; l=np.hypot(*d); e=abs(d[0]*t[1]-d[1]*t[0]); giu=(d@t)<-.3
    if e>.35+.03*l or giu and l>1: bad.append((round(float(e),1),round(float(l),1),c[4],c[0],c[1],np.round((Q[i]+Q[j])/2).astype(int).tolist()))
    else: ok+=1; leg[i]+=1; leg[j]+=1
print('coppie solide in accordo',ok,'in disaccordo',len(bad)); G=collections.Counter((b[5][0]//36*36,b[5][1]//30*30) for b in bad); print('dove',G.most_common(25))
for b in sorted(bad,key=lambda b:-b[0]*min(b[2],150))[:25]: print(b)
s=[(E['K'][i],np.round(Q[i]).astype(int).tolist(),int(nb[i])) for i in range(len(Q)) if leg[i]==0]; print('scatti senza legami solidi',len(s)); print(collections.Counter((q[1][0]//36*36,q[1][1]//30*30) for q in s).most_common(30))
