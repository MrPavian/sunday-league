#!/bin/bash
# versuch.sh <dir> "<Name>|<AX>|<BP>" …: je 96 Spiele (Start 9000), dann Vergleich
cd "$(dirname "$0")"; d=$1; shift; V=""; for x in "$@"; do IFS='|' read -r n a b <<<"$x"; V="$V $n"; AX="$a" BP="$b" ./kette.sh $d $n 9000 96; done; python3 kette.py $V
