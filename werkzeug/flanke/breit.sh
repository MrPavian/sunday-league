#!/bin/bash
# breit.sh <dir> <n> "<Name>|<WD>" …: Bild (Start 9000) je Fassung, dann Vergleich; Kette gesondert mit kette.sh
cd "$(dirname "$0")"; d=$1; n=$2; shift 2; for x in "$@"; do IFS='|' read -r v w <<<"$x"; for p in 0 1 2 3; do printf '%s\0' "$w" bild.mjs $d $PWD/b_${v}_$p.json $n $p "$w" drittel.mjs $d $PWD/d_${v}_$p.json $n $p; done; done | xargs -0 -P4 -n6 sh -c 'WD="$0" node $1 $2 $3 9000 $4 $5'
