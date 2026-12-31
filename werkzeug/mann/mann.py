# mann.py <Name=Muster>…: Wie stark folgt ein Verteidiger seinem Gegenspieler? Eingabe e_*.json (echt) bzw. g_*.json (Spiel), gleiche Rechnung.
# Geordnete Verteidigung (ab 3 s nach dem Ballwechsel), Fenster 3 s. Paar = Verteidiger und nächster Gegner (≤ 10 m), nicht der Ballnächste.
# Eigenbewegung = Weg minus mittlerer Weg der eigenen Feldspieler. folgt = Regression der Eigenbewegung des Verteidigers auf die des Gegners.
import json,glob,sys,collections
import numpy as np
def paare(g,sicht=True):
    h=g['halb'];R=collections.defaultdict(list)
    for s in g['S']:
        r=s['r'];d=1-s['att'];stil=s.get('stil','')
        for k in range(3,len(r)-3):
            a,b=r[k],r[k+3]
            if a[1] is None or b[1] is None or abs(b[0]-a[0]-3)>.3 or len(a[3])<9 or len(a[4])<9: continue
            P={i:(x,z,e) for i,x,z,e in b[3]};Q={i:(x,z,e) for i,x,z,e in b[4]};A={i:(x,z,e) for i,x,z,e in a[3]};D={i:(x,z,e) for i,x,z,e in a[4]}
            if A.keys()!=P.keys() or D.keys()!=Q.keys(): continue
            ia,id_=list(A),list(D);A0=np.array([A[i][:2] for i in ia]);A1=np.array([P[i][:2] for i in ia]);D0=np.array([D[i][:2] for i in id_]);D1=np.array([Q[i][:2] for i in id_])
            mA=(A1-A0).mean(0);mD=(D1-D0).mean(0);W0=np.hypot(*(D0[:,None]-A0[None]).transpose(2,0,1));W1=np.hypot(*(D1[:,None]-A1[None]).transpose(2,0,1));b0=np.hypot(*(D0-a[1:3]).T).argmin();b1=np.hypot(*(D1-b[1:3]).T).argmin()
            for n in range(len(id_)):
                if n in(b0,b1): continue
                j=W0[n].argmin();w=W0[n,j]
                if w>10 or (sicht and not(D[id_[n]][2] and A[ia[j]][2] and Q[id_[n]][2] and P[ia[j]][2])): continue
                da=A1[j]-A0[j]-mA;dd=D1[n]-D0[n]-mD
                R[d,stil].append((w,W1[n,j],da@dd,da@da,W1[n].argmin()==j,a[1]/h,id_[n]))
    return R
def zeile(L):
    L=np.array([x[:6] for x in L],float);w=L[:,3]>=16
    return dict(n=len(L),folgt=L[:,2].sum()/L[:,3].sum(),lauf=(L[w,2]/L[w,3]).mean() if w.any() else np.nan,weg=(L[w,1]-L[w,0]).mean() if w.any() else np.nan,gleich=L[:,4].mean(),abst=np.median(L[:,0]),nah=(L[:,0]<2.5).mean(),vorn=L[L[:,5]<-1/3][:,2].sum()/max(L[L[:,5]<-1/3][:,3].sum(),1),hinten=L[L[:,5]>1/3][:,2].sum()/max(L[L[:,5]>1/3][:,3].sum(),1))
F=lambda z:f"{z['n']:6} Paare | folgt {100*z['folgt']:3.0f} % (Gegner baut hinten auf {100*z['vorn']:3.0f}, vor dem eigenen Tor {100*z['hinten']:3.0f}) | bei Läufen ≥ 4 m {100*z['lauf']:3.0f} %, Abstand wächst um {z['weg']:.1f} m | nach 3 s noch derselbe {100*z['gleich']:3.0f} % | Abstand {z['abst']:.1f} m, ≤ 2,5 m {100*z['nah']:3.0f} %"
if __name__=='__main__':
    for arg in sys.argv[1:]:
        n,m=arg.split('=');T=collections.defaultdict(list);S=collections.defaultdict(list);al=[]
        for f in sorted(glob.glob(m)):
            for g in [json.load(open(f))] if f.split('/')[-1][0]=='e' else json.load(open(f)):
                for (d,st),L in paare(g,f.split('/')[-1][0]=='e').items(): T[f"{g['teams'][d]}|{f}"]+=L if not st else [];S[st]+=L;al+=L
        print(n,'alle',F(zeile(al)))
        if len(S)>1: [print('  %-11s'%k,F(zeile(v))) for k,v in sorted(S.items(),key=lambda t:-zeile(t[1])['folgt'])]
        else:
            Z=sorted(((zeile(v),k.split('|')[0]) for k,v in T.items() if v),key=lambda t:t[0]['folgt']);f=[z['folgt'] for z,_ in Z];print('  je Mannschaft und Spiel (%d): folgt'%len(Z),', '.join(f'{p}. %: {100*np.percentile(f,p):.0f}' for p in(5,25,50,75,95)));[print('  %-16s'%k,F(z)) for z,k in Z[:3]+Z[-4:]]
