# Was die echte Formel aus den Schüssen des Spiels machen würde: mit der heutigen Stellung und mit echter Stellung (Linie Ball–Tormitte, 2 m vor der Linie, +0,4 m zur kurzen Ecke)
import json,glob,math
R=[r for f in glob.glob('s_[0-3].json') for r in json.load(open(f)) if r[4] is not None and r[-1]!='Other'];n=96
sig=lambda x:1/(1+math.exp(-x))
def p(r,gx,gz,hoch=.13):
    x,z,zl=r[0],r[1],r[4];dx,dz=-x,zl-z;L=math.hypot(dx,dz);q=abs((gx-x)*dz-(gz-z)*dx)/L;t=((gx-x)*dx+(gz-z)*dz)/L
    b=-.491+2.186*q-.261*t;return (1-hoch)*sig(b)+hoch*sig(b+1.527),q,t
def real(r):
    d=math.hypot(r[0],r[1]);k=min(2,.6*r[0]);s=1 if r[1]>=0 else -1;a=abs(math.degrees(math.atan2(r[1],r[0])));return k,r[1]*k/r[0]+s*.4*min(1,a/20)
A=[p(r,r[2],r[3]) for r in R];B=[p(r,*real(r)) for r in R];g=sum(r[-1]=='Goal' for r in R)
print('aufs Tor je Spiel %.2f'%(len(R)/n),'| Tore aus Fußschüssen: heute %.2f'%(g/n),'| echte Formel, heutige Stellung %.2f'%(sum(a[0] for a in A)/n),'| echte Formel, echte Stellung %.2f'%(sum(a[0] for a in B)/n))
med=lambda v:sorted(v)[len(v)//2]
print('Abstand Torwart–Schussbahn: Median heute %.2f, echte Stellung %.2f; Anteil > 1,5 m heute %.0f %%, echt gestellt %.0f %%'%(med([a[1] for a in A]),med([a[1] for a in B]),100*sum(a[1]>1.5 for a in A)/len(A),100*sum(a[1]>1.5 for a in B)/len(B)))
for lo,hi in((0,8),(8,13),(13,18),(18,24),(24,40)):
    i=[k for k,r in enumerate(R) if lo<=math.hypot(r[0],r[1])<hi];m=len(i)
    print(f'{lo}-{hi} m n={m}: heute {100*sum(R[k][-1]=="Goal" for k in i)/m:.0f} %, Formel heutige Stellung {100*sum(A[k][0] for k in i)/m:.0f} %, echte Stellung {100*sum(B[k][0] for k in i)/m:.0f} %')
