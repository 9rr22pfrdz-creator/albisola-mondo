# rete delle pose: GPS + facciate + agganci sul terreno, minimi quadrati robusti
from viste import *
K=sorted(POSE); ID={k:i for i,k in enumerate(K)}; N=len(K); V=sorted(set(k[0] for k in K))
G=np.array([POSE[k][1:3] for k in K],float); H=np.array([POSE[k][3] for k in K])
CP=[c for c in json.load(open('coppie3.json')) if c[8]>=10 and c[8]/c[9]>.1]
YW=[y for y in json.load(open('yaw.json')) if y[5]>1.7]
gl={v:np.median([y[4] for y in YW if y[0]==v]) for v in V}; c0=json.load(open('corr0.json')) if os.path.exists('corr0.json') else json.load(open('corr.json')); json.dump(c0,open('corr0.json','w'))
yaw=np.array([CORR['%s_%d'%k][2] for k in K]); pos=G+np.array([CORR['%s_%d'%k][:2] for k in K]); alt={v:ALTV[v]/1.65 for v in V}
YR=yaw.copy(); W=np.ones(len(CP)); WY=np.ones(len(YW))
for it in range(25):
    # incognite: dx,dz,da per scatto, dk per video
    n=3*N+len(V); A=np.zeros((n,n)); b=np.zeros(n)
    def riga(ix,co,r,w):
        ix=np.array(ix); co=np.array(co,float); A[np.ix_(ix,ix)]+=w*np.outer(co,co); b[ix]+=w*co*r
    for i,k in enumerate(K):
        for e in (0,1): riga([3*i+e],[1],G[i,e]-pos[i,e],1/2.5**2)
        riga([3*i+2],[1],np.radians(gl[k[0]])-yaw[i],1/np.radians(6)**2)
        if i+1<N and K[i+1][0]==k[0]:
            dn=K[i+1][1]-k[1]
            if dn<=8:
                for e in (0,1): riga([3*i+3+e,3*i+e],[1,-1],(G[i+1,e]-G[i,e])-(pos[i+1,e]-pos[i,e]),1/(.3*dn**.5)**2)
                riga([3*i+5,3*i+2],[1,-1],-(yaw[i+1]-yaw[i]),1/np.radians(1.2*dn**.5)**2)
    for q,y in enumerate(YW): 
        if (y[0],y[1]) in ID: i=ID[y[0],y[1]]; r=np.radians(y[4])-yaw[i]; WY[q]=1/(1+(r/np.radians(4))**2); riga([3*i+2],[1],r,WY[q]/np.radians(3.5)**2)
    E=[]
    for q,c in enumerate(CP):
        i,j=ID[c[0],c[1]],ID[c[2],c[3]]; h=H[i]+yaw[i]; S=np.array([np.cos(h),np.sin(h)]); F=np.array([np.sin(h),-np.cos(h)]); v=V.index(c[0]); t=c[5]; k=alt[c[0]]
        # misura: pj-pi = k*(tx*S+ty*F) ; derivata rispetto a h: S'=(-sin,cos)=-F... 
        m=k*(t[0]*S+t[1]*F); dm=k*(t[0]*np.array([-np.sin(h),np.cos(h)])+t[1]*np.array([np.cos(h),np.sin(h)])); r=m-(pos[j]-pos[i]); e=np.hypot(*r); E.append(e); W[q]=1/(1+(e/.35)**2); w=W[q]/.12**2
        for a in (0,1): riga([3*j+a,3*i+a,3*i+2,3*N+v],[1,-1,-dm[a],-m[a]/k],r[a],w)
        rr=-np.radians(c[6])-((H[j]+yaw[j])-(H[i]+yaw[i])); rr=(rr+np.pi)%(2*np.pi)-np.pi; riga([3*j+2,3*i+2],[1,-1],rr,W[q]/np.radians(.7)**2)
    for v,n_ in enumerate(V): riga([3*N+v],[1],2.0/1.65-alt[n_],1/.05**2)
    x=np.linalg.solve(A+np.eye(n)*1e-6,b); pos+=x[:3*N].reshape(-1,3)[:,:2]; yaw+=x[:3*N].reshape(-1,3)[:,2]
    for v,n_ in enumerate(V): alt[n_]+=x[3*N+v]
E=np.array(E); print('coppie',len(CP),'scarto mediano',np.median(E).round(3),'buone (<0,3 m)',(E<.3).sum(),'di cui fra passaggi',sum(e<.3 and (c[0]!=c[2] or c[3]-c[1]>15) for e,c in zip(E,CP)))
print('altezze',{v:round(a*1.65,2) for v,a in alt.items()}); d=pos-G; print('spostamento medio dal GPS',np.percentile(np.hypot(*d.T),[50,90,100]).round(2)); print('direzioni',{v:np.percentile([np.degrees(yaw[i]) for i,k in enumerate(K) if k[0]==v],[5,50,95]).round(1).tolist() for v in V})
json.dump({'%s_%d'%k:[float(d[i,0]),float(d[i,1]),float(yaw[i])] for i,k in enumerate(K)},open('corr.json','w')); json.dump({v:a*1.65 for v,a in alt.items()},open('alt.json','w'))
