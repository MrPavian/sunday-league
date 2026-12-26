#!/bin/bash
# kbreit.sh <dir> <n> "<Name>|<WD>" …: Kette (Start 9000) je Fassung, 4 Prozesse
cd "$(dirname "$0")"; d=$1; n=$2; shift 2; for x in "$@"; do IFS='|' read -r v w <<<"$x"; for p in 0 1 2 3; do printf '%s\0' "$w" $d $PWD/k_${v}_$p.json $n $p; done; done | xargs -0 -P4 -n5 sh -c 'WD="$0" node kette.mjs $1 $2 9000 $3 $4'
