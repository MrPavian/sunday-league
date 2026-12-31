#!/bin/bash
# km.sh <dir>: vier Gegenmittel für Konter und Mauern, je 96 Spiele und Stil; dieselben Paarungen wie R2 (Starts 72–144)
cd "$(dirname "$0")"; D=$1; T='sim/tacticcore.js#TACTIC_CORE.press'
v() { for s in "72 96" "120 144"; do SET="$2" ./spiel.sh $D $1 "konter mauern" "$s"; done; echo "$1 $(date +%T)"; }
v K1 'sim/need.js#NEED.chase=true'
v K2 "$T.counter.konter=3;$T.counter.mauern=3"
v K3 "$T.line.konter=0;$T.line.mauern=0"
v K4 'sim/transition.js#TRANSITION.on=true;sim/transition.js#TRANSITION.secure=false;sim/transition.js#TRANSITION.styles=["konter","mauern"]'
