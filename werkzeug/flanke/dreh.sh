#!/bin/bash
# dreh.sh <dir> <n> "<Name>|<WD>" …: nur drittel.mjs, dann Kurztabelle
cd "$(dirname "$0")"; d=$1; n=$2; shift 2; V=""; for x in "$@"; do IFS='|' read -r v w <<<"$x"; V="$V $v"; for p in 0 1 2 3; do printf '%s\0' "$w" $d $PWD/d_${v}_$p.json $n $p; done; done | xargs -0 -P4 -n5 sh -c 'WD="$0" node drittel.mjs $1 $2 9000 $3 $4'
for x in "$@"; do V="$V ${x%%|*}"; done; python3 dkurz.py ist $V
