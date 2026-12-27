#!/bin/bash
# video.sh: Szenen mit Regie neu aufnehmen und als Vergleich (oben heute, unten Regie) zusammensetzen
cd "$(dirname "$0")"
for j in "corner ecke 7" "sub wechsel 7" "card karte 6 grossfeld_tribuene 800 450 1 1 3.6"; do set -- $j; timeout 80 node film.mjs $1 $2 $3 $4 $5 $6 $7 $8 $9 > $2.log 2>&1 & done; wait 2>/dev/null
F=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf; lab(){ echo "drawtext=fontfile=$F:text='$1':x=14:y=12:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=8"; }
for s in "ecke Ecke" "tor Tor" "wechsel Wechsel" "karte Karte"; do set -- $s; ffmpeg -y -loglevel error -i ${1}0.mp4 -i $1.mp4 -filter_complex "[0:v]scale=800:450,$(lab "$2 - heute")[a];[1:v]scale=800:450,$(lab "$2 - mit Regie")[b];[a][b]vstack=shortest=1,fps=12,format=yuv420p[v]" -map "[v]" -c:v libx264 v_$1.mp4; echo "file v_$1.mp4"; done > liste.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i liste.txt -c copy kameraregie-vergleich.mp4; ffprobe -v error -show_entries format=duration,size -of csv=p=0 kameraregie-vergleich.mp4
ffmpeg -y -loglevel error -i kameraregie-vergleich.mp4 -vf "select='eq(n\,40)+eq(n\,88)+eq(n\,130)+eq(n\,185)',scale=640:-1,tile=4x1" -frames:v 1 -update 1 kameraregie-bild.png
