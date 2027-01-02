#!/bin/bash
# Geldteile aus PM-04 messen: geldlauf.sh <Ausgabeordner>; je Fassung 16 Karrieren über 8 Saisons (Ligen 9 bis 12, klug und mittel, zwei Seeds)
N=/tmp/claude-0/s/856900208832/scratchpad; O=$1; mkdir -p "$O"
for v in ${2:-aus lohn grenze praemie lohn,grenze,praemie}; do for l in 9 10 11 12; do for b in klug mittel; do for s in 51 52; do echo "$v $b $s $l"; done; done; done; done |
xargs -P3 -L1 bash -c 'f='"$O"'/$0-$1-$2-$3.json; [ -s "$f" ] || GELD=$0 KURZ="$f" node '"$N"'/w/praeslang.mjs '"$N"'/geldmess $1 $2 $3 8 20 normal > "${f%.json}.txt" 2>&1'
echo fertig
