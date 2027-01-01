import os,re,collections
R='/tmp/claude-0/s/856900208832/scratchpad/audit/src'
def load(d): 
    o={}
    for r,_,f in os.walk(os.path.join(R,d)):
        if 'node_modules' in r: continue
        for x in f:
            if x.endswith(('.js','.mjs')): p=os.path.join(r,x); o[os.path.relpath(p,R)]=open(p).read()
    return o
S=load('src');T=load('tests');C=load('scripts')
exp=[]
for p,s in S.items():
    for m in re.finditer(r'^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)',s,re.M): exp.append((p,m.group(1),s[:m.start()].count('\n')+1))
strip=lambda s:re.sub(r'/\*.*?\*/|(?<![:"\'`])//[^\n]*','',s,flags=re.S)
Sx={p:strip(s) for p,s in S.items()}; Tx='\n'.join(strip(s) for s in T.values()); Cx='\n'.join(strip(s) for s in C.values())
from collections import Counter
W={p:Counter(re.findall(r'[A-Za-z_$][\w$]*',s)) for p,s in Sx.items()}; tw=Counter(re.findall(r'[A-Za-z_$][\w$]*',Tx)); cw=Counter(re.findall(r'[A-Za-z_$][\w$]*',Cx))
dead=[];testonly=[];intern=[]
for p,n,l in exp:
    other=sum(w[n] for q,w in W.items() if q!=p); own=W[p][n]-1
    if other: continue
    if own: intern.append((p,n,l)); continue
    (testonly if tw[n] or cw[n] else dead).append((p,n,l,'test' if tw[n] else '', 'script' if cw[n] else ''))
print('Exporte',len(exp),'| nirgends benutzt',len(dead),'| nur Tests/Skripte',len(testonly),'| nur im eigenen Modul (export unnoetig oder fuer Tests)',len(intern), 'davon ohne Test',sum(1 for p,n,l in intern if not tw[n] and not cw[n]))
print('TOT:'); [print('  %s:%d %s'%(p,l,n)) for p,n,l,*_ in dead]
print('NUR TEST:'); [print('  %s:%d %s %s %s'%(p,l,n,a,b)) for p,n,l,a,b in testonly]
