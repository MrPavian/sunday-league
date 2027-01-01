// Höhepunkte in 3D und Tor-Wiederholung (ROADMAP 64/65): Regie zwischen dem echten Spiel und dem, was gezeigt wird. Das echte Spiel
// rechnet in den Höhepunkt-Ansichten ungesehen voraus, bis etwas passiert, das zur gewählten Ansicht gehört. Gezeigt werden dann die
// Sekunden davor aus einer Kopie (replay.js); am Ereignis angekommen, übernimmt nahtlos das echte Spiel, das genau dort wartet.
// Danach läuft es live weiter, bis es ruhig ist – folgt gleich die nächste Szene, geht es ohne Schnitt weiter. Eingriffe wirken immer
// aufs echte Spiel. Verändert das Ergebnis nicht: gleicher Seed, gleiches Spiel. Kennt kein three.js und keine Oberfläche.
// Nebenbei merkt sie sich die besten Szenen (bestscenes.js), die man nach dem Abpfiff ansehen kann (playBest).
import { BEST, createBestScenes } from './bestscenes.js';
import { createChanceLog, feedChances } from './chances.js';
import { shout } from './coach.js';
import { createCommentator } from './commentary.js';
import { stepMatch } from './match.js';
import { footballMinute } from './minute.js';
import { createRecorder, playFrom, STEP } from './replay.js';
import { findAnyPlayer } from './squad.js';

export const VIEW_MODES = ['ganz', 'wichtig', 'hoehepunkte', 'tore'];

// Alles Spielwerte, Zeiten in Sekunden Spielablauf, wenn nicht anders gesagt.
// lead/tail – so viel vor und nach dem Ereignis; stopLead/stopTail – dasselbe für alles, was nie übersprungen wird (Halbzeit,
// Lagekarte, Vorfall, Elfmeterschießen, Abpfiff); start – so lange ist der Anpfiff zu sehen; every – Abstand der Schnappschüsse;
// budget – Rechenzeit je Bild beim Vorauslaufen (ms); showAfter/minShow – die Tafel „Weiter zur nächsten Szene“ kommt erst nach
// showAfter und bleibt dann mindestens minShow stehen (echte Sekunden, sonst flackert sie).
// replay: before – so lange vor dem Tor beginnt die Wiederholung, after – so lange danach endet sie; min – kürzer lohnt sie nicht
// (Eingriff kurz vor dem Tor); wait – so lange läuft vorher der Jubel; speed – Tempo bis zum Schuss, slow – Zeitlupe von slowLead vor
// dem Schuss (höchstens slowMax vor dem Tor) bis slowTail nach dem Tor, jeweils × Echtzeit.
export const HIGHLIGHTS = {
  lead: 8, tail: 5, stopLead: 3, stopTail: 2.5, start: 5, every: 3, budget: 28, showAfter: 0.25, minShow: 0.8,
  replay: { before: 5.5, after: 0.7, min: 1.5, wait: 1.6, speed: 0.85, slow: 0.35, slowLead: 0.4, slowMax: 2, slowTail: 0.25 },
};

const isShot = (e) => e.type === 'shot' || (e.type === 'header' && e.onGoal);

// Hier hat der Trainer etwas zu entscheiden oder das Spiel steht: nie überspringen, live zeigen, solange es dauert.
export const mustShow = (m) => !!m.coachCard || ['halftime', 'incident', 'shootout', 'ended'].includes(m.phase);

// Gehört der letzte Schritt (m.events) in die Ansicht? { lead, tail } in Sekunden oder null. big: gerade eine große Chance
// (chances.js, XG.scene). Tore und Verletzungen der eigenen Mannschaft (da will man wechseln können) zählen in jeder Ansicht,
// große Chancen und Elfmeter nicht bei „Nur Tore“, Fouls, Karten und alle Schüsse nur bei „Alles Wichtige“.
export function sceneOf(mode, m, big = false) {
  const own = m.manager ? m.coachTeam : m.humanTeam;
  const has = (test) => m.events.some(test);
  const hit =
    has((e) => e.type === 'goal' || (e.type === 'var_check' && (e.what === 'goal' || mode !== 'tore')) || (e.type === 'injury' && e.team === own)) ||
    (mode !== 'tore' && (big || (m.phase === 'setpiece' && m.setPiece?.type === 'penalty'))) ||
    (mode === 'wichtig' && has((e) => isShot(e) || e.type === 'foul' || e.type === 'card'));
  if (hit) return { lead: HIGHLIGHTS.lead, tail: HIGHLIGHTS.tail };
  return mustShow(m) ? { lead: HIGHLIGHTS.stopLead, tail: HIGHLIGHTS.stopTail } : null;
}

const steps = (s) => Math.round(s / STEP);

// state: 'live' – das echte Spiel ist zu sehen; 'ahead' – es rechnet ungesehen voraus; 'scene' – eine Kopie zeigt die Sekunden bis
// zum Ereignis; 'replay' – Tor-Wiederholung oder beste Szenen, das echte Spiel steht. shown – das Spiel, das gerade zu sehen ist.
// mode und replays darf der Aufrufer jederzeit ändern. onHidden(events): Ereignisse eines ungesehenen Schritts.
export function createDirector(match, { mode = 'ganz', replays = false, onHidden = null, now = () => performance.now() } = {}) {
  const R = HIGHLIGHTS.replay;
  const rec = createRecorder(match, { every: HIGHLIGHTS.every, back: Math.max(HIGHLIGHTS.lead, R.before + R.wait) });
  const chances = createChanceLog(match);
  const talk = createCommentator(match, match.seed);
  const best = createBestScenes();
  let at = 0; // Schritt der gezeigten Kopie
  let seen = 0; // bis hierhin war das echte Spiel schon zu sehen
  let until = match.time > 0 ? 0 : steps(HIGHLIGHTS.start); // so lange mindestens live
  let pending = false; // Ereignisse des letzten ungesehenen Schritts warten noch aufs Zeigen
  let shotAt = -1e9;
  let check = null; // Tor, das der Videoassistent noch prüft
  let goal = null; // Tor, dessen Wiederholung noch kommt
  let replay = null;
  let queue = []; // beste Szenen, die noch kommen
  let board = null;
  let texts = [];

  // Ein Schritt des echten Spiels; liefert die Szene, die er auslöst, oder null.
  function advance(input) {
    const n = chances.scenes.length;
    const lines = talk.lines.length;
    rec.every = d.mode === 'ganz' && !d.replays ? BEST.every : HIGHLIGHTS.every;
    rec.step(input);
    if (rec.touchedAt === rec.n) best.cut(rec.n - 1);
    feedChances(chances, match);
    const from = () => rec.find(rec.n - steps(R.before)) ?? rec.shots[0];
    const minute = () => footballMinute(match, match.time);
    for (const e of match.events) {
      if (isShot(e)) shotAt = rec.n;
      else if (e.type === 'var_check' && e.what === 'goal') check = { n: rec.n, shotAt, from: from(), side: Math.sign(match.ball.pos.x || 1) };
      else if (e.type === 'offside') check = null;
      else if (e.type === 'goal') {
        const g = check ?? { n: rec.n, shotAt, from: from(), side: Math.sign(match.ball.pos.x || 1) };
        check = null;
        if (d.replays) goal = { ...g, due: rec.n + steps(R.wait) };
        best.add({ ...g, goal: true, name: findAnyPlayer(match, e.scorerId)?.name ?? '', ownGoal: !!e.ownGoal, score: [...match.score], minute: minute() });
      }
    }
    const big = chances.scenes.length > n && chances.scenes.at(-1);
    if (big && big.result !== 'goal') best.add({ n: rec.n, shotAt: rec.n, from: from(), side: big.dir, goal: false, name: big.name, xg: big.xg, minute: minute() });
    if (match.phase === 'ended') match.chances = chances; // für das Tor des Monats (career/goalofmonth.js)
    if (d.mode === 'ganz') return null;
    talk.feed(match.events);
    for (const l of talk.lines.slice(lines)) texts.push({ n: rec.n, text: l.text });
    return sceneOf(d.mode, match, !!big);
  }

  function goLive() {
    d.state = 'live';
    d.shown = match;
    d.clip = null;
    replay = null;
  }

  function goAhead() {
    d.state = 'ahead';
    d.found = null;
    seen = rec.n;
    texts = [];
    board = { time: match.time, score: [...match.score] };
  }

  function startReplay() {
    const g = goal;
    goal = null;
    if (g.n - Math.max(g.from.n, g.n - steps(R.before)) >= steps(R.min)) playClip(g, g.n + steps(R.after));
  }

  function playClip(g, to) {
    at = Math.max(g.from.n, g.n - steps(R.before));
    d.shown = playFrom(g.from, at);
    d.state = 'replay';
    d.cut = true;
    replay = { to, side: g.side, slowTo: g.n + steps(R.slowTail), slowFrom: Math.max(g.n - steps(R.slowMax), Math.min(g.shotAt, g.n) - steps(R.slowLead)), prev: new Map() };
  }

  // Nächste der besten Szenen; false, wenn keine mehr kommt.
  function nextClip() {
    const s = queue.shift();
    if (!s) return false;
    playClip(s, Math.min(s.to, rec.n - 1)); // nie bis in den Abpfiff
    d.clip = { ...d.clip, i: d.clip.i + 1, scene: s };
    return true;
  }

  // Zuruf, während das echte Spiel am Ereignis wartet: sofort gerufen, zu sehen, sobald die Szene dort ankommt.
  function callOut(input) {
    if (pending && input?.shout != null && shout(match, input.shout)) rec.touch();
  }

  const bodies = () => [d.shown.ball, ...(d.shown.referee ? [d.shown.referee] : []), ...d.shown.players];

  const d = {
    match, mode, replays,
    state: 'live',
    shown: match,
    found: null, // gefundene Szene, solange die Tafel noch steht
    cut: false, // Bildsprung: Kamera sofort an den Ball
    clip: null, // läuft gerade eine der besten Szenen: { i, n, scene }
    touch: () => rec.touch(),

    // Nächster gezeigter Schritt (live oder Szene). Liefert das Spiel, dessen Ereignisse jetzt zu zeigen und danach zu leeren sind.
    next(input) {
      if (d.state === 'ahead') goLive(); // Ansicht mittendrin auf „Ganzes Spiel“ gestellt
      callOut(input);
      if (d.state === 'scene') {
        if (at < rec.n - 1) {
          stepMatch(d.shown, undefined, STEP);
          at++;
          return d.shown;
        }
        goLive();
      }
      if (pending) pending = false;
      else {
        const s = advance(input);
        if (s) until = Math.max(until, rec.n + steps(s.tail));
      }
      if (goal && rec.n >= goal.due) startReplay();
      else if (d.mode !== 'ganz' && !goal && rec.n >= until && !mustShow(match)) goAhead();
      return match;
    },

    // Ungesehen vorausrechnen, höchstens ms Millisekunden lang. Der auslösende Schritt behält seine Ereignisse, bis er zu sehen ist.
    ahead(ms, input) {
      callOut(input);
      const t0 = now();
      while (!d.found && now() - t0 < ms) {
        d.found = advance(input);
        input = undefined;
        if (d.found) pending = true;
        else {
          onHidden?.(match.events);
          match.events.length = 0;
        }
      }
    },

    // Gefundene Szene zeigen: ab lead Sekunden vor dem Ereignis, aber nichts, was schon zu sehen war.
    open() {
      until = rec.n + steps(d.found.tail);
      at = Math.max(rec.n - steps(d.found.lead), seen, rec.shots[0].n);
      d.found = null;
      d.cut = true;
      if (at >= rec.n - 1) return goLive();
      d.shown = rec.at(at);
      d.state = 'scene';
    },

    // Was die Oberfläche beim Vorauslaufen sehen darf: Die Uhr hinkt um den Vorlauf nach, und nichts verrät die nächste Szene.
    board: () => Object.create(match, { time: { value: Math.max(board.time, match.time - HIGHLIGHTS.lead) }, score: { value: board.score }, phase: { value: 'play' }, shootout: { value: null }, coachCard: { value: null } }),
    line: () => texts.filter((x) => x.n <= rec.n - steps(HIGHLIGHTS.lead)).at(-1)?.text ?? '',

    // Beste Szenen nach dem Abpfiff: wie viele es gibt, und alle nacheinander ansehen (jede läuft wie eine Tor-Wiederholung).
    bestCount: () => best.list().length,
    playBest() {
      if (match.phase !== 'ended' || d.state !== 'live') return false;
      queue = best.list();
      d.clip = { i: 0, n: queue.length };
      if (nextClip()) return true;
      d.clip = null;
      return false;
    },

    // Wiederholung: Seite des Tors, Tempo, nächster Schritt (null = vorbei), abbrechen (beste Szenen: nur diese oder alle).
    side: () => replay.side,
    speed: () => (at >= replay.slowFrom && at < replay.slowTo ? R.slow : R.speed),
    nextReplay() {
      if (at >= replay.to) {
        d.skip();
        return null;
      }
      for (const b of bodies()) replay.prev.set(b, { ...b.pos });
      stepMatch(d.shown, undefined, STEP);
      at++;
      return d.shown;
    },
    skip(all = false) {
      if (d.state !== 'replay') return;
      if (all) queue = [];
      if (nextClip()) return;
      goLive();
      d.cut = true;
    },
    // Zeitlupe ohne Ruckeln: für die Dauer von draw() stehen Ball und Spieler zwischen den letzten beiden Schritten (k 0 … 1).
    glide(k, draw) {
      const real = new Map();
      for (const b of bodies()) {
        const p = replay.prev.get(b);
        if (!p || Math.hypot(p.x - b.pos.x, p.z - b.pos.z) > 1) continue; // neu oder versetzt
        real.set(b, { ...b.pos });
        for (const c of Object.keys(p)) b.pos[c] = p[c] + (b.pos[c] - p[c]) * k;
      }
      try {
        draw();
      } finally {
        for (const [b, p] of real) Object.assign(b.pos, p);
      }
    },
  };
  return d;
}
