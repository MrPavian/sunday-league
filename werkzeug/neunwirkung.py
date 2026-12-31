import glob, json, math
N='/tmp/claude-0/s/856900208832/scratchpad/messen/'
L=lambda ps:[json.loads(l) for p in ps for f in glob.glob(N+p) for l in open(f)]
def ms(v): m=sum(v)/len(v); return m,sum((x-m)**2 for x in v)/(len(v)-1)/len(v)
F=((2,3,'Tore'),(3,2,'Gegentore'),(4,5,'Schüsse'),(5,4,'Schüsse Gegner'),(6,None,'Ballbesitz'),(11,12,'Kraftverbrauch'))
for p,ctl in (('sportplatz',['p75i/aus/sportplatz_-_*.jsonl','p75l/sportplatz_-_*.jsonl']),('grossfeld',['p75g60/grossfeld_-_*.jsonl','p75g30/grossfeld_-_*.jsonl'])):
    X=L([f'p75B/{p}_shape-stuermer_fallen_*.jsonl',f'p75S/{p}_normal_B_*.jsonl']); C=L(ctl); print(p,len(X),'gegen',len(C))
    if len(C)<20: continue
    for i,j,n in F:
        a=[r[i] for r in X if len(r)>i]; b=[((r[i]+r[j])/2 if j is not None else .5) for r in C if len(r)>max(i,j or 0)]
        if len(a)<20 or len(b)<20: continue
        (m,s),(q,t)=ms(a),ms(b); d,e=m-q,math.sqrt(s+t)
        if n=='Kraftverbrauch': d=-d
        print(f"   {n:16}{d:+.3f}±{e:.3f}{' *' if abs(d)>1.96*e else ''}")
