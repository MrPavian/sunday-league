cd "$(dirname "$0")"; R=/tmp/claude-0/s/856900208832/scratchpad/regie; export W=nass
until grep -q fertig kette6.stufen; do sleep 2; done
./lauf.sh $R/b6 grossfeld 2 4 nass trocken
./lauf.sh $R/b6 hinterhof 8 4 nass trocken
echo fertig > kette7.stufen
