// Nahbild der Szene vor dem Anpfiff (render/prelude.js): oben Mannschaftskreis, unten Seitenwahl. node vorspielnah.mjs <Dev-Server> <Ausgabe.png> <venue> <seed> <Zeiten s,…>
// Kamera von der Seite (quer zur Schussrichtung), geht mit dem Spieler mit. Bodenkaros 1 m. Nur der Torwart sichtbar.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, venue, seed, list, n = '16', every = '1'] = process.argv.slice(2);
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
  { const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xdbe8ff, 0x5a5140, 1.4)); const sun = new THREE.DirectionalLight(0xfff0d8, 2.2); sun.position.set(3, 8, 5); scene.add(sun);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 90), new THREE.MeshBasicMaterial({ map: tx })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.012; scene.add(ground);
    const m = createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false, level: 8 }), view = new MV.MatchView(scene, m), { createPrelude, PRELUDE } = await import('/src/render/prelude.js');
    view.prelude = createPrelude(m); const cx = Math.min(PRELUDE.side, m.pitch.halfLength * PRELUDE.share), shots = list.split(',').map((t) => Math.round(+t * 60)), cam = new THREE.PerspectiveCamera(30, 1.6, 0.1, 200);
    r.setSize(640 * shots.length, 800, false);
    for (let i = 0; i <= Math.max(...shots); i++) { view.sync(m, dt); const c = shots.indexOf(i); if (c < 0) continue;
      for (const [row, x] of [[1, -cx], [0, 0]]) { cam.position.set(x + (row ? 2.5 : 0.8), row ? 3.2 : 2, row ? 6 : 4); cam.lookAt(x, 0.9, row ? 0 : -1.4); cam.updateMatrixWorld(); r.setViewport(c * 640, row * 400, 640, 400); r.setScissor(c * 640, row * 400, 640, 400); r.render(scene, cam); } }
  }
  const plan = [];
  return { info, png: r.domElement.toDataURL('image/png'), zahl: plan.map((q, k) => `${k}:${q.typ === 'shoot' ? 'S' : 'P'}-${q.surf}`).join(' ') };
}, [venue, +seed, list, +n, +every]);
(await import('node:fs')).writeFileSync(out, Buffer.from(res.png.split(',')[1], 'base64')); console.log(res.info.join('\n')); console.log(res.zahl); await b.close();
