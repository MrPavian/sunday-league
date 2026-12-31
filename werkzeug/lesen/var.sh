#!/bin/bash
# var.sh <dir> <Teile> Name=SET …: je Fassung <Teile> × 7 Spiele Laufwege (alle sieben Spielweisen), höchstens 4 Prozesse zugleich
N=/tmp/claude-0/s/856900208832/scratchpad; d=$1; t=$2; shift 2; cd $N/ler
for a in "$@"; do for p in $(seq 0 $((t-1))); do printf '%s\0%s\0' "${a#*=}" "g/g_${a%%=*}_$p.json"; done; done | xargs -0 -P4 -n2 bash -c 'p=${2##*_}; SET="$1" node /tmp/claude-0/s/856900208832/scratchpad/mp/spur.mjs '$d' $PWD/$2 ${p%.json} 28' _
