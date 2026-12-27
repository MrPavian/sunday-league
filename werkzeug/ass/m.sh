#!/bin/bash
# m.sh: Gespann aus/an, Großfeld 96 und Sportplatz 48 Spiele (Sportplatz mit Assistenten wie Stufe 4), dazu Abseitsabstände mit Schalter an
N=/tmp/claude-0/s/856900208832/scratchpad; cd $N/schi; mkdir -p g
for p in 0 1 2; do SET='sim/officials.js#OFFICIALS.on=true' node lage.mjs $N/ass/f g/G96-grossfeld_$p.json grossfeld $p 96 & done; SET='sim/officials.js#OFFICIALS.on=true' node lage.mjs $N/ass/f g/G96-grossfeld_3.json grossfeld 3 96; wait
python3 lage.py F96-grossfeld G96-grossfeld; python3 zahl.py F96-grossfeld G96-grossfeld
