#!/bin/bash
N=$(cd "$(dirname "$0")/../.." && pwd); M=$N/w/mastertest; export N M
eins() { f=$M/klein/$2-$1-$3.json; [ -s $f ] || { d=v174 n=heute; [ $1 = ohneCONTACT ] && n=ohneCONTACT; [ $1 = v173 ] && d=v173 n=heute; node $M/klein.mjs $N/regie/$d $2 $n $3; } > $f.tmp 2> $f.err && [ -s $f.tmp ] && mv $f.tmp $f && rm -f $f.err; rm -f $f.tmp; }; export -f eins
for t in $(seq 0 $(($1-1))); do for p in parkplatz hinterhof park halle ascheplatz rasenplatz sportplatz; do for v in v173 v174 ohneCONTACT; do echo "$v $p $t"; done; done; done | xargs -P ${2:-3} -L1 bash -c 'eins $0 $1 $2'
echo "fertig $(ls $M/klein/*.json | wc -l)"
