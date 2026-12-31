#!/bin/bash
# probelauf.sh <Repo> <Commit>: diesen Stand mit allen noch ausgeschalteten Teilen AN auf „arbeitsstand“ hochladen, damit GitHub alle Tests damit laufen lässt.
W=$(cd "$(dirname "$0")" && pwd); N=$(dirname "$W"); A=$N/ast; set -e
[ "$(git -C "$A" branch --show-current)" = arbeitsstand ]
cd "$A"; git ls-files -z | xargs -0 rm -f --; git -C "$1" archive "$2" | tar -xf -
sed -i 's/box: true, goal: false/box: true, goal: true/' src/sim/lineup.js
sed -i 's/export const PIXEL = { on: false }/export const PIXEL = { on: true }/' src/ui/ds.js
sed -i 's/export const RIM = { on: false }/export const RIM = { on: true }/' src/render/rim.js
sed -i 's/export const GROUNDS = { on: false }/export const GROUNDS = { on: true }/' src/render/venues/looks.js
sed -i 's/export const PACE = { on: false/export const PACE = { on: true/' src/render/pace.js
sed -i 's/export const ETAT = { on: false }/export const ETAT = { on: true }/' src/career/etat.js
sed -i -E 's/^  (council|safety|plan|experts): false,/  \1: true,/' src/career/desk.js
git add -A; git diff --cached --stat "$2" 2>/dev/null | tail -8
git commit -q -m "Probelauf: alle wartenden Teile eingeschaltet (nur Tests)" -m "Nicht auf main übernehmen." -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01UE5dc3hmvJu6wfoS1BsJqD"
for w in 0 5 15 45; do sleep $w; git push -q origin HEAD:arbeitsstand && break; done
[ "$(git ls-remote origin arbeitsstand | cut -f1)" = "$(git rev-parse HEAD)" ] && echo "hochgeladen $(git rev-parse HEAD)"
