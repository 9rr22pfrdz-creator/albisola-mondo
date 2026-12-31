"""Cunette delle strade (gt94): scarto dell'asse dal profilo lisciato su 26 m, via per via, confrontando due versioni. Da lanciare prima di pubblicare ogni volta che cambia il terreno:
    python3 tools/rilievo/cunette.py b18c3b3c ORA      revisione di git, o ORA per i file di adesso
Le celle tagliate da un muro non contano: li' il gioco spacca il terreno di netto e la quota di mezzo non si vede mai."""
import json,subprocess,sys,numpy as np,collections,os
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); T={}
def carica(rev):
    H={}
    if rev=='ORA': 
        for f in os.listdir(R+'/data/t'):
            if f.endswith('.json'): d=json.load(open(R+'/data/t/'+f)); H[(d['i'],d['j'])]=d
        return H
    p=subprocess.run(['git','-C',R,'archive',rev,'data/t'],capture_output=True).stdout
    import tarfile,io
    for m in (t:=tarfile.open(fileobj=io.BytesIO(p))):
        if m.name.endswith('.json'): d=json.load(t.extractfile(m)); H[(d['i'],d['j'])]=d
    return H
def quota(H):
    G={k:np.array(d['h'],float).reshape(81,81)*.05 for k,d in H.items()}
    def f(x,z):
        i=int((x+6800)//200);j=int((z+2800)//200);g=G.get((i,j))
        if g is None: return np.nan
        a=(x+6800-i*200)/2.5;b=(z+2800-j*200)/2.5;i0=min(79,int(a));j0=min(79,int(b));u=a-i0;v=b-j0
        A,B,C,D=g[j0,i0],g[j0,i0+1],g[j0+1,i0],g[j0+1,i0+1]
        return A+(B-A)*u+(C-A)*v if u+v<=1 else D+(C-D)*(1-u)+(B-D)*(1-v)
    f.muro=lambda x,z:(lambda i,j:(g:=G.get((i,j))) is not None and np.ptp(g[(b:=min(79,int((z+2800-j*200)/2.5))):b+2,(a:=min(79,int((x+6800-i*200)/2.5))):a+2])>1.1)(int((x+6800)//200),int((z+2800)//200))
    return f
def vie(H):
    V={}
    for d in H.values():
        for r in d.get('rd',[]):
            n,_,hw=r[0],r[1],r[2]; p=[q for q in r if isinstance(q,list)]
            if p and r[3]==1 or True:
                if p: V[(n,tuple(p[0]))]=(n,hw,np.array(p[0]).reshape(-1,2))
    return list(V.values())
def ruv(f,P,hw):
    L=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]
    if L[-1]<20: return None
    s=np.arange(0,L[-1],1.0); X=np.interp(s,L,P[:,0]);Z=np.interp(s,L,P[:,1]); y=np.array([f(a,b) for a,b in zip(X,Z)])
    if np.isnan(y).any(): return None
    k=np.hanning(27)[1:-1];k/=k.sum(); m=len(k)//2; yp=np.r_[2*y[0]-y[m:0:-1],y,2*y[-1]-y[-2:-m-2:-1]]; l=np.convolve(yp,k,'valid')[:len(y)]
    e=np.abs(y-l); m=[f.muro(a,b) for a,b in zip(X,Z)]; e[np.convolve(np.r_[np.zeros(13),m,np.zeros(13)],np.ones(27),'valid')>0]=0; return s,X,Z,y,e
if __name__=='__main__':
    A,B=sys.argv[1:3]; HA,HB=carica(A),carica(B); fa,fb=quota(HA),quota(HB); O=[]
    for n,hw,P in vie(HB):
        q=ruv(fb,P,hw); w=ruv(fa,P,hw)
        if q is None or w is None: continue
        k=int(q[4].argmax()); O.append((q[4].max(),w[4].max(),float(np.mean(q[4]>.06)),float(np.mean(w[4]>.06)),len(q[0]),n,round(q[1][k]),round(q[2][k])))
    O.sort(reverse=True); tot=sum(o[4] for o in O)
    print('metri',tot,'; con cunetta >6 cm:',A,round(sum(o[3]*o[4] for o in O)),B,round(sum(o[2]*o[4] for o in O)))
    N=[o for o in O if o[0]>o[1]+.05]; print('peggiorate',len(N)); 
    for o in N[:60]: print('%.2f (era %.2f) %4d m  %s  (%d;%d)'%(o[0],o[1],o[4],o[5],o[6],o[7]))
