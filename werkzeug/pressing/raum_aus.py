# raum_aus.py <Datei>...: Was geschieht mit dem Ball in 5 s nach einem Verlust in der gegnerischen Hälfte? Zerlegung in Führen/Pass, Lage nach 5 s
import json,sys,statistics as st
def aus(name,G,q=lambda g,v:True):
    V=[v for g in G for v in g['V'] if v['x']>52.5 and v.get('w') and q(g,v)]
    for zone,f in(('letztes Drittel',lambda v:v['x']>=70),('Mitte vorn',lambda v:v['x']<70)):
        R=[]
        for v in V:
            if not f(v): continue
            w=[z for z in v['w'] if z[0]<=5.05]
            if not w: continue
            A=v['team'];C=1-A;led=0;pas=0;rueck=None;fuss=[];longest=0;last=None
            ende=w[-1][0]<4.7
            for a,b in zip(w,w[1:]):
                g=a[1]-b[1]
                if b[3]>=0 and b[3]//100==A and rueck is None and b[0]>0.8: rueck=b[0]
                if a[3]>=0 and a[3]==b[3]: led+=g
                else: pas+=g
            H=[]
            for z in w:
                if z[3]>=0 and (not H or H[-1][0]!=z[3]): H.append([z[3],z[1]])
            longest=max([a[1]-b[1] for a,b in zip(H,H[1:])]+[0])
            R.append(dict(net=v['x']-w[-1][1],led=led,pas=pas,longest=longest,sp=len({h[0] for h in H if h[0]//100==C}),rueck=rueck is not None,ende=ende,hinten=w[-1][4],vorn=w[-1][5],kette=w[-1][6],abst=w[-1][1]-w[-1][6],nah=w[-1][7],first=next((h[1] for h in H if h[0]//100==C),None)))
        n=len(R);m=lambda k,S=R:st.mean(r[k] for r in S) if S else 0
        be=[r for r in R if not r['rueck'] and not r['ende']]
        print(f"{name:12} {zone:15} n {n:4} | weg {m('net'):5.1f} m (Median {st.median(r['net'] for r in R):.1f}; > 25 m {100*sum(r['net']>25 for r in R)/n:.0f} %, > 40 m {100*sum(r['net']>40 for r in R)/n:.0f} %) geführt {m('led'):.1f} Pass/Flug {m('pas'):.1f} längster Ballweg {m('longest'):.1f} | Ballführende {m('sp'):.1f} | wieder berührt {100*m('rueck'):.0f} % Unterbr. {100*m('ende'):.0f} % | behält ihn ({len(be)}): weg {m('net',be):.1f} hinten {m('hinten',be):.1f} vor {m('vorn',be):.1f} Kette {m('kette',be):.1f} m, Ball–Kette {m('abst',be):.1f} nächster {m('nah',be):.1f}")
if __name__=='__main__':
    for f in sys.argv[1:]: aus(f.split('/')[-1][:12],json.load(open(f)))
