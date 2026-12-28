import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const T = { hof: 'Start in the backyard.', kader: 'Build your club.', aufstellung: 'Shape your team.', kreis: 'Live the game.', kneipe: 'A round for the lads.', buero: 'Rumours. Rivals. Group chat.', arena: 'All the way to the top.' };
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.route('**/__t.html', (r) => r.fulfill({ contentType: 'text/html', body: fs.readFileSync('titel.html') })); await p.goto('http://localhost:4219/__t.html'); await p.evaluate(() => document.fonts.load("400 50px 'Pixelify Sans'"));
for (const [k, v] of Object.entries(T)) { await p.evaluate((s) => { document.getElementById('t').textContent = s; }, v); await p.waitForTimeout(80); await p.screenshot({ path: `u_${k}.png`, omitBackground: true }); } await b.close();
