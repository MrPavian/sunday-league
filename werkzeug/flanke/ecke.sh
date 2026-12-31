#!/bin/bash
# ecke.sh <dir> <n> <Name>=<KC> …: Kette je Stufe (Start 9000), 4 Prozesse
cd "$(dirname "$0")"; d=$1; n=$2; shift 2; for x in "$@"; do for p in 0 1 2 3; do printf '%s\0' "${x#*=}" $d $PWD/k_${x%=*}_$p.json $n $p; done; done | xargs -0 -P4 -n5 sh -c 'KC="$0" node kette.mjs $1 $2 9000 $3 $4'
