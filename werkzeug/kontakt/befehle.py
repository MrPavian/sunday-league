import json,glob,math,random
R=[r for f in glob.glob('bf_[0-3].json') for r in json.load(open(f))];random.seed(1)
for art in('tempo','tief'):
    for c in(0,1):
        D={(r[0],r[3]):r for r in R if r[1]==art and r[2]==c};S=sorted({k[0] for k in D})
        def w(S):
            if art=='tempo': f=lambda o:sum(D[s,o][5] for s in S)/sum(D[s,o][6] for s in S)
            else: f=lambda o:sum(D[s,o][4] for s in S)/len(S)
            return f(0),f(1)
        a,b=w(S);v=[(lambda x:x[1]/x[0]-1)(w([random.choice(S) for _ in S])) for _ in range(400)];m=sum(v)/400
        print(f'{art:6} Körperkontakt {"an " if c else "aus"} ({len(S)} Spiele): ohne Befehlswerkzeug {a:.2f}, mit {b:.2f} = {100*(b/a-1):+.1f} % ± {100*math.sqrt(sum((x-m)**2 for x in v)/399):.1f}')
