# pannelli del suolo da ricalcare: 24 x 20 m, 64 pixel al metro, griglia ogni 2 m
from schede import *
import sys
RAG=11.
def tinta():
    # guadagno per canale di ogni scatto: asfalto grigio neutro ovunque
    if os.path.exists('tinta.json'): return json.load(open('tinta.json'))
    from aggancia2 import locale
    O={}
    for k in PK:
        o,m=locale(k); p=o[(m>0)].reshape(-1,3).astype(float); s=p.max(1)-p.min(1); l=p.mean(1); q=p[(l>50)&(l<170)&(s<np.percentile(s,60))]; c=np.median(q,0) if len(q)>500 else np.array([120.]*3); O['%s_%d'%k]=(c.mean()/c*min(1.35,max(.75,125/c.mean()))).round(3).tolist()+[float(c.max()/c.min())]
    json.dump(O,open('tinta.json','w')); return O
TI=tinta()
def suolo_da(x,z,k):
    P,c,_=camera(*k); X=x-P[0]; Y=z-P[2]; f=X*np.sin(c)-Y*np.cos(c); s=X*np.cos(c)+Y*np.sin(c); r=np.hypot(X,Y); auto=(s>-.7)&(s<3.9)&(f>-4.6)&(f<4.4); return X,Y,r+np.abs(f)*.5+auto*60+(r>RAG)*1e9
def mosaico(x0,z0,w,h,ppm,salta=0):
    # salta=1: per ogni punto il secondo scatto migliore (per vedere sotto le auto)
    x,z=np.meshgrid(np.arange(x0,x0+w,1/ppm),np.arange(z0,z0+h,1/ppm)); L=[]
    for k in PK:
        P,_,_=camera(*k)
        if x0-RAG<P[0]<x0+w+RAG and z0-RAG<P[2]<z0+h+RAG: L.append(k)
    if not L: return None,0
    xs,zs=x[::4,::4],z[::4,::4]; Q=np.stack([suolo_da(xs,zs,k)[2]+(TI['%s_%d'%k][3]-1.05)*8 for k in L]); o=np.argsort(Q,0); sc=o[min(salta,len(L)-1)]; va=np.take_along_axis(Q,sc[None],0)[0]; sc=np.where(va>1e8,-1,sc); S=cv2.resize(sc.astype(np.int16),(x.shape[1],x.shape[0]),interpolation=cv2.INTER_NEAREST); out=np.full(x.shape+(3,),235,np.uint8)
    for i,k in enumerate(L):
        m=S==i
        if not m.any(): continue
        jj,ii=np.where(m); a,b,d,e=jj.min(),jj.max()+1,ii.min(),ii.max()+1; m=m[a:b,d:e]; X,Y,_=suolo_da(x[a:b,d:e],z[a:b,d:e],k); c=colora(*k,np.stack([X,np.full(X.shape,-ALTV.get(k[0],1.65)),Y],-1))[m]; out[a:b,d:e][m]=np.clip(c*np.array(TI['%s_%d'%k][:3]),0,255)
    return out,float((S>=0).mean())
def griglia(o,x0,z0,w,h,ppm,passo=2):
    f=cv2.FONT_HERSHEY_SIMPLEX
    for id in PAL:
        r=BB[id]
        if r[:,0].max()>x0 and r[:,0].min()<x0+w and r[:,1].max()>z0 and r[:,1].min()<z0+h:
            cv2.polylines(o,[((r-[x0,z0])*ppm).astype(np.int32)],True,(0,0,255),2); c=r.mean(0)
    for a in np.arange(np.ceil(x0/passo)*passo,x0+w,passo): p=int((a-x0)*ppm); o[::6,p]=(255,120,0); cv2.putText(o,'%g'%a,(p+2,12),f,.45,(255,0,0),1); cv2.putText(o,'%g'%a,(p+2,o.shape[0]//2),f,.4,(255,0,0),1)
    for a in np.arange(np.ceil(z0/passo)*passo,z0+h,passo): p=int((a-z0)*ppm); o[p,::6]=(255,120,0); cv2.putText(o,'%g'%a,(1,p-2),f,.45,(255,0,0),1); cv2.putText(o,'%g'%a,(o.shape[1]//2,p-2),f,.4,(255,0,0),1)
    return o
if __name__=='__main__':
    n,x0,z0=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]); w,h,ppm=24,20,64
    for s in (0,1):
        o,c=mosaico(x0,z0,w,h,ppm,s); cv2.imwrite('%s_%d.jpg'%(n,s),griglia(o,x0,z0,w,h,ppm),[1,88]); print(c)
