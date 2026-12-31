#!/bin/bash
# Messungen nacheinander: Spielidee (66, läuft schon), neue Spielweisen (63), Einzelaufgaben (68), alle Befehle je Platz (75 a). Alles fortsetzbar.
N=/tmp/claude-0/s/856900208832/scratchpad; W=$N/w
until [ -f $N/messen/p66/aus/fertig ]; do sleep 10; done
[ -f $N/messen/p63/aus/fertig ] || $W/stil63.sh $N/messen/p63/repo $N/messen/p63/aus 30
[ -f $N/messen/p68/aus/fertig ] || $W/aufgaben68.sh $N/messen/p68 $N/messen/p68/aus 10
[ -f $N/messen/p75i/aus/fertig ] || $W/alleBefehle.sh $N/messen/p75g $N/messen/p75i/aus 3
