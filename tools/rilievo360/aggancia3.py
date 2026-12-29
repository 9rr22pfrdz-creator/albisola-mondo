from schede import *
from multiprocessing import Pool
R=10.; PPM=40
def locale(k):
    n,f=k; P,c,_=camera(n,f); x,y=np.meshgrid(np.arange(-R,R,1/PPM),np.arange(R,-R,-1/PPM)); F=np.array([np.sin(c),-np.cos(c)]); S=np.array([np.cos(c),np.sin(c)])
    o=colora(n,f,np.stack([x*S[0]+y*F[0],np.full(x.shape,-1.65),x*S[1]+y*F[1]],-1)); m=(((x<-1.6)|(x>2.6)|(abs(y)>3.2))&(np.hypot(x,y)<9.5)).astype(np.uint8)*255; return o,m
def punti(k):
    f='punti2/%s_%d.npz'%k
    if os.path.exists(f): d=np.load(f); return d['p'],d['d']
    o,m=locale(k); g=cv2.createCLAHE(3,(8,8)).apply(cv2.cvtColor(o,cv2.COLOR_BGR2GRAY)); p,d=cv2.SIFT_create(5000,3,.02).detectAndCompute(g,m); xy=np.array([[q.pt[0]/PPM-R,R-q.pt[1]/PPM] for q in p],np.float32); np.savez(f,p=xy,d=d); return xy,d
def coppia(t):
    a,b=t; pa,da=punti(a); pb,db=punti(b); M=cv2.BFMatcher().knnMatch(da,db,k=2); G=[m for m,n in M if m.distance<.88*n.distance]
    if len(G)<12: return None
    A=np.array([pa[m.queryIdx] for m in G]); B=np.array([pb[m.trainIdx] for m in G]); pA=(np.array(POSE[a][1:3])+CORR['%s_%d'%a][:2])/1.0; pB=np.array(POSE[b][1:3])+CORR['%s_%d'%b][:2]; ca=camera(*a)[1]; cb=camera(*b)[1]; F=np.array([np.sin(ca),-np.cos(ca)]); S=np.array([np.cos(ca),np.sin(ca)]); kf=1.65/ALTV[a[0]]; g=np.array([(pB-pA)@S,(pB-pA)@F])*kf; dg=np.hypot(*g)
    # solo accoppiamenti compatibili col GPS entro 4 m; poi rotazione+spostamento (RANSAC)
    r0=-(cb-ca); Rb=lambda r:np.array([[np.cos(r),-np.sin(r)],[np.sin(r),np.cos(r)]]); q=A-B@Rb(r0).T; ok=np.hypot(*(q-g).T)<1.7; A,B=A[ok],B[ok]
    if len(A)<8: return None
    rng=np.random.default_rng(1); best=(0,)
    for _ in range(1500):
        i,j=rng.integers(0,len(A),2); u=A[j]-A[i]; v=B[j]-B[i]; lu=np.hypot(*u); lv=np.hypot(*v)
        if lu<1.2 or abs(lu/max(lv,.01)-1)>.05: continue
        r=np.arctan2(u[1],u[0])-np.arctan2(v[1],v[0]); r=(r+np.pi)%(2*np.pi)-np.pi
        if abs((r-r0+np.pi)%(2*np.pi)-np.pi)>.2: continue
        T=A[i]-B[i]@Rb(r).T; e=np.hypot(*(B@Rb(r).T+T-A).T); n=(e<.1).sum()
        if n>best[0]: best=(n,r,T,e<.1)
    if best[0]<8: return None
    n,r,T,k=best; a0=A[k]; b0=B[k]; ma,mb=a0.mean(0),b0.mean(0); H=(b0-mb).T@(a0-ma); r=np.arctan2(H[0,1]-H[1,0],H[0,0]+H[1,1]); T=ma-mb@Rb(r).T; ext=np.ptp(a0,0)
    return a[0],a[1],b[0],b[1],round(float(dg),2),[round(float(x),3) for x in T],round(float(np.degrees(r)),2),round(float(np.degrees((r-r0+np.pi)%(2*np.pi)-np.pi)),2),int(n),len(A),[round(float(x),1) for x in ext],[round(float(x),3) for x in g]
if __name__=='__main__':
    os.makedirs('punti2',exist_ok=True); K=sorted(POSE); T=[]
    P=np.array([POSE[k][1:3] for k in K])+np.array([CORR['%s_%d'%k][:2] for k in K])
    for i,k in enumerate(K):
        for j in range(i+1,len(K)):
            d=np.hypot(*(P[i]-P[j]))
            if K[j][0]==k[0] and K[j][1]-k[1]<=2 and d>1 and d<17 or d<9 and (K[j][0]!=k[0] or K[j][1]-k[1]>15): T.append((k,K[j]))
    print(len(T),flush=True)
    with Pool(7) as p: p.map(punti,K,chunksize=8); A=[x for x in p.map(coppia,T,chunksize=8) if x]
    json.dump(A,open('coppie3.json','w')); print(len(A))
    for v in sorted(set(a[0] for a in A)):
        B=[a for a in A if a[0]==v==a[2] and a[3]-a[1]<=2 and a[8]>=14 and a[4]>4]; k=np.array([a[4]/np.hypot(*a[5]) for a in B]); print(v,'coppie di fila',len([a for a in A if a[0]==v==a[2] and a[3]-a[1]<=2]),'buone',len(B),'fattore',np.percentile(k,[10,25,50,75,90]).round(3),'altezza',round(1.65*np.median(k),2),'angolo',np.percentile([a[7] for a in B],[10,50,90]))
    print('fra passaggi diversi',len([a for a in A if a[0]!=a[2] or a[3]-a[1]>15]))
