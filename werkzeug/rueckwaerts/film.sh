#!/bin/bash
# film.sh: Vergleichsszenen vorher/nachher aufnehmen, je zwei gleichzeitig
cd /tmp/claude-0/s/856900208832/scratchpad/rw
for a in 0 1; do timeout 280 node film.mjs park 9 67.5 5 0.5 $a f/p$a > f/p$a.log 2>&1 & done; wait
for a in 0 1; do timeout 280 node film.mjs grossfeld 9 65 5 0.5 $a f/g$a > f/g$a.log 2>&1 & done; wait
for k in p g; do ffmpeg -loglevel error -y -framerate 15 -i f/${k}0/%03d.png -framerate 15 -i f/${k}1/%03d.png -filter_complex "[0:v][1:v]vstack=inputs=2" -c:v libx264 -pix_fmt yuv420p -crf 18 $k.mp4; done
cat f/*.log
