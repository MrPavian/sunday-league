#!/bin/bash
# Präsidium und Ruf mit vier Testspielern: rufmass.sh <Quelle> <Kürzel>
N=/tmp/claude-0/s/856900208832/scratchpad; cd $N; K=$N/kab_$2; rm -rf "${K:?}"; mkdir $K; cp -r $1/src $1/package.json $K/; ln -sfn /home/user/sunday-league/node_modules $K/node_modules
run() { AN=${AN:-cabinet,standing} timeout 100 node w/praeslang.mjs $K $1 $2 $3 $4 20 > kabi/$KZ-$1-$2.log 2>&1; }; KZ=$2
(run schlecht 11 7 12 & run schlecht 12 9 10 & run mittel 2 8 8 & run klug 1 6 7 & wait)
for f in schlecht-11 schlecht-12 mittel-2 klug-1; do echo "== $f"; grep "^Ruf\|^Liga im\|^Rechenzeit\|^Treue\|^Abgänge\|^   Nachs" kabi/$KZ-$f.log | cut -c1-700; grep "^Abwahl" kabi/$KZ-$f.log | python3 -c "
import sys,json
d=json.loads(sys.stdin.read().split(' ',1)[1]);print('Abwahl',' '.join(f\"{x['S']}:{x['L']}→{x['nach']}({x['rufe']} Rufe, Ruf {x.get('ruf')})\" for x in d))"; done
