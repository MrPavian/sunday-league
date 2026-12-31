import json
N='/tmp/claude-0/s/856900208832/scratchpad/messen/p63/'; L=lambda f:[json.loads(l) for l in open(f)]
ms=lambda d:(sum(d)/len(d),(sum((x-sum(d)/len(d))**2 for x in d)/(len(d)-1)/len(d))**.5)
for teil,R in (('neu',range(10,30)),('alle',range(30))):
    A=[x for r in R for x in L(N+f'aus/gegenpressing_{r}.jsonl')]
    for v in ('gebaut','beides','tiefer'):
        B=A if v=='gebaut' else [x for r in R for x in L(N+(f'gegen/gegenpressing-{v}_{r}.jsonl' if r<10 else f'gegenb/gegenpressing-{v}_{r}.jsonl'))]
        assert all(x[:3]==y[:3] for x,y in zip(A,B)) and len(A)==len(B)
        d=[y[3]-y[4] for y in B]; g=[y[3]+y[4] for y in B]; p=ms([(y[3]-y[4])-(x[3]-x[4]) for x,y in zip(A,B)]) if v!='gebaut' else (0,0); n=len(d)
        print(teil,v,n,'Differenz %+.2f ± %.2f'%ms(d),'gegen gebaut %+.2f ± %.2f'%p,'S/U/N %.0f/%.0f/%.0f'%(100*sum(x>0 for x in d)/n,100*sum(x==0 for x in d)/n,100*sum(x<0 for x in d)/n),'Tore %.2f'%(sum(g)/n),'0-1 %.0f%%'%(100*sum(x<2 for x in g)/n),'5+ %.0f%%'%(100*sum(x>4 for x in g)/n),'Kraft %.2f/%.2f'%(sum(y[8] for y in B)/n,sum(y[9] for y in B)/n))
