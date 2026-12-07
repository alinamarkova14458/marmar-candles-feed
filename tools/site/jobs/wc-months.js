// Revenue by month from WooCommerce (all time): orders, sum, shipping, fees, avg, repeat customers. Aggregates only.
const login = require('../login');
(async () => { const { b, api } = await login();
  const all = [];
  for (let page = 1; page < 40; page++) {
    const r = await api(`wc/v3/orders?per_page=100&page=${page}&status=processing,completed,on-hold&orderby=date&order=asc&_fields=id,date_created,total,shipping_total,total_tax,fee_lines,billing,payment_method,line_items`);
    if (!Array.isArray(r.data) || !r.data.length) break; all.push(...r.data);
  }
  const test = o => /claude-test|alina\.jankova|marmarcandles\.lv/i.test(o.billing.email || '') || o.id === 28415;
  const M = {}, cust = {};
  for (const o of all) { if (test(o)) continue;
    const m = o.date_created.slice(0, 7); const x = M[m] || (M[m] = { n: 0, sum: 0, ship: 0, items: 0 });
    x.n++; x.sum += +o.total; x.ship += +o.shipping_total; x.items += o.line_items.reduce((a, i) => a + i.quantity, 0);
    const e = (o.billing.email || '').toLowerCase(); cust[e] = (cust[e] || 0) + 1; }
  let tn = 0, ts = 0;
  for (const [m, x] of Object.entries(M)) { tn += x.n; ts += x.sum; console.log(m, 'orders', x.n, 'sum', x.sum.toFixed(2), 'ship', x.ship.toFixed(2), 'avg', (x.sum / x.n).toFixed(2)); }
  const c = Object.values(cust); console.log('TOTAL orders', tn, 'sum', ts.toFixed(2), 'customers', c.length, 'repeat customers', c.filter(v => v > 1).length, 'first order', all[0] && all[0].date_created);
  const pm = {}; for (const o of all) if (!test(o)) pm[o.payment_method] = (pm[o.payment_method] || 0) + 1; console.log('payment methods', JSON.stringify(pm));
  await b.close(); })();
