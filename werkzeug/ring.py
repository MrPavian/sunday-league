# Größe des Dateirings (ARC-01): python3 -I ring.py <src-Ordner>
import re,sys,os,glob
sys.setrecursionlimit(9999)
R=os.path.abspath(sys.argv[1]); g={}
for f in glob.glob(R+'/**/*.js',recursive=True):
    g[f]=[os.path.normpath(os.path.join(os.path.dirname(f),m)) for m in re.findall(r"^(?:import|export)[^;]*?from '(\.[^']+\.js)'",open(f).read(),re.M)]
idx={};low={};st=[];on=set();out=[]
def v(n):
    idx[n]=low[n]=len(idx);st.append(n);on.add(n)
    for m in g.get(n,[]):
        if m not in g: continue
        if m not in idx: v(m);low[n]=min(low[n],low[m])
        elif m in on: low[n]=min(low[n],idx[m])
    if low[n]==idx[n]:
        c=[]
        while True:
            m=st.pop();on.discard(m);c.append(m)
            if m==n:break
        out.append(c)
for n in g:
    if n not in idx: v(n)
b=max(out,key=len);print('größter Ring',len(b),'Dateien');print('annals/slim darin:',[os.path.basename(x) for x in b if 'annals' in x or 'slim' in x])
