const { chromium } = (await import('node:module')).createRequire(import.meta.url)('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 800 } }); await p.goto('file:///tmp/claude-0/s/856900208832/scratchpad/lebenswege-texte.html');
const o = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth); const r = [await o()]; await p.screenshot({ path: '/tmp/claude-0/s/856900208832/scratchpad/regie/lese1.png' });
await p.click('[data-m=both]'); r.push(await o()); await p.evaluate(() => [...document.querySelectorAll('h3')].find((e) => /Depression$/.test(e.textContent)).scrollIntoView()); await p.screenshot({ path: '/tmp/claude-0/s/856900208832/scratchpad/regie/lese2.png' });
console.log('Überbreite', r, 'undefined im Text:', await p.evaluate(() => /undefined|NaN|\$\{/.test(document.body.innerText))); await b.close();
