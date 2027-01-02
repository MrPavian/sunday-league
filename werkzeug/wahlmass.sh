#!/bin/bash
# Wahlen mit Testspielern: wahlmass.sh <Quelle> <Kürzel> [Saisons]
N=/tmp/claude-0/s/856900208832/scratchpad; cd $N; K=$N/kab_$2; rm -rf "${K:?}"; mkdir $K; cp -r $1/src $1/package.json $K/; ln -sfn /home/user/sunday-league/node_modules $K/node_modules; KZ=$2; S=${3:-12}
run() { AN=${AN:-cabinet,standing,election} timeout 170 node w/praeslang.mjs $K $1 $2 $3 $S 20 > kabi/$KZ-$1-$2.log 2>&1; }
(run schlecht 11 6 & run gegen 12 6 & run mittel 2 7 & run klug 1 6 & wait)
for f in schlecht-11 gegen-12 mittel-2 klug-1; do echo "== $f"; grep "^Liga im\|^Rechenzeit\|^   \|^Wahlen\|^W \|^Wahlkampf" kabi/$KZ-$f.log | grep -v "│" | cut -c1-420; grep "^Abwahl" kabi/$KZ-$f.log | python3 -c "
import sys,json
d=json.loads(sys.stdin.read().split(' ',1)[1]);print('Abwahl',' '.join(f\"{x['S']}:{x['L']}→{x['nach']}({x['rufe']} Rufe, Ruf {x.get('ruf')})\" for x in d))"; done
