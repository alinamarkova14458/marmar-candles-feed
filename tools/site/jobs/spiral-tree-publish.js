// 12.12: publish spiral tree candle 28456 at 7 € (Alina).
const login = require('../login');
(async () => { const { b, p, api } = await login();
  const r = await api('wc/v3/products/28456', { method: 'PUT', data: { regular_price: '7', status: 'publish' } });
  console.log('publish', r.status, r.data.status, r.data.price, r.data.stock_quantity, r.data.stock_status, r.data.permalink);
  await require('../deploy').purge(p);
  await p.goto('https://marmarcandles.com/lv/product-category/ziemassvetku-sveces/', { waitUntil: 'domcontentloaded' });
  console.log('card', await p.evaluate(() => { const a = [...document.querySelectorAll('li.product')].find(l => /Rievota/i.test(l.innerText)); return a ? a.innerText.replace(/\s+/g, ' ').slice(0, 200) : 'not on first page'; }));
  await b.close(); })();
