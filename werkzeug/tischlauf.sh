#!/bin/bash
# Frischer Schreibtisch alt gegen neu: tischlauf.sh <Ordner> <Saisons> "<bot seed liga> ..." ; je Karriere zwei Läufe (FRISCH 0/1), vier gleichzeitig
N=/tmp/claude-0/s/856900208832/scratchpad; O=$N/tisch/aus/$1; mkdir -p $O
echo "$3" | tr ',' '\n' | while read -r b s l; do [ -n "$b" ] && for f in 0 1; do [ -s $O/$b-$s-$l-$f.json ] || echo "$b $s $l $f"; done; done |
  xargs -P4 -L1 bash -c 'FRISCH=$3 KURZ='$O'/$0-$1-$2-$3.json node '$N'/w/praeslang.mjs '$N'/tisch $0 $1 $2 '$2' 20 normal > '$O'/$0-$1-$2-$3.txt 2>&1'
ls $O/*.json | wc -l
