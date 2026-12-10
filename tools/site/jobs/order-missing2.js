// Missing order, step 2: checkout drafts, pending/failed orders and MarMar Emails cart list. Output is encrypted.
const login = require('../login');
(async () => { const { b, p, api } = await login();
  for (const st of ['checkout-draft', 'pending', 'failed', 'cancelled', 'on-hold']) {
    const r = await api(`wc/v3/orders?per_page=10&status=${st}&after=2026-12-05T00:00:00`);
    console.log(st, r.status, (r.data || []).map ? (r.data || []).map(o => `#${o.id} ${o.date_created} ${o.total}€ ${o.billing.first_name} ${o.billing.last_name} ${o.billing.email} ${o.billing.company}`).join(' | ') : JSON.stringify(r.data).slice(0, 200));
  }
  await p.goto('https://marmarcandles.com/wp-admin/admin.php?page=marmar-emails', { waitUntil: 'domcontentloaded', timeout: 60000 });
  console.log('CARTS:', await p.evaluate(() => (document.querySelector('#wpbody-content') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 3000)));
  await b.close(); })();
