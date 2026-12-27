#!/bin/bash
# wartet auf den laufenden Vergleich, dann die vier Teile einzeln abgeschaltet und drei erste Reparaturen (Großfeld, links, 192 Paarungen)
N=/tmp/claude-0/s/856900208832/scratchpad; cd $N/seit; S='sim/sidefocus.js#SIDE'
while pgrep -f "[b].sh $N/seit/r 96" >/dev/null; do sleep 3; done
./b.sh $N/seit/r 96 0 "A|grossfeld|-|"
for s in 0 96; do ./b.sh $N/seit/t 96 $s "oAnker|grossfeld|side:left|$S.anchor=0" "oAngebot|grossfeld|side:left|$S.offer=0" "oPass|grossfeld|side:left|$S.pass=0" "oTragen|grossfeld|side:left|$S.carry=0"; python3 b.py grossfeld A/- A/side.left A/side.right oAnker/side.left oAngebot/side.left oPass/side.left oTragen/side.left; date +%T; done
