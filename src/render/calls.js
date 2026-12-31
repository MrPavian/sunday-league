// Zurufe der Spieler (Audit P3-14, docs/TAKTIK-KERN-32-TON.md): Wer sieht, dass der Mitspieler gleich angegriffen wird, ruft „Hintermann!“, wer frei
// steht, ruft „Hier!“. Nur Bild und Ton: liest den Spielstand und verändert ihn nicht. Alles Spielwerte, Zeiten in s, Wege in m.
//
// gap – Pause zwischen zwei Zurufen; same – bis derselbe Anlass wieder gerufen wird; show – so lange steht die Blase; press – Gegner so nah
// am Ballführenden: „Hintermann!“ bzw. „Hier!“; free – kein Gegner im Umkreis: „Zeit!“; open – so frei muss stehen, wer „Hier!“ ruft; ear –
// so weit reicht ein Zuruf.
import { tr } from '../core/i18n.js';

export const CALLS = { on: true, gap: 9, same: 24, show: 1.4, press: 2.8, free: 9, open: 5, ear: 22 };
// Alle Zurufe in beiden Sprachen; die Aufnahmen dazu erzeugt scripts/stimmen in derselben Reihenfolge.
export const LINES = {
  man: [['Hintermann!', 'Mann kommt!', 'Achtung, hinten!'], ['Man on!', 'Behind you!', 'Watch your back!']],
  time: [['Zeit!', 'Dreh auf!', 'Du hast Platz!'], ['Time!', 'Turn!', 'You’ve got space!']],
  here: [['Hier!', 'Spiel ab!', 'Ich bin frei!'], ['Here!', 'Pass it!', 'I’m free!']],
  corner: [['Jeder einen!', 'Ran an den Mann!', 'Keiner frei!'], ['Pick up!', 'Mark up!', 'Nobody free!']],
  out: [['Raus da!', 'Aufrücken!', 'Hinten raus!'], ['Push out!', 'Move up!', 'Out, out!']],
  goOn: [['Weiter geht’s!', 'Kopf hoch!', 'Den holen wir auf!'], ['Come on!', 'Heads up!', 'We’ll get it back!']],
};
export const WORDS = Object.fromEntries(Object.entries(LINES).map(([k, [de, en]]) => [k, tr(de, en)]));
const FIRST = Object.fromEntries(Object.keys(LINES).map((k, i) => [k, Object.values(LINES).slice(0, i).reduce((n, [de]) => n + de.length, 0)])); // Nummer des ersten Satzes je Anlass
const STEP = 1 / 60;
const dist = (a, b) => Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z);

export function createCalls() {
  let match = null, n = 0, now = null, lastAt = -1e9, said = {}, passTo = null, count = 0, conceded = null;
  const since = (at) => (n - at) * STEP;
  const say = (kind, p) => {
    if (!p || since(lastAt) < CALLS.gap || since(said[kind] ?? -1e9) < CALLS.same) return;
    said[kind] = lastAt = n;
    const list = WORDS[kind], i = count++ % list.length;
    now = { kind, player: p, text: list[i], line: FIRST[kind] + i, voice: ([...String(p.id)].reduce((s, c) => s + c.charCodeAt(0) * 7, 0) % 11) / 10, at: n };
  };

  return {
    // Nach jedem gezeigten Schritt mit seinen Ereignissen. Liefert den Zuruf, wenn gerade einer beginnt.
    feed(m) {
      if (match !== m) (now = passTo = conceded = null), (said = {}), (lastAt = n);
      match = m;
      n++;
      if (!CALLS.on) return null;
      const before = now, on = m.players;
      const nearest = (p, list) => list.reduce((b, q) => (q !== p && (!b || dist(p, q) < dist(p, b)) ? q : b), null);
      const mates = (p) => on.filter((q) => q.team === p.team && q !== p), foes = (p) => on.filter((q) => q.team !== p.team);
      const gapTo = (p) => { const f = nearest(p, foes(p)); return f ? dist(p, f) : 99; };
      const keeper = (team) => on.find((p) => p.team === team && p.role === 'gk');
      for (const e of m.events) {
        if (e.type === 'pass') passTo = e.targetId;
        else if (e.type === 'touch' && e.playerId === passTo) {
          passTo = null;
          const p = on.find((q) => q.id === e.playerId), caller = p && nearest(p, mates(p));
          if (!caller || dist(p, caller) > CALLS.ear) continue;
          const d = gapTo(p);
          if (d < CALLS.press) say('man', caller);
          else if (d > CALLS.free) say('time', caller);
        } else if (e.type === 'catch') say('out', on.find((q) => q.id === e.playerId));
        else if (e.type === 'goal') conceded = 1 - e.team;
        else if (e.type === 'setpiece' && e.kind === 'corner') say('corner', keeper(1 - e.team));
        else if (e.type === 'setpiece' && e.kind === 'kickoff' && conceded != null) {
          say('goOn', keeper(conceded));
          conceded = null;
        }
      }
      // Ballführender unter Druck: Der nächste freie Mitspieler bietet sich an.
      if (n % 15 === 0 && m.phase === 'play' && since(lastAt) > CALLS.gap) {
        const p = on.find((q) => q.id === m.ball.lastTouch && Math.hypot(q.pos.x - m.ball.pos.x, q.pos.z - m.ball.pos.z) < 1.5);
        if (p && gapTo(p) < CALLS.press) say('here', nearest(p, mates(p).filter((q) => q.role !== 'gk' && dist(p, q) < CALLS.ear && gapTo(q) > CALLS.open)));
      }
      return now !== before ? now : null;
    },
    // Der Zuruf, dessen Blase gerade zu sehen ist.
    current: () => (now && since(now.at) < CALLS.show ? now : null),
  };
}
