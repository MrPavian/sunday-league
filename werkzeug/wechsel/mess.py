import json,glob,sys
for tag in sys.argv[1:]:
    G=[g for f in sorted(glob.glob(tag+'_*.json')) for g in json.load(open(f))]; n=len(G); T=[sum(g['score']) for g in G]; S=[s for g in G for s in g['subs']]; frei=[s for s in S if not s[3]]
    print(f"{tag}: {n} Spiele, Tore {sum(T)/n:.3f}, 0-1 {sum(t<2 for t in T)}, 5+ {sum(t>4 for t in T)}, knapp {sum(abs(g['score'][0]-g['score'][1])<2 for g in G)}, Tore 2. HZ {100*sum(x>45 for g in G for x in g['tore'])/max(1,sum(len(g['tore']) for g in G)):.0f} %, fertig {sum(g['ende']=='ended' for g in G)}")
    print(f"  Wechsel je Mannschaft {len(S)/2/n:.2f} (erzwungen {sum(s[3] for s in S)/2/n:.2f}), freie: vor der Pause {100*sum(s[0]==1 for s in frei)/max(1,len(frei)):.0f} %, in der Pause {100*sum(s[0]=='HZ' for s in frei)/max(1,len(frei)):.0f} %, Mittel Min. {sum(s[1] for s in S)/max(1,len(S)):.1f}")
    o={}
    for g in G:
        for t in (0,1):
            for i,s in enumerate(sorted(x[1] for x in g['subs'] if x[2]==t)): o.setdefault(i+1,[]).append(s)
    print('  je Reihenfolge (Mittel, Zahl):',{k:(round(sum(v)/len(v),1),len(v)) for k,v in sorted(o.items())}); print('  Kraft (Mittel/Schwächster):',{k:tuple(round(sum(g['kraft'][k][j] for g in G if k in g['kraft'])/max(1,sum(k in g['kraft'] for g in G)),2) for j in (0,1)) for k in ('15','30','45','60','75','90')})
