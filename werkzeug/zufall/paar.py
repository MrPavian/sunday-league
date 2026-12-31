import json,math,sys
sys.path.insert(0,'.')
def L(t,R): return {g['seed']:g for i in R for g in json.load(open(f'g/{t}_{i}.json'))}
T=lambda g:sum(g['score']); D=lambda g:abs(g['score'][0]-g['score'][1])
K=(('Tore',T,1),('0-1 Tore %',lambda g:T(g)<2,100),('0:0 %',lambda g:T(g)==0,100),('5+ %',lambda g:T(g)>4,100),('knapp %',lambda g:D(g)<2,100),('Remis %',lambda g:D(g)==0,100),('3+ Abstand %',lambda g:D(g)>2,100),('Schüsse',lambda g:g['schuss'],1),('gestreift',lambda g:g.get('streif',0),1))
for name,R in (('neu 16-31',range(16,32)),('alle 0-31',range(32))):
    A,C=L('aus',R),L('c',R); S=sorted(A); assert S==sorted(C); n=len(S); print(name,n,'Paare, Startwerte',len(set(S)))
    for k,f,u in K:
        d=[u*(f(C[s])-f(A[s])) for s in S]; m=sum(d)/n; e=1.96*math.sqrt(sum((x-m)**2 for x in d)/(n-1)/n); print(f'  {k:13s} {sum(u*f(A[s]) for s in S)/n:6.2f} -> {sum(u*f(C[s]) for s in S)/n:6.2f}   {m:+.2f} ± {e:.2f}')
