# bahn_echt.py: Laufwege der zwei Metrica-Spiele als gemeinsames Format (5 Bilder/s). Spieler: {t, gk, id}; Bild: [Zeit, Halbzeit, Ball x, y | None, [x,y je Spieler oder None]]; Koordinaten in m, Mannschaft t greift in Richtung dir[hz][t] an.
import csv,json,math,sys
L,W=105,68
def f(v):
    try: x=float(v);return None if math.isnan(x) else x
    except: return None
for g in(1,2):
    def rd(t):
        R=list(csv.reader(open(f'../ko/metrica/Sample_Game_{g}_RawTrackingData_{t}_Team.csv')));return R[3:],(len(R[1])-5)//2
    H,nh=rd('Home');A,na=rd('Away');S=[]
    for k,(h,a) in enumerate(zip(H,A)):
        if k%5: continue
        bx,by=f(h[3+2*nh]),f(h[4+2*nh]);ok=bx is not None and by is not None and 0<=bx<=1 and 0<=by<=1
        P=[[round(f(r[3+2*i])*L-52.5,1),round(f(r[4+2*i])*W-34,1)] if f(r[3+2*i]) is not None and f(r[4+2*i]) is not None else None for r,n in((h,nh),(a,na)) for i in range(n)]
        S.append([k/25,int(h[0]),round(bx*L-52.5,1) if ok else None,round(by*W-34,1) if ok else None,P])
    T=[0]*nh+[1]*na;D={}
    for hz in(1,2):
        F=[s for s in S if s[1]==hz];m=[]
        for i in range(len(T)):
            v=[s[4][i][0] for s in F[::50] if s[4][i]];m.append(sum(v)/len(v) if len(v)>5 else 0)
        gk=[max((i for i in range(len(T)) if T[i]==t),key=lambda i:abs(m[i])) for t in(0,1)];D[hz]=dict(gk=gk,dir=[1 if m[i]<0 else -1 for i in gk])
    json.dump(dict(T=T,D=D,S=S),open(f'echt{g}.json','w'));print(g,D,len(S))
