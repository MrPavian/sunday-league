#!/bin/bash
# reihe.sh: wartet auf die Konter/Mauern-Messung, dann Ecken alt gegen neu (je 144 Spiele) und die Teile einzeln
cd "$(dirname "$0")"; while pgrep -f "[k]m.sh" >/dev/null; do sleep 5; done; F=$PWD/f; C='sim/cornerset.js#CORNER_SET'
./lauf.sh $F alt 9000 144; date +%T; SET="$C.on=true" ./lauf.sh $F neu 9000 144; date +%T
SET="$C.on=true;$C.aim=false" ./lauf.sh $F ohneziel 9000 96; SET="$C.on=true;$C.place=false;$C.guard=false" ./lauf.sh $F nurziel 9000 96; date +%T
