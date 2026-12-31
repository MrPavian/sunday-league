#!/bin/bash
# lauf.sh <Baum> <Platz> <Teile> <parallel> <Name=Befehl;schlüssel:wert …>: fehlende Stücke der Lenk-Gegenprobe (lenk.mjs, 24 Spiele je Stück); Ausgabe erg/<Baum>/<Platz>/<Name>-<Teil>.json
D=$1 P=$2 T=$3 X=$4; shift 4; H=$(cd "$(dirname "$0")" && pwd); O=$H/erg/$(basename $D)/$P; mkdir -p $O; export D P H O
for t in $(seq 0 $((T-1))); do for v in "$@"; do echo "$v $t"; done; done | xargs -P $X -L1 bash -c 'n=${0%%=*}; f=$O/$n-$1.json; [ -s $f ] || { node $H/../mastertest/lenk.mjs $D $P $1 "$0" > $f.tmp 2> $f.err && mv $f.tmp $f && rm -f $f.err; }'
