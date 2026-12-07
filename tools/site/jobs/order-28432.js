// Check order 28432: prices paid vs regular / konditor prices, customer role. Output is encrypted.
const login = require('../login');
(async () => { const { b, api } = await login();
  let r = await api('wc/v3/orders/28432');
  if (!r.data || !r.data.line_items) { console.log('direct fetch:', r.status, JSON.stringify(r.data).slice(0, 300));
    const l = (await api('wc/v3/orders?per_page=10&orderby=date&order=desc')).data; console.log('latest', JSON.stringify((l||[]).map(x => [x.id, x.number, x.status, x.total])));
    const f = (l||[]).find(x => String(x.number) === '28432'); if (!f) { await b.close(); return; } r = { data: f }; }
  const o = r.data;
  console.log('status', o.status, '| created', o.date_created, '| paid', o.date_paid, '| customer_id', o.customer_id, '| total', o.total, '| shipping', o.shipping_total, '| discount', o.discount_total, '| payment', o.payment_method_title);
  console.log('coupons', JSON.stringify(o.coupon_lines.map(c => [c.code, c.discount])), '| fees', JSON.stringify(o.fee_lines.map(f => [f.name, f.total])));
  for (const m of o.meta_data) if (/kc|kondit|role|price/i.test(m.key)) console.log('order meta', m.key, '=', JSON.stringify(m.value).slice(0, 200));
  if (o.customer_id) { const c = (await api('wc/v3/customers/' + o.customer_id)).data; console.log('customer role', c.role, '| registered', c.date_created, '| orders', c.orders_count); }
  else console.log('guest order');
  for (const li of o.line_items) {
    const id = li.variation_id || li.product_id;
    const path = li.variation_id ? `wc/v3/products/${li.product_id}/variations/${li.variation_id}` : `wc/v3/products/${li.product_id}`;
    let p = {}; try { p = (await api(path)).data; } catch (e) {}
    const kc = (p.meta_data || []).filter(m => /mm_kc/.test(m.key)).map(m => m.key + '=' + m.value).join(',');
    console.log('item', li.product_id, li.variation_id, '|', li.name, '| qty', li.quantity, '| paid/unit', (li.subtotal / li.quantity).toFixed(2), '| line total', li.total, '| regular', p.regular_price, '| sale', p.sale_price, '| price now', p.price, '| kc', kc || '-');
    for (const m of li.meta_data) if (/kc|kondit|price/i.test(m.key)) console.log('   line meta', m.key, '=', JSON.stringify(m.value).slice(0, 120));
  }
  await b.close(); })();
