// Read review cards from the home page block «Ko saka klienti» (names, dates, first words). Output is encrypted.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('https://marmarcandles.com/lv/?nc=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 90000 });
  for (let i = 0; i < 12 && /One moment/.test(await p.title()); i++) await p.waitForTimeout(5000);
  const html = await p.evaluate(() => { const s = [...document.querySelectorAll('[class*=mmrv], [class*=marmar-rev], section')].find(e => /Ko saka klienti/i.test(e.innerText || '')); return s ? s.outerHTML.slice(0, 60000) : ''; });
  const cards = await p.evaluate(() => [...document.querySelectorAll('[class*=card]')].filter(e => /★/.test(e.innerText || '') && e.innerText.length < 900).map(e => e.innerText.replace(/\s+/g, ' ').slice(0, 160)));
  console.log('cards', cards.length); cards.slice(0, 30).forEach(c => console.log(' -', c));
  if (!cards.length) console.log(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 3000));
  await b.close(); })();
