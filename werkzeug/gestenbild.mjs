// Bildstreifen der Gesten im laufenden Spiel (render/talk.js). node gestenbild.mjs <Dev-Server> <Ausgabe.png> <Startwert> <Geste,…> [Bilder] [venue]
// Je Geste eine Zeile: der erste, der sie im Spiel zeigt, von schräg vorn. Bodenkaros 1 m.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, type, list, n = '10', venue = 'grossfeld'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1700, height: 900 }, deviceScaleFactor: 1 });
p.on('pageerror', (e) => console.log('Fehler', e.message));
await p.goto(`${base}/src/ds.css`);
const res = await p.evaluate(async ([type, list, n, venue]) => {
  const viaSrc = async (f, re) => import((await (await fetch(f)).text()).match(re)[1]);
  const MV = await import('/src/render/MatchView.js'), { MOTION } = await viaSrc('/src/render/MatchView.js', /from "([^"]*\/motion\.js[^"]*)"/), RU = await viaSrc('/src/render/MatchView.js', /from "([^"]*runup\.js[^"]*)"/), THREE = await viaSrc('/src/render/MatchView.js', /from "([^"]*three[^"]*)"/);
  MOTION.talk = true;
  const { createMatch, stepMatch } = await import('/src/sim/match.js'), { PITCHES } = await import('/src/sim/pitch.js'), { startSetPiece, penaltySpot } = await import('/src/sim/setpieces.js'), { attackDir } = await import('/src/sim/players.js');
  const W = 250, H = 300, S = list.split(','), info = [];
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W * n, H * S.length, false); r.setClearColor(0xa9c4d8); r.setScissorTest(true); r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xdbe8ff, 0x5a5140, 0.75)); const sun = new THREE.DirectionalLight(0xfff0d8, 1.1); sun.position.set(3, 8, 5); scene.add(sun);
  const m = createMatch({ seed: +type, pitch: PITCHES[venue], human: false, aiCoach: false, level: 9 }), view = new MV.MatchView(scene, m), P = m.pitch, dt = 1 / 60;
  const gr = document.createElement('canvas'); gr.width = gr.height = 64; const g2 = gr.getContext('2d'); g2.fillStyle = '#6f9a4c'; g2.fillRect(0, 0, 64, 64); g2.fillStyle = '#7aa656'; g2.fillRect(0, 0, 32, 32); g2.fillRect(32, 32, 32, 32);
  const tx = new THREE.CanvasTexture(gr); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(70, 45); const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 90), new THREE.MeshBasicMaterial({ map: tx })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.012; scene.add(ground);
  const step = () => { stepMatch(m, undefined, dt); view.handleEvents(m); m.events.length = 0; view.sync(m, dt); };
  view.handleEvents(m); for (let i = 0; i < 90; i++) step();
  const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 200);
  const want = new Map(S.map((g, i) => [g, i])), work = []; let t = 0;
  while ((want.size || work.length) && t < 400) {
    step(); t += dt;
    for (const q of m.players) {
      const w = view.talk.of(q.id), md = view.models.get(q.id);
      if (!w || Math.hypot(q.vel.x, q.vel.z) > 3 || !want.has(w.g) || md.gestName !== w.g || work.some((x) => x.id === q.id)) continue;
      work.push({ id: q.id, row: want.get(w.g), k: 0, t: 0 }); want.delete(w.g); info[work.at(-1).row] = `${w.g}: ${q.role}${q.captain ? ' Kapitän' : ''} ${q.traits.join(' ')}, Minute ${(t / 60).toFixed(1)}, ${Math.hypot(q.vel.x, q.vel.z).toFixed(1)} m/s`;
    }
    for (const x of [...work]) {
      if (x.t >= (x.k * 1.5) / (n - 1) - 1e-6) {
        const md = view.models.get(x.id), g = md.group.position, a = md.group.rotation.y + 0.6;
        if (x.k === 0) x.a = a; cam.near = 4.5; cam.updateProjectionMatrix(); cam.position.set(g.x + Math.sin(a) * 6.4, 1.6, g.z + Math.cos(a) * 6.4); cam.lookAt(g.x, 1.0, g.z);
        for (const q of m.players) view.models.get(q.id).group.visible = q.id === x.id;
        const px = x.k * W, py = (S.length - 1 - x.row) * H; r.setViewport(px, py, W - 2, H - 2); r.setScissor(px, py, W - 2, H - 2); r.render(scene, cam); x.k++;
        for (const q of m.players) view.models.get(q.id).group.visible = true;
        if (x.k >= n) work.splice(work.indexOf(x), 1);
      }
      x.t += dt;
    }
  }
  for (const [g, i] of want) info[i] = `${g}: nicht gesehen`;
  return { url: r.domElement.toDataURL(), info, h: H * S.length, w: W * n, H };
}, [type, list, +n, venue]);
console.log(res.info.join('\n'));
const NAME = { deuten: 'Zeigt auf den freien Mann', call: 'Fordert den Ball', raus: 'Aufrücken!', ruhig: 'Ruhig!', daumen: 'Verstanden', klatschen: 'Klatscht', frust: 'Ich war doch frei!', abwinken: 'Winkt ab', sorry: 'Mein Fehler', eckeArm: 'Einwurf für uns!' };
res.info = res.info.map((x) => NAME[x.split(':')[0]] ?? x);
await p.setViewportSize({ width: res.w, height: res.h });
await p.setContent(`<body style="margin:0"><img src="${res.url}" style="display:block">${res.info.map((t, i) => `<div style="position:absolute;left:6px;top:${i * res.H + 4}px;font:bold 21px sans-serif;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000">${t.replace(/, Seite.*/, '')}</div>`).join('')}</body>`);
await p.screenshot({ path: out }); await b.close();
