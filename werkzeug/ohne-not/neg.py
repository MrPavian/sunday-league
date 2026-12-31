# neg.py <Datei>...: Kennzahlen „was Spieler nicht tun sollten“, echt und Spiel mit derselben Auswertung (5 Bilder/s)
from richt import richt
import json,sys,numpy as np,collections
np.seterr(all='ignore')
def spiel(g):
    T=np.array(g['T']);S=g['S'];n=len(T);R=collections.defaultdict(float);C=collections.defaultdict(float)
    def add(k,v,w=1): R[k]+=float(v);C[k]+=w
    t=np.array([s[0] for s in S]);hz=np.array([s[1] for s in S]);B=np.array([[np.nan if s[2] is None else s[2],np.nan if s[3] is None else s[3]] for s in S])
    X=np.array([[(p if p else [np.nan,np.nan]) for p in (s[4]+[None]*(n-len(s[4])))] for s in S],float) # Bild,Spieler,2
    V=np.full_like(X,np.nan);V[2:-2]=(X[4:]-X[:-4])/.8; dt=t[4:]-t[:-4];V[2:-2][dt>.9]=np.nan;V[2:-2][hz[4:]!=hz[:-4]]=np.nan;sp=np.hypot(V[...,0],V[...,1]);V[sp>11]=np.nan;sp[sp>11]=np.nan
    # Besitz: nächster Spieler ≤ 1,5 m; Wechsel nach 0,8 s
    cur=None;tent=None;since=0;poss=np.full(len(S),-1);car=np.full(len(S),-1);alt=np.zeros(len(S));letzt=-9
    for k in range(len(S)):
        if np.isnan(B[k,0]):
            if t[k]-letzt>.5: cur=None;tent=None
            continue
        if k and hz[k]!=hz[k-1]: cur=None
        letzt=t[k];d=np.hypot(*(X[k]-B[k]).T);i=int(np.nanargmin(d))
        if d[i]<=1.5:
            c=int(T[i]);car[k]=i
            if cur is None: cur=c;since=t[k];tent=None
            elif c!=cur:
                if tent is None: tent=t[k]
                if t[k]-tent>=.7: cur=c;since=tent;tent=None
            else: tent=None
        poss[k]=-1 if cur is None else cur;alt[k]=t[k]-since
    D={int(k):v for k,v in g['D'].items()}
    # mittlere Lage je Spieler relativ zum Mannschaftsschwerpunkt, getrennt mit/gegen den Ball
    rel=np.full_like(X,np.nan)
    for k in range(0,len(S)):
        if poss[k]<0: continue
        for a in(0,1):
            I=[i for i in np.where(T==a)[0] if i!=D[hz[k]]['gk'][a] and not np.isnan(X[k,i,0])];d=D[hz[k]]['dir'][a];P=X[k,I]*d;rel[k,I]=P-P.mean(0)
    for a in(0,1):
        for i in np.where(T==a)[0]:
            for mit in(True,False):
                m=(poss==a) if mit else (poss==1-a);r=rel[m,i];r=r[~np.isnan(r[:,0])]
                if len(r)<300: continue
                q=r-np.median(r,0);e=np.hypot(q[:,0],q[:,1]);s='mit' if mit else 'geg';add(f'Pos_{s}_med',np.median(e));add(f'Pos_{s}_15',100*np.mean(e>15));add(f'Pos_{s}_quer',np.mean(np.abs(q[:,1])));add(f'Pos_{s}_laengs',np.mean(np.abs(q[:,0])))
    for k in range(2,len(S)-2,2):
        a=poss[k]
        if a<0: continue
        d=D[hz[k]]['dir'];L=[i for i in np.where(T==a)[0] if i!=D[hz[k]]['gk'][a] and not np.isnan(X[k,i,0])];G=[i for i in np.where(T==1-a)[0] if i!=D[hz[k]]['gk'][1-a] and not np.isnan(X[k,i,0])]
        if len(L)<8 or len(G)<8: continue
        P=X[k,L];Q=X[k,G];db=np.hypot(*(P-B[k]).T);dq=np.hypot(*(Q-B[k]).T);c=car[k];zone=B[k,0]*d[a]
        M=np.hypot(P[:,None,0]-P[None,:,0],P[:,None,1]-P[None,:,1]);np.fill_diagonal(M,99)
        o=[j for j in range(len(L)) if L[j]!=c] if c in L else list(np.argsort(db)[1:]);Mo=M[np.ix_(o,o)];ruhig=alt[k]>=5
        for s in(['','_ruhig'] if ruhig else ['']):
            add('Paare5'+s,(Mo<5).sum()/2);add('Paare8'+s,(Mo<8).sum()/2);add('Naechster'+s,np.median(Mo.min(1)))
            if c in L:
                j=L.index(c);add('AmBall5'+s,(M[j]<5).sum());add('AmBall5ja'+s,100*((M[j]<5).sum()>0));add('AmBall8'+s,(M[j]<8).sum())
            z=np.clip(((P[:,1]+34)/13.6).astype(int),0,4);add('Streifen'+s,len(set(z)));add('Breite'+s,np.ptp(P[:,1]));add('Laenge'+s,np.ptp(P[:,0]))
            if zone>0: v=P[:,0]*d[a]>0;add('StreifenVorn'+s,len(set(z[v])))
        # Gegen den Ball
        if c in L:
            e=np.hypot(*(Q-X[k,c]).T);add('Geg5_2',100*((e<5).sum()>=2));add('Geg5_3',100*((e<5).sum()>=3));add('Geg3_2',100*((e<3).sum()>=2));add('Geg10',(e<10).sum())
        N_=np.hypot(Q[:,None,0]-Q[None,:,0],Q[:,None,1]-Q[None,:,1]);np.fill_diagonal(N_,99);add('GegPaare5',(N_<5).sum()/2);add('GegPaare3',(N_<3).sum()/2);add('GegNaechster',np.median(N_.min(1)))
        # Läufe weit weg vom Ball
        for I,nm in((L,'mit'),(G,'geg')):
            v=sp[k,I];w=np.hypot(*(X[k,I]-B[k]).T);ok=~np.isnan(v)
            add('schnell_'+nm,100*(v[ok]>5.5).sum(),ok.sum());f=ok&(w>25);add('schnellFern_'+nm,100*(v[f]>5.5).sum(),f.sum());add('steht_'+nm,100*(v[ok]<1).sum(),ok.sum());add('Tempo_'+nm,v[ok].sum(),ok.sum())
            # Laufen zwei Mitspieler auf denselben Fleck zu (Ort in 1 s)?
            Z=X[k,I]+V[k,I];sch=v>2.5;K=np.hypot(Z[:,None,0]-Z[None,:,0],Z[:,None,1]-Z[None,:,1]);J=np.hypot(X[k,I][:,None,0]-X[k,I][None,:,0],X[k,I][:,None,1]-X[k,I][None,:,1]);b=sch[:,None]&sch[None,:]&(K<3)&(J>K+1.5);np.fill_diagonal(b,False);add('Ziel_'+nm,b.sum()/2*100)
    # Kehrtwenden: Richtung dreht binnen 1 s um mehr als 120° bei jeweils > 2,5 m/s
    v0,v1=V[:-5],V[5:];s0,s1=sp[:-5],sp[5:];cos=(v0*v1).sum(-1)/(s0*s1);kehr=(s0>2.5)&(s1>2.5)&(cos<-.5);kehr[(poss[:-5]<0)|(hz[:-5]!=hz[5:])]=False
    neu=kehr&~np.vstack([np.zeros((1,n),bool),kehr[:-1]]);mi=(~np.isnan(X[...,0])&(poss>=0)[:,None]).sum()*.2/60;add('Kehren',neu.sum(),mi)
    return R,C
def alle(F):
    R=collections.defaultdict(float);C=collections.defaultdict(float)
    for f in F:
        G=json.load(open(f))
        for g in(map(richt,G) if isinstance(G,list) else [G]):
            r,c=spiel(g)
            for k in r: R[k]+=r[k];C[k]+=c[k]
    return {k:R[k]/C[k] for k in R}
NM=[('MIT DEM BALL',None),('Paare5','Mitspieler-Paare ohne Ball näher als 5 m (je Augenblick)'),('Paare5_ruhig','… nach 5 s Ballbesitz'),('Paare8','… näher als 8 m'),('Naechster','Abstand zum nächsten Mitspieler, m (Median)'),('Naechster_ruhig','… nach 5 s Ballbesitz'),('AmBall5ja','Mitspieler näher als 5 m am eigenen Ballführenden, % der Zeit'),('AmBall5ja_ruhig','… nach 5 s Ballbesitz'),('AmBall8','Mitspieler ≤ 8 m am Ballführenden'),('Ziel_mit','Zwei Mitspieler laufen auf denselben Fleck, je 100 Augenblicke'),('Streifen','besetzte Längsstreifen (von 5)'),('Streifen_ruhig','… nach 5 s'),('StreifenVorn','… in der gegn. Hälfte, Ball vorn'),('Breite','Breite m'),('Laenge','Länge m'),('Pos_mit_med','Abstand vom eigenen Platz m (Median)'),('Pos_mit_15','… mehr als 15 m, % der Zeit'),('Pos_mit_laengs','… längs m'),('Pos_mit_quer','… quer m'),('schnell_mit','Lauf über 20 km/h, % der Zeit'),('schnellFern_mit','… mehr als 25 m vom Ball weg'),('steht_mit','steht (unter 1 m/s), % der Zeit'),('Tempo_mit','mittleres Tempo m/s'),
 ('GEGEN DEN BALL',None),('Geg5_2','mindestens zwei Gegner ≤ 5 m am Ballführenden, %'),('Geg5_3','mindestens drei, %'),('Geg3_2','mindestens zwei ≤ 3 m, %'),('Geg10','Gegner ≤ 10 m'),('GegPaare5','Verteidiger-Paare näher als 5 m'),('GegPaare3','… näher als 3 m'),('GegNaechster','Abstand zum nächsten Mitspieler, m (Median)'),('Ziel_geg','Zwei laufen auf denselben Fleck, je 100 Augenblicke'),('Pos_geg_med','Abstand vom eigenen Platz m (Median)'),('Pos_geg_15','… mehr als 15 m, % der Zeit'),('Pos_geg_laengs','… längs m'),('Pos_geg_quer','… quer m'),('schnell_geg','Lauf über 20 km/h, % der Zeit'),('schnellFern_geg','… mehr als 25 m vom Ball weg'),('steht_geg','steht, %'),('Tempo_geg','mittleres Tempo m/s'),('BEIDE',None),('Kehren','Kehrtwenden je Spieler und Minute')]
if __name__=='__main__':
    from multiprocessing import Pool
    gr=[a.split(',') for a in sys.argv[1:]]
    with Pool(4) as p: E=p.map(alle,gr)
    print(' '*66+''.join(f'{a[0][:10]:>12}' for a in gr))
    for k,n in NM: print(n and f'{n:66}'+''.join(f'{e.get(k,float("nan")):12.2f}' for e in E) or k)
