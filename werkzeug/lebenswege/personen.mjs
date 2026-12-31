// personen.mjs: Wie viele benannte Vereinsleute hat ein Spielstand, und wie alt sind sie?
import fs from 'node:fs'; const C = await import('file:///home/user/sunday-league/src/career/career.js');
for (const f of process.argv.slice(2)) { const j = JSON.parse(fs.readFileSync(f, 'utf8')), c = j.career ?? j; C.registerCustomPlayers(c); const a = (l) => l.map((i) => { try { return C.playerOf(c, i).age; } catch { return null; } }).filter(Boolean).sort((x, y) => x - y);
  const st = Object.values(c.staff ?? {}).map((s) => s?.idx).filter((x) => x != null);
  console.log(f.split('/').pop(), 'Saison', c.season, '| Kader', c.clubs.find((x) => x.human).squad.length, '| Alte Herren', a(c.oldBoys?.squad ?? []).join(' '), '| Ehemalige', a((c.alumni ?? []).map((x) => x.idx)).join(' '), '| Ämter', a(st).join(' '), '| Jugendtrainer', c.youth?.coach?.from ?? c.youth?.coach?.name); }
