// 14.12: corporate constructor — min 50, 4.50/4.00 (Alina). Deploy MarMar Wedding 1.7.0 + MarMar SEO 1.2.2, set 28330 base price, dump texts mentioning prices.
const login = require('../login');
(async () => { const { b, p, api } = await login();
  const d = require('../deploy');
  await d(p, api, 'marmar-wedding', 'marmar-wedding.php');
  await d(p, api, 'marmar-seo', 'marmar-seo.php');
  let r = await api('wc/v3/products/28330');
  console.log('28330 before', r.data.regular_price, r.data.price);
  r = await api('wc/v3/products/28330', { method: 'PUT', data: { regular_price: '4.50' } });
  console.log('28330 after', r.data.regular_price, r.data.price);
  const rx = /(\d+[,.]?\d*\s*€|gab\.|minim|no 10|10 gab)/i;
  const show = (label, html) => { const t = String(html || '').replace(/<[^>]+>/g, '\n').split('\n').map(s => s.trim()).filter(s => s && rx.test(s)); console.log('=== ' + label); t.forEach(s => console.log('  ' + s.slice(0, 300))); };
  show('28330 short', r.data.short_description); show('28330 desc', r.data.description);
  const c = await api('wc/v3/products/categories/324'); show('cat324', c.data.description);
  for (const id of [25153, 28337]) { const q = await api(`wp/v2/posts/${id}?context=edit`); show('post ' + id, q.data.content && q.data.content.raw); }
  await d.purge(p);
  await b.close(); })();
