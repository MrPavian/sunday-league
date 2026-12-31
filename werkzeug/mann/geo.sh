#!/bin/bash
# geo.sh <dir> <Name> <SET> : 28 Spiele Laufwege, Zustellen und Strafraum
N=/tmp/claude-0/s/856900208832/scratchpad; cd $N/mp; rm -f g/g_$2_*.json; SET="$3" ./spur.sh $1 $2 ${4:-28}; cd $N/sk; python3 zust.py "$2=$N/mp/g/g_$2_*.json"; python3 box.py "$2=$N/mp/g/g_$2_*.json" | grep alle | cut -d'|' -f1
