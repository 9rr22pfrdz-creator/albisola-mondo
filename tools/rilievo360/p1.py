from viste import *
K=sorted(POSE); print(len(K)); S=[]
for n in ['20261227_112516','20261227_154901','20261229_125605','20261227_153157']:
    q=[k for k in K if k[0]==n and dentro(Z,POSE[k][1],POSE[k][2]) and POSE[k][4]>2]; S+=[q[len(q)//4],q[len(q)//2]]
R=[]
for n,f in S:
    p=POSE[n,f]; row=[]
    for lato in (1,-1):
        az=camera(n,f)[1]+lato*np.pi/2; o,F=vista(n,f,az,105,760,520,.25); fili(o,n,f,az,F,.25); cv2.putText(o,'%s %d %s v%.0f'%(n[-6:],f,'dx' if lato>0 else 'sx',p[4]*3.6),(8,24),0,.7,(0,255,255),2); row.append(o)
    R.append(np.hstack(row))
cv2.imwrite('p1.jpg',np.vstack(R[:4])); cv2.imwrite('p2.jpg',np.vstack(R[4:]))
