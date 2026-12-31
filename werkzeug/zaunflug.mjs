// zaunflug.mjs <Repo> <Platz> [Spiele]: Lässt den Ball nach jedem Toraus als Kopie weiterfliegen: Zaun getroffen, drüber, daneben? Und wie lange ist Pause bis zum Weiterspielen?
const [repo, v, games = '6'] = process.argv.slice(2);
const { createMatch, stepMatch } = await import(`${repo}/src/sim/match.js`), { PITCHES } = await import(`${repo}/src/sim/pitch.js`), { stepBall } = await import(`${repo}/src/sim/ball.js`);
const pitch = PITCHES[v], fx = pitch.halfLength + 3.5, fz = v === 'ascheplatz' ? 16 : pitch.halfWidth + 2, H = 5, wide = { ...pitch, wallX: 500, fenceZ: 500 }, c = { aus: 0, zaun: 0, drueber: 0, daneben: 0, vorher: 0 }, tz = [], pause = []; let min = 0;
for (let s = 1; s <= +games; s++) {
  const m = createMatch({ seed: s, pitch, human: false }); let old = structuredClone(m.ball), wait = null;
  for (let i = 0; i < 60 * 1200 && m.phase !== 'ended'; i++) {
    old = structuredClone(m.ball); stepMatch(m, undefined, 1 / 60); min += 1 / 3600;
    const out = m.events.find((e) => e.type === 'out' && e.restart !== 'throwin'); m.events.length = 0;
    if (wait != null && (m.setPiece?.taken || !m.setPiece) && m.ball.holder == null) (pause.push((i - wait) / 60), (wait = null));
    if (!out) continue;
    c.aus++; wait = i; let t = 0; const b = old; b.holder = null;
    for (; t < 6 && Math.abs(b.pos.x) < fx && (b.pos.y > 0.12 || Math.hypot(b.vel.x, b.vel.z) > 0.1); t += 1 / 60) stepBall(b, wide, 1 / 60);
    if (Math.abs(b.pos.x) < fx) c.vorher++; else if (Math.abs(b.pos.z) > fz) c.daneben++; else if (b.pos.y > H) c.drueber++; else (c.zaun++, tz.push(t));
  }
}
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1]?.toFixed(1) ?? '-';
console.log(v.padEnd(11), 'Toraus je Spiel', (c.aus / games).toFixed(1), '| Zaun', (c.zaun / games).toFixed(1), 'drüber', (c.drueber / games).toFixed(1), 'daneben', (c.daneben / games).toFixed(1), 'vorher liegen', (c.vorher / games).toFixed(1), '| bis zum Zaun', med(tz), 's, Pause bis zum Weiterspielen', med(pause), 's');
