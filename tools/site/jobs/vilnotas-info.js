// 13.12: inspect variations of 27234 (Viļņotās kūku svecītes) before setting ready stock.
const login = require('../login');
(async () => { const { b, api } = await login();
  const p = (await api('wc/v3/products/27234')).data;
  console.log(p.name, p.type, p.status, 'cats', p.categories.map(c => c.slug).join(','));
  for (const a of p.attributes) console.log('attr', a.name, a.variation, JSON.stringify(a.options));
  const m = k => (p.meta_data.find(x => x.key === k) || {}).value;
  console.log('ready flag', m('_mm_ready_auto'), 'qty', m('_mm_ready_qty'), JSON.stringify(m('_mm_ready_list')));
  let page = 1, all = [];
  while (true) { const r = (await api(`wc/v3/products/27234/variations?per_page=100&page=${page}`)).data; all = all.concat(r); if (r.length < 100) break; page++; }
  console.log('variations', all.length);
  for (const v of all) console.log(v.id, v.attributes.map(a => a.option).join(' / '), '| manage', v.manage_stock, 'qty', v.stock_quantity, v.backorders, v.stock_status, v.price);
  await b.close(); })();
