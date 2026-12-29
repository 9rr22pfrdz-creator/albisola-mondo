from schede import *
from multiprocessing import Pool
R=7.; PPM=25
def suolo_loc(k,alt=1.65,O=None,c=None):
    # suolo nel riferimento (centro O, direzione c) in metri
    n,f=k; P,c0,_=camera(n,f); c=c0 if c is None else c; O=P[[0,2]] if O is None else O
    x,y=np.meshgrid(np.arange(-R,R,1/PPM),np.arange(R,-R,-1/PPM)); F=np.array([np.sin(c),-np.cos(c)]); S=np.array([np.cos(c),np.sin(c)])
    wx=O[0]+x*S[0]+y*F[0]-P[0]; wz=O[1]+x*S[1]+y*F[1]-P[2]; o=colora(n,f,np.stack([wx,np.full(x.shape,-alt),wz],-1)); r=np.hypot(wx,wz)
    fx=wx*np.sin(c0)-wz*np.cos(c0); sx=wx*np.cos(c0)+wz*np.sin(c0); m=((abs(sx)>1.35)|(abs(fx)>3.0))&(r<8.5)&(abs(fx)<6.5); return o,m
def coppia(t):
    n,a,b=t; A=POSE[n,a]; B=POSE[n,b]; pa=np.array(A[1:3]); pb=np.array(B[1:3]); d=np.hypot(*(pb-pa))
    if not 1.5<d<9.5: return None
    c=A[3]+CORR['%s_%d'%(n,a)][2]; O=(pa+pb)/2; Q=None
    ia,ma=suolo_loc((n,a),1.65,O,c); ib,mb=suolo_loc((n,b),1.65,O,c); m=ma&mb
    if m.sum()<4000: return None
    f=lambda o:(lambda g:(g-cv2.GaussianBlur(g,(0,0),12)))(cv2.GaussianBlur(cv2.cvtColor(o,cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),1))
    ga,gb=f(ia),f(ib); best=(-1,0,0,0); h,w=ga.shape
    s=int(2.2*PPM); T=np.zeros((h+2*s,w+2*s),np.float32); T[s:-s,s:-s]=np.clip(gb,-60,60)*mb; TM=np.zeros_like(T); TM[s:-s,s:-s]=mb
    X=np.clip(ga,-60,60)*ma; num=cv2.filter2D  # correlazione normalizzata con maschera via FFT
    fa=np.fft.rfft2(X,T.shape); fam=np.fft.rfft2(ma.astype(np.float32),T.shape); fb=np.fft.rfft2(T); fbm=np.fft.rfft2(TM); cc=lambda p,q:np.fft.irfft2(np.conj(p)*q,T.shape)[:2*s+1,:2*s+1]
    N=cc(fam,fbm); C=cc(fa,fb); ea=cc(np.fft.rfft2(X*X,T.shape),fbm); eb=cc(fam,np.fft.rfft2(T*T)); q=C/np.sqrt(np.maximum(ea*eb,1))*(N>2500); y,x=np.unravel_index(q.argmax(),q.shape); dx,dy=(x-s)/PPM,-(y-s)/PPM   # b va spostato di -(dx,dy)
    q2=q.copy(); q2[max(0,y-8):y+9,max(0,x-8):x+9]=0; return n,a,b,round(float(d),2),round(dx,2),round(dy,2),round(float(q.max()),3),round(float(q.max()/max(q2.max(),1e-3)),2)
if __name__=='__main__':
    T=[]
    for n in sorted(set(k[0] for k in POSE)):
        F=sorted(k[1] for k in POSE if k[0]==n); T+=[(n,a,b) for a,b in zip(F,F[1:]) if b-a<=2]
    with Pool(7) as p: A=[x for x in p.map(coppia,T,chunksize=4) if x]
    json.dump(A,open('coppie.json','w')); print(len(T),len(A))
    for n in sorted(set(a[0] for a in A)):
        B=[a for a in A if a[0]==n and a[6]>.3 and a[7]>1.25]; k=np.array([(a[3]-a[5])/a[3] for a in B]); print(n,len([a for a in A if a[0]==n]),'buone',len(B),'scala',np.percentile(k,[10,25,50,75,90]).round(3) if len(B) else '', 'lat',np.median([a[4] for a in B]) if B else '')
