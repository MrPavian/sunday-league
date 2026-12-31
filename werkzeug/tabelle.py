# ORDER_EFFECT_BY aus den Messungen ableiten (gleiche Regel wie ORDER_EFFECT); links/rechts spiegelgleich zusammen.
import glob, json, math, os, sys
N='/tmp/claude-0/s/856900208832/scratchpad/messen/'
OD=['p75i/aus','p75m','p75n']; CD=['p75i/aus','p75l']
def load(ds):
    D={}
    for d in ds:
        for f in sorted(glob.glob(N+d+'/*.jsonl')):
            b=os.path.basename(f)[:-6].split('_'); D.setdefault((b[0],'_'.join(b[1:-1])),[]).extend(json.loads(l) for l in open(f))
    return D
O,C=load(OD),load(CD)
def ms(v): m=sum(v)/len(v); return m,sum((x-m)**2 for x in v)/(len(v)-1)/len(v)
G={5:('hinterhof','halle','ascheplatz'),7:('rasenplatz',),9:('sportplatz',)}
F=((2,3,'goals',0),(3,2,'against',0),(4,5,'shots',.8),(5,4,'oppShots',.8),(6,None,'poss',.01),(11,12,'tire',.03))
side=lambda p,i,j:[((r[i]+r[j])/2 if j is not None else .5) for r in C.get((p,'-'),[]) if len(r)>max(i,j or 0)]
keys=sorted({k[1] for k in O if k[1]!='-'})
names={}
for k in keys:
    g,v=k.split('-',1); names.setdefault((g,'left+right') if g in('side','cover') else (g,v),[]).append(k)
for f,ps in G.items():
    print(f'  {f}: {{')
    for (g,v),ks in names.items():
        eff={}; txt=[]
        for i,j,name,least in F:
            num=var=0;c=0
            for p in ps:
                X=[r[i] for k in ks for r in O.get((p,k),[]) if len(r)>i]; Y=side(p,i,j)
                if len(X)<10: continue
                m,s=ms(X); b,t=ms(Y); num+=m-b; var+=s+t; c+=1
            if not c: continue
            d,s=num/c,math.sqrt(var)/c
            if name=='tire': d=-d
            if abs(d)>1.96*s and abs(d)>=least: eff[name]=1 if d>0 else -1; txt.append(f'{d:+.2f}±{s:.2f}')
        n=[sum(len(O.get((p,k),[])) for k in ks) for p in ps]
        for w in (('left','right') if v=='left+right' else (v,)):
            print(f"    '{g}:{w}': {{ {', '.join(f'{a}: {b}' for a,b in eff.items())} }},".replace('{  }','{}'), '//', n, ' '.join(txt))
    print('  },')
