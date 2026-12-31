# ROADMAP 75 a: Wirkung je Platzklasse (klein = Hinterhof+Halle+Asche, 7er, 9er), Regel wie ORDER_EFFECT. python3 -I klassenausw.py <commands.js> <Ordner …>
import glob, json, math, os, re, sys
D = {}
for d in sys.argv[2:]:
    for f in sorted(glob.glob(d + '/*.jsonl')):
        b = os.path.basename(f)[:-6]; p, o = b.split('_')[0], '_'.join(b.split('_')[1:-1]); D.setdefault((p, o), []).extend(json.loads(l) for l in open(f))
src = open(sys.argv[1]).read().split('export const ORDER_EFFECT = {')[1].split('};')[0]
NOW = {m[0].replace(':', '-'): {k: int(v) for k, v in re.findall(r'(\w+): (-?1)', m[1])} for m in re.findall(r"'([\w:]+)': \{(.*?)\}", src)}
def ms(v): m = sum(v) / len(v); return m, math.sqrt(sum((x - m) ** 2 for x in v) / (len(v) - 1) / len(v))
F = ((2, 'goals', 0, 3), (3, 'against', 0, 2), (4, 'shots', .8, 5), (5, 'oppShots', .8, 4), (6, 'poss', .01, None))
G = {'klein': ('hinterhof', 'halle', 'ascheplatz'), '7er': ('rasenplatz',), '9er': ('sportplatz',)}
A = lambda x: '↑' if x > 0 else '↓' if x < 0 else '·'
wrong = 0
for o in sorted({k[1] for k in D if k[1] != '-'}):
    print(f"{o:22} Großfeld-Anzeige: {' '.join(f'{k}{A(v)}' for k, v in NOW.get(o, {'—': 0}).items() if k != 'tire') or 'kaum Wirkung'}")
    for g, ps in G.items():
        rows = []
        for p in ps:
            B = {r[0]: r for r in D.get((p, '-'), [])}
            for r in D.get((p, o), []):
                b = B.get(r[0])
                if b: rows.append((r, b))
        if not rows: continue
        out = []
        for i, name, least, mir in F:
            m, s = ms([r[i] - (b[i] if r[1] == 0 else 1 - b[i] if mir is None else b[mir]) for r, b in rows]); sig = abs(m) > 1.96 * s
            shown = NOW.get(o, {}).get(name, 0); k = 100 if mir is None else 1
            bad = shown and sig and (m > 0) != (shown > 0); wrong += bool(bad)
            if sig and abs(m) >= least or bad: out.append(f"{name}{A(m)} {m * k:+.2f}±{s * k:.2f}{' WIDERSPRUCH' if bad else ''}")
        d = ms([(r[2] - r[3]) - ((b[2] - b[3]) * (1 if r[1] == 0 else -1)) for r, b in rows])
        print(f"    {g:6}{len(rows):4}  Diff {d[0]:+.2f}±{d[1]:.2f}{'*' if abs(d[0]) > 1.96 * d[1] else ' '} {', '.join(out)}")
print('Widersprüche', wrong)
