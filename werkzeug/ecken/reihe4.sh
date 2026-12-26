#!/bin/bash
cd "$(dirname "$0")"; F=$PWD/f; C='sim/cornerset.js#CORNER_SET'; SET="$C.on=true;$C.duel=0.8" ./lauf.sh $F d08 9000 144; SET="$C.on=true;$C.duel=1" ./lauf.sh $F d10 9000 144; date +%T; python3 ecke.py alt tw35 d08 d10
