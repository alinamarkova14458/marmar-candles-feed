// 14.12: corporate texts — min 50, 4.50/4.00 (Alina). Replace exact strings; print context.
const login = require('../login');
(async () => { const { b, p, api } = await login();
  const rep = (s, a, c) => { const n = s.split(a).length - 1; console.log(n === 1 ? 'OK ' : 'MISS(' + n + ') ', a.slice(0, 60)); return n === 1 ? s.replace(a, c) : s; };
  let r = await api('wc/v3/products/28330'); let sd = r.data.short_description, de = r.data.description;
  sd = rep(sd, 'No 10 gab., rēķins uz uzņēmumu.', 'No 50 gab., rēķins uz uzņēmumu.');
  de = rep(de, '10–19 gab. — 5 €, 20–29 — 4,50 €, 30–49 — 4 €, 50–99 — 3,50 €, no 100 gab. — 3 €.', 'Minimālais daudzums — 50 gab. 50–99 gab. — 4,50 € gab., no 100 gab. — 4 € gab.');
  r = await api('wc/v3/products/28330', { method: 'PUT', data: { short_description: sd, description: de } }); console.log('28330', r.status);
  let c = await api('wc/v3/products/categories/324'); let cd = c.data.description;
  cd = rep(cd, 'No 10 gab.', 'No 10 gab. (korporatīvajām dāvanām — no 50 gab.).');
  c = await api('wc/v3/products/categories/324', { method: 'PUT', data: { description: cd } }); console.log('cat324', c.status);
  let q = await api('wp/v2/posts/25153?context=edit'); let t = q.data.content.raw;
  const i = t.indexOf('Pasūtījumiem no 50 gab'); console.log('CTX50', t.slice(i - 200, i + 300).replace(/\s+/g, ' '));
  const j = t.indexOf('no 10 gab., no 3 € gab.'); console.log('CTX10', t.slice(j - 300, j + 60).replace(/\s+/g, ' '));
  t = rep(t, 'no 10 gab., no 3 € gab., rēķins uz uzņēmumu.', 'no 50 gab., 4,50 € gab. (no 100 gab. — 4 €), rēķins uz uzņēmumu.');
  q = await api('wp/v2/posts/25153', { method: 'POST', data: { content: t } }); console.log('25153', q.status);
  q = await api('wp/v2/posts/28337?context=edit'); t = q.data.content.raw;
  t = rep(t, 'Minimālais daudzums ir 10 gab. Cena par gabalu atkarīga no daudzuma: 10–19 gab. — 5 €, 20–29 — 4,50 €, 30–49 — 4 €, 50–99 — 3,50 €, no 100 gab. — 3 €.', 'Minimālais daudzums ir 50 gab. Cena par gabalu: 50–99 gab. — 4,50 €, no 100 gab. — 4 €.');
  t = rep(t, 'Piemēram, 50 dāvanas klientiem sanāk 175 €.', 'Piemēram, 50 dāvanas klientiem sanāk 225 €, 100 dāvanas — 400 €.');
  q = await api('wp/v2/posts/28337', { method: 'POST', data: { content: t } }); console.log('28337', q.status);
  await require('../deploy').purge(p);
  // cart test as guest is in korp-cart-test.js
  await b.close(); })();
