// zaunmess.mjs <Repo> [Spiele]: Was macht der Ball hinter der Torlinie? Zaun gezeichnet bei fx (Höhe fh), Rechengrenze wallX. Zählt je Platz Bälle am Zaun.
const [repo, games = '6'] = process.argv.slice(2);
const { createMatch, stepMatch } = await import(`${repo}/src/sim/match.js`), { PITCHES } = await import(`${repo}/src/sim/pitch.js`);
const DRAWN = { ascheplatz: [3.5, 5, 16], rasenplatz: [3.5, 5, 2], sportplatz: [3.5, 5, 2], grossfeld: [3.5, 5, 2] };
await Promise.all(Object.entries(DRAWN).map(async ([v, [off, h, w]]) => {
  const pitch = PITCHES[v], fx = pitch.halfLength + off, fz = v === 'ascheplatz' ? 16 : pitch.halfWidth + w; const c = { durch: 0, drueber: 0, daneben: 0, prall: 0, prallHoch: 0, tiefMax: 0, sek: 0 };
  for (let s = 1; s <= +games; s++) {
    const m = createMatch({ seed: s, pitch, human: false, duration: 200 }); let was = { ...m.ball.pos }, vx = 0, beyond = false;
    for (let i = 0; i < 60 * 400 && m.phase !== 'ended'; i++) {
      stepMatch(m, undefined, 1 / 60); m.events.length = 0; const p = m.ball.pos, a = Math.abs(p.x), b = Math.abs(was.x), jump = Math.hypot(p.x - was.x, p.z - was.z) > 1.2;
      if (!jump && a > fx && b <= fx) (Math.abs(p.z) > fz ? c.daneben++ : p.y > h ? c.drueber++ : c.durch++), (beyond = true);
      if (!jump && Math.sign(vx) === Math.sign(p.x) && Math.sign(m.ball.vel.x) === -Math.sign(vx) && a > pitch.wallX - 0.3 && Math.abs(vx) > 1) (c.prall++, p.y > h && c.prallHoch++);
      if (a > fx && !jump) (c.sek += 1 / 60), (c.tiefMax = Math.max(c.tiefMax, a - fx)); was = { ...p }; vx = m.ball.vel.x;
    }
  }
  console.log(v.padEnd(11), 'Zaun bei', fx, 'Grenze', pitch.wallX, '| je Spiel: durch den Zaun', (c.durch / games).toFixed(1), 'drüber', (c.drueber / games).toFixed(1), 'daneben', (c.daneben / games).toFixed(1), '| Abpraller', (c.prall / games).toFixed(1), 'davon über Zaunhöhe', (c.prallHoch / games).toFixed(1), '| höchstens dahinter', c.tiefMax.toFixed(2), 'm');
}));
