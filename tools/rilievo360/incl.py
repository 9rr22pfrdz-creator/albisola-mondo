from schede import *
import viste
from multiprocessing import Pool
def punteggio(o):
    o=cv2.GaussianBlur(cv2.cvtColor(o,cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),1.2); gy=cv2.Sobel(o,cv2.CV_32F,0,1); gx=cv2.Sobel(o,cv2.CV_32F,1,0); m=np.hypot(gx,gy); w=m*(m>np.percentile(m,85))
    h=np.degrees(np.arctan2(gx,gy)); h=(h+90)%180-90; v=np.degrees(np.arctan2(gy,gx)); v=(v+90)%180-90
    return float((w*(abs(h)<2)).sum()/((w*(abs(h)<25)).sum()+1)+(w*(abs(v)<2)).sum()/((w*(abs(v)<25)).sum()+1))
def uno(r):
    n,f,id,q,g0,qual,lato,d=r; b=PAL[id]; i,a,c,l,u,nn=[x for x in lati(b) if x[0]==q][0]; k='%s_%d'%(n,f); y0,y1=b['y0']+3,b['y0']+min(b['y1']-b['y0'],13); O={}
    for p in range(-6,7,2):
        for ro in range(-6,7,2):
            viste.INCL[n]=(p,ro); B=0
            for g in range(int(g0)-9,int(g0)+10,3):
                CORR[k]=(0,0,np.radians(g)); B=max(B,punteggio(piano(n,f,a,u,0,l,y0,y1,10)))
            O[p,ro]=B
    CORR.pop(k); return n,lato,O
if __name__=='__main__':
    R=json.load(open('yaw.json')); R=[r for r in R if r[5]>1.9 and r[7]<20]; T=[]
    for v in sorted(set(r[0] for r in R)): 
        for s in ('dx','sx'): T+=sorted([r for r in R if r[0]==v and r[6]==s],key=lambda r:-r[5])[:20]
    with Pool(7) as p: A=p.map(uno,T,chunksize=1)
    for v in sorted(set(a[0] for a in A)):
        S={k:np.mean([a[2][k]/max(a[2].values()) for a in A if a[0]==v]) for k in A[0][2]}; print(v,len([1 for a in A if a[0]==v]),[(k,round(float(s),3)) for k,s in sorted(S.items(),key=lambda x:-x[1])[:5]],'zero',round(float(S[0,0]),3))
