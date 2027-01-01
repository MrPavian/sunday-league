# wartet, bis alle Prüfungen eines Standes fertig sind: ci.sh <sha> <Anzahl>
for i in $(seq 1 100); do
  r=$(gh api "repos/MrPavian/sunday-league/commits/$1/check-runs?per_page=100" --jq '[.check_runs[]|select(.conclusion!="skipped")|{s:.status,c:.conclusion,n:.name}] | "\(length) \([.[]|select(.s=="completed")]|length) \([.[]|select(.c=="success")]|length) \([.[]|select(.s=="completed" and .c!="success")|.n]|join(","))"' 2>/dev/null)
  set -- "$1" "$2" $r; [ "${4:-0}" -ge "$2" ] && [ "$4" = "$3" ] && { echo "fertig: $r"; exit 0; }; [ -n "$6" ] && { echo "Fehlschlag: $r"; exit 1; }; set -- "$1" "$2"; sleep 45
done; echo "Zeit um: $r"
