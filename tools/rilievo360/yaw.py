from schede import *
from multiprocessing import Pool
def uno(t):
    id,q=t; b=PAL[id]; L=[l for l in lati(b) if l[0]==q][0]; R=[]
    i,a,c,l,u,nn=L
    for s in scatti(b,L,3):
        j=s[1]; k='%s_%d'%PK[j]; y0,y1=b['y0']+3,b['y0']+min(b['y1']-b['y0'],13); V=[]
        for g in range(-24,25,2):
            CORR[k]=(0,0,np.radians(g)); o=cv2.cvtColor(piano(*PK[j],a,u,0,l,y0,y1,12),cv2.COLOR_BGR2GRAY).astype(np.float32); o=cv2.GaussianBlur(o,(0,0),1.2)
            gy=cv2.Sobel(o,cv2.CV_32F,0,1); gx=cv2.Sobel(o,cv2.CV_32F,1,0); m=np.hypot(gx,gy); an=np.degrees(np.arctan2(gx,gy)); an=(an+90)%180-90; w=m*(m>np.percentile(m,85))
            V.append((w*(abs(an)<2.5)).sum()/((w*(abs(an)<25)).sum()+1))
        CORR.pop(k); V=np.array(V); x=int(V.argmax()); P=PP[j]; h=POSE[PK[j]][3]; m=(a+c)/2-P; lato='dx' if np.cos(h)*m[0]+np.sin(h)*m[1]>0 else 'sx'
        R.append((PK[j][0],PK[j][1],id,q,-24+2*x,round(float(V.max()/np.median(V)),2),lato,round(float((P-a)@nn),1)))
    return R
if __name__=='__main__':
    T=[tuple(t) for t in json.load(open('lati.json'))['lati']]; T=[t for t in T if [l for l in lati(PAL[t[0]]) if l[0]==t[1]][0][3]>9 and PAL[t[0]]['y1']-PAL[t[0]]['y0']>8]; print(len(T))
    with Pool(6) as p: R=sum(p.map(uno,T,chunksize=4),[])
    json.dump(R,open('yaw.json','w'))
    for v in sorted(set(r[0] for r in R)):
        for s in ('dx','sx'):
            for lo,hi in ((0,9),(9,50)):
                g=np.array([r[4] for r in R if r[0]==v and r[6]==s and r[5]>1.5 and lo<=r[7]<hi]); len(g) and print(v,s,lo,len(g),'mediana',np.median(g),'quartili',np.percentile(g,[25,75]))
