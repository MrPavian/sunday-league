#!/bin/bash
# folge.sh: wartet auf kette.sh, dann kleine Plätze gegen 173, schwache Systeme mit neuen Startwerten, Elfmeter Großfeld, zuletzt Rechenzeit auf ruhigem Rechner. Fertiges wird übersprungen.
N=$(cd "$(dirname "$0")/../.." && pwd); M=$N/w/mastertest; V=$N/regie/v174; export N M V; mkdir -p $M/klein $M/systeme2 $M/gross $M/zeit
while pgrep -f "mastertest/[k]ette.sh" > /dev/null; do sleep 10; done
$M/kette.sh 3 # falls die erste Kette abgebrochen wurde: nur der Rest
$M/klein.sh 2 3
eins() { f=$M/$1; [ -s $f ] || { eval "$2" > $f.tmp 2> $f.err && [ -s $f.tmp ] && mv $f.tmp $f && rm -f $f.err; rm -f $f.tmp; }; }; export -f eins
{ for r in $(seq 6 11); do for p in rasenplatz sportplatz hinterhof halle; do echo "systeme2/$p-$r.json|for i in 0 1 2 3; do node $M/systeme.mjs $V $p \$(($r*4+i)); done"; done; done
  for t in 0 1 2 3; do echo "gross/grossfeld-$t.json|node $M/gross.mjs $V grossfeld heute $t"; done
} | tr '|' '\n' | xargs -d '\n' -n2 -P 3 bash -c 'eins "$0" "$1"'
while pgrep -f "regie/[s]peicher.mjs" > /dev/null; do sleep 10; done
for d in 1 2 3; do for p in grossfeld sportplatz park; do for v in v174 v173; do eins zeit/$v-$p-$d.txt "node $M/zeit.mjs $N/regie/$v $p 6"; done; done; done
echo "Folge fertig; Fehler: $(ls $M/{klein,systeme2,gross,zeit}/*.err 2>/dev/null | wc -l)"
