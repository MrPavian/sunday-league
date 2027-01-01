const [t] = await (await fetch('http://127.0.0.1:9229/json')).json(); const ws = new WebSocket(t.webSocketDebuggerUrl); let id = 0; const send = (method, params = {}) => ws.send(JSON.stringify({ id: ++id, method, params }));
const S = new Map(); let n = 0;
ws.onopen = () => { send('Debugger.enable'); send('Debugger.pause'); };
ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.method === 'Debugger.scriptParsed') S.set(d.params.scriptId, d.params.url);
  if (d.method === 'Debugger.paused') { console.log('---', ++n); for (const f of d.params.callFrames.slice(0, 40)) console.log(f.functionName || '(anonym)', (f.url || S.get(f.location.scriptId) || '').split('/').slice(-2).join('/') + ':' + (f.location.lineNumber + 1)); send('Debugger.resume'); if (n >= 3) { setTimeout(() => process.exit(0), 300); } else setTimeout(() => send('Debugger.pause'), 1500); } };
setTimeout(() => process.exit(1), 20000);
