// Open orders (processing / on-hold / pending) with line details, for the production page. Output is encrypted.
const login = require('../login');
(async () => { const { b, api } = await login();
  for (const st of ['processing', 'on-hold', 'pending']) {
    const r = await api(`wc/v3/orders?per_page=50&status=${st}&orderby=date&order=asc`);
    for (const o of r.data || []) {
      const fee = (o.fee_lines || []).map(f => f.name).join(',');
      console.log(`#${o.id} ${st} created=${o.date_created} paid=${o.date_paid || ''} ${o.total}€ | ${o.billing.first_name} ${o.billing.last_name} | ship=${(o.shipping_lines[0] || {}).method_title || ''} | fees=${fee} | note=${(o.customer_note || '').replace(/\s+/g, ' ').slice(0, 200)}`);
      for (const i of o.line_items) console.log(`   - ${i.quantity} × ${i.name} [p${i.product_id} v${i.variation_id}] ` + i.meta_data.filter(m => !/^_/.test(m.key)).map(m => `${m.display_key || m.key}=${String(m.display_value || m.value).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').slice(0, 120)}`).join(' | '));
    }
  }
  for (const id of [25176, 28145, 28295]) { const o = (await api('wc/v3/orders/' + id)).data; console.log('old', id, o.status, o.date_completed || ''); }
  await b.close(); })();
