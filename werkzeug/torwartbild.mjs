// Bildstreifen: Torwart in Bereitschaft mit Schalter keeper aus (obere Zeile) und an (untere). node torwartbild.mjs <Dev-Server> <Ausgabe.png> <venue> <seed> <Nummern der Szenen,…> [Bilder] [jedes k-te]
// Kamera von der Seite (quer zur Schussrichtung), geht mit dem Spieler mit. Bodenkaros 1 m. Nur der Torwart sichtbar.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, venue, seed, list, n = '10', every = '1'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1700, height: 900 }, deviceScaleFactor: 1 });
p.on('pageerror', (e) => console.log('Fehler', e.message));
await p.goto(`${base}/src/ds.css`);
const res = await p.evaluate(async ([venue, seed, list, n, every]) => {
  const viaSrc = async (f, re) => import((await (await fetch(f)).text()).match(re)[1]);
  const MV = await import('/src/render/MatchView.js'), { MOTION } = await viaSrc('/src/render/MatchView.js', /from "([^"]*\/motion\.js[^"]*)"/), THREE = await viaSrc('/src/render/MatchView.js', /from "([^"]*three[^"]*)"/);
  const { createMatch, stepMatch } = await import('/src/sim/match.js'), { PITCHES } = await import('/src/sim/pitch.js'), { duelPairs } = await viaSrc('/src/render/MatchView.js', /from "([^"]*\/reactions\.js[^"]*)"/);
  const W = 200, H = 240, want = list.split(',').map(Number), info = [], dt = 1 / 60;
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W * n, H * 2 * want.length, false); r.setClearColor(0xa9c4d8); r.setScissorTest(true); r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const gr = document.createElement('canvas'); gr.width = gr.height = 64; const g2 = gr.getContext('2d'); g2.fillStyle = '#6f9a4c'; g2.fillRect(0, 0, 64, 64); g2.fillStyle = '#7aa656'; g2.fillRect(0, 0, 32, 32); g2.fillRect(32, 32, 32, 32);
  const tx = new THREE.CanvasTexture(gr); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(70, 45);
  const plan = [];
  for (const on of [false, true]) {
    MOTION.keeper = on;
    const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xdbe8ff, 0x5a5140, 1.4)); const sun = new THREE.DirectionalLight(0xfff0d8, 2.2); sun.position.set(3, 8, 5); scene.add(sun);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 90), new THREE.MeshBasicMaterial({ map: tx })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.012; scene.add(ground);
    const m = createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false, level: 8 }), view = new MV.MatchView(scene, m), was = new Map(), cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 200);
    view.handleEvents(m); m.events.length = 0; let c = -1;
    if (!on) { // Vorlauf: Wann spielt wer ab?
      const t = createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false, level: 8 }), w = new Map();
      for (let i = 0; i < 60 * 80 && plan.length <= Math.max(...want); i++) { stepMatch(t, undefined, dt); t.events.length = 0; for (const q of t.players) if (q.role === 'gk') { const gx = Math.sign(q.pos.x) * t.pitch.halfLength, sp = Math.hypot(q.vel.x, q.vel.z), on2 = t.phase === 'play' && !t.ball.holder && t.lastTouchTeam !== q.team && Math.hypot(t.ball.pos.x - gx, t.ball.pos.z) < 12 && q.state === 'normal'; const a = on2 ? w.get(q.id) ?? { n: 0, d: 0 } : { n: 0, d: 0 }; if (on2) (a.n++, (a.d += a.n > 14 ? sp / 60 : 0)); w.set(q.id, a); if (a.n === 50 && a.d > 0.5) plan.push({ i: i - 34, id: q.id, foe: q.id, dir: Math.atan2(-Math.sign(q.pos.x), 0) + Math.PI / 2, surf: a.d.toFixed(1), typ: 'Torwart' }); } }
    }
    const jobs = want.map((k, row) => ({ ...plan[k], k, row })).filter((j) => j.id);
    const end = Math.max(...jobs.map((j) => j.i)) + 40;
    for (let i = 0; i < end; i++) {
      stepMatch(m, undefined, dt); view.handleEvents(m); m.events.length = 0; view.sync(m, dt);
      for (const j of jobs) {
        const f = i - j.i + 2, col = f / every; if (col < 0 || col >= n || !Number.isInteger(col)) continue;
        const md = view.models.get(j.id), g = md.group.position.clone().add(view.models.get(j.foe).group.position).multiplyScalar(0.5), vis = new Map(); for (const [id, o] of view.models) vis.set(id, o.group.visible), (o.group.visible = id === j.id || id === j.foe);
        const sx = Math.cos(j.dir), sz = -Math.sin(j.dir), fx = Math.sin(j.dir), fz = Math.cos(j.dir);
        cam.position.set(g.x + sx * 5, 1.5, g.z + sz * 5); cam.lookAt(g.x, 0.9, g.z); cam.updateMatrixWorld();
        const y = H * (2 * want.length - 1 - (j.row * 2 + (on ? 1 : 0))); r.setViewport(col * W, y, W, H); r.setScissor(col * W, y, W, H); r.render(scene, cam);
        for (const [id, o] of view.models) o.group.visible = vis.get(id);
        if (on && col === 0) info.push(`${j.k}: Bild ${j.i} ${j.typ} ${j.surf}`);
      }
    }
  }
  return { info, png: r.domElement.toDataURL('image/png'), zahl: plan.map((q, k) => `${k}:${q.typ === 'shoot' ? 'S' : 'P'}-${q.surf}`).join(' ') };
}, [venue, +seed, list, +n, +every]);
(await import('node:fs')).writeFileSync(out, Buffer.from(res.png.split(',')[1], 'base64')); console.log(res.info.join('\n')); console.log(res.zahl); await b.close();
