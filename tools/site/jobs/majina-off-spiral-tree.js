// 12.12 (Alina): 1) remove «Mājiņa» set 24933 (draft; 301 in qa-fixes 1.9.42). 2) spiral tree candle — unique piece, 10 cm, ~1 h. Created as DRAFT (price not given yet).
const login = require('../login'); const fs = require('fs'); const path = require('path');
const NAME = 'Rievota Ziemassvētku eglītes svece | 10 cm | vienīgais eksemplārs';
const DESC = `<p>Slaida, rievota eglīte ar spirālveida rakstu — elegants un mierīgs Ziemassvētku akcents uz svētku galda, plauktā vai palodzē. Skaista arī kā dāvana — svece tiek ievietota kraftpapīra kastītē ar caurspīdīgu lodziņu.</p>
<p><strong>Šī svece ir tikai vienā eksemplārā</strong> — vairāk tādu nebūs.</p>
<ul>
<li><strong>Augstums:</strong> 10 cm</li>
<li><strong>Degšanas laiks:</strong> ~1 stunda</li>
<li><strong>Krāsa:</strong> piena balta</li>
<li>Roku darbs.</li>
</ul>
<h3>🔥 Droša degšana</h3>
<ul>
<li>Nekad neatstājiet degošu sveci bez uzraudzības.</li>
<li>Novietojiet sveci uz karstumizturīga, nedegoša paliktņa vai šķīvīša — vasks kūstot var notecēt.</li>
<li>Turiet tālāk no bērniem, mājdzīvniekiem, caurvēja un viegli uzliesmojošiem priekšmetiem (aizkariem, eglītes zariem, papīra).</li>
<li>Pirms aizdedzināšanas apgrieziet degli līdz ~5 mm.</li>
<li>Nededziniet ilgāk par 1 stundu un nodzēsiet, pirms liesma sasniedz paliktni.</li>
<li>Nepārvietojiet degošu sveci; nodzēsiet ar dzēsēju vai uzmanīgi uzpūšot.</li>
</ul>`;
const SHORT = '<p>Rievota eglītes formas svece ar spirāles rakstu, 10 cm, deg ~1 h. Roku darbs, tikai viens eksemplārs.</p>';
(async () => { const { b, p, api } = await login();
  const m = await api('wc/v3/products/24933', { method: 'PUT', data: { status: 'draft' } }); console.log('majina', m.status, m.data.status);
  await require('../deploy')(p, api, 'marmar-qa-fixes', 'marmar-qa-fixes.php');
  const ex = (await api('wc/v3/products?search=' + encodeURIComponent('Rievota Ziemassvētku eglītes') + '&status=any&_fields=id,name')).data;
  if (ex.length) { console.log('exists', JSON.stringify(ex)); await b.close(); return; }
  const cats = []; for (const s of ['ziemassvetku-sveces', 'sveces-pieejamas-uzreiz']) { const c = (await api('wc/v3/products/categories?slug=' + s)).data[0]; if (c) cats.push({ id: c.id }); }
  const imgs = [];
  for (const [f, alt] of [['rievota-eglites-svece-davanu-kastite.webp', 'Rievota Ziemassvētku eglītes svece dāvanu kastītē — MarMar Candles'], ['rievota-eglites-svece.webp', 'Rievota eglītes formas svece ar spirāles rakstu']]) {
    const b64 = fs.readFileSync(path.join(__dirname, '../upload', f)).toString('base64');
    const id = await p.evaluate(async ([b64, f, alt]) => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      const fd = new FormData(); fd.append('file', new Blob([bin], { type: 'image/webp' }), f); fd.append('alt_text', alt); fd.append('title', alt);
      const r = await fetch('/wp-json/wp/v2/media', { method: 'POST', headers: { 'X-WP-Nonce': wpApiSettings.nonce }, body: fd }); return (await r.json()).id; }, [b64, f, alt]);
    console.log('media', id); imgs.push({ id });
  }
  const r = await api('wc/v3/products', { method: 'POST', data: { name: NAME, slug: 'rievota-ziemassvetku-eglites-svece', type: 'simple', status: 'draft',
    description: DESC, short_description: SHORT, categories: cats, images: imgs, manage_stock: true, stock_quantity: 0, backorders: 'no', sold_individually: true,
    meta_data: [{ key: '_mm_ready_auto', value: 'yes' }] } });
  console.log('create', r.status, r.data.id, r.data.status);
  const s = await api('wc/v3/products/' + r.data.id, { method: 'PUT', data: { stock_quantity: 1 } }); console.log('stock', s.status, s.data.stock_status);
  const seo = await api('rankmath/v1/updateMeta', { method: 'POST', data: { objectType: 'post', objectID: r.data.id, meta: {
    rank_math_title: 'Rievota Ziemassvētku eglītes svece, 10 cm — roku darbs | MarMar Candles',
    rank_math_description: 'Rievota eglītes formas svece ar spirāles rakstu, 10 cm, deg ~1 h. Vienīgais eksemplārs, dāvanu kastītē. Piegāde uz pakomātu visā Latvijā.',
    rank_math_focus_keyword: 'eglītes svece,ziemassvētku sveces,ziemassvētku dāvana' } } }); console.log('seo', seo.status);
  await require('../deploy').purge(p);
  for (const u of ['https://marmarcandles.com/lv/product/ziemassvetku-svecu-davanu-komplekts/']) { const rr = await p.goto(u, { waitUntil: 'domcontentloaded' }); console.log('redirect', rr.status(), p.url()); }
  await b.close(); })();
