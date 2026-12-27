#!/bin/bash
# zahl.sh <Name> <dir> <n> Platz…: lage.mjs mit n Spielen je Platz
N=/tmp/claude-0/s/856900208832/scratchpad; nm=$1; d=$2; n=$3; shift 3; cd $N/schi; for v in "$@"; do for p in 0 1 2 3; do echo "$v $p"; done; done | xargs -P4 -L1 bash -c 'node lage.mjs '$d' g/'$nm'-$0_$1.json $0 $1 '$n
