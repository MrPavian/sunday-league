# nah.py: echte Laufwege (Metrica, 25 Bilder/s) – wie oft und wie schnell kommen sich zwei Spieler nahe? Nur laufendes Spiel (Ball im Bild, |x|,|z| im Feld)
import csv,json,math,sys
g=sys.argv[1];L,W=105,68;S=(.4,.6,.8,1.0,1.5,2.0)
def rd(t):
    R=list(csv.reader(open(f'metrica/Sample_Game_{g}_RawTrackingData_{t}_Team.csv')));h=R[1];n=(len(h)-3-2)//2;return R[3:],n
H,nh=rd('Home');A,na=rd('Away');nr=min(len(H),len(A))
def f(v):
    try: x=float(v);return None if math.isnan(x) else x
    except: return None
def pts(r,n): return [((lambda x,y:(x*L,y*W) if x is not None and y is not None else None)(f(r[3+2*i]),f(r[4+2*i]))) for i in range(1,n)] # 0 = Torwart
out={}
last={};C={s:[0,0] for s in S};spiel=0;ps=0;D=[];prev=None;K={s:[0,0,0,0] for s in S};V={s:[] for s in S}
hist=[];W_={s:[[],[]] for s in S}
for k in range(0,nr):
    h,a=H[k],A[k];bx,by=f(h[3+2*nh]),f(h[4+2*nh]) if 3+2*nh+1<len(h) else None
    if bx is None or by is None or not(0<=bx<=1 and 0<=by<=1): hist=[];continue
    B=(bx*L,by*W);t=k/25;P=[(('H',i),p) for i,p in enumerate(pts(h,nh)) if p]+[(('A',i),p) for i,p in enumerate(pts(a,na)) if p]
    spiel+=1;ps+=len(P);hist.append(dict(P));
    if len(hist)>6: hist.pop(0)
    if len(hist)<6: continue
    q=hist[0]
    for i in range(len(P)):
        ki,pi=P[i]
        for j in range(i+1,len(P)):
            kj,pj=P[j];dx=pj[0]-pi[0];dz=pj[1]-pi[1]
            if abs(dx)>2 or abs(dz)>2: continue
            d=math.hypot(dx,dz);tm=int(ki[0]==kj[0])
            for s in S:
                if d<s:
                    key=(ki,kj,s);l=last.get(key,-9);last[key]=t
                    if t-l>=.7:
                        C[s][tm]+=1
                        if not tm:
                            db=min(math.dist(pi,B),math.dist(pj,B));K[s][0 if db<2.5 else 1 if db<8 else 2 if db<20 else 3]+=1
                            if ki in q and kj in q: d0=math.dist(q[ki],q[kj]);V[s].append((d0-d)/.2);W_[s][0 if db<2.5 else 1].append((d0-d)/.2)
T=spiel/25;hr=ps/25/3600
print(f'echt Spiel {g}: {T/60:.0f} min Ball im Spiel, {ps/spiel:.0f} Feldspieler');
for s in S:
    v=sorted(V[s]);print(f'  unter {s} m: Gegner {2*C[s][0]/hr:6.1f} je Spieler-Stunde, Mitspieler {2*C[s][1]/hr:5.1f} | Gegner nach Abstand zum Ball 0–2,5/–8/–20/mehr: {"/".join(f"{100*x/max(1,sum(K[s])):.0f}" for x in K[s])} % | Annäherung Median {v[len(v)//2] if v else 0:.1f}, 90 % unter {v[int(.9*len(v))] if v else 0:.1f} m/s')

m=lambda v,p:sorted(v)[int(p*len(v))] if v else 0
for s in(.6,1.0,1.5): print(f'  Annäherung unter {s} m: am Ball {m(W_[s][0],.25):.1f}/{m(W_[s][0],.5):.1f}/{m(W_[s][0],.75):.1f}/{m(W_[s][0],.9):.1f} (n={len(W_[s][0])}), sonst {m(W_[s][1],.25):.1f}/{m(W_[s][1],.5):.1f}/{m(W_[s][1],.75):.1f}/{m(W_[s][1],.9):.1f} m/s (25/50/75/90 %)')
