import json,sys,math,collections
G=collections.defaultdict(dict)
for f in sys.argv[1:]:
    for l in open(f):
        try: o=json.loads(l)
        except ValueError: continue
        G[(o['v'],o['sw'])][o['s']]=o
st=lambda a:(sum(a)/len(a), (sum((x-sum(a)/len(a))**2 for x in a)/max(1,len(a)-1))**.5/len(a)**.5)
for v in sorted({k[0] for k in G}):
    A,B=G[(v,'aus')],G[(v,'an')]; S=sorted(set(A)&set(B))
    if not S: continue
    d=st([sum(B[s]['g'])-sum(A[s]['g']) for s in S])
    print(f"{v}: {len(S)} Paare · Tore aus {st([sum(A[s]['g']) for s in S])[0]:.2f} an {st([sum(B[s]['g']) for s in S])[0]:.2f} · Unterschied {d[0]:+.2f} ± {d[1]:.2f} · Schüsse {st([A[s]['shots'] for s in S])[0]:.1f}/{st([B[s]['shots'] for s in S])[0]:.1f} · Dauer {st([A[s]['sec'] for s in S])[0]:.0f}/{st([B[s]['sec'] for s in S])[0]:.0f} s")
    for n,X in (('aus',A),('an',B)):
        h=collections.Counter(min(8,sum(X[s]['g'])) for s in S); k=collections.Counter(); z=collections.Counter()
        for s in S:
            for q,w in X[s]['tore'].items(): k[q]+=w
            for q,w in X[s]['n'].items(): z[q]+=w
        dr=sum(X[s]['g'][0]==X[s]['g'][1] for s in S)/len(S)
        print(f"  {n:3} Tore je Spiel 0..8+ in %: {' '.join(f'{100*h[i]/len(S):.0f}' for i in range(9))} · Remis {100*dr:.0f} % · Tore nach {dict((q,round(w/len(S),3)) for q,w in k.items())} · Standards {dict((q,round(w/len(S),1)) for q,w in z.items())}")
