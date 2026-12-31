// Aufstieg als Lernweg (ROADMAP 75 e, docs/TAKTIK-KERN-33-JE-PLATZ.md): Spielt die neue Liga mit einer anderen Spielerzahl, sagt der
// Co-Trainer in der Gruppe, was auf der Taktiktafel wegfällt und was dazukommt. Die Liste kommt aus denselben Regeln wie die Tafel
// (plan.js orderFits, tactics.js stylesFor), nicht aus einem festen Text. Schalter PITCH_LESSON, aus = keine Nachricht.
import { quote, tr } from '../core/i18n.js';
import { ORDERS } from '../sim/commands.js';
import { orderFits } from '../sim/plan.js';
import { PITCHES } from '../sim/pitch.js';
import { STYLES, stylesFor } from '../sim/tactics.js';
import { LEAGUES } from './clubs.js';

export const PITCH_LESSON = { on: false };

const FREE_LEAGUE = 5; // Freizeitliga ohne festes Format: 4 oder 5 gegen 5 je nach Platz (pitch.js)
const formatOf = (level) => LEAGUES[level]?.format ?? FREE_LEAGUE;
const list = (names) => names.map((n) => quote(n)).join(', ').replace(/, ([^,]*)$/, tr(' und $1', ' and $1'));

export function pitchLesson(career, from, to) {
  const [was, now] = [formatOf(from), formatOf(to)];
  if (!PITCH_LESSON.on || was === now) return null;
  const home = (level) => PITCHES[LEAGUES[level].humanVenue];
  const board = (level) => [...stylesFor(home(level)).map((id) => STYLES[id].label), ...Object.keys(ORDERS).filter((k) => orderFits(formatOf(level), ...k.split(':'))).map((k) => ORDERS[k].label)];
  const [before, after] = [board(from), board(to)];
  const gone = before.filter((x) => !after.includes(x)), added = after.filter((x) => !before.includes(x));
  const offside = (level) => !!home(level).offside;
  const parts = [tr(`In der neuen Liga spielen wir ${now} gegen ${now}, das System stellst du dafür neu ein.`, `In the new league we play ${now} v ${now}, so you set the system afresh.`)];
  if (gone.length) parts.push(tr(`Nicht mehr dabei: ${list(gone)}.`, `No longer available: ${list(gone)}.`));
  if (added.length) parts.push(tr(`Neu auf der Tafel: ${list(added)}.`, `New on the board: ${list(added)}.`));
  if (offside(to) && !offside(from)) parts.push(tr('Und ab jetzt gibt es Abseits.', 'And from now on there is offside.'));
  if (offside(from) && !offside(to)) parts.push(tr('Dafür gibt es kein Abseits mehr.', 'There is no offside any more, though.'));
  return `${career.staff?.cotrainer ? tr('Co-Trainer', 'Assistant') : tr('Taktiktafel', 'Tactics board')}: ${parts.join(' ')}`;
}
