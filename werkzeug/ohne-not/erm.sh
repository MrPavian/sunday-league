#!/bin/bash
# erm.sh <dir> <Name> <Start> <n>: 4 Prozesse, überspringt Fertiges; danach Auswertung
cd "$(dirname "$0")"; mkdir -p e; for k in 0 1 2 3; do [ -f e/$2_$3_$k.json ] || node erm.mjs $1 e/$2_$3_$k.json $3 $4 $k & done; wait
python3 - "$2" <<'P'
import json,glob,sys,random
R=[r for f in glob.glob(f'e/{sys.argv[1]}_*_?.json') for r in json.load(open(f))]
q=lambda R:100*((sum(r['E'][1] for r in R)/sum(r['T'][1] for r in R))/(sum(r['E'][0] for r in R)/sum(r['T'][0] for r in R))-1)
random.seed(1);b=sorted(q([random.choice(R) for _ in R]) for _ in range(400));print(f"{sys.argv[1]:8} {len(R)} Spiele: schnelle Läufe {q(R):+.1f} % (95 %: {b[10]:+.0f} … {b[389]:+.0f}), Anteil Anfang {100*sum(r['E'][0] for r in R)/sum(r['T'][0] for r in R):.1f} %, Kraft am Ende {sum(r['kraft'] for r in R)/len(R):.2f}")
P
