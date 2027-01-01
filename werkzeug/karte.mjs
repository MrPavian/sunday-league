const [repo, seed] = process.argv.slice(2); const lib = await import(`file://${repo}/scripts/e2e/lib.mjs`); const b = await lib.launch();
await Promise.all(['port', 'land', 'tabq', 'desk'].map(async (size) => { const p = await lib.page(b, size, { query: '?notitle&debug&seed=7' }); await lib.newCareer(p); await lib.click(p, '[data-action="area"][data-value="phone"]'); await p.waitForTimeout(500);
  if (await p.$('[data-action="phone-open"]')) { await lib.click(p, '[data-action="phone-open"]'); await p.waitForTimeout(500); }
  console.log(size, JSON.stringify(await p.evaluate(() => { const r = (s) => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return [Math.round(q.width), Math.round(q.height), e.scrollHeight, getComputedStyle(e).overflowY]; }; return { screen: r('.m-screen'), head: r('.wa-head'), pinned: r('.wa-pinned'), card: r('.wa-pinned .event-card'), body: r('.wa-body') }; }))); }));
await b.close();
