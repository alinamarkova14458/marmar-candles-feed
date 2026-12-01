// Recent orders (all statuses) with notes — to diagnose a customer's checkout problem. Output is encrypted.
const login = require('../login');
(async () => { const { b, api } = await login();
  const r = await api('wc/v3/orders?per_page=15&status=any&after=2026-11-28T00:00:00&orderby=date&order=desc');
  for (const o of r.data || []) {
    const sh = (o.shipping_lines || []).map(s => s.method_title + ' ' + s.total).join('; ');
    const meta = (o.meta_data || []).filter(m => /terminal|pakom|parcel|pickup|omniva|dpd|venipak|unisend|lp_/i.test(m.key)).map(m => m.key + '=' + JSON.stringify(m.value).slice(0, 80));
    console.log(`#${o.id} ${o.date_created} ${o.status} ${o.total}€ pay=${o.payment_method_title} | ${o.billing.first_name} ${o.billing.last_name} ${o.billing.email} ${o.billing.country} | ship=${sh} | addr=${o.shipping.address_1}, ${o.shipping.city} | ${meta.join(' ')} | items=${o.line_items.map(i => i.name + ' x' + i.quantity).join(', ')} | src=${(o.meta_data.find(m => m.key === '_wc_order_attribution_source_type') || {}).value || ''}/${(o.meta_data.find(m => m.key === '_wc_order_attribution_utm_source') || {}).value || ''}`);
    const n = await api(`wc/v3/orders/${o.id}/notes`);
    for (const x of n.data || []) console.log('   note', x.date_created, x.customer_note ? '(cust)' : '', x.note.replace(/\s+/g, ' ').slice(0, 200));
  }
  await b.close(); })();
