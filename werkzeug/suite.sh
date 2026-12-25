#!/bin/bash
# suite.sh <dir> <Name>: alle Tests in 10 Teilen nacheinander, fertige grüne Teile werden übersprungen. Protokoll: t/<Name>_<Teil>.log
W=$(cd "$(dirname "$0")" && pwd); mkdir -p "$W/t"; cd "$1" || exit 1
for i in 1 2 3 4 5 6 7 8 9 10; do l="$W/t/$2_$i"; [ -e "$l.ok" ] && continue
  if npx vitest run --shard=$i/10 > "$l.log" 2>&1; then touch "$l.ok"; rm -f "$l.fehler"; else touch "$l.fehler"; fi
  echo "$i $(ls "$l".ok "$l".fehler 2>/dev/null | sed 's/.*\.//') $(grep -E '^ *Tests ' "$l.log" | tail -1)"
done
grep -hE '^ *FAIL ' "$W/t/$2"_*.log | sort -u
