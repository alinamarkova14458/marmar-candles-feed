// Restore Anna's order 28399 (auto-cancelled because the Unisend terminal was not saved) with the terminal she sent
// (Matīsa 25, Rīga) and put it on-hold so she gets the invoice e-mail. Output is encrypted.
const { chromium } = require('playwright'); const login = require('../login');
(async () => {
  // 1) terminal list from the checkout (guest)
  const g = await chromium.launch(); const p = await g.newPage();
  const go = async u => { await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 90000 }); for (let i = 0; i < 12 && /One moment/.test(await p.title().catch(() => '')); i++) await p.waitForTimeout(5000); };
  await go('https://marmarcandles.com/lv/?add-to-cart=24565&variation_id=24572&attribute_pa_krasa=bordo&quantity=2');
  await go('https://marmarcandles.com/lv/checkout/'); await p.waitForSelector('select[class*="lithuaniapost_lpexpress_terminal"]', { timeout: 90000 });
  const opts = await p.evaluate(() => [...document.querySelector('select[class*="lithuaniapost_lpexpress_terminal"]').options].map(o => [o.value, o.text]).filter(o => /Matīsa/i.test(o[1])));
  console.log('Matīsa terminals', JSON.stringify(opts));
  await g.close();
  const hit = opts.filter(o => /Matīsa iela 25\b|Matīsa 25\b/i.test(o[1]) && /Rīga/i.test(o[1]));
  if (hit.length !== 1) { console.log('NOT unique — stop'); return; }
  const [tid, tname] = hit[0];
  // 2) order
  const { b, api } = await login();
  const o = (await api('wc/v3/orders/28399')).data;
  console.log('before', o.status, o.total, o.payment_method, o.billing.first_name, o.billing.last_name, o.billing.email, o.billing.phone, '|', o.line_items.map(i => i.name + ' x' + i.quantity + ' (' + i.variation_id + ')').join(', '), '|', o.shipping_lines.map(s => s.method_id + ':' + s.instance_id + ' ' + s.total).join());
  const stock = async () => { for (const id of [24572, 28352]) { const v = (await api('wc/v3/products/24565/variations/' + id)).data; console.log('  stock', id, v.stock_quantity, v.backorders); } };
  await stock();
  const u = await api('wc/v3/orders/28399', { method: 'PUT', data: {
    shipping: { address_1: '', address_2: '', city: '', postcode: '', country: 'LV' },
    meta_data: [{ key: '_woo_lithuaniapost_lpexpress_terminal_id', value: tid }, { key: '_woo_lithuaniapost_lpexpress_terminal', value: tname }] } });
  console.log('meta', u.status);
  await api('wc/v3/orders/28399/notes', { method: 'POST', data: { note: 'MarMar: pasūtījums atjaunots — pakomāts netika saglabāts noformēšanā (Unisend kļūda). Pakomātu klientei norādīja Instagram: ' + tname, customer_note: false } });
  const s = await api('wc/v3/orders/28399', { method: 'PUT', data: { status: 'on-hold' } });
  console.log('status', s.status, s.data.status, s.data.total, '| ship', s.data.shipping.address_1, s.data.shipping.city, s.data.shipping.address_2);
  await stock();
  const n = await api('wc/v3/orders/28399/notes');
  for (const x of (n.data || []).slice(0, 6)) console.log('  note', x.date_created, x.note.replace(/\s+/g, ' ').slice(0, 160));
  await b.close();
})();
