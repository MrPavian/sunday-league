import json,glob,sys
from collections import Counter
print('echt WM 2022: Wechsel 4.59, Gelegenheiten 3.19, mehrfach 38 %, Minuten 56 / 71 / 81, nach der Pause 98 %')
for t in sys.argv[1:]:
    G=[g for f in glob.glob(t+'_*.json') for g in json.load(open(f))]; n=2*len(G); W=[]
    for g in G:
        for k in (0,1):
            w=[]
            for s in sorted((x for x in g['subs'] if x[2]==k),key=lambda x:x[1]):
                if w and s[1]-w[-1][-1]<.3: w[-1].append(s[1])
                else: w.append([s[1]])
            W.append(w)
    A=[x for w in W for x in w]; S=[s for g in G for s in g['subs']]
    first=[s[1] for s in S if s[0]==2]; mn=min(first); pa=sum(x<mn+.3 for x in first)
    T=[sum(g['score']) for g in G]
    print(f"{t} {len(G)}: Wechsel {len(S)/n:.2f}, Gelegenheiten {len(A)/n:.2f}, mehrfach {100*sum(len(x)>1 for x in A)/len(A):.0f} %, Minuten",' / '.join(f"{sum(w[i][0] for w in W if len(w)>i)/max(1,sum(len(w)>i for w in W)):.0f}" for i in range(3)),f", nach der Pause {100*sum(s[0]!=1 for s in S)/len(S):.0f} %, davon zur Pause {100*pa/len(S):.0f} % (erste Min. {mn:.1f}) | Tore {sum(T)/len(G):.2f}, je 100 Spiele: 0-1 {100*sum(x<2 for x in T)/len(G):.0f}, 5+ {100*sum(x>4 for x in T)/len(G):.1f}, knapp {100*sum(abs(g['score'][0]-g['score'][1])<2 for g in G)/len(G):.0f}")
