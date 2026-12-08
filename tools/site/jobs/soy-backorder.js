// 8.12 (Alina): soy candles 200 ml are not "sold out" — allow ordering (made to order) when not in stock.
const login = require('../login');
(async () => { const { b, p, api } = await login();
  for (const id of [24907, 24911]) {
    const x = (await api(`wc/v3/products/${id}`)).data;
    console.log('before', id, x.type, '| manage', x.manage_stock, '| qty', x.stock_quantity, '| backorders', x.backorders, '| status', x.stock_status, '| cats', x.categories.map(c => c.slug).join(','));
    const data = { backorders: 'yes' };
    if ((x.stock_quantity || 0) <= 0) data.categories = x.categories.filter(c => c.slug !== 'sveces-pieejamas-uzreiz').map(c => ({ id: c.id }));
    const r = (await api(`wc/v3/products/${id}`, { method: 'PUT', data })).data;
    console.log('after ', id, '| qty', r.stock_quantity, '| backorders', r.backorders, '| status', r.stock_status, '| cats', r.categories.map(c => c.slug).join(','));
  }
  await p.goto('https://marmarcandles.com/lv/product/' + 'aromatiska-sojas-vaska-svece-ziemassvetku-noformejuma/?nc=' + Date.now(), { waitUntil: 'domcontentloaded' }).catch(() => {});
  console.log('page', p.url().replace('https://marmarcandles.com', ''), '| sold out badge:', await p.$$eval('.out-of-stock-badge, .ct-woo-badge-sold-out, .onsale', a => a.map(e => e.textContent.trim()).join(',')).catch(() => '?'), '| stock text:', await p.$eval('.stock', e => e.textContent.trim()).catch(() => '-'));
  await b.close(); })();
