import json,glob,math,random
R=[r for f in glob.glob('zw_[0-3].json') for r in json.load(open(f))];random.seed(1)
for k,art,thr,ng in((3,'Sicher: Pässe',1.1,10),(4,'Strafraum-Schüsse',1.2,16)):
    for c in(0,1):
        D={(r[0],r[2]):r[k] for r in R if r[1]==c};S=sorted({i for i,_ in D});q=lambda S:sum(D[i,1] for i in S)/sum(D[i,0] for i in S)
        v=[q([random.choice(S) for _ in S]) for _ in range(500)];mv=sum(v)/500;t=[q([random.choice(S) for _ in range(ng)]) for _ in range(4000)]
        print(f'{art:18} Körperkontakt {"an " if c else "aus"} ({len(S)} Spiele): {sum(D[i,0] for i in S)/len(S):.1f} -> {sum(D[i,1] for i in S)/len(S):.1f} = {100*(q(S)-1):+.1f} % ± {100*math.sqrt(sum((x-mv)**2 for x in v)/499):.1f} | Test ({ng} Spiele, Schwelle {thr}) schlägt grundlos an: {100*sum(x<=thr for x in t)/4000:.1f} %')
