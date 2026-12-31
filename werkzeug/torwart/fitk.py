# Trefferwahrscheinlichkeit eines Schusses aufs Tor (Tor gegen gehalten, Fuß, aus dem Spiel): logistisch, aus echten Schüssen mit Torwartstellung
import json,glob,math
D=[]
for f in sorted(glob.glob('echt/*.json')):
    for r in json.load(open(f)):
        if r[3]!='Open Play' or not r[5] or r[2] not in('Goal','Saved') or r[1][0]-r[0][0]<.5: continue
        x,z=(120-r[0][0])*105/120,(r[0][1]-40)*68/80;kx,kz=(120-r[5][0])*105/120,(r[5][1]-40)*68/80
        ex,ez=(120-r[1][0])*105/120,(r[1][1]-40)*68/80
        zl=z+(ez-z)*x/(x-ex) if x-ex>.3 else ez
        if abs(zl)>4.2 or kx>x: continue  # Messfehler der Verlängerung; Torwart hinter dem Ball
        dx,dz=-x,zl-z;L=math.hypot(dx,dz);q=abs((kx-x)*dz-(kz-z)*dx)/L  # Abstand des Torwarts von der Schussbahn
        t=((kx-x)*dx+(kz-z)*dz)/L  # Weg des Balls bis auf seine Höhe
        h=r[1][2]*.9144 if len(r[1])>2 else .5
        D.append((q,t,h,L,r[2]=='Goal',r[4]=='Head'))
print(len(D),'Schüsse, Tore',sum(d[4] for d in D))
def solve(A,b):
    n=len(b);M=[a[:]+[y] for a,y in zip(A,b)]
    for i in range(n):
        p=max(range(i,n),key=lambda k:abs(M[k][i]));M[i],M[p]=M[p],M[i]
        for k in range(n):
            if k!=i: f=M[k][i]/M[i][i];M[k]=[u-f*v for u,v in zip(M[k],M[i])]
    return [M[i][n]/M[i][i] for i in range(n)]
def fit(F,Y):
    n=len(F[0]);b=[0]*n
    for _ in range(30):
        P=[1/(1+math.exp(-sum(u*v for u,v in zip(b,x)))) for x in F];g=[sum((y-p)*x[i] for x,y,p in zip(F,Y,P)) for i in range(n)]
        H=[[sum(p*(1-p)*x[i]*x[j] for x,p in zip(F,P)) for j in range(n)] for i in range(n)];d=solve(H,g);b=[u+v for u,v in zip(b,d)]
        if max(map(abs,d))<1e-8: break
    ll=sum(math.log(p if y else 1-p) for y,p in zip(Y,P));se=[math.sqrt(solve(H,[1 if k==i else 0 for k in range(n)])[i]) for i in range(n)]
    return b,se,ll
Y=[d[4] for d in D]
M={'Abstand+Weg':lambda q,t,h:[1,q,t],'+hoch':lambda q,t,h:[1,q,t,h>1.7],'+q*t':lambda q,t,h:[1,q,t,q*t],'q², Weg':lambda q,t,h:[1,q,q*q,t],'q/Weg':lambda q,t,h:[1,q/max(3,t),t],'q,ln Weg':lambda q,t,h:[1,q,math.log(max(1,t))],'q,ln Weg,hoch':lambda q,t,h:[1,q,math.log(max(1,t)),h>1.7]}
for n,m in M.items(): b,se,ll=fit([m(*d[:3])+[d[5]] for d in D],Y);print(f'{n:14} LL {ll:.1f} AIC {2*len(b)-2*ll:.1f}',' '.join(f'{u:+.3f}±{v:.3f}' for u,v in zip(b,se)))
print('Häufigkeit echt: Torquote nach Abstand Torwart–Schussbahn (Zeilen) und Weg (Spalten <8, 8–13, 13–18, 18–25, >25)')
for a,b in((0,.5),(.5,1),(1,1.5),(1.5,2),(2,2.5),(2.5,3),(3,6)):
    o=f'{a}-{b} m'
    for lo,hi in((0,8),(8,13),(13,18),(18,25),(25,60)): z=[d for d in D if a<=d[0]<b and lo<=d[1]<hi];o+=f' | {100*sum(d[4] for d in z)/max(1,len(z)):3.0f} ({len(z)})'
    print(o)
