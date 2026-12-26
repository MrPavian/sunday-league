#!/bin/bash
# v.sh <Prozesse> <n> "<Name>|<CT>" …: Kontakte je Fassung (Start 9000)
cd "$(dirname "$0")"; P=$1; n=$2; shift 2; for x in "$@"; do for p in 0 1 2 3; do printf '%s\0' "${x#*|}" $PWD/c_${x%%|*}_$p.json $n $p; done; done | xargs -0 -P$P -n4 sh -c 'CT="$0" node kontakt.mjs ../co $1 9000 $2 $3 < /dev/null'
