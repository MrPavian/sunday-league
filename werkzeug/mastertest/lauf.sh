#!/bin/bash
# lauf.sh <Teile> [parallel] <Art> <Platz...>: Art = seite | befehle | wetter; fertige Teile werden übersprungen.
N=$(cd "$(dirname "$0")/../.." && pwd); M=$N/w/mastertest; export N M; T=$1; P=$2; A=$3; shift 3
eins() { f=$M/$1/$2-$3.json; [ -s $f ] || { case $1 in seite) node $M/seite.mjs $N/regie/v174 $2 $3;; befehle) (cd $N/regie/v174 && node scripts/orders-check.mjs 40 $2 $3/$4);; esac > $f.tmp 2> $f.err && mv $f.tmp $f && rm -f $f.err; }; }; export -f eins
for t in $(seq 0 $((T-1))); do for p in "$@"; do echo "$A $p $t $T"; done; done | xargs -P $P -L1 bash -c 'eins $0 $1 $2 $3'
echo "fertig $A $(ls $M/$A/*.json | wc -l), Fehler $(ls $M/$A/*.err 2>/dev/null | wc -l)"
