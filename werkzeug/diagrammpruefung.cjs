const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const d = process.argv[2]; const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1000, height: 1200 } });
  await p.setContent('<body style="background:#fff"></body>'); await p.addScriptTag({ path: __dirname + '/node_modules/mermaid/dist/mermaid.min.js' });
  await p.evaluate(() => mermaid.initialize({ startOnLoad: false }));
  for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.md')).sort()) {
    const t = fs.readFileSync(path.join(d, f), 'utf8'); let i = 0;
    for (const m of t.matchAll(/```mermaid\n([\s\S]*?)```/g)) {
      const r = await p.evaluate(async ([c, id]) => { try { const o = await mermaid.render(id, c); document.body.innerHTML = o.svg; return 'ok'; } catch (e) { return 'FEHLER ' + e.message.slice(0, 200); } }, [m[1], `g${f.slice(0, 2)}${i}`]);
      console.log(f, ++i, r); if (r === 'ok') await p.screenshot({ path: `${__dirname}/${f.slice(0, 2)}-${i}.png` });
    }
  }
  await b.close();
})();
