# Varianten aus stilwerte.sh gegen den Ausgang (gleiche Startwerte, gleiche Paarungen) aus stilplatz.sh. python3 -I stilwertausw.py <p75b/aus> <p75/aus>
import glob, json, math, os, sys
new, old = sys.argv[1:3]; IDS = ['ausgewogen', 'offensiv', 'konter', 'fluegel', 'kurzpass', 'pressing', 'mauern']
def base(place, style, r):  # Zeilen wie in stilwert.mjs: je Startwert, Gegner, Seite
    games, seed = {}, 0; rows = [json.loads(l) for l in open(f'{old}/{place}_{r}.jsonl')]; per = len(IDS) * (len(IDS) - 1)
    for k, x in enumerate(rows): games[k // per, x[0], x[1]] = x
    return [(b, *( (games[i, style, b][2], games[i, style, b][3]) if not f else (games[i, b, style][3], games[i, b, style][2]))) for i in range(len(rows) // per) for b in IDS if b != style for f in (0, 1)]
acc = {}
for f in sorted(glob.glob(f'{new}/*.jsonl')):
    place, style, var, r = os.path.basename(f)[:-6].split('_'); rows = [json.loads(l) for l in open(f)]; b = base(place, style, r)
    assert [x[0] for x in rows] == [x[0] for x in b], f
    acc.setdefault((place, style, var), []).extend((x[1] - x[2], y[1] - y[2], x[1] + x[2], y[1] + y[2]) for x, y in zip(rows, b))
def ms(v): m = sum(v) / len(v); return m, math.sqrt(sum((x - m) ** 2 for x in v) / (len(v) - 1) / len(v))
for k, v in acc.items():
    a, b, d = ms([x[0] for x in v]), ms([x[1] for x in v]), ms([x[0] - x[1] for x in v]); g = [[x[i] for x in v] for i in (2, 3)]
    print(f"{' '.join(k):34} {len(v):4} Spiele  vorher {b[0]:+.2f} ± {b[1]:.2f}  jetzt {a[0]:+.2f} ± {a[1]:.2f}  Unterschied {d[0]:+.2f} ± {d[1]:.2f}  Tore {sum(g[1])/len(v):.2f} → {sum(g[0])/len(v):.2f}, 0/1 {sum(x<2 for x in g[1])/len(v):.0%} → {sum(x<2 for x in g[0])/len(v):.0%}, 5+ {sum(x>4 for x in g[1])/len(v):.0%} → {sum(x>4 for x in g[0])/len(v):.0%}")
