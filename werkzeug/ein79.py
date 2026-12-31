import re
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        assert s.count(a)==1,(path,s.count(a),a[:70])
        s=s.replace(a,b)
    open(path,'w').write(s)

sub('src/career/health.js',[
("import { startStory } from './stories.js';\n",""),
("import { derbyThisWeek } from './derby.js';\n","import { derbyThisWeek } from './derby.js';\nimport { fitsEvent } from './eventfit.js';\n"),
("  from: 2, gap: 2, calm: 3, // schwere Fälle: ab Saison 2, höchstens jede zweite Saison, nicht in den letzten drei Spieltagen (Spielwerte)\n",
 "  // Spielwerte: schwere Fälle ab Saison 2, höchstens jede zweite Saison, dieselbe Art frühestens nach fünf, nicht in den letzten drei\n  // Spieltagen. Damit seltener als in Wirklichkeit (eine Depression träfe fast jeden Kader jedes Jahr).\n  from: 2, gap: 2, sameGap: 5, calm: 3, fluGap: 3,\n"),
# Auslosung: erst die Art, dann die Person
("""  const hits = [];
  for (const idx of squad(c)) if (!playerOf(c, idx).custom && rng.next() < depressionRate(playerOf(c, idx).age)) hits.push({ kind: 'tief', idx });
  for (const [role, x] of Object.entries(c.staff ?? {})) if (x?.name && !x.playing && rng.next() < HEALTH.longSick) hits.push({ kind: 'amt', role });
  for (const p of people(c)) if ((p.kind === 'amt' && c.staff?.[p.role]) || p.kind === 'ah') if (rng.next() < heartRate(p.age, p.female)) hits.push({ kind: 'herz', key: p.key });
  if (!hits.length) return null;
  return { ...rng.pick(hits), round""",
"""  const open = (id) => fitsEvent(c, id) && c.season - (h.seen?.[id] ?? -99) >= HEALTH.sameGap;
  const hits = { tief: [], amt_krank: [], herz: [] };
  for (const idx of squad(c)) if (!playerOf(c, idx).custom && rng.next() < depressionRate(playerOf(c, idx).age)) hits.tief.push({ idx });
  for (const [role, x] of Object.entries(c.staff ?? {})) if (x?.name && !x.playing && rng.next() < HEALTH.longSick) hits.amt_krank.push({ role });
  for (const p of people(c)) if ((p.kind === 'amt' && c.staff?.[p.role]) || p.kind === 'ah') if (rng.next() < heartRate(p.age, p.female)) hits.herz.push({ key: p.key });
  // Erst die Art, dann der Mensch: sonst wäre es fast immer dieselbe Geschichte.
  const ids = Object.keys(hits).filter((id) => hits[id].length && open(id));
  if (!ids.length) return null;
  const id = rng.pick(ids);
  return { id, ...rng.pick(hits[id]), round"""),
("  comeBack(c, h);\n  flu(c, h);\n","  comeBack(c, h);\n  lowWeek(c, h);\n  flu(c, h);\n"),
("  [heavyCase, kneeFear, retrain, care, slump]","  [lowVisit, heavyCase, kneeFear, retrain, care, slump]"),
("  if (!canLose(c, sick.length)) sick.length = Math.max(0, squad(c).length - 7);\n","  while (sick.length && !canLose(c, sick.length)) sick.pop();\n"),
("  if (sick.length > 1 && !c.week.event && !derbyThisWeek(c)) setEvent(","  // Die Entscheidung nur alle paar Jahre, sonst liest man jeden Winter dasselbe.\n  if (sick.length < 2 || c.week.event || derbyThisWeek(c) || c.season - (h.fluTold ?? -99) < HEALTH.fluGap) return;\n  h.fluTold = c.season;\n  setEvent("),
("""  h.due = null;
  if (d.kind === 'tief') {
    if (!squad(c).includes(d.idx) || !fit(c, d.idx) || !canLose(c)) return false;
    h.last = c.season;
    return setEvent(c, 'tief', { s: d.idx }, [d.idx]);
  }
  if (d.kind === 'amt') {
    const x = c.staff?.[d.role];
    if (!x?.name || x.playing) return false;
    h.last = c.season;
    return setEvent(c, 'amt_krank', { name: x.name, role: d.role });
  }
  const p = people(c).find((x) => x.key === d.key);
  if (!p) return false;
  h.last = c.season;
  return setEvent(c, 'herz', { name: p.name, role: p.role ?? null, old: p.idx });
}""",
"""  h.due = null;
  const told = (ctx, members) => ((h.last = c.season), ((h.seen ??= {})[d.id] = c.season), setEvent(c, d.id, ctx, members));
  if (d.id === 'tief') return squad(c).includes(d.idx) && fit(c, d.idx) && canLose(c) && told({ s: d.idx }, [d.idx]);
  if (d.id === 'amt_krank') {
    const x = c.staff?.[d.role];
    return !!x?.name && !x.playing && told({ name: x.name, role: d.role });
  }
  const p = people(c).find((x) => x.key === d.key);
  return !!p && told({ name: p.name, role: p.role ?? null, old: p.idx });
}"""),
("""// Wer nach einer Verletzung nie wieder spielen kann und noch keine""","""// Sportinvalidität (injuries.js): Wer kein Amt bekommt, meldet sich später noch einmal.
export function invalidOut(c, idx) {
  const a = LIFEPATHS.on && c.alumni.find((x) => x.idx === idx);
  if (a) a.invalid = { season: c.season, round: c.round };
}
// Wer nach einer Verletzung nie wieder spielen kann und noch keine"""),
("  if (c.season < 2 || c.round < (h.careRound ?? 1)","  if (c.season < 2 || !fitsEvent(c, 'vorsorge') || c.round < (h.careRound ?? 1)"),
("haben Grippe und liegen im Bett. Am Donnerstag wäre Training.`","haben Grippe und liegen im Bett. Sollen die anderen trotzdem trainieren?`"),
("have the flu and are in bed. Training is due on Thursday.`","have the flu and are in bed. Should the others train anyway?`"),
("war seit Wochen nicht beim Training. Am Telefon spricht er leise:","ist seit Wochen still und kommt kaum noch zum Training. Am Telefon sagt er leise:"),
("hasn't been to training for weeks. On the phone he speaks quietly:","has been quiet for weeks and hardly comes to training any more. On the phone he says softly:"),
("„Alles gut, Trainer.“ Das stimmt","„Alles gut.“ Das stimmt"),
('"All good, boss." That','"All good." That'),
])
s=open('src/career/health.js').read()
i=s.index("// Geschichte „tief“ (stories.js)")
s=s[:i]+"""// Depression: Wochen bis zur Rückkehr. Mit ärztlicher Hilfe rund drei Monate, sonst länger, Druck macht es am längsten
// (Modell innerhalb der drei bis sechs Monate aus der Quelle).
const LOW_WEEKS = { arzt: 12, zeit: 15, druck: 18 };
function low(c, idx, way) {
  c.health.low = { idx, left: LOW_WEEKS[way], season: c.season };
  away(c, idx, 2, OUT());
}
const OUT = () => tr('Ich setze noch aus. Danke für eure Nachrichten.', "I'm still sitting out. Thanks for your messages.");
function lowWeek(c, h) {
  const l = h.low;
  if (!l) return;
  const rec = c.players[l.idx];
  if (!rec || !squad(c).includes(l.idx)) return void (h.low = null);
  l.left -= l.season === c.season ? 1 : 8; // die Sommerpause zählt mit
  l.season = c.season;
  if (l.left > 0) return away(c, l.idx, 2, OUT());
  h.low = null;
  rec.awayWeeks = 0;
  rec.loyal = true;
  backFromInjury(c, l.idx, LOW_WEEKS.arzt);
  c.week.chat = c.week.chat.filter((x) => x.from !== l.idx);
  if (rec.injuryWeeks > 0 || rec.ban?.games > 0) return;
  sitOut(c, l.idx, 'yes');
  c.week.chat.push({ from: l.idx, text: tr('Bin am Sonntag dabei. Es geht mir besser. Danke, dass ihr gewartet habt.', "I'm in on Sunday. I'm feeling better. Thank you for waiting for me."), time: 'Mi 19:30' });
}
// Rund einen Monat vor der Rückkehr kommt er zum ersten Mal wieder vorbei.
function lowVisit(c, h) {
  const l = h.low;
  if (!l || l.visit || l.left > 4) return false;
  l.visit = true;
  return setEvent(c, 'tief_besuch', { s: l.idx }, [l.idx]);
}
"""
visit="""
  tief_besuch: {
    weight: 0,
    heavy: true,
    needs: () => null,
    text: (c, x) => tr(`${first(c, x.s)} steht beim Training am Zaun, zum ersten Mal seit Langem. Er ist in Behandlung, und es wird langsam besser. Mitspielen will er noch nicht.`, `${first(c, x.s)} is standing by the fence at training, for the first time in a long while. He is getting treatment and things are slowly improving. He doesn't want to play yet.`),
    options: [
      {
        label: tr('„Schön, dass du da bist“', '"Good to see you"'),
        effect: (c, x) => tr(`Mehr braucht es nicht. Einer holt ihm einen Kaffee, und ${first(c, x.s)} bleibt bis zum Schluss.`, `Nothing more is needed. Someone gets him a coffee, and ${first(c, x.s)} stays until the end.`),
      },
      {
        label: tr('Fragen, wann er wieder spielt', 'Ask when he will play again'),
        effect: (c, x) => {
          if (c.health.low) c.health.low.left += 3;
          return tr(`${first(c, x.s)} zuckt mit den Schultern und geht früher nach Hause. Es war noch zu früh für diese Frage.`, `${first(c, x.s)} shrugs and goes home early. It was too soon for that question.`);
        },
      },
      {
        label: tr('Ihn die Bälle aufpumpen lassen', 'Let him pump up the balls'),
        effect: (c, x) => tr(`Eine kleine Aufgabe, ganz ohne Druck. Nächste Woche ist ${first(c, x.s)} wieder da und hat die Pumpe schon in der Hand.`, `A small job with no pressure at all. Next week ${first(c, x.s)} is back, with the pump already in his hand.`),
      },
    ],
  },
"""
k="\n  knie_angst: {"
assert s.count(k)==1
s=s.replace(k,visit+k)
open('src/career/health.js','w').write(s)

sub('src/career/life.js',[("const away = (c, idx, weeks, reason) => {","export const away = (c, idx, weeks, reason) => {")])
sub('src/career/farewell.js',[("const recentJoy = (c) =>","export const recentJoy = (c) =>")])
sub('src/career/events.js',[("  { pack: FAREWELL_EVENTS, roll: false }, // Abschied (farewell.js, ROADMAP Punkt 79)\n","  { pack: FAREWELL_EVENTS, roll: false }, // Abschied (farewell.js, ROADMAP Punkt 79)\n  { pack: HEALTH_EVENTS, roll: false }, // Krankheit, Knie, Psyche (health.js, ROADMAP Punkt 79)\n")])
s=open('src/career/events.js').read()
l=[x for x in s.split('\n') if 'FAREWELL_EVENTS' in x and x.startswith('import')][0]
s=s.replace(l,l+"\nimport { HEALTH_EVENTS } from './health.js';"); open('src/career/events.js','w').write(s)
s=open('src/career/career.js').read()
s=s.replace("import { farewellWeek, tributeDone, tributeFor } from './farewell.js';\n","import { farewellWeek, tributeDone, tributeFor } from './farewell.js';\nimport { healthWeek, kneeBack } from './health.js';\n")
a="  farewellWeek(career); // Todesfall im Verein: nur, wenn sonst keine Entscheidung ansteht\n"; assert s.count(a)==1
s=s.replace(a,a+"  healthWeek(career); // Krankheit, Rückkehr nach Verletzung, Psyche (health.js)\n")
b="if (rec.injuryWeeks === 0) backFromInjury(career, Number(key), rec.injury?.weeks ?? 1);"; assert s.count(b)==2
s=s.replace("      "+b+" // … wer zurückkommt, ist noch nicht ganz da","      "+b+" // … wer zurückkommt, ist noch nicht ganz da\n      if (rec.injuryWeeks === 0) kneeBack(career, Number(key), rec.injury);")
s=s.replace("      "+b+"\n    }\n    if (rec.injuryWeeks === 0) rec.injury = null;\n    if (rec.awayWeeks > 0) rec.awayWeeks--;\n  }\n  const notes","      "+b+"\n      if (rec.injuryWeeks === 0) kneeBack(career, Number(key), rec.injury);\n    }\n    if (rec.injuryWeeks === 0) rec.injury = null;\n    if (rec.awayWeeks > 0) rec.awayWeeks--;\n  }\n  const notes")
assert s.count('kneeBack(career')==2
open('src/career/career.js','w').write(s)
sub('src/career/injuries.js',[
("import { FIT_LOW } from './fitness.js';\n","import { FIT_LOW } from './fitness.js';\nimport { invalidOut, tearsAgain } from './health.js';\n"),
("    if (knock && !knock.out && knock.kind === 'prellung' && rng.chance(0.6)) continue;\n    if (!knock && !rng.chance(chance)) continue;\n    const type = knock","    const again = tearsAgain(c, p.poolIndex, fixtureRound); // das operierte Kreuzband (health.js)\n    if (!again && knock && !knock.out && knock.kind === 'prellung' && rng.chance(0.6)) continue;\n    if (!again && !knock && !rng.chance(chance)) continue;\n    const type = again ? 'kreuzband' : knock"),
("    news.push({ idx: p.poolIndex, type, weeks });","    news.push({ idx: p.poolIndex, type, weeks, ...(again && { again }) });"),
("    text: (c, ctx) => tr(`Diagnose vom Orthopäden:","    text: (c, ctx) => ctx.again\n      ? tr(`Es ist wieder dasselbe Knie. Das Kreuzband von ${first(c, ctx.idx)} ist noch einmal gerissen. Mindestens ${ctx.weeks} Wochen Pause, und alles beginnt von vorn.`, `It's the same knee again. ${first(c, ctx.idx)} has torn his cruciate ligament once more. At least ${ctx.weeks} weeks out, and everything starts from the beginning.`)\n      : tr(`Diagnose vom Orthopäden:"),
("  const title = roleName(endCareer(c, ctx.idx, role));\n","  const title = roleName(endCareer(c, ctx.idx, role));\n  if (!role) invalidOut(c, ctx.idx);\n"),
])
sub('src/career/youth.js',[("Ehrenpräsident: 'honorary president',\n","Ehrenpräsident: 'honorary president', Schiedsrichter: 'referee',\n")])
s=open('src/career/eventfit.js').read()
print(s[s.index('helfer_abschluss'):][:1800])
