// tor.mjs <dir> <out> <n>: identische Schüsse aufs Tor (Großfeld), nur Torwart gegen Ball. Raster: Entfernung × Winkel × Ziel in der Breite × Höhe × Tempo × Torwartwert
// Zeile: [Entfernung, Winkel °, Ziel (Anteil der halben Torbreite, + = lange Ecke), Zielhöhe, Tempo m/s, Torwartwert, Schüsse, Tore, gefangen, abgewehrt, daneben]
import fs from 'node:fs'; const [dir, out, n0] = process.argv.slice(2), n = +n0; const I = (p) => import(`file://${dir}/src/${p}`);
const { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { shotFor, BALL_AIR } = await I('sim/ball.js'), { attackDir } = await I('sim/players.js');
const pitch = PITCHES.grossfeld, R = [], HL = pitch.halfLength, GW = pitch.goalHalfWidth, g = 9.81;
function run(seed, d, w, ziel, h, v, wert) {
  const m = createMatch({ seed, pitch, human: false, aiCoach: false }); m.phase = 'play'; m.time = 20;
  const s = attackDir(m, 0), gk = m.players.find((p) => p.team === 1 && p.role === 'gk'), sh = m.players.find((p) => p.team === 0 && p.role === 'fwd'), a = (w * Math.PI) / 180;
  gk.attrs = { ...gk.attrs, keeping: wert };
  const from = { x: s * (HL - d * Math.cos(a)), z: d * Math.sin(a) };
  m.players = [gk, sh, m.players.find((p) => p.team === 0 && p.role === 'gk')];
  sh.pos = { x: from.x - s * 0.4, y: 0, z: from.z }; gk.pos = { x: s * (HL - 0.8), y: 0, z: 0 };
  const hold = () => { m.ball.pos = { x: from.x, y: 0.11, z: from.z }; m.ball.vel = { x: 0, y: 0, z: 0 }; m.ball.lastTouch = sh.id; m.ball.lastAction = 'dribble'; m.ball.holder = null; sh.pending = null; sh.decideTimer = 9; sh.kickCooldown = 9; sh.pos.x = from.x - s * 0.4; sh.pos.z = from.z; sh.vel = { x: 0, y: 0, z: 0 }; };
  for (let i = 0; i < 60; i++) { hold(); stepMatch(m, undefined, 1 / 60); m.events.length = 0; } // Torwart nimmt seine Stellung ein
  hold();
  const zT = -Math.sign(from.z || 1) * ziel * GW, dx = s * HL - from.x, dz = zT - from.z, D = Math.hypot(dx, dz), t = D / v;
  let vy = (h - 0.11) / t + 0.5 * g * t; if (BALL_AIR.on) vy = shotFor(D, v, vy);
  Object.assign(m.ball.vel, { x: (dx / D) * v, y: vy, z: (dz / D) * v }); Object.assign(m.ball, { lastAction: 'shoot', lastTouch: sh.id, spin: null, flutter: null });
  m.shotTime = m.time; m.shotFrom = { x: sh.pos.x, z: sh.pos.z }; m.pass = null; m.shotKeeper = { x: gk.pos.x, z: gk.pos.z, t: m.time }; const sc = m.score[0], g0 = { x: gk.pos.x, z: gk.pos.z };
  for (let i = 0; i < 240; i++) {
    sh.pending = null; sh.decideTimer = 9; stepMatch(m, undefined, 1 / 60);
    if (m.score[0] > sc) return ['tor', g0];
    const c = m.events.find((e) => (e.type === 'save' || e.type === 'catch') && e.playerId === gk.id); m.events.length = 0;
    if (c) return [c.type === 'catch' || m.ball.holder === gk.id ? 'fang' : 'ab', g0];
    if (m.ball.holder === gk.id) return ['fang', g0];
    if (m.phase !== 'play') return ['aus', g0];
  }
  return ['aus', g0];
}
export { run };
if (process.argv[1].endsWith('tor.mjs')) {
  const [A, B] = (process.argv[5] ?? '0/1').split('/').map(Number); let k = 0;
  for (const [d, w, ziel, h, v, wert] of JSON.parse(fs.readFileSync(process.argv[6] ?? 'raster.json'))) {
    if (k++ % B !== A) continue;
    const c = { tor: 0, fang: 0, ab: 0, aus: 0 }; let gx = 0, gz = 0;
    for (let i = 0; i < n; i++) { const [r, q] = run(900000 + i, d, w, ziel, h, v, wert); c[r]++; gx += HL - Math.abs(q.x); gz += q.z; }
    R.push([d, w, ziel, h, v, wert, n, c.tor, c.fang, c.ab, c.aus, +(gx / n).toFixed(2), +(gz / n).toFixed(2)]);
  }
  fs.writeFileSync(out, JSON.stringify(R));
}
