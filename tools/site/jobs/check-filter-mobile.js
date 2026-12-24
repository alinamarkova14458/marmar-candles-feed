// Read-only: mobile filter test (390x844): ciparu-sveces → "Filtri" → "Cena" → first range; prints final URL.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' }); const p = await c.newPage();
  try {
    await p.goto('https://marmarcandles.com/lv/product-category/tortes-sveces/ciparu-sveces/', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await p.waitForSelector('button.mm-filters-toggle', { timeout: 120000 }); await p.waitForTimeout(2000);
    console.log('filters.js:', (await p.$$eval('script[src*="marmar-filters"]', s => s.map(x => x.src))).join(' '));
    await p.locator('button.mm-filters-toggle').first().tap(); await p.waitForTimeout(1500);
    const cena = p.locator('.mm-filters >> text=Cena').first(); if (await cena.count()) { await cena.tap({ timeout: 8000 }).catch(e => console.log('cena tap:', e.message.slice(0, 60))); await p.waitForTimeout(800); }
    console.log('price options:', JSON.stringify(await p.$$eval('.mm-filters a[href*="price"], .mm-filters label', els => els.filter(e => /price|€/.test((e.href || '') + e.textContent)).slice(0, 5).map(e => (e.href || '') + ' | ' + e.textContent.trim().slice(0, 30)))));
    const first = p.locator('.mm-filters a[href*="price"]').first();
    if (await first.count()) await first.tap({ timeout: 8000 }); else await p.locator('.mm-filters label:has-text("€")').first().tap({ timeout: 8000 });
    await p.waitForTimeout(6000);
    console.log('final URL:', p.url()); console.log('cookie mm_f:', (await c.cookies()).some(k => k.name === 'mm_f'));
    console.log('products shown:', await p.$$eval('li.product', l => l.length));
  } catch (e) { console.log('ERROR', e.message.split('\n')[0], '| url', p.url(), '| title', await p.title().catch(() => '')); }
  await b.close(); })();
