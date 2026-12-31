# box.py <Name=Muster>…: Wie frei stehen Angreifer? Ball im Angriffsdrittel (aus dem Spiel, ab 3 s), Angreifer ohne Ball im Strafraum bzw. davor (≤ 30 m).
# Dazu Aufbau: Ball im Drittel des Ballbesitzers -> Abstand des nächsten Gegners zu allen Mitspielern des Ballführenden (Zustellen vorn).
import json,glob,sys,collections
import numpy as np
for arg in sys.argv[1:]:
    n,m=arg.split('=');B=collections.defaultdict(lambda:collections.defaultdict(list))
    for f in sorted(glob.glob(m)):
        echt=f.split('/')[-1][0]=='e'
        for g in [json.load(open(f))] if echt else json.load(open(f)):
            h=g['halb']
            for s in g['S']:
                for st in ({'alle'} if echt else {'alle',s['stil']}):
                    X=B[st]
                    for r in s['r'][3:]:
                        if r[1] is None or len(r[3])<9 or len(r[4])<9: continue
                        A=np.array([q[1:] for q in r[3]],float);D=np.array([q[1:] for q in r[4]],float);b=np.array(r[1:3]);W=np.hypot(*(A[:,None,:2]-D[None,:,:2]).transpose(2,0,1));db=np.hypot(*(A[:,:2]-b).T);k=db.argmin()
                        gd=np.hypot(h-A[:,0],A[:,1]);gD=np.hypot(h-D[:,0],D[:,1])
                        for i in range(len(A)):
                            if i==k or (echt and not A[i,2]): continue
                            j=W[i].argmin();e=(W[i,j],gD[j]<gd[i])
                            if b[0]>h/3:
                                if h-A[i,0]<16.5 and abs(A[i,1])<20.16: X['Strafraum'].append(e)
                                elif gd[i]<30: X['davor'].append(e)
                            elif b[0]<-h/3 and db[i]<25: X['Aufbau'].append(e)
    for st in sorted(B,key=lambda s:(s!='alle',s)): print(f'{n:8}{st:11}',' | '.join(f"{w}: Abstand {np.median([e[0] for e in L]):.1f} m, frei > 3 m {100*np.mean([e[0]>3 for e in L]):3.0f} %, > 5 m {100*np.mean([e[0]>5 for e in L]):3.0f} %, Gegner torseitig {100*np.mean([e[1] for e in L]):3.0f} % ({len(L)})" for w in('Strafraum','davor','Aufbau') if (L:=B[st][w])))
