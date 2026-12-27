#!/bin/bash
# lauf.sh <Name> <Teil> <Stufe> <SUB_LATE als JSON oder leer>: ein Teil (36 Spiele), schon Fertiges wird übersprungen
cd /tmp/claude-0/s/856900208832/scratchpad/wechsel; [ -s $1_$2.json ] || node mess.mjs $PWD/b $1_$2.json $2 36 $3 "$4"
