// Create a company order the customer could not finish (cart 9.12, 95 €): payment by invoice → on-hold e-mail with PDF invoice.
// Customer details come from the encrypted JOB_DATA secret, never from the repo. Output is encrypted.
const login = require('../login');
(async () => { const d = JSON.parse(process.env.JOB_DATA || '{}');
  if (!d.email) { console.log('JOB_DATA missing'); return; }
  const { b, api } = await login();
  const ex = (await api(`wc/v3/orders?search=${encodeURIComponent(d.email)}&status=any`)).data || [];
  if (ex.some(o => o.id !== 28440)) { console.log('ALREADY EXISTS', ex.map(o => o.id + ' ' + o.status).join(', ')); await b.close(); return; }
  let table = null;
  for (const id of [15441, 15443]) {
    const p = (await api(`wc/v3/products/${id}`)).data;
    const vv = p.type === 'variable' ? ((await api(`wc/v3/products/${id}/variations?per_page=100`)).data || []) : [];
    const ok = x => x.attributes.every(a => !a.option || /pienbalt|rose/i.test(a.option));
    const v = vv.find(x => ok(x) && x.attributes.some(a => /pienbalt/i.test(a.option)) && x.attributes.some(a => /rose/i.test(a.option))) || vv.find(ok);
    console.log('table cand', id, p.type, vv.length, v ? v.id + ' ' + JSON.stringify(v.attributes) : '-');
    const meta = [{ key: 'pa_izvelieties-krasu', value: 'pienbalts' }, { key: 'pa_izvelieties-dizainu', value: 'rose-gold-folija' }];
    if (!table && v) table = { product_id: id, variation_id: v.id, quantity: 4, meta_data: meta };
  }
  if (!table) table = { product_id: 15441, quantity: 4, meta_data: [{ key: 'IZVĒLIETIES KRĀSU', value: 'Pienbalts' }, { key: 'IZVĒLIETIES DIZAINU', value: 'ROSE GOLD FOLIJA' }] };
  const name = { first_name: d.first_name, last_name: d.last_name };
  const pt = { id: 2760, code: '40103483447', name: 'Venipak locker, TC IXO Venipak pakomāts', display_name: 'Rīgas TC IXO Venipak pakomāts', country: 'LV', city: 'Rīga', address: 'Anniņmuižas iela 17', zip: '1029' };
  const body = {
    status: 'on-hold', payment_method: 'bacs', payment_method_title: 'Rēķins uz e-pastu', set_paid: false,
    billing: { ...name, company: d.company, address_1: d.bill_address, city: 'Rīga', postcode: d.bill_postcode, country: 'LV', email: d.email, phone: d.phone },
    shipping: { ...name, company: d.company, address_1: 'Anniņmuižas iela 17', city: 'Rīga', postcode: 'LV-1029', country: 'LV', phone: d.phone },
    line_items: [
      { product_id: 24565, variation_id: 24572, quantity: 3 },
      { product_id: 24565, variation_id: 28352, quantity: 2 },
      { product_id: 24565, variation_id: 28354, quantity: 4 },
      table ],
    shipping_lines: [{ method_id: 'shopup_venipak_shipping_pickup_method', instance_id: '15', method_title: 'Venipak pakomāts', total: '0.00' }],
    meta_data: [
      { key: '_post_method', value: 'shopup_venipak_shipping_pickup_method:15' },
      { key: 'venipak_pickup_point', value: '2760' },
      { key: 'venipak_pickup_point_data', value: JSON.stringify(pt) },
      { key: '_wc_billing/marmar/reg-nr', value: d.reg_nr },
      { key: '_wc_billing/marmar/jur-adrese', value: d.jur_adrese },
      { key: '_wc_billing/marmar/pvn-nr', value: '' } ] };
  const r = await api('wc/v3/orders/28440', { method: 'PUT', data: body }); // 28440 = empty order from the first (wrong-format) run
  if (!r.data || !r.data.id) { console.log('CREATE FAILED', r.status, JSON.stringify(r.data).slice(0, 600)); await b.close(); return; }
  const o = r.data;
  console.log('CREATED', o.id, o.status, 'total', o.total, 'ship', o.shipping_total, '|', o.line_items.map(i => `${i.name} ×${i.quantity} = ${i.total}`).join('; '));
  await api(`wc/v3/orders/${o.id}/notes`, { method: 'POST', data: ({ note: 'Pasūtījums izveidots manuāli: kliente 9.12 nepabeidza noformēšanu (grozs 95 €), rekvizīti un pakomāts saņemti Instagram 10.12.', customer_note: false }) });
  await new Promise(r => setTimeout(r, 8000));
  for (const x of (await api(`wc/v3/orders/${o.id}/notes`)).data || []) console.log('  note', x.date_created, x.note.replace(/\s+/g, ' ').slice(0, 160));
  const o2 = (await api(`wc/v3/orders/${o.id}`)).data;
  console.log('meta check', JSON.stringify(o2.meta_data.filter(m => /venipak_pickup_point$|marmar\/reg|wcpdf_invoice_number$/.test(m.key)).map(m => [m.key, String(m.value).slice(0, 40)])));
  await b.close(); })();
