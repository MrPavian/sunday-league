# tief.py <Name=Muster>…: Ball im Angriffsdrittel – wie tief stehen Angreifer im Strafraum, wo steht ihr nächster Gegner (torseitig? wie viel m näher am Tor?), wie viele sind drin
import json,glob,sys
import numpy as np
for arg in sys.argv[1:]:
    n,m=arg.split('=');R=[];Z=[]
    for f in sorted(glob.glob(m)):
        echt=f.split('/')[-1][0]=='e'
        for g in [json.load(open(f))] if echt else json.load(open(f)):
            h=g['halb']
            for s in g['S']:
                for r in s['r'][3:]:
                    if r[1] is None or r[1]<h/3 or len(r[3])<9 or len(r[4])<9: continue
                    A=np.array([q[1:] for q in r[3]],float);D=np.array([q[1:] for q in r[4]],float);b=np.array(r[1:3]);k=np.hypot(*(A[:,:2]-b).T).argmin()
                    ia=[i for i in range(len(A)) if h-A[i,0]<16.5 and abs(A[i,1])<20.16];Z.append((len(ia),sum((h-D[:,0]<16.5)&(abs(D[:,1])<20.16)),np.sort(h-D[:,0])[1],h-b[0]))
                    for i in ia:
                        if i==k or (echt and not A[i,2]): continue
                        w=np.hypot(*(D[:,:2]-A[i,:2]).T);j=w.argmin();gA=np.hypot(h-A[i,0],A[i,1]);R.append((h-A[i,0],abs(A[i,1]),h-D[j,0],gA-np.hypot(h-D[j,0],D[j,1]),w[j],h-b[0]))
    R=np.array(R,float);Z=np.array(Z,float);print(f'{n:7} im Strafraum {Z[:,0].mean():.2f} Angreifer, {Z[:,1].mean():.2f} Verteidiger | Angreifer {np.median(R[:,0]):.1f} m vor der Linie, {np.median(R[:,1]):.1f} m neben der Mitte | nächster Gegner {np.median(R[:,2]):.1f} m vor der Linie, {np.median(R[:,3]):+.1f} m näher am Tor')
    for lo,hi in((0,10),(10,18),(18,25),(25,35)):
        q=R[(R[:,5]>=lo)&(R[:,5]<hi)];z=Z[(Z[:,3]>=lo)&(Z[:,3]<hi)];print(f'   Ball {lo:2}-{hi:2} m: {z[:,0].mean():.2f}/{z[:,1].mean():.2f} im Strafraum, letzte Linie {np.median(z[:,2]):.1f} m, Angreifer {np.median(q[:,0]):.1f} m tief, Gegner {np.median(q[:,3]):+.1f} m, torseitig {100*(q[:,3]>0).mean():.0f} %, frei > 3 m {100*(q[:,4]>3).mean():.0f} %')
