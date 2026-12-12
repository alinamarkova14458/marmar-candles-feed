// 12.12: marmar-ready 1.3.15 — unique piece (_mm_unique) disappears when sold (draft + 301). Test on a hidden temp product, then enable on 28456.
const login = require('../login');
(async () => { const { b, p, api } = await login();
  await require('../deploy')(p, api, 'marmar-ready', 'marmar-ready.php');
  const t = await api('wc/v3/products', { method: 'POST', data: { name: 'TESTS vienīgais (dzēst)', slug: 'tests-vienigais-mm', status: 'publish', catalog_visibility: 'hidden', regular_price: '1', categories: [{ id: 306 }],
    manage_stock: true, stock_quantity: 1, backorders: 'no', meta_data: [{ key: '_mm_unique', value: 'yes' }] } });
  const id = t.data.id; console.log('test product', id, t.data.status);
  await api('wc/v3/products/' + id, { method: 'PUT', data: { stock_quantity: 0 } });
  console.log('after sold', (await api('wc/v3/products/' + id + '?_fields=status')).data.status);
  const ctx = await b.newContext(); const g = await ctx.newPage();
  const r = await g.goto('https://marmarcandles.com/lv/product/tests-vienigais-mm/', { waitUntil: 'domcontentloaded' }); console.log('guest url', r.status(), g.url());
  await api('wc/v3/products/' + id, { method: 'PUT', data: { stock_quantity: 1 } });
  console.log('after restock', (await api('wc/v3/products/' + id + '?_fields=status')).data.status);
  const d = await api('wc/v3/products/' + id + '?force=true', { method: 'DELETE' }); console.log('deleted', d.status);
  const u = await api('wc/v3/products/28456', { method: 'PUT', data: { meta_data: [{ key: '_mm_unique', value: 'yes' }] } });
  console.log('28456', u.status, u.data.status, u.data.stock_quantity, JSON.stringify(u.data.meta_data.filter(m => m.key.startsWith('_mm_'))));
  await require('../deploy').purge(p);
  await b.close(); })();
