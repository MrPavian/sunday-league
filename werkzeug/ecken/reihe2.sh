#!/bin/bash
cd "$(dirname "$0")"; F=$PWD/f; C='sim/cornerset.js#CORNER_SET'; SET="$C.on=true" ./lauf.sh $F go4 9000 144; SET="$C.on=true;$C.go=7" ./lauf.sh $F go7 9000 144; date +%T; python3 ecke.py alt neu go4 go7
