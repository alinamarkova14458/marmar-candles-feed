// Read-only: list all published/future posts (id, date, status, slug, title) + topper products.
const login = require('../login');
(async () => { const { b, api } = await login();
  for (let pg = 1; pg <= 3; pg++) { const r = await api(`wp/v2/posts?status=future,publish&per_page=100&page=${pg}&_fields=id,date,status,slug,title`); if (!Array.isArray(r.data) || !r.data.length) break; for (const x of r.data) console.log(x.id, x.date.slice(0,10), x.status, x.slug); }
  const t = await api('wc/v3/products?category=0&search=toper&per_page=50&status=publish&_fields=id,name,price,images');
  for (const x of (t.data||[])) console.log('P', x.id, x.price, x.name, (x.images[0]||{}).id);
  await b.close(); })();
