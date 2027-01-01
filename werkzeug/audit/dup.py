import os,re,collections
R='/tmp/claude-0/s/856900208832/scratchpad/audit/src/'; K=8
H=collections.defaultdict(list); tot=0
for r,_,fs in os.walk(R+'src'):
    for f in fs:
        if not f.endswith('.js') or '/data/' in r+'/' or f in('changelog.js',): continue
        p=os.path.join(r,f); L=[(i+1,re.sub(r'\s+',' ',l.split(' // ')[0]).strip()) for i,l in enumerate(open(p))]; L=[x for x in L if len(x[1])>3 and not x[1].startswith('//') and not x[1].startswith('import')]; tot+=len(L)
        for k in range(len(L)-K+1): H['\n'.join(x[1] for x in L[k:k+K])].append((os.path.relpath(p,R),L[k][0],L[k+K-1][0]))
blocks=[]; seen=set()
for h,v in H.items():
    if len(v)<2: continue
    for a in range(len(v)-1):
        x,y=v[a],v[a+1]; key=(x[0],y[0],x[1]-y[1])
        blocks.append((x,y))
g=collections.defaultdict(list)
for x,y in blocks: g[(x[0],y[0],x[1]-y[1])].append((x[1],x[2]))
out=[]
for (a,b,d),v in g.items():
    lo,hi=min(t[0] for t in v),max(t[1] for t in v); out.append((hi-lo+1,a,lo,hi,b,lo-d,hi-d))
out.sort(reverse=True); print('Codezeilen',tot,'doppelte Blöcke ab',K,'Zeilen:',len(out),'Zeilen zusammen',sum(o[0] for o in out))
for o in out[:16]: print(*o)
