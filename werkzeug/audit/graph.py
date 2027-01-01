import os,re,sys,collections,json
R=sys.argv[1]; src={}
for r,d,f in os.walk(R+'/src'):
    for x in f:
        if x.endswith('.js'): p=os.path.join(r,x); src[os.path.relpath(p,R)]=open(p).read()
imp=collections.defaultdict(set); dyn=collections.defaultdict(set)
pat=re.compile(r"""(?:^|\n)\s*(?:import|export)\s*(?:[^'"();]*?\sfrom\s*)?['"](\.[^'"]+)['"]"""); pd=re.compile(r"""import\(\s*['"](\.[^'"]+)['"]\s*\)|new URL\(\s*['"](\.[^'"]+)['"]""")
def res(a,b):
    p=os.path.normpath(os.path.join(os.path.dirname(a),b.split('?')[0])); return p
for a,s in src.items():
    for m in pat.findall(s):
        t=res(a,m)
        if t in src: imp[a].add(t)
    for m in pd.findall(s):
        t=res(a,m[0] or m[1])
        if t in src: dyn[a].add(t)
lay=lambda p:p.split('/')[1] if p.count('/')>1 else p.split('/')[1]
E=collections.Counter()
for a in imp:
    for b in imp[a]:
        if lay(a)!=lay(b): E[(lay(a),lay(b))]+=1
print('Schichtkanten:'); [print('  %s -> %s: %d'%(a,b,n)) for (a,b),n in sorted(E.items())]
# SCC
idx={};low={};st=[];on=set();out=[];sys.setrecursionlimit(10000)
def sc(v):
    idx[v]=low[v]=len(idx);st.append(v);on.add(v)
    for w in imp[v]:
        if w not in idx: sc(w);low[v]=min(low[v],low[w])
        elif w in on: low[v]=min(low[v],idx[w])
    if low[v]==idx[v]:
        c=[]
        while True:
            w=st.pop();on.discard(w);c.append(w)
            if w==v:break
        if len(c)>1: out.append(c)
for v in list(src): 
    if v not in idx: sc(v)
print('Zyklen (starke Komponenten):',[(len(c),collections.Counter(lay(x) for x in c)) for c in sorted(out,key=len,reverse=True)])
for c in sorted(out,key=len,reverse=True)[1:]: print('  ',c[:12])
fi=collections.Counter(b for a in imp for b in imp[a]); fo={a:len(imp[a]) for a in imp}
print('meistbenutzt',fi.most_common(15)); print('meiste Importe',sorted(fo.items(),key=lambda z:-z[1])[:15])
seen=set();q=['src/main.js']
while q:
    a=q.pop()
    if a in seen: continue
    seen.add(a); q+=list(imp[a]|dyn[a])
print('nicht von main.js erreichbar:',sorted(set(src)-seen)); print('dynamisch',dict(dyn))
json.dump({'imp':{a:sorted(b) for a,b in imp.items()},'scc':out},open(sys.argv[2],'w'))
