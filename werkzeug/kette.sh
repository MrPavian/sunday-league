#!/bin/bash
# Messungen nacheinander: nach Runde 4 die Spielidee (66), dann die Einzelaufgaben (68), zuletzt alle Befehle je Platz (75 a). Alles fortsetzbar.
N=/tmp/claude-0/s/856900208832/scratchpad; W=$N/w
until [ -f $N/messen/p75g/aus/fertig ]; do sleep 10; done
[ -f $N/messen/p66/aus/fertig ] || $W/spielidee.sh $N/messen/p66 $N/messen/p66/aus
[ -f $N/messen/p68/aus/fertig ] || $W/aufgaben68.sh $N/messen/p68 $N/messen/p68/aus 10
[ -f $N/messen/p75i/aus/fertig ] || $W/alleBefehle.sh $N/messen/p75g $N/messen/p75i/aus 3
