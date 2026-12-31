#!/bin/bash
# reihe.sh <Start> <n> "<Name>|<dir>|<KEEP-JSON>" …: mehrere Fassungen nacheinander messen, dann Übersicht gegen ist
cd "$(dirname "$0")"; N=$(dirname "$PWD"); a=$1; n=$2; shift 2; V=""
for x in "$@"; do IFS='|' read -r name d k <<<"$x"; V="$V $name"; ./schuss.sh $N/$d $name "$k" $a $n; done
python3 je.py ist $V; python3 ziel.py ist $V
