# punti riconoscibili sul suolo raddrizzato (visto dall'alto l'asfalto e' uguale da ogni parte), con la direzione nel riferimento dello scatto
from viste import *
from multiprocessing import Pool
import pickle, viste
E1=pickle.load(open('sfm/esito4.pkl','rb')); BASE=json.load(open('sfm/corr_base.json')); viste.CORR=BASE; R_=9.5; PPM=36; H0=2.
def fai(i):
    k=E1['K'][i]; cv2.setNumThreads(1); R=E1['R'][i]; x,z=np.meshgrid(np.arange(-R_,R_,1/PPM),np.arange(-R_,R_,1/PPM)); o=colora(*k,np.stack([x,np.full(x.shape,-H0),z],-1)@R)
    c=POSE[k][3]+BASE.get('%s_%d'%k,(0,0,0))[2]; F=R@np.array([np.sin(c),0,-np.cos(c)]); c=np.arctan2(F[0],-F[2]); f=x*np.sin(c)-z*np.cos(c); s=x*np.cos(c)+z*np.sin(c); m=(~((s>-1.2)&(s<4.2)&(f>-5)&(f<4.8))&(np.hypot(x,z)<9.2)).astype(np.uint8)*255
    p,d=cv2.SIFT_create(2600,3,.015).detectAndCompute(cv2.createCLAHE(3,(8,8)).apply(cv2.cvtColor(o,cv2.COLOR_BGR2GRAY)),m)
    if d is None: p,d=[],np.zeros((0,128),np.float32)
    xy=np.array([q.pt for q in p]).reshape(-1,2)/PPM-R_; v=np.stack([xy[:,0],np.full(len(xy),-H0),xy[:,1]],1); v/=np.linalg.norm(v,axis=1,keepdims=True); np.savez('sfm/g_%s_%d.npz'%k,v=(v@R).astype(np.float32),d=(np.sqrt(d/(d.sum(1,keepdims=True)+1e-6))*512).clip(0,255).astype(np.uint8)); return len(xy)
if __name__=='__main__':
    with Pool(7) as p: n=p.map(fai,range(len(E1['K'])),chunksize=6)
    print('punti a terra per scatto',np.percentile(n,[5,50,95]))
