// Erst kennen, dann erfinden (PM-15, ROADMAP 90 b): Für ein freies Amt im Präsidium tritt jemand an, der hier gespielt hat, am liebsten ein
// Kind aus der eigenen Jugend. Erst wenn es niemanden gibt, kommt jemand Unbekanntes. So kann aus einem Kind ein Spieler, dann ein Mitglied des
// Präsidiums und am Ende der Präsident werden, und es bleibt dieselbe Person (Kennung p…).
// Braucht DESK.cabinet. Schalter aus = alle Kandidaturen wie bisher erfunden. Alle Zahlen sind Spielwerte.
import { tr } from '../core/i18n.js';
import { originOf } from '../data/origins.js';
import { nature } from './cabinet.js';
import { humanClub, playerOf } from './career.js';

export const KNOWN = {
  on: false,
  youngest: 24, oldest: 65,
  rest: 3, // so viele Saisons nach dem Karriereende
  apps: 20, // ab so vielen Spielen kennt man jemanden, ein eigenes Kind auch ohne
  active: 40, // wer noch spielt: eigenes Kind, so viele Spiele, nur Jugendleitung …
  amateur: 8, // … und nur bis zur Oberliga
  top: 4, // unter so vielen wechselt die Kandidatur von Jahr zu Jahr
};
const ORDER = ['jugend', 'vize', 'kasse'];

const own = (c, idx) => !!c.players?.[idx]?.fromYouth;
function people(c) {
  const busy = new Set([c.coach?.idx, ...Object.values(c.assembly?.offices ?? {}).filter((o) => o?.until >= c.season - 1).map((o) => o.idx), ...(c.assembly?.gone ?? []).map((g) => g.idx)].filter((x) => x != null));
  const out = [];
  for (const a of c.alumni ?? []) {
    if (a.idx == null || busy.has(a.idx) || c.season - a.season < KNOWN.rest) continue;
    out.push({ idx: a.idx, name: a.name, age: a.age + c.season - a.season, apps: a.apps ?? 0, home: own(c, a.idx) });
  }
  if ((c.level ?? 1) <= KNOWN.amateur) {
    for (const idx of humanClub(c).squad) {
      const apps = c.players?.[idx]?.total?.apps ?? 0; // ohne die laufende Saison: an allen drei Spieltagen dieselben Leute
      if (!busy.has(idx) && own(c, idx) && apps >= KNOWN.active) out.push({ idx, name: playerOf(c, idx).name, age: playerOf(c, idx).age, apps, home: true, plays: true });
    }
  }
  return out.filter((p) => p.age >= KNOWN.youngest && p.age <= KNOWN.oldest && (p.home || p.apps >= KNOWN.apps));
}

// Wer aus dem Verein für dieses Amt antritt, oder null. Je Amt zuerst die eigenen Kinder, dann nach Spielen; kein Name steht zweimal auf der Liste.
export function familiar(c, office) {
  if (!KNOWN.on) return null;
  const free = people(c).sort((a, b) => b.apps - a.apps || a.idx - b.idx);
  for (const id of ORDER) {
    const fit = free.filter((p) => !p.plays || id === 'jugend');
    const list = (fit.some((p) => p.home) ? fit.filter((p) => p.home) : fit).slice(0, KNOWN.top);
    const p = list[c.season % Math.max(1, list.length)];
    if (id === office) return p ? { ...p, origin: originOf(p.name.split(' ').slice(1).join(' ')), ...nature(c, p.name) } : null;
    if (p) free.splice(free.indexOf(p), 1);
  }
  return null;
}
// Was man über jemanden im Amt weiß, für die Oberfläche: '' bei Leuten von außen.
export function pastOf(p) {
  if (p?.idx == null) return '';
  const n = p.apps ? tr(`${p.apps} ${p.apps === 1 ? 'Spiel' : 'Spiele'} für den Verein`, `${p.apps} ${p.apps === 1 ? 'game' : 'games'} for the club`) : '';
  return [p.home && tr('hat hier als Kind angefangen', 'started here as a child'), n, p.plays && tr('spielt noch', 'still playing')].filter(Boolean).join(', ');
}
// Wer stirbt, macht sein Amt frei (farewell.js forget).
export function vacate(c, idx) {
  if (!KNOWN.on || idx == null) return;
  for (const [id, o] of Object.entries(c.assembly?.offices ?? {})) if (o?.idx === idx) delete c.assembly.offices[id];
}
