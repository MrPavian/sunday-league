// Bildstreifen von Haltungen an einer stehenden Figur. node haltungsbild.mjs <Dev-Server> <Ausgabe.png> <Geste:Dauer:Titel,…> [Bilder] [Blickwinkel rad]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, list, n = '7', turn = '0.6'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1700, height: 900 } });
p.on('pageerror', (e) => console.log('Fehler', e.message)); await p.goto(`${base}/src/ds.css`);
const res = await p.evaluate(async ([list, n, turn]) => {
  const viaSrc = async (f, re) => import((await (await fetch(f)).text()).match(re)[1]);
  const THREE = await viaSrc('/src/render/MatchView.js', /import \* as THREE from "([^"]*)"/).catch(async () => { const t = await (await fetch('/src/render/MatchView.js')).text(); return import(t.match(/from "([^"]*three[^"]*)"/)[1]); });
  const { createPlayerModel } = await import('/src/render/player/model.js'), { animatePlayer } = await import('/src/render/player/animate.js');
  const { createMatch } = await import('/src/sim/match.js'), { PITCHES } = await import('/src/sim/pitch.js');
  const W = 250, H = 300, S = list.split(',').map((x) => x.split(':')), men = createMatch({ seed: 4, pitch: PITCHES.grossfeld, human: false }).players;
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W * n, H * S.length, false); r.setClearColor(0xa9c4d8); r.setScissorTest(true); 
  const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xdbe8ff, 0x8a8170, 2.6)); const sun = new THREE.DirectionalLight(0xfff0d8, 2.4); sun.position.set(3, 8, 5); scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: 0x6f9a4c })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.005; scene.add(ground);
  const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 200); cam.position.set(Math.sin(turn) * 6.2, 1.6, Math.cos(turn) * 6.2); cam.lookAt(0, 0.95, 0);
  S.forEach(([g, last], row) => {
    const q = men[2 + row], m = createPlayerModel(q.look, { shirt: row % 2 ? 0x2c4fa0 : 0xc03030, shorts: row % 2 ? 0x20242c : 0xf0f0f0, socks: row % 2 ? 0x2c4fa0 : 0xc03030 }, {}); scene.add(m.group);
    const f = (gesture) => animatePlayer(m, { speed: 0, dt: 1 / 60, state: 'normal', gesture });
    for (let i = 0; i < 60; i++) f(null);
    let k = 0; const N = Math.round(+last * 60);
    for (let i = 0; i <= N + 15 && k < n; i++) {
      f(i < N ? g : null);
      if (i >= (k * (N + 8)) / (n - 1) - 0.5) { const px = k * W, py = (S.length - 1 - row) * H; r.setViewport(px, py, W - 2, H - 2); r.setScissor(px, py, W - 2, H - 2); r.render(scene, cam); k++; }
    }
    scene.remove(m.group);
  });
  return { url: r.domElement.toDataURL(), h: H * S.length, w: W * n, H, t: S.map((x) => x[2]) };
}, [list, +n, +turn]);
await p.setViewportSize({ width: res.w, height: res.h });
await p.setContent(`<body style="margin:0"><img src="${res.url}" style="display:block">${res.t.map((t, i) => `<div style="position:absolute;left:6px;top:${i * res.H + 4}px;font:bold 21px sans-serif;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000">${t}</div>`).join('')}`);
await p.screenshot({ path: out }); await b.close();
