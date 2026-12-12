// 12.12: new product — Christmas-tree candle (Alina): 8×6 cm, burns ~1 h, 5 €, 1 in stock, rest made to order.
const login = require('../login'); const fs = require('fs'); const path = require('path');
const NAME = 'Ziemassvētku eglītes svece';
const DESC = `<p>Balta eglīte ar zvaigznīti galotnē un mazām bumbiņām zariņos — maza, mīļa svece, kas uzreiz rada Ziemassvētku sajūtu. Lieliski der kā sīkā dāvaniņa kolēģei, skolotājai vai draudzenei, kā rotājums svētku galdam vai paciņā zem eglītes.</p>
<ul>
<li><strong>Augstums:</strong> 8 cm</li>
<li><strong>Platums:</strong> 6 cm</li>
<li><strong>Degšanas laiks:</strong> ~1 stunda</li>
<li><strong>Krāsa:</strong> balta (piena balta)</li>
<li>Roku darbs — katra svece nedaudz atšķiras.</li>
</ul>
<p>⚡ 1 gab. ir gatavs un izsūtām uzreiz. Pārējās izgatavojam pēc pasūtījuma 5–7 dienās (steidzams pasūtījums +5 € — 1–2 dienās).</p>
<h3>🔥 Droša degšana</h3>
<ul>
<li>Nekad neatstājiet degošu sveci bez uzraudzības.</li>
<li>Novietojiet sveci uz karstumizturīga, nedegoša paliktņa vai šķīvīša — vasks kūstot var notecēt.</li>
<li>Turiet tālāk no bērniem, mājdzīvniekiem, caurvēja un viegli uzliesmojošiem priekšmetiem (aizkariem, eglītes zariem, papīra).</li>
<li>Pirms aizdedzināšanas apgrieziet degli līdz ~5 mm.</li>
<li>Nededziniet ilgāk par 1 stundu un nodzēsiet, pirms liesma sasniedz paliktni.</li>
<li>Nepārvietojiet degošu sveci; nodzēsiet ar dzēsēju vai uzmanīgi uzpūšot.</li>
</ul>`;
const SHORT = '<p>Balta eglītes formas svece ar zvaigznīti, 8 × 6 cm, deg ~1 h. Roku darbs. 1 gab. pieejams uzreiz, pārējās — pēc pasūtījuma.</p>';
(async () => { const { b, p, api } = await login();
  const ex = (await api('wc/v3/products?search=' + encodeURIComponent('eglītes svece') + '&status=any&_fields=id,name,status,slug')).data;
  console.log('existing', JSON.stringify(ex));
  if (ex.find(x => x.name === NAME)) { console.log('already exists, stop'); await b.close(); return; }
  const cats = [];
  for (const s of ['ziemassvetku-sveces', 'sveces-pieejamas-uzreiz']) { const c = (await api('wc/v3/products/categories?slug=' + s)).data[0]; console.log('cat', s, c && c.id); if (c) cats.push({ id: c.id }); }
  const imgs = [];
  for (const [f, alt] of [['ziemassvetku-eglites-svece.webp', 'Balta Ziemassvētku eglītes formas svece ar zvaigznīti — MarMar Candles'], ['ziemassvetku-eglites-svece-davanu-kastite.webp', 'Ziemassvētku eglītes svece dāvanu kastītē ar MarMar Candles birku']]) {
    const b64 = fs.readFileSync(path.join(__dirname, '../upload', f)).toString('base64');
    const id = await p.evaluate(async ([b64, f, alt]) => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      const fd = new FormData(); fd.append('file', new Blob([bin], { type: 'image/webp' }), f); fd.append('alt_text', alt); fd.append('title', alt);
      const r = await fetch('/wp-json/wp/v2/media', { method: 'POST', headers: { 'X-WP-Nonce': wpApiSettings.nonce }, body: fd }); const j = await r.json(); return j.id; }, [b64, f, alt]);
    console.log('media', f, id); imgs.push({ id });
  }
  const r = await api('wc/v3/products', { method: 'POST', data: {
    name: NAME, slug: 'ziemassvetku-eglite-svece', type: 'simple', status: 'publish', regular_price: '5',
    description: DESC, short_description: SHORT, categories: cats, images: imgs,
    manage_stock: true, stock_quantity: 1, backorders: 'yes',
    meta_data: [{ key: '_mm_ready_auto', value: 'yes' }] } });
  console.log('create', r.status, r.data.id, r.data.permalink, r.data.stock_status, (r.data.categories || []).map(c => c.slug).join(','));
  if (!r.data.id) { console.log(JSON.stringify(r.data).slice(0, 500)); await b.close(); return; }
  const id = r.data.id;
  await api('wc/v3/products/' + id, { method: 'PUT', data: { stock_quantity: 1 } }); // trigger ready sync
  const seo = (await api('rankmath/v1/updateMeta', { method: 'POST', data: { objectType: 'post', objectID: id, meta: {
    rank_math_title: 'Ziemassvētku eglītes svece, 8 cm — roku darbs | MarMar Candles',
    rank_math_description: 'Balta eglītes formas svece ar zvaigznīti, 8 × 6 cm, deg ~1 h. Mīļa Ziemassvētku dāvaniņa. 5 €, piegāde uz pakomātu visā Latvijā.',
    rank_math_focus_keyword: 'ziemassvētku sveces,eglītes svece,ziemassvētku dāvaniņa' } } })).status;
  console.log('seo', seo);
  const v = (await api('wc/v3/products/' + id + '?_fields=id,permalink,price,stock_quantity,backorders,stock_status,categories,meta_data')).data;
  console.log('verify', v.permalink, v.price, v.stock_quantity, v.backorders, v.stock_status, v.categories.map(c => c.slug).join(','), JSON.stringify(v.meta_data.filter(m => m.key.startsWith('_mm_ready'))));
  await require('../deploy').purge(p);
  await p.goto('https://marmarcandles.com/lv/product-category/ziemassvetku-sveces/', { waitUntil: 'domcontentloaded' });
  console.log('on category page', await p.evaluate(() => [...document.querySelectorAll('.products li a.woocommerce-LoopProduct-link, .products .product a[href*="/product/"]')].map(a => a.href).filter((x, i, s) => s.indexOf(x) === i).slice(0, 8).join(' | ')));
  await b.close(); })();
