import json,glob,math,random,collections,sys;sys.path.insert(0,'.')
from multiprocessing import Pool
from gemeinsam import besitze,Q
SET={'Corner','Free Kick','Throw-in','Goal Kick','Kick Off'};K=105/120;TOUCH={'Pass','Carry','Shot','Dribble','Ball Receipt*','Miscontrol','Clearance','Interception','Ball Recovery','Goal Keeper','Block','Dispossessed'}
def spiel(f):
    M=json.load(open(f));T=[M['home'],M['away']];C=[collections.Counter(),collections.Counter()];P=[];cur=None;tent=None
    def oeffne(k,t,x,st,per): P.append(dict(team=k,t0=t,x=x,set=st,schuss=None,xg=0,strafraum=None,hz=per));return P[-1]
    def mark(p,t,x,z,ty,ex):
        if ty=='Shot':
            if p['schuss'] is None: p['schuss']=t
            p['xg']+=ex.get('statsbomb_xg',0)
        if x>=88.5 and abs(z)<20.16 and p['strafraum'] is None and ty not in('Block','Clearance','Goal Keeper'): p['strafraum']=t
    for per,t,no,pt,tm,ty,loc,pp,up,cp,ex,du in M['ev']:
        if not loc: continue
        k=T.index(tm)
        if ty=='Pressure': C[k]['druck']+=1;C[k]['druck_h']+=loc[0]>60
        if ty=='Pass':
            if loc[0]<72: C[1-k]['ppda_p']+=1
            if ex.get('type') not in SET: z='e' if loc[0]<40 else 'm' if loc[0]<80 else 'a';C[k]['p_'+z]+=1;C[k]['pu_'+z]+=up
        if loc[0]>48 and ((ty=='Duel' and ex.get('type')=='Tackle') or ty=='Interception' or ty=='Foul Committed'): C[k]['ppda_d']+=1
        if ty not in TOUCH or (ty=='Ball Receipt*' and ex.get('outcome')=='Incomplete') or (ty=='Ball Recovery' and ex.get('recovery_failure')) or (ty=='Goal Keeper' and ex.get('type') in('Shot Faced','Goal Conceded','Penalty Conceded')): continue
        x=loc[0]*K;z=(loc[1]-40)*68/80;st=ty=='Pass' and ex.get('type') in SET
        if cur is None or per!=cur['hz'] or (st and k!=cur['team']): cur=oeffne(k,t,x,st or cur is None or per!=cur['hz'],per);tent=None
        elif k!=cur['team']:
            if tent is None: tent=[t,x,[]]
            tent[2].append((t,x,z,ty,ex));continue_=False
            if t-tent[0]>=.7:
                cur=oeffne(k,tent[0],tent[1],False,per)
                for q in tent[2]: mark(cur,*q)
                tent=None;continue
            continue
        elif tent is not None:
            if t-tent[0]>=.7: # der andere hatte ihn mindestens 0,7 s: zwei Wechsel
                o=oeffne(1-k,tent[0],tent[1],False,per)
                for q in tent[2]: mark(o,*q)
                cur=oeffne(k,t,x,st,per)
            tent=None
        mark(cur,t,x,z,ty,ex)
    S=besitze(P)
    for k in(0,1): S[k].update(C[k]);S[k]['n']=1
    return [(T[k],dict(S[k])) for k in(0,1)]
D=lambda a,b:(lambda c:100*c[a]/c[b])
QE=Q+[('Druckaktionen in der gegn. Hälfte %',D('druck_h','druck')),('Pässe unter Druck: eigenes Drittel %',D('pu_e','p_e')),('… mittleres Drittel %',D('pu_m','p_m')),('… letztes Drittel %',D('pu_a','p_a')),('Ballgewinne aus dem Spiel je Spiel',lambda c:c['g']/c['n'])]
if __name__=='__main__':
    with Pool(4) as p: R=[x for r in p.map(spiel,sorted(glob.glob('sb/*.json')),4) for x in r]
    json.dump(R,open('echt.json','w'))
    def su(L):
        c=collections.Counter()
        for x in L: c.update(x)
        return c
    TM=collections.defaultdict(list)
    for t,c in R: TM[t].append(c)
    print(len(R)//2,'Spiele,',len(TM),'Mannschaften')
    for n,q in QE:
        ges=q(su(c for _,c in R));tv={t:q(su(L)) for t,L in TM.items()};m=sum(tv.values())/len(tv);sd=math.sqrt(sum((v-m)**2 for v in tv.values())/(len(tv)-1))
        d=[q(su(L[::2]))-q(su(L[1::2])) for L in TM.values()];ns=math.sqrt(sum(x*x for x in d)/len(d))/2;ech=math.sqrt(max(0,sd*sd-ns*ns));o=sorted(tv.items(),key=lambda x:x[1])
        print(f'{n:52} {ges:6.1f} | Mannschaften ±{sd:4.1f} (ohne Messrauschen ±{ech:3.1f}) | {o[0][1]:.1f} {o[0][0]} … {o[-1][1]:.1f} {o[-1][0]}')
