// Was der aufgenommene Stadionsprecher sagt (ROADMAP 82 c): Satzteile je Sprache und die Reihenfolge je Durchsage. Reiner Text, damit
// scripts/stimmen genau diese Sätze aufnimmt. Er spricht für den Heimverein: sachlich bei Gegentoren, Karten und Wechseln, begeistert bei
// Heimtoren. Dort ruft er den Vornamen und die Leute den Nachnamen, danach „Danke!“ – „Bitte!“.
// Gruppen (Tonfall): satz sachlich, gruss herzlich, jubel begeistert; vor/nach Namen sachlich, ruf gerufener Vorname, chor von den Leuten
// gerufener Nachname; verein ganze Vereine; form/stamm/endung Teile der regionalen Vereine (career/verband.js), etwa „TSV“, „Schleusen“, „hofen“.
const to = (a, b, f) => Array.from({ length: b - a + 1 }, (_, i) => f(a + i));

export const SCORES = 7; // Spielstände bis 7 : 7 sind ganz aufgenommen, höhere aus Zahlen gebaut
const GOALS = ['nil', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];

export const TEXT = {
  de: {
    chor: { bitte: 'Bitte!' },
    satz: {
      plays: 'Heute spielt', against: 'gegen', home: 'unsere Mannschaft', away: 'unsere Gäste',
      goal: ['Tor für', 'Treffer für'], scorer: 'Torschütze:', stands: ['Es steht', 'Neuer Spielstand:'], own: 'Ein Eigentor.',
      sub: 'Spielerwechsel bei', subHome: 'Spielerwechsel bei unserer Mannschaft.', subAway: 'Spielerwechsel bei unseren Gästen.', off: 'Für', on: 'kommt',
      yellow: 'Gelbe Karte für', yellowred: 'Gelb-Rote Karte für', red: 'Rote Karte für',
      half: 'Halbzeit. Es steht', end: 'Das Spiel ist aus. Endstand:', crowd: 'Die heutige Zuschauerzahl:', versus: 'zu', thousand: 'tausend', one: 'eintausend',
    },
    gruss: {
      hello: ['Herzlich willkommen, liebe Zuschauer!', 'Liebe Fußballfreunde, herzlich willkommen!'], fair: ['Wir wünschen ein faires Spiel!', 'Viel Spaß beim Spiel!'],
      break: ['Würstchen gibt es an der Bude!', 'Gleich geht es weiter!'], thanks: ['Vielen Dank für Ihre Unterstützung!', 'Schön, dass Sie da sind!'],
      bye: ['Danke fürs Kommen! Kommen Sie gut nach Hause!', 'Bis zum nächsten Heimspiel!'],
    },
    jubel: {
      team: 'Und hier ist unsere Mannschaft!', goal: ['Tooor! Tooor! Tooor für unsere Mannschaft!', 'Tor! Tor! Tor! Was für ein Treffer!', 'Jaaa! Tooor für unsere Mannschaft!'],
      scorer: ['Torschütze:', 'Und der Torschütze:'], stands: 'Neuer Spielstand:', danke: 'Danke!',
      win: ['Schluss, aus, vorbei! Sieg für unsere Mannschaft!', 'Gewonnen! Was für ein Spiel!'], final: 'Endstand:', great: 'Danke für eure Unterstützung! Ihr wart großartig!',
    },
    player: (n) => `die Nummer ${n}`, hero: (n) => `Unsere Nummer ${n}!`, score: (a, b) => `${a} zu ${b}`, hundred: (n) => `${n}00`,
    added: (n) => (n === 1 ? 'Die Nachspielzeit beträgt eine Minute.' : `Die Nachspielzeit beträgt ${n} Minuten.`),
  },
  en: {
    chor: {},
    satz: {
      plays: 'Today we have', against: 'against', home: 'our team', away: 'our visitors',
      goal: ['Goal for', 'A goal for'], scorer: 'Scored by', stands: ['The score is', 'The new score:'], own: 'An own goal.',
      sub: 'Substitution for', subHome: 'Substitution for our team.', subAway: 'Substitution for our visitors.', off: 'Coming off,', on: 'Coming on,',
      yellow: 'Yellow card for', yellowred: 'Second yellow card for', red: 'Red card for',
      half: 'Half-time. The score is', end: 'Full time. The final score is', crowd: "Today's attendance is", versus: 'to', thousand: 'thousand', one: 'one thousand', and: 'and',
    },
    gruss: {
      hello: ['A warm welcome, ladies and gentlemen!', 'Good afternoon, football fans, and welcome!'], fair: ['We wish everyone a fair game!', 'Enjoy the match!'],
      break: ['Sausages at the stand!', 'Back in a few minutes!'], thanks: ['Thank you for your support!', 'Great to have you here!'],
      bye: ['Thanks for coming! Get home safely!', 'See you at the next home game!'],
    },
    jubel: {
      team: 'And here is our team!', goal: ['Goal! Goal! Goal for our team!', 'Goal! Goal! Goal! What a strike!', 'Yes! Goal for our team!'],
      scorer: ['Scored by', 'And the scorer is'], stands: 'The new score:', win: ["It's all over! A win for our team!", 'We have won! What a game!'], final: 'Final score:',
      great: 'Thank you for your support! You were brilliant!',
    },
    player: (n) => `number ${n}`, hero: (n) => `Our number ${n}!`, score: (a, b) => (a && a === b ? `${GOALS[a]} all` : `${GOALS[a]} ${GOALS[b]}`), hundred: (n) => `${n} hundred`,
    added: (n) => (n === 1 ? 'There will be one minute of added time.' : `There will be ${n} minutes of added time.`),
  },
};

// Alle festen Aufnahmen einer Sprache: { satz: [...], gruss: [...], jubel: [...] } (für scripts/stimmen und den Test).
export function fixedClips(lang) {
  const T = TEXT[lang], all = (o) => Object.values(o).flat(), scores = to(0, SCORES, (a) => to(0, SCORES, (b) => T.score(a, b))).flat();
  return {
    chor: all(T.chor),
    satz: [...new Set([...all(T.satz), ...to(1, 15, T.added), ...scores, ...to(0, 99, String), ...to(1, 9, T.hundred), ...to(1, 99, T.player)])],
    gruss: all(T.gruss),
    jubel: [...all(T.jubel), ...scores, ...to(1, 99, T.hero)],
  };
}

// Pausen (s) nach einem Baustein: im Satz, nach dem Satz; call – die Leute antworten sofort, next – der nächste Name fällt in die Antwort. Spielwerte.
export const PAUSE = { part: 0.05, name: 0.02, end: 0.32, call: 0.06, next: -0.12 };

// Eine Durchsage als Folge von Bausteinen { g: Gruppe, t: Text, gap, fans }. line: Zeile aus sim/announcer.js; has(g, t): Gibt es die Aufnahme?
export function speech(line, lang, has, pick = (a) => a[0]) {
  const T = TEXT[lang], out = [];
  const add = (g, t, gap = PAUSE.end, fans = 0) => out.push({ g, t, gap, fans });
  const part = (key, gap = PAUSE.part) => add('satz', [T.satz[key]].flat().length > 1 ? pick(T.satz[key]) : T.satz[key], gap);
  const joy = (key, gap = PAUSE.end) => add('jubel', pick([T.jubel[key]].flat()), gap);
  const say = (key) => add('gruss', pick(T.gruss[key]));
  const names = (p) => [p?.name.split(' ')[0] ?? '', p?.name.split(' ').slice(1).join(' ') ?? ''];
  const number = (p) => p?.shirtNo >= 1 && p.shirtNo <= 99;
  // Spieler sachlich: Vor- und Nachname, sonst die Nummer; false, wenn beides fehlt.
  const known = (p) => has('vor', names(p)[0]) && has('nach', names(p)[1]);
  const player = (p, gap) => {
    const [a, b] = names(p);
    if (known(p)) add('vor', a, PAUSE.name), add('nach', b, gap);
    else if (number(p)) add('satz', T.player(p.shirtNo), gap);
  };
  // Verein: ganz aufgenommen, aus Teilen (die Jahreszahl sagt er nicht) oder „unsere Mannschaft“ / „unsere Gäste“.
  const pieces = (name) => {
    const parts = [];
    for (const w of name.replace(/ \d+$/, '').split(' ')) {
      const cut = [...w].map((_, i) => i).find((i) => has('stamm', w.slice(0, i)) && has('endung', w.slice(i)));
      if (has('form', w)) parts.push(['form', w, PAUSE.name]);
      else if (cut) parts.push(['stamm', w.slice(0, cut), 0], ['endung', w.slice(cut), PAUSE.part]);
      else return null;
    }
    return parts;
  };
  const spoken = (t) => line.names[t] && (has('verein', line.names[t]) || !!pieces(line.names[t]));
  const club = (t, gap) => {
    const name = line.names[t];
    if (!spoken(t)) return part(t ? 'away' : 'home', gap);
    if (has('verein', name)) return add('verein', name, gap);
    for (const [g, w, k] of pieces(name)) add(g, w, k);
    out.at(-1).gap = gap;
  };
  const amount = (n, gap) => {
    const k = Math.floor(n / 1000), h = Math.floor((n % 1000) / 100), r = n % 100;
    if (k === 1) part('one', PAUSE.name);
    else if (k) add('satz', String(k), PAUSE.name), part('thousand', PAUSE.name);
    if (h) add('satz', T.hundred(h), PAUSE.name);
    if (r && (k || h) && T.satz.and) part('and', PAUSE.name);
    if (r || !n) add('satz', String(r), PAUSE.name);
    out.at(-1).gap = gap;
  };
  const score = (g) => {
    const [a, b] = line.score;
    if (a <= SCORES && b <= SCORES) add(g, T.score(a, b));
    else amount(a, PAUSE.name), part('versus', PAUSE.name), amount(b, PAUSE.end);
  };

  const { kind, p } = line;
  if (kind === 'welcome') say('hello'), part('plays'), club(0, PAUSE.part), part('against'), club(1, PAUSE.end), say('fair');
  else if (kind === 'lineup') {
    joy('team');
    for (const q of line.players) {
      const [a, b] = names(q);
      if (has('ruf', a) && has('chor', b)) add('ruf', a, PAUSE.call), add('chor', b, PAUSE.next, 1);
      else if (number(q)) add('jubel', T.hero(q.shirtNo), PAUSE.name);
    }
  } else if (kind === 'goal' && line.home) {
    const [a, b] = names(p);
    joy('goal');
    if (has('ruf', a) && has('chor', b)) {
      joy('scorer', PAUSE.part);
      for (const loud of [1, 1.3]) add('ruf', a, PAUSE.call), add('chor', b, PAUSE.end, loud);
    } else if (number(p)) add('jubel', T.hero(p.shirtNo));
    joy('stands', PAUSE.part), score('jubel');
    if (T.jubel.danke) joy('danke', PAUSE.call), add('chor', T.chor.bitte, PAUSE.end, 1.3);
  } else if (kind === 'goal') {
    if (line.own) part('own', PAUSE.end);
    else {
      part('goal'), club(line.team, PAUSE.end);
      if (known(p) || number(p)) part('scorer'), player(p, PAUSE.end);
    }
    part('stands'), score('satz');
  } else if (kind === 'sub') {
    if (spoken(line.team)) part('sub'), club(line.team, PAUSE.end);
    else part(line.team ? 'subAway' : 'subHome', PAUSE.end);
    if ([p, line.on].every((q) => known(q) || number(q))) part('off'), player(p, PAUSE.part), part('on'), player(line.on, PAUSE.end);
  } else if (kind === 'card') {
    if (!known(p) && !number(p)) return [];
    part(line.color), player(p, spoken(line.team) ? 0.12 : PAUSE.end);
    if (spoken(line.team)) club(line.team, PAUSE.end);
  } else if (kind === 'added') add('satz', T.added(Math.min(15, Math.max(1, line.minutes))));
  else if (kind === 'crowd') part('crowd'), amount(line.count, PAUSE.end), say('thanks');
  else if (kind === 'half') part('half'), score('satz'), say('break');
  else if (kind === 'end') {
    if (line.score[0] > line.score[1]) joy('win'), joy('final', PAUSE.part), score('jubel'), joy('great');
    else part('end'), score('satz'), say('bye');
  }
  return out;
}
