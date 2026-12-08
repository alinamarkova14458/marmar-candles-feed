// 8.12: Christmas balls in stock (Alina): Bordo 2, Tumši zaļš 1, Koši sarkans 1. After sale -> made to order (backorders).
const login = require('../login');
const SET = { 24572: 2, 28352: 1, 28353: 1 };
(async () => { const { b, api } = await login();
  const all = (await api('wc/v3/products/24565/variations?per_page=50')).data;
  for (const v of all) console.log('before', v.id, v.attributes.map(a => a.option).join('/'), '| manage', v.manage_stock, '| qty', v.stock_quantity, '| backorders', v.backorders, '| status', v.stock_status);
  for (const [id, q] of Object.entries(SET)) {
    const r = await api(`wc/v3/products/24565/variations/${id}`, { method: 'PUT', data: { manage_stock: true, stock_quantity: q, backorders: 'yes' } });
    console.log('set', id, r.status, r.data.stock_quantity, r.data.backorders, r.data.stock_status);
  }
  const p = (await api('wc/v3/products/24565')).data; console.log('parent cats', p.categories.map(c => c.slug).join(','), '| ready flag', (p.meta_data.find(m => m.key === '_mm_ready') || {}).value);
  await b.close(); })();
