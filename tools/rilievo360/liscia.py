# errore di direzione scatto per scatto: mediana pesata su una finestra di scatti vicini
from viste import *
R=json.load(open('yaw.json')); O={}
for v in sorted(set(k[0] for k in POSE)):
    F=np.array(sorted(k[1] for k in POSE if k[0]==v)); r=[(x[1],x[4],x[5]-1) for x in R if x[0]==v and x[5]>1.5]; f=np.array([x[0] for x in r]); g=np.array([x[1] for x in r],float); w=np.array([x[2] for x in r]); o=np.argsort(g); glob=g[o][np.searchsorted(np.cumsum(w[o]),w.sum()/2)]; D=[]
    for q in F:
        k=w*np.exp(-((f-q)/5.)**2); gg=np.append(g,glob); kk=np.append(k,1.5); s=np.argsort(gg); m=gg[s][np.searchsorted(np.cumsum(kk[s]),kk.sum()/2)]; D.append(m); O['%s_%d'%(v,q)]=[0,0,float(np.radians(m))]
    print(v,len(r),'globale',glob,'per scatto',np.percentile(D,[5,25,50,75,95]),'scarto residuo',np.median([abs(x[1]-np.degrees(O['%s_%d'%(v,x[0])][2])) for x in r]))
json.dump(O,open('corr.json','w'))
