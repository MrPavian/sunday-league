# seite.py: Über welche Seite kommt eine Mannschaft ins Angriffsdrittel (35 m vor dem Tor)? Echt: StatsBomb PL 2015/16 (pr/sb, 190 Spiele). Spiel: Laufwege 1 Hz (g_*.json).
# Bahnen: außen = weiter als 13,84 m von der Mitte (Strafraumbreite 20,16 zählt extra), z > 0 = rechts aus Sicht der Angreifer (Vorzeichen nur für Seitenvergleich)
import json,glob,sys,collections,random
import numpy as np
W='/tmp/claude-0/s/856900208832/scratchpad/'
def aus(name,T):
    T=[t for t in T if len(t)>=6];z=np.concatenate([np.array(t) for t in T]);n=np.mean([len(t) for t in T]);mitte=np.mean(abs(z)<11.33)
    S=[];E=[];Rr=[];random.seed(2)
    for t in T:
        s=[np.sign(v) for v in t if abs(v)>=11.33]
        if len(s)<6: continue
        r=sum(v>0 for v in s)/len(s);S.append(max(r,1-r));E.append(np.mean([max(q,1-q) for q in(sum(random.random()<.5 for _ in s)/len(s) for _ in range(200))]));Rr.append(np.mean([a==b for a,b in zip(s,s[1:])]))
    print(f'{name:14} {len(T)} Mannschaften, {n:.0f} Eintritte je Spiel | Mitte {100*mitte:.0f} %, außen {100-100*mitte:.0f} % | stärkere Seite {100*np.mean(S):.0f} % (reiner Zufall {100*np.mean(E):.0f} %), 90. % {100*np.percentile(S,90):.0f} % | gleiche Seite wie beim letzten Mal {100*np.mean(Rr):.0f} %')
T=[]
for f in glob.glob(W+'pr/sb/*.json'):
    g=json.load(open(f));D=collections.defaultdict(list);last={}
    for e in g['ev']:
        if e[5] not in('Pass','Carry','Dribble','Ball Receipt*','Shot') or not e[6] or e[4]!=e[3]: continue
        k=(e[0],e[2],e[4]);x=e[6][0]*105/120;z=(e[6][1]-40)*68/80
        if x>70 and last.get(k,99)<=70: D[e[4]].append(z)
        last[k]=x
    T+=list(D.values())
aus('echt',T)
for a in sys.argv[1:]:
    n,m=a.split('=');T=[]
    for f in sorted(glob.glob(m)):
        for g in json.load(open(f)):
            D=[[],[]]
            for s in g['S']:
                r=[q for q in s['r'] if q[1] is not None]
                for u,v in zip(r,r[1:]):
                    if v[1]>17.5 and u[1]<=17.5: D[s['att']].append(v[2])
            T+=D
    aus(n,T)
