# aus.py <Name> [Name2]: Pressing und Absicherung je Spielweise gegen echt (190 Ligaspiele, 2 Spiele mit Laufwegen)
import json,glob,math,random,collections,sys;sys.path.insert(0,'.')
from gemeinsam import besitze,Q
random.seed(1);ST=['ausgewogen','offensiv','konter','fluegel','kurzpass','pressing','mauern']
def su(L):
    c=collections.Counter()
    for x in L: c.update(x)
    return c
def med(v): v=sorted(v);return v[len(v)//2] if v else float('nan')
# Geometrie: Mannschaft = die ohne Ball bzw. die, die den Ball verliert. Drittel aus Sicht des Ballführenden (e = sein eigenes).
def geo(C,V):
    o={}
    for z,n in(('e','sein Drittel'),('m','Mitte'),('a','unser Drittel')): o[f'Gegner ≤ 3 m am Ball, {n} %']=100*C['n3_'+z]/max(1,C['n_'+z])
    for z,n in(('e','sein Drittel'),('m','Mitte')): o[f'Spieler ≤ 10 m am Ball, {n}']=C['n10_'+z]/max(1,C['n_'+z])
    H=[v for v in V if v['x']>=70 and len(v['near'])==3];M=[v for v in V if 52.5<=v['x']<70 and len(v['near'])==3]
    for n,W in(('letztes Drittel',H),('Mitte vorn',M)):
        if not W: continue
        a=lambda f:sum(f(v) for v in W)/len(W)
        o[f'Verlust {n}: Feldspieler hinter dem Ball']=a(lambda v:v['hinten']);o[f'Verlust {n}: Gegner vor dem Ball']=a(lambda v:v['vorn']);o[f'Verlust {n}: letzte zwei, m vor dem eigenen Tor']=a(lambda v:v['kette'])
        o[f'Verlust {n}: Nächster nach 1 s, m']=med([v['near'][0] for v in W]);o[f'Verlust {n}: Nächster nach 2,5 s, m']=med([v['near'][1] for v in W]);o[f'Verlust {n}: ≤ 10 m am Ball nach 2,5 s']=a(lambda v:v['n10'][1]);o[f'Verlust {n}: Raum verloren in 5 s, m']=med([v['adv'][2] for v in W])
    return o
def lade(name,s): return [g for f in sorted(glob.glob(f's/{name}-{s}_*_*.json')) for g in json.load(open(f))]
E_=[c for _,c in json.load(open('echt.json'))];es=su(E_);MT=json.load(open('metrica.json'));mg=geo(su(c for g in MT for c in g['C']),[v for g in MT for v in g['V']])
for name in sys.argv[1:]:
    D={s:lade(name,s) for s in ST};D={s:g for s,g in D.items() if g};print('==',name,{s:len(g) for s,g in D.items()})
    def rows(G): 
        S=[]
        for g in G: x=besitze(g['P'])[0];x.update(g['C'][0]);S.append(x)
        return S
    R={s:rows(G) for s,G in D.items()};al=[];[al.extend(besitze(g['P'])[1]+collections.Counter(g['C'][1]) for g in G) if False else al.extend([besitze(g['P'])[k]+collections.Counter(g['C'][k]) for k in(0,1)]) for G in D.values() for g in G]
    print(f'{"":50} {"echt":>6} {"Spiel":>6} | '+' '.join(f'{s[:7]:>11}' for s in R))
    for n,q in Q:
        o=[]
        for s,L in R.items():
            w=[q(su(random.choices(L,k=len(L)))) for _ in range(120)];m=sum(w)/len(w);o.append(f'{q(su(L)):6.1f}±{math.sqrt(sum((x-m)**2 for x in w)/len(w)):<4.1f}')
        print(f'{n:50} {q(es):6.1f} {q(su(al)):6.1f} | '+' '.join(f'{x:>11}' for x in o))
    ga=geo(su(collections.Counter(c) for G in D.values() for g in G for c in g['C']),[v for G in D.values() for g in G for v in g['V']]);gs={s:geo(su(g['C'][0] for g in G),[v for g in G for v in g['V'] if v['team']==0]) for s,G in D.items()}
    for n in mg: print(f'{n:50} {mg[n]:6.1f} {ga.get(n,0):6.1f} | '+' '.join(f'{gs[s].get(n,float("nan")):11.1f}' for s in gs))
    print(f'{"Tordifferenz":50} {"":6} {"":6} | '+' '.join(f'{sum(g["tore"][0]-g["tore"][1] for g in G)/len(G):+11.2f}' for G in D.values()))
