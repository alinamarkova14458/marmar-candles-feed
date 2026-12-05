// Open orders (processing / on-hold) as JSON for the «MarMar ražošana» page (tools/report/production_sync.py). Output is encrypted.
const login = require('../login');
(async () => { const { b, api } = await login();
  const out = [];
  for (const st of ['processing', 'on-hold']) {
    const r = await api(`wc/v3/orders?per_page=100&status=${st}&orderby=date&order=asc`);
    for (const o of r.data || []) if (!(o.meta_data || []).some(m => m.key === '_marmar_no_production')) out.push({ id: o.id, status: st, created: o.date_created, paid: o.date_paid, total: o.total,
      first: o.billing.first_name, last: o.billing.last_name, ship: (o.shipping_lines[0] || {}).method_title || '',
      fees: (o.fee_lines || []).map(f => f.name), note: (o.customer_note || '').replace(/\s+/g, ' ').slice(0, 160),
      items: o.line_items.map(i => ({ qty: i.quantity, name: i.name, pid: i.product_id, vid: i.variation_id,
        meta: i.meta_data.filter(m => !/^_/.test(m.key)).map(m => [m.display_key || m.key, String(m.display_value || m.value).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').slice(0, 160)]) })) });
  }
  console.log('PRODUCTION_JSON ' + JSON.stringify(out));
  await b.close(); })();
