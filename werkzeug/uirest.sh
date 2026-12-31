#!/bin/bash
# Oberflächenprüfungen ab „Alte Herren“ in zwei Spuren: uirest.sh <Server> <Repo> <Ausgabeordner>
cd "$(dirname "$0")"; U="node uiteil.mjs $1 $2"; O=$3
( $U oldboys alteHerren land,port,tiny,desk; $U oldboys alteHerrenTicker -; $U women frauen land,port,tiny,desk; $U relegation relegation -; $U core tickerRound - ) > $O/spur1.log 2>&1 &
( $U pub kneipe land,port,tiny,desk; $U phone phoneAndShare land,port,tiny,desk; $U tutorial tutorial land,port,tiny,desk; $U winter winterBreak - ) > $O/spur2.log 2>&1 &
wait; echo fertig; grep -hv "✓" $O/spur1.log $O/spur2.log | cut -c1-220
