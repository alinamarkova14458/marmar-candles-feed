// Diagnose a missing company order (Instagram customer said she ordered with company details, invoice not received). Output is encrypted.
const login = require('../login');
(async () => { const { b, p, api } = await login();
  const r = await api('wc/v3/orders?per_page=20&status=any&after=2026-12-06T00:00:00&orderby=date&order=desc');
  console.log('orders since 6.12:', (r.data || []).length, r.status || '');
  for (const o of r.data || []) {
    const mm = (o.meta_data || []).filter(m => /marmar|billing|company|reg|pvn|_wc_order_attribution_source_type/i.test(m.key)).map(m => m.key + '=' + JSON.stringify(m.value).slice(0, 60));
    console.log(`#${o.id} ${o.date_created} ${o.status} ${o.total}€ pay=${o.payment_method_title} | ${o.billing.first_name} ${o.billing.last_name} ${o.billing.email} company=${o.billing.company} | ship=${(o.shipping_lines[0] || {}).method_title || ''} | items=${o.line_items.map(i => i.name + ' x' + i.quantity).join(', ')} | ${mm.join(' ')}`);
    const n = await api(`wc/v3/orders/${o.id}/notes`);
    for (const x of n.data || []) console.log('   note', x.date_created, x.customer_note ? '(cust)' : '', x.note.replace(/\s+/g, ' ').slice(0, 200));
  }
  for (const e of ['email_new_order', 'email_customer_on_hold_order', 'email_customer_processing_order']) {
    const s = await api(`wc/v3/settings/${e}`);
    console.log(e, (s.data || []).filter(x => ['enabled', 'recipient'].includes(x.id)).map(x => x.id + '=' + x.value).join(' '));
  }
  await p.goto('https://marmarcandles.com/wp-admin/admin.php?page=wp-mail-smtp-tools&tab=debug-events', { waitUntil: 'domcontentloaded', timeout: 60000 });
  const t = await p.evaluate(() => (document.querySelector('#wpbody-content') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 2500));
  console.log('SMTP DEBUG:', t);
  await p.goto('https://marmarcandles.com/lv/', { waitUntil: 'domcontentloaded', timeout: 60000 }); console.log('home', p.url(), await p.title());
  await b.close(); })();
