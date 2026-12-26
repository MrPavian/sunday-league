// stapel.mjs <pid>: Wo steckt ein laufender node-Prozess? Drei Aufrufstapel über den Inspektor, danach läuft er weiter.
process.kill(+process.argv[2], 'SIGUSR1'); await new Promise((r) => setTimeout(r, 1500));
const [t] = await (await fetch('http://127.0.0.1:9229/json/list')).json(), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const wait = new Map(); let paused; ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) wait.get(d.id)?.(d); if (d.method === 'Debugger.paused') paused?.(d.params); };
const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
await send('Debugger.enable'); for (let i = 0; i < 3; i++) { const p = new Promise((r) => (paused = r)); send('Debugger.pause'); const q = await p; console.log('--', i); for (const f of q.callFrames.slice(0, 14)) console.log(f.functionName || '(anonym)', f.url.split('/').slice(-3).join('/'), f.location.lineNumber + 1);
  if (i === 2) for (const f of q.callFrames) { const r = await send('Debugger.evaluateOnCallFrame', { callFrameId: f.callFrameId, expression: "typeof m==='object'&&m&&m.pitch?JSON.stringify({pitch:m.pitch.id,phase:m.phase,time:m.time,dur:m.duration,set:m.setPiece?.type,taken:m.setPiece?.taken,stop:m.stoppage,inc:Object.keys(m.incidents??{}).join(),sc:m.score}):''" }); if (r.result?.result?.value) { console.log(r.result.result.value); break; } }
  await send('Debugger.resume'); await new Promise((r) => setTimeout(r, 700)); }
await send('Debugger.disable'); ws.close();
