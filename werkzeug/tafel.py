import re,sys
for f in sys.argv[1:]:
    q={}
    for l in open(f):
        m=re.match(r'\s*(\d{1,3})(?: und mehr| und älter)?\s+([01][.,]\d{5,8})\s+[01][.,]\d{5,8}\s',l)
        if m and int(m[1]) not in q: q[int(m[1])]=float(m[2].replace(',','.'))
    print(f, len(q), min(q), max(q), {a:q[a] for a in (30,40,50,60,70,80,90)}); print([round(q[a]*1e5) for a in range(18,101) if a in q])
