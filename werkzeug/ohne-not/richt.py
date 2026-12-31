# richt.py: Spielrichtung je Halbzeit aus der Lage der Torhüter (ältere Dateien hatten nach der Pause die alte Richtung)
def richt(g):
    for h,D in g['D'].items():
        F=[s for s in g['S'] if s[1]==int(h) and s[2] is not None][::25]
        for a in (0,1):
            v=[s[4][D['gk'][a]][0] for s in F if D['gk'][a] is not None and s[4][D['gk'][a]]]
            if v: D['dir'][a]=1 if sum(v)<0 else -1
    return g
