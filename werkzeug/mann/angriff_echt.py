# echt.py: StatsBomb (PL 2015/16, pr/sb): Angriffe aus dem Spiel, die 38 m vor dem Tor erreichen – was passiert danach?
import json,glob,collections
X=lambda l:l[0]*105/120; Z=lambda l:(l[1]-40)*68/80
n=0;sp=0;C=collections.Counter();P=collections.Counter();dau=[];anz=[]
for f in glob.glob('/tmp/claude-0/s/856900208832/scratchpad/pr/sb/*.json'):
    g=json.load(open(f));sp+=1;B=collections.OrderedDict()
    for e in g['ev']: B.setdefault((e[0],e[2]),[]).append(e)
    for k,E in B.items():
        T=E[0][3]
        A=[e for e in E if e[4]==T and e[6] and e[5] in('Pass','Shot','Dribble','Carry','Dispossessed','Miscontrol','Ball Receipt*')]
        if E[0][7] in('From Corner','From Free Kick','From Throw In','From Kick Off') : pass
        i=next((i for i in range(1,len(A)) if X(A[i][6])>67 and X(A[i-1][6])<=67),None)
        if i is None: continue
        R=A[i:];n+=1;dau.append(E[-1][1]-R[0][1]);p=[e for e in R if e[5]=='Pass'];anz.append(len(p))
        for e in p:
            a,b=e[6],e[10].get('end_location');ok='outcome' not in e[10];dx=X(b)-X(a);box=X(b)>88.5 and abs(Z(b))<20.16
            r='Flanke' if e[10].get('cross') else 'in den Strafraum' if box and not(X(a)>88.5 and abs(Z(a))<20.16) else 'zurück' if dx<-2 else 'quer' if dx<=2 else 'vor';P[r]+=1;P[r+'+']+=ok
        s=any(e[5]=='Shot' for e in R);C['Schuss']+=s
        if not s:
            l=R[-1];C['Pass verloren' if l[5]=='Pass' and 'outcome' in l[10] else 'Dribbling verloren' if l[5] in('Dribble','Dispossessed','Miscontrol') else 'sonst ('+l[5]+')']+=1
print(sp,'Spiele,',round(n/sp,1),'Angriffe je Spiel, danach',round(sum(dau)/n,1),'s,',round(sum(anz)/n,2),'Pässe | Ende:',', '.join(f'{k} {100*v/n:.0f} %' for k,v in C.most_common(5)))
t=sum(v for k,v in P.items() if k[-1]!='+');print('Pässe:',', '.join(f"{k} {100*v/t:.0f} % (an {100*P[k+'+']/v:.0f} %)" for k,v in P.most_common() if k[-1]!='+'))
