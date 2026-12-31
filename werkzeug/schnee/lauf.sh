#!/bin/bash
# lauf.sh <Baum> <Platz> <Teile> <parallel> <Varianten…>: rechnet fehlende Stücke, je 30 Spiele. Ausgabe erg/<Baumname>/<Platz>/<Variante>-<Teil>.json
D=$1 P=$2 T=$3 X=$4; shift 4; H=$(cd "$(dirname "$0")" && pwd); export D P H; W=${W:-schnee}; export W; O=$H/erg/$(basename $D)/$P; [ $W = schnee ] || O=$O-$W; mkdir -p $O; export O
for t in $(seq 0 $((T-1))); do for v in "$@"; do echo "$v $t"; done; done | xargs -P $X -L1 bash -c 'f=$O/$0-$1.json; [ -s $f ] || { node $H/$W.mjs $D $P $0 $1 > $f.tmp 2> $f.err && mv $f.tmp $f && rm -f $f.err; }'
