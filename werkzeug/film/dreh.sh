cd /tmp/claude-0/s/856900208832/scratchpad/film; rm -f fertig.txt
printf '%s\n' arena kreis hof kneipe aufstellung titel kader heute transfers tabelle handy | xargs -P 3 -I{} bash -c 'node film.mjs {} 60 >> dreh.log 2>&1'
echo fertig > fertig.txt
