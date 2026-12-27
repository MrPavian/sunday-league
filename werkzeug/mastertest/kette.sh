#!/bin/bash
# kette.sh [parallel]: Systeme, Trainerbefehle, Wetter, Unterzahl – ein Auftrag je Zeile (Datei|Befehl), fertige werden übersprungen.
N=$(cd "$(dirname "$0")/../.." && pwd); M=$N/w/mastertest; V=$N/regie/v174; export N M V
eins() { f=$M/$1; [ -s $f ] || { (cd $V && eval "$2") > $f.tmp 2> $f.err && mv $f.tmp $f && rm -f $f.err; }; }; export -f eins
{ for r in $(seq 0 5); do for p in hinterhof halle rasenplatz sportplatz grossfeld; do echo "systeme/$p-$r.json|for i in 0 1 2 3; do node $M/systeme.mjs $V $p \$(($r*4+i)); done"; done; done
  for t in 0 1 2 3; do for p in hinterhof halle rasenplatz sportplatz grossfeld; do echo "befehle/$p-$t.json|node scripts/orders-check.mjs 40 $p $t/4"; done; done
  for w in ohne regen sonne hitze wind nebel frost schnee; do for p in ascheplatz rasenplatz grossfeld; do echo "wetter/$p-$w.txt|node scripts/weather-audit.mjs 60 $p $w"; done; done
  for u in gleich unterzahl_ab_anpfiff unterzahl_ab_halbzeit unterzahl_zwei; do for p in halle rasenplatz sportplatz grossfeld; do echo "unterzahl/$p-$u.json|node scripts/qa-extreme.mjs run $p 5 96 0 $u"; done; done
} | tr '|' '\n' | xargs -d '\n' -n2 -P ${1:-3} bash -c 'eins "$0" "$1"'
echo "fertig; Fehler: $(ls $M/{systeme,befehle,wetter,unterzahl}/*.err 2>/dev/null | wc -l)"
