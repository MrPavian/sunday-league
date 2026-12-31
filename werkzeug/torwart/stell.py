# Stellung des Torwarts beim Schuss (Fuß, aus dem Spiel): echt (StatsBomb) gegen Spiel. x = Abstand zur Torlinie, + z = zur Ballseite
import json,glob,math
def med(v): v=sorted(v);return v[len(v)//2] if v else float('nan')
E=[]
for f in glob.glob('echt/*.json'):
    for r in json.load(open(f)):
        if r[3]!='Open Play' or r[4]=='Head' or not r[5]: continue
        x,z=(120-r[0][0])*105/120,(r[0][1]-40)*68/80;gx,gz=(120-r[5][0])*105/120,(r[5][1]-40)*68/80;s=1 if z>=0 else -1
        zl=None if r[1][0]-r[0][0]<.5 else ((r[0][1]+(r[1][1]-r[0][1])*(120-r[0][0])/(r[1][0]-r[0][0]))-40)*3.66/4*s
        E.append((x,z*s,gx,gz*s,zl,{'Goal':'Goal','Saved':'Saved'}.get(r[2],'Other')))
S=[]
for f in glob.glob('s_[0-3].json'):
    for r in json.load(open(f)):
        if r[4] is None or r[10]: continue
        s=1 if r[1]>=0 else -1;S.append((r[0],r[1]*s,r[2],r[3]*s,r[4]*s,r[-1],r[6]))
def show(n,Q):
    print(n,len(Q),'Schüsse, aufs Tor',sum(q[5]!='Other' for q in Q),'Quote aufs Tor %.0f %%'%(100*sum(q[5]=='Goal' for q in Q)/max(1,sum(q[5]!='Other' for q in Q))))
    for lo,hi in((0,8),(8,13),(13,18),(18,24),(24,40)):
        for a,b in((0,20),(20,45),(45,90)):
            z=[q for q in Q if lo<=math.hypot(q[0],q[1])<hi and a<=math.degrees(math.atan2(q[1],q[0]))<b]
            if len(z)<12: continue
            # Querabstand des Torwarts zur Linie Ball–Tormitte (+ = kurze Ecke) auf seiner Höhe
            off=[q[3]-q[1]*q[2]/max(.1,q[0]) for q in z];g=[q for q in z if q[5]!='Other']
            def qu(y): return f'{100*sum(q[5]=="Goal" for q in y)/len(y):3.0f} (n={len(y)})' if y else '–'
            print(f'  {lo:2}-{hi} m {a:2}-{b}°: n={len(z):4} vor der Linie {med([q[2] for q in z]):.1f} m, seitlich {med([q[3] for q in z]):+.1f} m, neben der Linie Ball–Tormitte {med(off):+.1f} m | Quote kurz {qu([q for q in g if q[4] is not None and q[4]>1.2])} Mitte {qu([q for q in g if q[4] is not None and -1.2<=q[4]<=1.2])} lang {qu([q for q in g if q[4] is not None and q[4]<-1.2])}')
show('echt',E)
if S: show('Spiel',S)
