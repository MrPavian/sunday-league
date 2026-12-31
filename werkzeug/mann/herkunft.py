# herkunft.py <Name> <Name>…: Woher kommt das xG? Je Spiel (beide Mannschaften) nach Beginn des Ballbesitzes: x = Höhe aus Sicht der Mannschaft mit Ball (0 eigenes Tor, 105 gegnerisches)
import json,glob,sys
W='/tmp/claude-0/s/856900208832/scratchpad/pr/s/'
D={}
for n in sys.argv[1:]:
    G={}
    for f in glob.glob(W+n+'-*.json'):
        k=f.split('/')[-1][len(n)+1:-5]
        for g in json.load(open(f)): G[(k,g['i'])]=g
    D[n]=G
K=set.intersection(*[set(G) for G in D.values()]);K0=next(iter(K));print(len(K),'gemeinsame Spiele; Felder',list(D[sys.argv[1]][K0].keys()),list(D[sys.argv[1]][K0]['P'][0].keys()))
B=[('Standard',lambda p:p['set']),('Gewinn hinten <35',lambda p:not p['set'] and p['x']<35),('Mitte 35-70',lambda p:not p['set'] and 35<=p['x']<70),('vorn 70+',lambda p:not p['set'] and p['x']>=70)]
for n,G in D.items():
    P=[p for k in K for p in G[k]['P']];z=len(K);print(f"{n:5} Ballbesitze {len(P)/z:.0f} | "+' | '.join(f"{b}: {len(q)/z:.0f} Ballbesitze, xG {sum(p['xg'] for p in q)/z:.2f}, Schuss {100*sum(p['schuss'] is not None for p in q)/len(q):.0f} %, Strafraum {100*sum(p['strafraum'] is not None for p in q)/len(q):.0f} %" for b,t in B if (q:=[p for p in P if t(p)])))
