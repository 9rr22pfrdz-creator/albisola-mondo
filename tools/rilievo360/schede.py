import sys
from viste import *
BB={k:np.array(b['r']).reshape(-1,2) for k,b in PAL.items()}
CE={k:(r.mean(0),np.hypot(*(r-r.mean(0)).T).max()) for k,r in BB.items()}
PK=sorted(POSE); PP=np.array([[POSE[k][1],POSE[k][2]] for k in PK])+np.array([CORR.get('%s_%d'%k,(0,0,0))[:2] for k in PK])
def taglia(p,q,r):
    # il segmento p-q attraversa il poligono r?
    d=q-p; a=r; b=np.roll(r,-1,0); e=b-a; den=d[0]*e[:,1]-d[1]*e[:,0]; den=np.where(abs(den)<1e-9,1e-9,den); w=a-p; t=(w[:,0]*e[:,1]-w[:,1]*e[:,0])/den; u=(w[:,0]*d[1]-w[:,1]*d[0])/den; return bool(((t>.01)&(t<.97)&(u>=0)&(u<=1)).any())
KK=[k for k in CE if PAL[k]['y1']-PAL[k]['y0']>2.5]; KC=np.array([CE[k][0] for k in KK]); KR=np.array([CE[k][1] for k in KK])
def coperto(p,q,io,alto=0):
    d=q-p; l=d@d; v=KC-p; t=np.clip(v@d/l,0,1); m=np.where(((v-t[:,None]*d)**2).sum(1)<KR*KR)[0]
    return any(KK[j]!=io and taglia(p,q,BB[KK[j]]) for j in m)
def scatti(b,L,n=1):
    # scatti che vedono il lato, dal migliore
    i,a,c,l,u,nn=L; m=(a+c)/2; v=PP-m; d=v@nn; s=np.abs(v@u); h=b['y1']-b['y0']; ok=np.where((d>2.5)&(d<45)&(s<l/2+d*1.6))[0]; V=[]
    for j in ok:
        ang=np.degrees(np.arctan2(max(0,s[j]-l*.25),d[j])); p=ang/30+abs(np.log(d[j]/max(6,min(20,h*.8))))+(POSE[PK[j]][9]>1/250)*.3
        V.append((p,j))
    V.sort(); O=[]
    for p,j in V[:25]:
        P=PP[j]; vis=sum(not coperto(P,a+(c-a)*t+nn*.2,b['id']) for t in (.08,.3,.5,.7,.92))
        if vis>=3: O.append((round(p+(5-vis)*.35,2),j,vis))
    O.sort(); S=[]
    for o in O:
        if all(np.hypot(*(PP[o[1]]-PP[q[1]]))>4 for q in S): S.append(o)
        if len(S)>=n: break
    return S
GIRO={}
def togli(j): CORR.pop('%s_%d'%PK[j],None)
def gira(j,b,L):
    # errore di direzione: le file orizzontali della facciata devono tornare orizzontali e gli spigoli in piedi
    i,a,c,l,u,nn=L; k='%s_%d'%PK[j]; q=(j,b['id'],i)
    if q not in GIRO:
        best=(-1,0); y0,y1=b['y0']+1,b['y0']+min(b['y1']-b['y0'],14)
        for passo,intorno in ((2,range(-5,6)),(.5,range(-3,4))):
            c0=best[1]
            for h in intorno:
                g=c0+h*passo; CORR[k]=(0,0,np.radians(g)); o=cv2.cvtColor(piano(*PK[j],a,u,0,l,y0,y1,14),cv2.COLOR_BGR2GRAY).astype(np.float32); o=cv2.GaussianBlur(o,(0,0),1)
                gy=np.abs(cv2.Sobel(o,cv2.CV_32F,0,1)); gx=np.abs(cv2.Sobel(o,cv2.CV_32F,1,0)); p=gy.mean(1).std()/(gy.mean()+1)*(1-abs(g)*.008)
                if p>best[0]: best=(p,g)
        GIRO[q]=best[1]
    CORR[k]=(0,0,np.radians(GIRO[q]))
def insieme(b,L,j,w=760,h=560):
    # vista d'insieme col palazzo in mezzo
    i,a,c,l,u,nn=L; m=(a+c)/2; P=PP[j]; d=m-P; az=np.arctan2(d[0],-d[1]); D=np.hypot(*d); H=b['y1']-b['y0']; fov=np.degrees(2*np.arctan(max(l*.75,H*.8)/max(4,D)))+12; o,F=vista(*PK[j],az,min(115,max(50,fov)),w,h,.3); cv2.putText(o,'insieme %s_%d dist %.0f'%(PK[j][0][4:],PK[j][1],D),(8,20),0,.55,(0,0,200),1); return o
def lontano(b,L,escl):
    i,a,c,l,u,nn=L; m=(a+c)/2; v=PP-m; d=v@nn; r=np.hypot(*v.T); H=b['y1']-b['y0']; V=[]
    for j in np.where((d>3)&(r<60)&(d/np.maximum(r,1)>.3))[0]:
        if j in escl: continue
        V.append((abs(np.log(r[j]/max(14,H*1.4)))+(1-d[j]/r[j])*.8,j))
    V.sort(); O=[]
    for p,j in V[:30]:
        if sum(not coperto(PP[j],a+(c-a)*t+nn*.2,b['id']) for t in (.1,.5,.9))>=2 and all(np.hypot(*(PP[j]-PP[q]))>7 for q in O): O.append(j)
        if len(O)>1: break
    return O
def scheda(b,L):
    S=scatti(b,L,2)
    if not S: return None
    T=[orto(b,L,s[1]) for s in S]; T+= [insieme(b,L,j) for j in lontano(b,L,[s[1] for s in S])]; return T
def orto(b,L,j,ppm=None,marg=3):
    i,a,c,l,u,nn=L; W=l+2*marg; y0=b['y0']-1.5; y1=b['y1']+2.5; ppm=ppm or min(46,1400/W,1000/(y1-y0)); o=piano(*PK[j],a,u,-marg,l+marg,y0,y1,ppm)
    if u@np.array([nn[1],-nn[0]])<0: o=o[:,::-1].copy(); rov=True
    else: rov=False
    h,w=o.shape[:2]; o=cv2.copyMakeBorder(o,22,26,44,6,cv2.BORDER_CONSTANT,value=(255,255,255)); f=cv2.FONT_HERSHEY_SIMPLEX
    for s in range(-marg,int(l+marg)+1):
        x=44+int((s+marg)*ppm if not rov else (l+marg-s)*ppm); t=s if not rov else s
        if 44<=x<44+w: cv2.line(o,(x,22+h),(x,22+h+(8 if s%5 else 14)),(0,0,0),1); (s%2==0 or ppm>30) and cv2.putText(o,str(s),(x-6,h+45),f,.4,(0,0,0),1)
    for s in (0,l): x=44+int((s+marg)*ppm if not rov else (l+marg-s)*ppm); o[22:22+h:6,max(0,min(o.shape[1]-1,x))]=(0,0,255)
    for y in range(-1,int(y1-b['y0'])+1): 
        q=22+int((y1-b['y0']-y)*ppm); cv2.line(o,(36,q),(44,q),(0,0,0),1); cv2.putText(o,str(y),(8,q+5),f,.42,(0,0,0),1)
    for y in (0,b['y1']-b['y0']): q=22+int((y1-b['y0']-y)*ppm); o[min(o.shape[0]-1,q),44::6]=(0,0,255)
    cv2.putText(o,'%s lato %d L %.1f H %.1f  scatto %s_%d dist %.0f'%(b['id'],i,l,b['y1']-b['y0'],PK[j][0][4:],PK[j][1],(PP[j]-a)@nn),(46,16),f,.5,(0,0,200),1); return o
if __name__=='__main__':
    for id in sys.argv[2:]:
        b=PAL[id]
        for L in lati(b):
            if L[3]<3: continue
            T=scheda(b,L)
            if not T: continue
            R=[]
            for x in range(0,len(T),2):
                p=T[x:x+2]; h=max(t.shape[0] for t in p); R.append(np.hstack([cv2.copyMakeBorder(t,0,h-t.shape[0],0,8,cv2.BORDER_CONSTANT,value=(255,255,255)) for t in p]))
            w=max(t.shape[1] for t in R); o=np.vstack([cv2.copyMakeBorder(t,0,8,0,w-t.shape[1],cv2.BORDER_CONSTANT,value=(255,255,255)) for t in R]); k=min(1,2000/max(o.shape)); cv2.imwrite('%s/%s_%d.jpg'%(sys.argv[1],id,L[0]),cv2.resize(o,None,fx=k,fy=k,interpolation=cv2.INTER_AREA),[1,86]); print(id,L[0],round(L[3],1),[GIRO.get((s[1],id,L[0])) for s in scatti(b,L,2)],o.shape)
