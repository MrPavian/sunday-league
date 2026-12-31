import sys,random,statistics as S
R=[l.split() for f in sys.argv[1:] for l in open(f)]
for d in '01':
    L=sorted((int(k),float(a),float(b)) for k,m,a,b in R if m==d);D=[b-a for _,a,b in L];n=len(L);random.seed(1);p=lambda z:sum(sum(random.choices(D,k=z))>=0 for _ in range(20000))/20000
    print('neue Deckung' if d=='1' else 'alte Deckung',n,'Spiele: ohne',round(S.mean(a for _,a,_ in L),2),'mit',round(S.mean(b for *_,b in L),2),'m, Unterschied',round(S.mean(D),2),'±',round(S.stdev(D)/n**.5,2),'| näher in',sum(x<0 for x in D),'| erste 6:',round(sum(D[:6]),2),'erste 12:',round(sum(D[:12]),2),'erste 24:',round(sum(D[:24]),2),'| schlägt grundlos an mit 6/12/24/36 Spielen:',*(f'{100*p(z):.0f} %' for z in(6,12,24,36)))
