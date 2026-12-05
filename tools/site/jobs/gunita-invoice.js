// Invoice for the second (found) parcel of order 28088: new on-hold bank-transfer order with the same items,
// no shipping, no stock change, hidden from the production page. On-hold e-mail carries the PDF invoice.
const login = require('../login');
(async () => { const { b, api } = await login();
  const o = (await api('wc/v3/orders/28088')).data;
  console.log('src', o.status, o.total, o.billing.email ? 'email ok' : 'no email', o.billing.company || '', '|', o.line_items.map(i => `${i.quantity}x ${i.name} p${i.product_id} v${i.variation_id} ${i.total}`).join('; '), '| ship', (o.shipping_lines[0] || {}).total);
  const items = o.line_items.map(i => ({ product_id: i.product_id, variation_id: i.variation_id || undefined, quantity: i.quantity, subtotal: i.subtotal, total: i.total }));
  const c = await api('wc/v3/orders', { method: 'POST', data: {
    status: 'pending', payment_method: 'bacs', payment_method_title: 'Rēķins uz e-pastu', customer_id: o.customer_id,
    billing: o.billing, shipping: o.shipping, line_items: items, set_paid: false,
    customer_note: 'Rēķins par otro sūtījumu (pasūtījums #28088) — paciņa, kas sākumā pazuda, tomēr tika piegādāta.',
    meta_data: [{ key: '_order_stock_reduced', value: 'yes' }, { key: '_marmar_no_production', value: 'yes' }] } });
  console.log('created', c.status, c.data.id, c.data.total, (c.data.line_items || []).length);
  if (!c.data.id) { console.log(JSON.stringify(c.data).slice(0, 400)); return; }
  await api(`wc/v3/orders/${c.data.id}/notes`, { method: 'POST', data: { note: 'MarMar: rēķins par atrasto paciņu (#28088). Prece jau nosūtīta un saņemta — krājumi netiek mainīti, ražošanas lapā nerādās.' } });
  const s = await api('wc/v3/orders/' + c.data.id, { method: 'PUT', data: { status: 'on-hold' } });
  console.log('status', s.status, s.data.status, s.data.total);
  const n = await api(`wc/v3/orders/${c.data.id}/notes`);
  for (const x of (n.data || []).slice(0, 5)) console.log('  note', x.note.replace(/\s+/g, ' ').slice(0, 150));
  await b.close(); })();
