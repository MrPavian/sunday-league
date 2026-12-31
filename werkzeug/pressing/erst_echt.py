# erst_echt.py: erster Pass (oder Befreiungsschlag) nach einem Ballgewinn aus dem Spiel in der eigenen Hälfte, 190 echte Spiele
import json,glob,math,statistics as st
from multiprocessing import Pool
SET={'Corner','Free Kick','Throw-in','Goal Kick','Kick Off'};K=105/120;KZ=68/80
def spiel(f):
    M=json.load(open(f));R=[];cur=None;t0=None;per0=None;offen=False
    for per,t,no,pt,tm,ty,loc,pp,up,cp,ex,du in M['ev']:
        if not loc or ty in('Pressure','Block','Duel','Foul Committed','Foul Won','Dribbled Past','Shield','Error','50/50'): continue
        if ty=='Ball Receipt*' and ex.get('outcome')=='Incomplete': continue
        if ty=='Goal Keeper': cur=None;offen=False;continue
        if per!=per0: cur=None;per0=per
        se=ty=='Pass' and ex.get('type') in SET
        if se: cur=tm;offen=False;continue
        if tm!=cur: offen=cur is not None;cur=tm;t0=t;x0=loc[0]*K
        if offen and x0<=52.5 and ty in('Pass','Clearance'):
            offen=False
            if ty=='Clearance': R.append(('k',t-t0));continue
            e=ex['end_location'];gx=(e[0]-loc[0])*K;gz=(e[1]-loc[1])*KZ;R.append(('p',t-t0,gx,math.hypot(gx,gz),ex.get('outcome') is None,ex['height']=='High Pass',up))
    return R
def zeig(name,R,n):
    P=[r for r in R if r[0]=='p'];k=len(R)-len(P);L=len(P);q=lambda f:100*sum(map(f,P))/L
    print(f"{name}: {len(R)/n:.1f} je Spiel | Befreiungsschlag {100*k/len(R):.0f} % | Pässe: Zeit bis zum Pass {st.median(p[1] for p in P):.1f} s, Länge {st.median(p[3] for p in P):.0f} m, nach vorn {st.median(p[2] for p in P):.1f} m; > 10 m nach vorn {q(lambda p:p[2]>10):.0f} %, > 25 m {q(lambda p:p[2]>25):.0f} %, seitlich/zurück (< 3 m) {q(lambda p:p[2]<3):.0f} %, hoch {q(lambda p:p[5]):.0f} %, kommt an {q(lambda p:p[4]):.0f} %")
if __name__=='__main__':
    with Pool(2) as p: X=p.map(spiel,sorted(glob.glob('sb/*.json')),4)
    A=[r for x in X for r in x];zeig('echt alle',A,len(X));zeig('echt, erst ≥ 1 s am Ball',[r for r in A if r[1]>=1],len(X))
