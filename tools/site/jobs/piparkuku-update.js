// 12.12: gingerbread candle 14592 (Alina): new main photo, 1 in stock (Pieejams uzreiz), rest to order, burn-safety block.
const login = require('../login'); const fs = require('fs'); const path = require('path');
const SAFETY = `<h3>🔥 Droša degšana</h3>
<ul>
<li>Nekad neatstājiet degošu sveci bez uzraudzības.</li>
<li>Novietojiet sveci uz karstumizturīga, nedegoša paliktņa vai šķīvīša — vasks kūstot var notecēt.</li>
<li>Turiet tālāk no bērniem, mājdzīvniekiem, caurvēja un viegli uzliesmojošiem priekšmetiem (aizkariem, eglītes zariem, papīra).</li>
<li>Pirms aizdedzināšanas apgrieziet degli līdz ~5 mm.</li>
<li>Nodzēsiet sveci, pirms liesma sasniedz paliktni.</li>
<li>Nepārvietojiet degošu sveci; nodzēsiet ar dzēsēju vai uzmanīgi uzpūšot.</li>
</ul>`;
(async () => { const { b, p, api } = await login();
  const pr = (await api('wc/v3/products/14592')).data;
  console.log('before', pr.status, pr.price, pr.manage_stock, pr.stock_quantity, pr.backorders, pr.categories.map(c => c.slug).join(','), pr.images.map(i => i.id).join(','), /Droša degšana/.test(pr.description));
  const f = 'piparkuku-cilvecina-svece.webp', alt = 'Balta piparkūku cilvēciņa formas svece — MarMar Candles';
  const b64 = fs.readFileSync(path.join(__dirname, '../upload', f)).toString('base64');
  const img = await p.evaluate(async ([b64, f, alt]) => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const fd = new FormData(); fd.append('file', new Blob([bin], { type: 'image/webp' }), f); fd.append('alt_text', alt); fd.append('title', alt);
    const r = await fetch('/wp-json/wp/v2/media', { method: 'POST', headers: { 'X-WP-Nonce': wpApiSettings.nonce }, body: fd }); return (await r.json()).id; }, [b64, f, alt]);
  console.log('media', img);
  const data = { images: [{ id: img }, ...pr.images.map(i => ({ id: i.id }))], manage_stock: true, stock_quantity: 0, backorders: 'yes',
    meta_data: [{ key: '_mm_ready_auto', value: 'yes' }] };
  if (!/Droša degšana/.test(pr.description)) data.description = pr.description + '\n' + SAFETY;
  const u = await api('wc/v3/products/14592', { method: 'PUT', data }); console.log('update', u.status, u.data.stock_status);
  const s = await api('wc/v3/products/14592', { method: 'PUT', data: { stock_quantity: 1 } }); console.log('stock 1', s.status, s.data.stock_status);
  const v = (await api('wc/v3/products/14592?_fields=stock_quantity,backorders,categories,images,meta_data')).data;
  console.log('verify', v.stock_quantity, v.backorders, v.categories.map(c => c.slug).join(','), v.images.map(i => i.id).join(','), JSON.stringify(v.meta_data.filter(m => m.key.startsWith('_mm_ready'))));
  await require('../deploy').purge(p);
  await p.goto('https://marmarcandles.com/lv/product-category/ziemassvetku-sveces/', { waitUntil: 'domcontentloaded' });
  console.log('card', await p.evaluate(() => { const a = [...document.querySelectorAll('li.product')].find(l => /piparkūku/i.test(l.innerText)); return a ? a.innerText.replace(/\s+/g, ' ').slice(0, 200) : 'not found'; }));
  await b.close(); })();
