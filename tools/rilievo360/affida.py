# voto di affidabilita' di ogni scatto: quanto gli agganci solidi confermano la sua posizione finale. affida.py esito coppie base -> sfm/affida.pkl {scatto: penalita' in metri per la scelta nelle viste}
import pickle,sys,numpy as np
E=pickle.load(open('sfm/%s.pkl'%sys.argv[1],'rb')); C=pickle.load(open('sfm/%s.pkl'%sys.argv[2],'rb')); B=pickle.load(open('sfm/%s.pkl'%sys.argv[3],'rb')); I={k:i for i,k in enumerate(E['K'])}; IB={k:i for i,k in enumerate(B['K'])}; Q=E['Q'][:,[0,2]]; N=len(Q); L=[]
for c in C:
    if c[4]<30 or c[6]<12: continue
    i,j=I[c[0]],I[c[1]]; t=E['R'][i]@B['R'][IB[c[0]]].T@c[3]; t=t[[0,2]]/np.hypot(t[0],t[2]); d=Q[j]-Q[i]; l=np.hypot(*d); e=abs(d[0]*t[1]-d[1]*t[0]); L.append((i,j,e<.12+.02*l and not ((d@t)<-.3 and l>1),e>.35+.03*l,min(c[4],200)))
ok=np.ones(N)
for _ in range(30):   # il disaccordo pesa sullo scatto meno confermato dei due
    s=np.zeros(N); m=np.zeros(N)
    for i,j,b,g,n in L:
        if b: s[i]+=n*ok[j]; s[j]+=n*ok[i]
        elif g: m[i]+=n*ok[j]; m[j]+=n*ok[i]
    ok=.5*ok+.5*np.clip((s-m)/(s+m+60),0,1)
nb=np.bincount(E['cam'],E['vivo'],N); v=ok*np.clip(nb/40,0,1); pen=np.where(v>.45,0,np.where(v>.25,4,12)); print('affidabili',(pen==0).sum(),'cosi cosi',(pen==4).sum(),'dubbi',(pen==12).sum()); import collections
print('zone coi dubbi',collections.Counter((int(q[0]//36*36),int(q[1]//30*30)) for q in Q[pen==12]).most_common(20)); pickle.dump({k:float(p) for k,p in zip(E['K'],pen)},open('sfm/affida.pkl','wb'))
