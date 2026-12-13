// 13.12: Alina — 2 ready Bordo balls to "Pieejams uzreiz". After sale -> made to order (backorders).
const login = require('../login');
(async () => { const { b, api } = await login();
  const before = (await api('wc/v3/products/24565/variations/24572')).data;
  console.log('before', before.stock_quantity, before.backorders, before.stock_status);
  if ((before.stock_quantity || 0) === 2) await api('wc/v3/products/24565/variations/24572', { method: 'PUT', data: { stock_quantity: 0 } });
  const r = await api('wc/v3/products/24565/variations/24572', { method: 'PUT', data: { manage_stock: true, stock_quantity: 2, backorders: 'yes' } });
  console.log('set', r.status, r.data.stock_quantity, r.data.backorders, r.data.stock_status);
  const p = (await api('wc/v3/products/24565')).data;
  const m = k => (p.meta_data.find(x => x.key === k) || {}).value;
  console.log('cats', p.categories.map(c => c.slug).join(','), '| ready_qty', m('_mm_ready_qty'), '| list', JSON.stringify(m('_mm_ready_list')));
  
  await b.close(); })();
