// 12.12: trigger marmar-ready sync for 28448 (stock change 1 -> 0 -> 1) so the card shows "Gatavs" + badge.
const login = require('../login');
(async () => { const { b, p, api } = await login();
  for (const q of [0, 1]) { const r = await api('wc/v3/products/28448', { method: 'PUT', data: { stock_quantity: q } }); console.log('stock', q, r.status, r.data.stock_status); }
  const v = (await api('wc/v3/products/28448?_fields=stock_quantity,backorders,categories,meta_data')).data;
  console.log('verify', v.stock_quantity, v.backorders, v.categories.map(c => c.slug).join(','), JSON.stringify(v.meta_data.filter(m => m.key.startsWith('_mm_ready'))));
  await require('../deploy').purge(p);
  await p.goto('https://marmarcandles.com/lv/product-category/ziemassvetku-sveces/', { waitUntil: 'domcontentloaded' });
  console.log('card', await p.evaluate(() => { const a = [...document.querySelectorAll('li.product')].find(l => /eglītes svece/i.test(l.innerText)); return a ? a.innerText.replace(/\s+/g, ' ').slice(0, 200) : 'not found'; }));
  await b.close(); })();
