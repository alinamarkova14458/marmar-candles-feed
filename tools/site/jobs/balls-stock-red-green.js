// 13.12: Alina — 1 ready Koši sarkans + 1 Tumši zaļš ball to "Pieejams uzreiz" (Bordo stays). After sale -> made to order.
const login = require('../login');
const SET = { 28353: 1, 28352: 1 };
(async () => { const { b, p, api } = await login();
  for (const [id, q] of Object.entries(SET)) {
    const v = (await api(`wc/v3/products/24565/variations/${id}`)).data;
    console.log('before', id, v.stock_quantity, v.backorders, v.stock_status);
    if ((v.stock_quantity || 0) === q) await api(`wc/v3/products/24565/variations/${id}`, { method: 'PUT', data: { stock_quantity: 0 } });
    const r = await api(`wc/v3/products/24565/variations/${id}`, { method: 'PUT', data: { manage_stock: true, stock_quantity: q, backorders: 'yes' } });
    console.log('set', id, r.status, r.data.stock_quantity, r.data.stock_status);
  }
  const pr = (await api('wc/v3/products/24565')).data;
  const m = k => (pr.meta_data.find(x => x.key === k) || {}).value;
  console.log('ready_qty', m('_mm_ready_qty'), JSON.stringify((m('_mm_ready_list') || []).map(x => [x.label, x.q])));
  await require('../deploy').purge(p); console.log('purged');
  await b.close(); })();
