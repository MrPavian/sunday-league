# metrica.py: dieselbe Geometrie aus echten Laufwegen (zwei Spiele, Metrica Sports Sample Data). Ballführender = nächster Spieler ≤ 1,5 m am Ball; Verlust = Wechsel des zuletzt nahen Spielers für ≥ 0,7 s ohne Unterbrechung.
import csv,json,math,sys,collections
L,W=105,68
def f(v):
    try: x=float(v);return None if math.isnan(x) else x
    except: return None
def lade(g):
    def rd(t):
        R=list(csv.reader(open(f'../ko/metrica/Sample_Game_{g}_RawTrackingData_{t}_Team.csv')));return R[3:],(len(R[1])-5)//2
    H,nh=rd('Home');A,na=rd('Away');FR=[]
    for h,a in zip(H,A):
        bx,by=f(h[3+2*nh]),f(h[4+2*nh]);B=None if bx is None or by is None or not(0<=bx<=1 and 0<=by<=1) else (bx*L,by*W)
        q=lambda r,n:[((f(r[3+2*i])*L,f(r[4+2*i])*W) if f(r[3+2*i]) is not None else None) for i in range(n)]
        FR.append((int(h[0]),B,q(h,nh),q(a,na)))
    return FR
def gk(FR,per,t): # Torwart = im Schnitt am weitesten außen
    n=len(FR[0][2+t]);S=[[] for _ in range(n)]
    for fr in FR[::250]:
        if fr[0]==per:
            for i,p in enumerate(fr[2+t]):
                if p: S[i].append(p[0])
    m=[sum(s)/len(s) if s else 52.5 for s in S];return max(range(n),key=lambda i:abs(m[i]-52.5) if len(S[i])>5 else 0),m
out=[];T=collections.defaultdict(lambda:[0,0,[]])
for g in(1,2):
    FR=lade(g);C=[collections.Counter(),collections.Counter()];V=[];off=0
    for per in(1,2):
        K=[k for k,x in enumerate(FR) if x[0]==per];GK=[gk(FR,per,t) for t in(0,1)];left=[GK[t][1][GK[t][0]]<52.5 for t in(0,1)]
        X=lambda t,x:x if left[t] else L-x
        letzt=None;seit=0;wechsel=None
        feld=lambda fr,t:[p for i,p in enumerate(fr[2+t]) if p and i!=GK[t][0]]
        cur=None;tent=None;aus=0
        for k in K:
            fr=FR[k];tm=k/25;B=fr[1]
            if B is None:
                aus+=1
                if aus>12: cur=None;tent=None
                continue
            if aus>12: cur=None
            aus=0
            c=None;cd=1.5;ck=None
            for t in(0,1):
                for i,p in enumerate(fr[2+t]):
                    if p:
                        d=math.hypot(p[0]-B[0],p[1]-B[1])
                        if d<cd: cd,c,ck=d,t,(i,p)
            if c is not None:
                if cur is None: cur=c;tent=None
                elif c!=cur:
                    if tent is None or tent[0]!=c:
                        A=1-c;b=X(A,B[0]);mine=sorted(X(A,p[0]) for p in feld(fr,A));opp=[X(A,p[0]) for p in feld(fr,c)]
                        tent=(c,tm,dict(team=A,t0=tm,x=b,hinten=sum(x<b for x in mine),vorn=sum(x<b for x in opp),kette=(mine[0]+mine[1])/2,nah0=min(math.hypot(p[0]-B[0],p[1]-B[1]) for p in feld(fr,A)),near=[],n10=[],adv=[]))
                else: tent=None
            if tent and tm-tent[1]>=.7: wechsel=tent[1];cur=tent[0];V.append(tent[2]);tent=None
            if ck is not None and (c,ck[0])!=letzt: letzt=(c,ck[0]);seit=tm
            if cur is None: wechsel=None
            if k%3: continue
            for v in V[-4:]:
                d=tm-v['t0'];j=len(v['near'])
                if j<3 and d>=[1,2.5,5][j]:
                    q=[math.hypot(p[0]-B[0],p[1]-B[1]) for p in feld(fr,v['team'])];v['near'].append(min(q));v['n10'].append(sum(y<10 for y in q));v['adv'].append(v['x']-X(v['team'],B[0]))
            if c is None or ck[0]==GK[c][0]: continue
            x=X(c,ck[1][0]);z='e' if x<35 else 'm' if x<70 else 'a';q=[math.hypot(p[0]-ck[1][0],p[1]-ck[1][1]) for p in feld(fr,1-c)];d=min(q);D=C[1-c];bh='<1' if tm-seit<1 else '>1';w='St' if wechsel is None else '0-3' if tm-wechsel<3 else '3-8' if tm-wechsel<8 else '>8'
            for key in(f'b{bh}',f'w{w}',f'w{w}_{z}'): T[key][0]+=1;T[key][1]+=d<3;T[key][2].append(d)
            D['n_'+z]+=1;D['d_'+z]+=d;D['n3_'+z]+=d<3;D['n10_'+z]+=sum(y<10 for y in q)
    out.append(dict(i=g,geg='echt',tore=[0,0],P=[],C=[dict(c) for c in C],V=V))

n=T['b<1'][0]+T['b>1'][0]
for k,v in sorted(T.items()): v[2].sort();print(f'{k:8} Anteil der Zeit {100*v[0]/n:5.1f} %  Gegner <= 3 m {100*v[1]/v[0]:5.1f} %  Median {v[2][len(v[2])//2]:.1f} m')
