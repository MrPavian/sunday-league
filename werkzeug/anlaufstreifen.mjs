// Bildstreifen der Anlauf-Varianten aus der echten Spielansicht. node anlaufstreifen.mjs <Dev-Server> <Ausgabe.png> <penalty|freekick|corner> <Variante,…> [Bilder] [venue]
// Je Variante eine Zeile: vom Start bis 0,25 s nach dem Schuss, Kamera von der Seite geht mit dem Schützen mit. Bodenkaros 1 m.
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
  MOTION.runup = MOTION.shot = true;
  const { createMatch, stepMatch } = await import('/src/sim/match.js'), { PITCHES } = await import('/src/sim/pitch.js'), { startSetPiece, penaltySpot } = await import('/src/sim/setpieces.js'), { attackDir } = await import('/src/sim/players.js');
  const W = 250, H = 300, S = list.split(','), info = [];
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W * n, H * S.length, false); r.setClearColor(0xa9c4d8); r.setScissorTest(true); r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xdbe8ff, 0x5a5140, 1.4)); const sun = new THREE.DirectionalLight(0xfff0d8, 2.2); sun.position.set(3, 8, 5); scene.add(sun);
  const m = createMatch({ seed: 5, pitch: PITCHES[venue], human: false, aiCoach: false, level: 9 }), view = new MV.MatchView(scene, m), P = m.pitch, dt = 1 / 60;
  const gr = document.createElement('canvas'); gr.width = gr.height = 64; const g2 = gr.getContext('2d'); g2.fillStyle = '#6f9a4c'; g2.fillRect(0, 0, 64, 64); g2.fillStyle = '#7aa656'; g2.fillRect(0, 0, 32, 32); g2.fillRect(32, 32, 32, 32);
  const tx = new THREE.CanvasTexture(gr); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(70, 45); const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 90), new THREE.MeshBasicMaterial({ map: tx })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.012; scene.add(ground);
  const step = () => { stepMatch(m, undefined, dt); view.handleEvents(m); m.events.length = 0; view.sync(m, dt); };
  view.handleEvents(m); for (let i = 0; i < 90; i++) step();
  const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 200);
  for (let row = 0; row < S.length; row++) {
    const team = 0, side = m.players.filter((q) => q.team === team && q.role !== 'gk'), s = attackDir(m, team), taker = side[row % side.length], md = view.models.get(taker.id);
    const use = type === 'freekick' ? 'shot' : type; let R = null, all = [];
    for (let v = 0; v < 40 && !(R?.kind === S[row]); v++) {
      let h = 1 + v; for (let k = 0; k < 4000 && RU.pickKind(use, h, 12345) !== S[row]; k++) h = (Math.imul(h, 1103515245) + 12345 + v) >>> 0;
      m.phase = 'play'; for (const q of m.players) (q.state = 'normal'), (q.mood = null); md.hash = h; md.runKey = null; md.runup = null;
      const spot = type === 'penalty' ? penaltySpot(m, team) : type === 'corner' ? { x: s * (P.halfLength - 0.3), z: P.halfWidth - 0.3 } : { x: s * (P.halfLength - 20), z: 4 };
      startSetPiece(m, { type, team, spot, takerId: taker.id }); step(); R = md.runup; all = [spot];
    }
    if (R?.kind !== S[row]) { info.push(`${S[row]}: nicht getroffen`); continue; }
    const start = R.left - R.run, end = R.left + 0.25, spot = all[0]; let t = 0, k = 0;
    info.push(`${R.kind}: ${R.steps.length} Schritte, ${R.len.toFixed(1)} m, ${R.run.toFixed(2)} s, Seite ${md.footPref}`);
    while (k < n && t < 4) {
      if (t >= start + ((end - start) * k) / (n - 1) - 1e-6) {
        const g = md.group.position, zz = -(md.footPref ?? 1) * s; // Kamera auf der Seite des Schussbeins
        const cx = g.x + s * 0.35; cam.position.set(cx, 1.35, g.z - zz * 6.2); cam.lookAt(cx, 0.85, g.z);
        for (const q of m.players) view.models.get(q.id).group.visible = q.id === taker.id;
        const x = k * W, y = (S.length - 1 - row) * H; r.setViewport(x, y, W - 2, H - 2); r.setScissor(x, y, W - 2, H - 2); r.render(scene, cam); k++;
        for (const q of m.players) view.models.get(q.id).group.visible = true;
      }
      step(); t += dt;
    }
    for (let i = 0; i < 40; i++) step();
  }
  return { url: r.domElement.toDataURL(), info, h: H * S.length, w: W * n, H };
}, [type, list, +n, venue]);
console.log(res.info.join('\n'));
const NAME = { kurz: 'Kurz', gehen: 'Gehen', normal: 'Normal: zwei kurze, ein langer', stopp: 'Stopp', lang: 'Lange Schritte', stotter: 'Stottern', hopser: 'Hopser', weit: 'Weit und schnell', trippel: 'Trippeln' };
res.info = res.info.map((t) => t.replace(/^(\w+): (.*), Seite.*/, (a, k, r) => `${NAME[k] ?? k} – ${r.replace(/\./g, ',')}`));
await p.setViewportSize({ width: res.w, height: res.h });
await p.setContent(`<body style="margin:0"><img src="${res.url}" style="display:block">${res.info.map((t, i) => `<div style="position:absolute;left:6px;top:${i * res.H + 4}px;font:bold 21px sans-serif;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000">${t.replace(/, Seite.*/, '')}</div>`).join('')}</body>`);
await p.screenshot({ path: out }); await b.close();
