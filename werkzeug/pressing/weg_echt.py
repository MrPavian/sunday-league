# weg_echt.py: Wie weit ist der Ball 5 s nach einem Verlust in der gegnerischen Hälfte? 190 echte Spiele, Ballort aus den Ereignissen interpoliert (Pass/Führen mit Zielort und Dauer)
import json,glob,bisect,statistics as st
from multiprocessing import Pool
SET={'Corner','Free Kick','Throw-in','Goal Kick','Kick Off'};K=105/120
def spiel(f):
    M=json.load(open(f));T=[M['home'],M['away']];R=[];E=[]
    for per,t,no,pt,tm,ty,loc,pp,up,cp,ex,du in M['ev']:
        if not loc or ty in('Pressure','Duel','Foul Committed','Block','Shield','Error','Dribbled Past','50/50','Foul Won') or (ty=='Ball Receipt*' and ex.get('outcome')=='Incomplete') or ty=='Goal Keeper' and ex.get('type') in('Shot Faced','Goal Conceded','Penalty Conceded'): continue
        k=T.index(tm);x=loc[0]*K;s=ty=='Pass' and ex.get('type') in SET;E.append((per*1e5+t,k,x if k==0 else 105-x,s))
        if ty=='Pass' and ex.get('end_location') and du: y=ex['end_location'][0]*K;E.append((per*1e5+t+du*.98,k,y if k==0 else 105-y,'e'))
    E.sort(key=lambda e:e[0]);ts=[e[0] for e in E]
    def ort(t):
        i=bisect.bisect_left(ts,t)
        if i>=len(E) or i==0: return None
        a,b=E[i-1],E[i]
        if b[0]-a[0]>4: return None
        return a[2]+(b[2]-a[2])*(t-a[0])/max(.01,b[0]-a[0])
    B=[e for e in E if e[3]!='e'];cur=None;tent=None
    for e in B:
        if cur is None or e[3] or e[0]-letzt>1e4: cur=e[1];tent=None
        elif e[1]!=cur:
            if tent is None: tent=e
            if e[0]-tent[0]>=.7:
                t0=tent[0];C=e[1];X=(lambda x:x if C==0 else 105-x);x0=X(tent[2]);S=[q[0] for q in B if q[3] and t0<q[0]<=t0+5]
                j=bisect.bisect_right(ts,t0+5);ruck=any(q[1]!=C and .8<q[0]-t0<=5 for q in E[bisect.bisect_left(ts,t0):j] if q[3]!='e');o=ort(t0+5)
                R.append((x0,None if o is None or S else X(o)-x0,ruck,bool(S)));cur=C;tent=None
        else: tent=None
        letzt=e[0]
    return R
if __name__=='__main__':
    with Pool(2) as p: R=[r for x in p.map(spiel,sorted(glob.glob('sb/*.json')),4) for r in x]
    for n,f in(('letztes Drittel',lambda r:r[0]<=35),('Mitte vorn',lambda r:35<r[0]<52.5)):
        L=[r for r in R if f(r)];D=[r[1] for r in L if r[1] is not None];be=[r[1] for r in L if r[1] is not None and not r[2]]
        print(f'echt {n}: {len(L)} Verluste, Unterbrechung/unklar {100*(1-len(D)/len(L)):.0f} %, weg im Mittel {st.mean(D):.1f} m, Median {st.median(D):.1f}, > 25 m {100*sum(d>25 for d in D)/len(D):.0f} % | Gegner behält ihn ({len(be)}): {st.mean(be):.1f} m, Median {st.median(be):.1f}, > 25 m {100*sum(d>25 for d in be)/len(be):.0f} %')
