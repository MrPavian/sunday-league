// Haltungen zu den Anliegen am Schreibtisch des Präsidenten (PM-07, src/career/cabinet.js): node scripts/haltungen.mjs schreibt
// src/career/deskviews.js neu. Jede Antwort nennt ihre möglichen Ausgänge selbst (outcomes.js odds). Hier wird jeder Ausgang an
// Probevereinen mehrerer Ligen ausprobiert und nach seiner Aussicht gewichtet; heraus kommt, was eine Antwort im Schnitt bewirkt:
//   G Geld (Preis und Ertrag)   J Entwicklung der Jugend   E Mannschaft und Trainer   W Nachbarn, Förderverein, Stimmung
//   T Rückhalt bei den Mitgliedern, Zustand des Platzes
// Nach neuen oder geänderten Anliegen laufen lassen; tests/praesidium.test.js vergleicht.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createCareer, registerCustomPlayers } from '../src/career/career.js';
import { clubLife } from '../src/career/clublife.js';
import { moveTo } from '../src/career/clubchange.js';
import { desk, deskRng } from '../src/career/desk.js';
import { MATTERS, price } from '../src/career/deskmatters.js';
import { hasGround, platz } from '../src/career/platz.js';
import { ensureLeagues } from '../src/career/pyramid.js';

// Was als „spürbar“ gilt: die mittlere Größe der Wirkung über alle Antworten (gemessen 2027-01-02).
const UNIT = { cash: 6, youth: 0.0044, team: 0.0032, happy: 4, mood: 0.02, trust: 2, pitch: 0.04 };
const COACH = { first: 'Uwe', last: 'Brandt', age: 50, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [], mode: 'president' };
const HIRED = { id: 1, name: 'Kurt Probe', first: 'Kurt', last: 'Probe', happy: 50, quality: 0.5, reputation: 50, persona: 'ruhig', age: 50, since: 1, style: 'konter' };

function clubs() {
  const out = [];
  for (const level of [1, 3, 5, 7, 9, 11, 12]) for (const round of [2, 9]) {
    const c = createCareer({ seed: level * 7 + round, leagueSize: 20, coach: COACH });
    if (level > 1) { const l = ensureLeagues(c)[level]; moveTo(c, l[Math.floor(l.length / 2)].id, level); }
    desk(c).due = [];
    Object.assign(c, { cash: price(c, 200), round, mood: 0, hired: { ...HIRED, salary: price(c, 1) } });
    Object.assign(clubLife(c), { neighbors: 0, supporters: 20 });
    if (c.board) c.board.trust = 50;
    out.push({ level, json: JSON.stringify(c) });
  }
  return out;
}
const sense = (c) => ({ cash: c.cash / price(c, 1), youth: c.desk.growth.youth, team: c.desk.growth.team, happy: c.hired?.happy ?? 0, mood: c.mood ?? 0, near: clubLife(c).neighbors + clubLife(c).supporters, pitch: hasGround(c) ? platz(c).cond : 0, trust: c.board?.trust ?? 0 });

// Mittlere Wirkung je Antwort: { Anliegen: [[G, J, E, W, T] je Antwort] }
export function measure() {
  const bases = clubs();
  const rows = {};
  const follow = {}; // was eine Geschichte als Nächstes auf den Tisch legt, mit ihren Angaben
  const probe = (id, base, ctx) => MATTERS[id].options.map((o) => {
    const sum = [0, 0, 0, 0, 0];
    let total = 0;
    for (const e of o.run.odds ?? [{ w: 1, run: o.run }]) {
      const c = JSON.parse(base.json);
      registerCustomPlayers(c);
      const w = e.if && !e.if(c, ctx) ? 0 : Math.max(0, typeof e.w === 'function' ? e.w(c, ctx) : e.w ?? 1);
      if (!w) continue;
      const a = sense(c);
      e.run(c, structuredClone(ctx), deskRng(c, 5));
      const b = sense(c);
      for (const s of c.desk.due) (follow[s.id] ??= []).push([base, s.ctx]);
      const d = Object.fromEntries(Object.keys(a).map((k) => [k, (b[k] - a[k]) / (UNIT[k] ?? 1)]));
      const cost = o.cost ? price(c, o.cost) / price(c, 1) / UNIT.cash : 0;
      total += w;
      [d.cash - cost, d.youth, d.team + d.happy + d.mood / 2, d.near + d.mood / 2, d.trust + d.pitch / 2].forEach((v, i) => (sum[i] += v * w));
    }
    return total ? sum.map((v) => v / total) : null;
  });
  const add = (id, base, ctx) => { const v = probe(id, base, ctx); if (v.every(Boolean)) (rows[id] ??= []).push(v); };
  const fits = (m, level) => level >= (m.from ?? 1) && level <= (m.to ?? 12);
  for (const [id, m] of Object.entries(MATTERS)) {
    if (m.step || m.part === 'chains') continue;
    for (const base of bases) {
      if (!fits(m, base.level) || rows[id]?.length >= 4) continue;
      const c = JSON.parse(base.json);
      registerCustomPlayers(c);
      const ctx = m.needs(c, deskRng(c, 5));
      if (ctx) add(id, base, ctx);
    }
    if (!rows[id]) add(id, bases.find((b) => fits(m, b.level)), { name: HIRED.name }); // kommt nur unter Bedingungen, die der Probeverein nicht hat
  }
  for (let again = true; again; ) {
    again = false;
    for (const [id, m] of Object.entries(MATTERS)) if (m.step && !rows[id] && follow[id]) { for (const [base, ctx] of follow[id].slice(0, 3)) add(id, base, ctx); again = !!rows[id] || again; }
  }
  // Die Ketten über Jahre (deskchains.js): jede Station für sich, ab der Bezirksliga, weil darunter der Rückhalt noch nicht zählt
  for (const [id, m] of Object.entries(MATTERS)) {
    if (m.part !== 'chains') continue;
    for (const base of bases.filter((b) => b.level >= 5 && fits(m, b.level)).slice(0, 2)) {
      const c = JSON.parse(base.json);
      registerCustomPlayers(c);
      add(id, base, { ...m.needs(c, deskRng(c, 5)), who: 'o1' });
    }
  }
  return Object.fromEntries(Object.entries(rows).map(([id, list]) => [id, list[0].map((_, k) => [0, 1, 2, 3, 4].map((i) => list.reduce((s, v) => s + v[k][i], 0) / list.length))]));
}

// „G-9 J4“: halbe Schritte, höchstens 9, was fast nichts bewirkt, fehlt.
export const encode = (v) => v.map((x, i) => ['GJEWT'[i], Math.max(-9, Math.min(9, Math.round(x * 2)))]).filter(([, n]) => n).map(([k, n]) => k + n).join(' ');

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const all = measure();
  const missing = Object.keys(MATTERS).filter((id) => !all[id]);
  writeFileSync(new URL('../src/career/deskviews.js', import.meta.url), `// Erzeugt von scripts/haltungen.mjs, nicht von Hand ändern. Was jede Antwort am Schreibtisch im Schnitt bewirkt, für die Haltung des
// Präsidiums (cabinet.js): G Geld, J Jugend, E Mannschaft und Trainer, W Nachbarn, Fans und Stimmung, T Mitglieder und Platz.
export const VIEWS = {
${Object.entries(all).map(([id, list]) => `  ${id}: [${list.map((v) => `'${encode(v)}'`).join(', ')}],`).join('\n')}
};
`);
  console.log(`${Object.keys(all).length} Anliegen geschrieben${missing.length ? `, ohne Messung: ${missing.join(' ')}` : ''}`);
}
