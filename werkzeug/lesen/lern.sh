#!/bin/bash
# lern.sh <dir> <n> <Seite> Name=SET … : je Fassung n Spiele (4 Prozesse), Ausgabe l/<Name>_<Seite>_<Teil>.json
N=/tmp/claude-0/s/856900208832/scratchpad; d=$1; n=$2; z=$3; shift 3; cd $N/ler
for a in "$@"; do for p in 0 1 2 3; do printf '%s\0%s\0%s\0' "${a#*=}" "l/${a%%=*}_${z}_$p.json" $p; done; done | xargs -0 -P4 -n3 bash -c 'SET="$1" node lern.mjs '$d' $2 $3 '$n' '$z _
