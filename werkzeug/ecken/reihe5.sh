#!/bin/bash
cd "$(dirname "$0")"; F=$PWD/f; C='sim/cornerset.js#CORNER_SET'; SET="$C.on=true" ./lauf.sh $F iv08 9000 144; SET="$C.on=true;$C.duel=0.6" ./lauf.sh $F iv06 9000 144; date +%T; python3 ecke.py alt d08 iv08 iv06
