import { open } from './kamera.mjs'; import { anpfiff, STORE } from './menues.mjs';
const [car, extra, t, tag] = process.argv.slice(2);
const p = await open({ query: '?notitle&debug' + extra, store: STORE(car), w: 1280, h: 720 }); if (!extra.includes('venue')) await anpfiff(p);
await p.evaluate((u) => { const S = __sl; S.pixel.render = () => {}; let k = 0; while (S.match.time < u && k++ < 20000) __tick(50, false); delete S.pixel.render; }, +t);
let i = 0; for (const z of (process.argv[6] ?? '1.5,2,2.8,3.6').split(',').map(Number)) { await p.evaluate((zz) => { const r = __sl.rig; r.setZoom = () => {}; r.zoomNow = r.zoomWant = zz; for (let j = 0; j < 3; j++) { r.zoomNow = r.zoomWant = zz; __tick(16.7); } }, z); await p.screenshot({ path: `z_${tag}_${i++}.png` }); }
console.log(tag, await p.evaluate(() => JSON.stringify({ stage: __sl.match.pitch.stage, id: __sl.match.pitch.id, w: __sl.match.pitch.weather?.id, crowd: __sl.view.root.visible }))); await p.fin();
