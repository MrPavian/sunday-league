#!/bin/bash
# stile.sh <Runden> [parallel]: alle Plätze, Version 174; fertige Runden werden übersprungen.
N=$(cd "$(dirname "$0")/../.." && pwd); M=$N/w/mastertest; mkdir -p $M/stile; export N M
eins() { f=$M/stile/$1-$2.json; [ -s $f ] || { node $M/stile.mjs $N/regie/v174 $1 $2 > $f.tmp 2> $f.err && mv $f.tmp $f && rm -f $f.err; }; }; export -f eins
for r in $(seq 0 $(($1-1))); do for p in grossfeld sportplatz rasenplatz ascheplatz halle park hinterhof parkplatz; do echo $p $r; done; done | xargs -P ${2:-3} -L1 bash -c 'eins $0 $1'
echo "fertig $(ls $M/stile/*.json | wc -l), Fehler $(ls $M/stile/*.err 2>/dev/null | wc -l)"
