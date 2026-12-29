import pickle,sys,numpy as np,viste,collections
for nome in sys.argv[1:]:
    E=pickle.load(open('sfm/%s.pkl'%nome,'rb')); K=E['K']; D=np.array([E['Q'][i][[0,2]]-np.array(viste.POSE[k][1:3]) for i,k in enumerate(K)]); P=E['Q'][:,[0,2]]
    C=collections.defaultdict(lambda:collections.defaultdict(list))
    for i,k in enumerate(K): C[int(P[i][1]//60)*60,int(P[i][0]//60)*60][k[0]].append(D[i])
    xs=sorted({c[1] for c in C}); zs=sorted({c[0] for c in C}); print(nome,'scarto medio dal GPS (est,sud) mediando i passaggi; fra parentesi quanti passaggi')
    print('      '+''.join('%13d'%x for x in xs))
    for z in zs: print('%5d '%z+''.join('%13s'%('%.1f,%.1f(%d)'%(*np.mean([np.median(v,0) for v in C[z,x].values()],0),len(C[z,x])) if (z,x) in C else '') for x in xs))
    s=[(K[i],K[i+1],round(float(np.hypot(*(P[i+1]-P[i]))-np.hypot(*(np.array(viste.POSE[K[i+1]][1:3])-np.array(viste.POSE[K[i]][1:3])))),1)) for i in range(len(K)-1) if K[i][0]==K[i+1][0] and K[i+1][1]-K[i][1]==1]; s=[x for x in s if abs(x[2])>6]; print('salti oltre 6 m rispetto al GPS',len(s),[(a[0][-6:],a[1],v) for a,b,v in s][:30])
