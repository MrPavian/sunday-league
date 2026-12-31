#!/bin/bash
cd "$(dirname "$0")"; F=$PWD/f; C='sim/cornerset.js#CORNER_SET'; SET="$C.on=true;$C.claim=3.5" ./lauf.sh $F tw35 9000 144; SET="$C.on=true;$C.claim=2.5" ./lauf.sh $F tw25 9000 144; date +%T; python3 ecke.py alt go4 tw35 tw25
