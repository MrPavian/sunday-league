# verteilung.py <Name>...: ganze Torverteilung und Abstände gegen 1.517 echte Ligaspiele 2015/16 (StatsBomb: PL, La Liga, Serie A, Ligue 1); in Klammern z-Wert der Abweichung
import json,glob,sys,math,os
W='/tmp/claude-0/s/856900208832/scratchpad';E=[]
for l in('PL','LaLiga','SerieA','Ligue1'): E+=[(m['home_score'],m['away_score']) for m in json.load(open(f'{W}/sbm/{l}.json'))]
S={'echt':E}
for n in sys.argv[1:]: S[n]=[tuple(g['tore']) for f in glob.glob(f'{W}/pr/s/{n}-*.json') for g in json.load(open(f))]
K=[(f'{k} Tore' if k!=1 else '1 Tor',lambda a,b,k=k:a+b==k) for k in range(6)]+[('6 und mehr',lambda a,b:a+b>5),('',None),('0:0',lambda a,b:a+b==0),('Unentschieden',lambda a,b:a==b),('1 Tor Abstand',lambda a,b:abs(a-b)==1),('2 Tore Abstand',lambda a,b:abs(a-b)==2),('3 Tore Abstand',lambda a,b:abs(a-b)==3),('4 und mehr',lambda a,b:abs(a-b)>3),('knapp, 5+ Tore',lambda a,b:a+b>4 and abs(a-b)<2),('beide treffen',lambda a,b:a>0 and b>0)]
print(f'{"":18}'+''.join(f'{n[:9]+" "+str(len(v)):>16}' for n,v in S.items()));sd=lambda v:math.sqrt(sum((a+b-sum(map(sum,v))/len(v))**2 for a,b in v)/len(v))
print(f'{"Tore je Spiel":18}'+''.join(f'{sum(map(sum,v))/len(v):16.2f}' for v in S.values()));print(f'{"Streuung":18}'+''.join(f'{sd(v):16.2f}' for v in S.values()))
for t,f in K:
    if not f: print();continue
    e=sum(f(a,b) for a,b in E)/len(E);z=f'{t:18}{100*e:15.1f}%'
    for v in list(S.values())[1:]:
        q=sum(f(a,b) for a,b in v)/len(v);se=math.sqrt(e*(1-e)*(1/len(v)+1/len(E)));z+=f'{100*q:9.1f}% ({(q-e)/se:+.1f})'
    print(z)
