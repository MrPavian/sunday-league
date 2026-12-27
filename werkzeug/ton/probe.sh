#!/bin/bash
# probe.sh: Bild und Ton zweier Spielstellen, heute (0) und neu (1), daraus zwei Filme
export VORLAUF=10; cd "$(dirname "$0")"
eins() { [ -s "p_$1_$3.mp4" ] && return; RUF=$3 SEITE=1 timeout 400 node film.mjs frei p_$1_$3 $2 $1 960 540 1 0 16 12 > p_$1_$3.log 2>&1; timeout 200 node ton.mjs frei p_$1_$3.wav $2 $1 $3 0 16 > p_$1_$3.tonlog 2>&1
  ffmpeg -y -loglevel error -framerate 12 -i p_$1_$3_bilder/%04d.jpg -i p_$1_$3.wav -t 16 -c:v libx264 -crf 24 -pix_fmt yuv420p -r 24 -c:a aac -b:a 160k -ar 44100 p_$1_$3.mp4; }
(eins park 5 1; eins park 5 0) & (eins stadion 7 1; eins stadion 7 0) & wait
for a in 0 1; do printf "file p_park_$a.mp4\nfile p_stadion_$a.mp4\n" > l_$a.txt; ffmpeg -y -loglevel error -f concat -i l_$a.txt -c copy ton_$a.mp4; done
cat p_*.tonlog | cut -c1-420; tail -qn1 p_*_?.log | cut -c1-200; ls -la ton_?.mp4
