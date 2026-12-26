import collections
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
