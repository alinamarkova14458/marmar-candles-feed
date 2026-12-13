// Recent carts from WooCommerce → MarMar Emails (email masked) + latest orders today. Output is encrypted.
const login = require('../login');
(async () => { const { b, p, api } = await login();
  await p.goto('https://marmarcandles.com/wp-admin/admin.php?page=marmar-emails', { waitUntil: 'domcontentloaded', timeout: 90000 });
  const rows = await p.evaluate(() => { const h = [...document.querySelectorAll('h2')].find(x => x.textContent.trim() === 'Корзины');
    const t = h && h.nextElementSibling; if (!t) return [];
    return [...t.querySelectorAll('tbody tr')].slice(0, 15).map(tr => [...tr.children].map(td => td.textContent.trim())); });
  for (const r of rows) { if (r[0]) r[0] = r[0].replace(/^(.{2}).*(@.*)$/, '$1***$2'); console.log('CART', JSON.stringify(r)); }
  const o = await api('wc/v3/orders?per_page=5&orderby=date&order=desc');
  for (const x of o.data || []) console.log('ORDER', x.id, x.status, x.date_created, x.total, x.line_items.map(i => i.quantity + '× ' + i.name).join('; '));
  await b.close(); })();
