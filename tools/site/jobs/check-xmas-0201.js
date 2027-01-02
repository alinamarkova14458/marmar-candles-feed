// Read-only: anonymous browser (passes the Imunify JS check), final URL of drafted Christmas products, new text on category 306, fixed links on /lv/tortes-sveces/.
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await (await b.newContext()).newPage();
  const go = async u => { await p.goto('https://marmarcandles.com/' + u, { waitUntil: 'domcontentloaded', timeout: 60000 }); for (let i = 0; i < 12 && /One moment/i.test(await p.title()); i++) await p.waitForTimeout(5000); };
  for (const u of ['lv/product/ziemassvetku-bumbas-formas-svece/','lv/product/piparkuku-cilvecina-formas-svece/','lv/product/rievota-ziemassvetku-eglites-svece/','lv/product/dekorativa-svece-vintage-kruzite-ar-apakstasiti/']) { await go(u); console.log(u, '->', p.url().replace('https://marmarcandles.com/', ''), '|', (await p.title()).slice(0, 60)); }
  await go('lv/product-category/ziemassvetku-sveces/'); const t = await p.content(); console.log('306 new text:', t.includes('atgriezīsies novembrī'), 'products:', await p.$$eval('li.product', x => x.length));
  await go('lv/tortes-sveces/'); console.log('23384 links:', await p.$$eval('a', a => a.map(x => x.href).filter(h => /ciparu-sve|dzimsanas-dienas/.test(h)).join(' ')));
  await b.close(); })();
