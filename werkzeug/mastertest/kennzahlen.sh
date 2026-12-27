#!/bin/bash
# kennzahlen.sh <Spiele> [parallel]: match-audit (Fassung 174) auf beiden Ständen, alle Plätze; fertige Zellen werden übersprungen.
N=$(cd "$(dirname "$0")/../.." && pwd); M=$N/w/mastertest; Z=${1:-120}; export N M Z
zelle() { v=$1 p=$2 k=$3 f=$M/k$v/$p-$k-$Z.txt; [ -s $f ] || { node $N/regie/v174/scripts/match-audit.mjs $p $k $Z $N/regie/v$v > $f.tmp 2> $f.err && mv $f.tmp $f && rm -f $f.err; }; }; export -f zelle
{ for p in parkplatz hinterhof park halle ascheplatz rasenplatz sportplatz grossfeld; do for k in ss ws ww; do for v in 174 173; do echo $v $p $k; done; done; done; for v in 174 173; do echo $v stadion bp; done; } | xargs -P ${2:-3} -L1 bash -c 'zelle $0 $1 $2'
echo "fertig $(ls $M/k17?/*-$Z.txt | wc -l) von 50, Fehler $(ls $M/k17?/*.err 2>/dev/null | wc -l)"
