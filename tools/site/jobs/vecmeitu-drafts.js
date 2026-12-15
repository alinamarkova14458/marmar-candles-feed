// Bachelorette lead magnet (15.12.2026): deploy MarMar Jaunumi 1.1.0 (PDF gift), upload previews,
// create DRAFT page + DRAFT post (author 1), test the gift form to info@marmarcandles.lv, mobile screenshots.
process.env.MARMAR_IMAGES = '1'; // screenshots need images (one small job)
const login = require('../login'); const deploy = require('../deploy'); const ssh = require('../ssh');
const fs = require('fs'); const path = require('path');
const SC = path.join(__dirname, '../../../site-content');
const IMGS = [
  ['vaks', 'Vecmeitu ballītes spēles — PDF komplekta vāks'],
  ['cik-labi-pazisti-ligavu', 'Spēle «Cik labi tu pazīsti līgavu?» — izdrukājama lapa'],
  ['iepazisanas-bingo', 'Vecmeitu ballītes iepazīšanās bingo — izdrukājama lapa'],
  ['foto-medibas', 'Vecmeitu ballītes foto medības — uzdevumu saraksts'],
];
(async () => { const { b, p, api } = await login();
  await deploy(p, api, 'marmar-jaunumi', 'marmar-jaunumi.php');

  // Existing? (idempotent)
  const exPage = (await api('wp/v2/pages?slug=vecmeitu-ballites-speles&status=draft,publish,private&_fields=id,status')).data;
  const exPost = (await api('wp/v2/posts?slug=vecmeitu-ballites-idejas&status=draft,publish,future&_fields=id,status')).data;
  console.log('existing page', JSON.stringify(exPage), 'post', JSON.stringify(exPost));

  const url = {};
  for (const [n, alt] of IMGS) {
    const f = `vecmeitu-ballites-speles-${n}.webp`;
    const found = (await api('wp/v2/media?search=' + encodeURIComponent(`vecmeitu-ballites-speles-${n}`) + '&_fields=id,source_url')).data;
    if (found.length) { url[n] = found[0].source_url; console.log('media exists', n, found[0].id); continue; }
    const b64 = fs.readFileSync(path.join(__dirname, '../upload', f)).toString('base64');
    const up = await p.evaluate(async ([b64, f, alt]) => {
      const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      const fd = new FormData(); fd.append('file', new Blob([bin], { type: 'image/webp' }), f); fd.append('alt_text', alt); fd.append('title', alt);
      const r = await fetch('/wp-json/wp/v2/media', { method: 'POST', headers: { 'X-WP-Nonce': wpApiSettings.nonce }, body: fd });
      const j = await r.json(); return { status: r.status, id: j.id, src: j.source_url };
    }, [b64, f, alt]);
    console.log('upload', n, up.status, up.id); url[n] = up.src;
  }

  let html = fs.readFileSync(path.join(SC, 'vecmeitu-ballites-speles.blocks.html'), 'utf8').replace(/\{\{IMG:([a-z-]+)\}\}/g, (m, n) => url[n]);
  const pageData = { title: 'Vecmeitu ballītes spēles — bezmaksas PDF', slug: 'vecmeitu-ballites-speles', content: html, status: 'draft', author: 1 };
  const pg = exPage.length ? await api('wp/v2/pages/' + exPage[0].id, { method: 'POST', data: pageData }) : await api('wp/v2/pages', { method: 'POST', data: pageData });
  console.log('page', pg.status, pg.data.id, pg.data.status, 'author', pg.data.author);
  await api('rankmath/v1/updateMeta', { method: 'POST', data: { objectType: 'post', objectID: pg.data.id, meta: {
    rank_math_focus_keyword: 'vecmeitu ballītes spēles,vecmeitu ballīte,spēles vecmeitu ballītei',
    rank_math_title: 'Vecmeitu ballītes spēles — 8 spēles PDF bez maksas | MarMar Candles',
    rank_math_description: '8 izdrukājamas vecmeitu ballītes spēles bez maksas: Cik labi tu pazīsti līgavu, bingo, foto medības, „Viņš teica…” un citas. 10 lapas A4, PDF uzreiz e-pastā.' } } }).then(r => console.log('page seo', r.status));

  const cats = (await api('wp/v2/posts/24503?_fields=categories')).data.categories;
  const postData = { title: 'Vecmeitu ballītes idejas: kā sarīkot jautru vakaru draudzenei', slug: 'vecmeitu-ballites-idejas',
    content: fs.readFileSync(path.join(SC, 'blog/vecmeitu-ballites-idejas.html'), 'utf8'), status: 'draft', author: 1, categories: cats, featured_media: 25083,
    excerpt: 'Vecmeitu ballītes idejas: kad un kā plānot, 10 idejas svinībām, spēles un personiski sīkumi viešņām. Plus bezmaksas izdrukājamas spēles PDF.' };
  const po = exPost.length ? await api('wp/v2/posts/' + exPost[0].id, { method: 'POST', data: postData }) : await api('wp/v2/posts', { method: 'POST', data: postData });
  console.log('post', po.status, po.data.id, po.data.status, 'author', po.data.author, 'cats', cats.join(','));
  await api('rankmath/v1/updateMeta', { method: 'POST', data: { objectType: 'post', objectID: po.data.id, meta: {
    rank_math_focus_keyword: 'vecmeitu ballītes idejas,vecmeitu ballīte,vecmeitu ballītes spēles',
    rank_math_title: 'Vecmeitu ballītes idejas — 10 idejas un bezmaksas spēles | MarMar Candles',
    rank_math_description: 'Vecmeitu ballītes idejas: kad plānot, kur svinēt, ko spēlēt un kā padarīt vakaru personisku. 10 idejas un bezmaksas izdrukājamas spēles PDF.' } } }).then(r => console.log('post seo', r.status));

  // Test the gift form (only to Alina's own address) and the download link.
  const t = await p.evaluate(async () => { const fd = new FormData(); fd.append('email', 'info@marmarcandles.lv'); fd.append('consent', '1'); fd.append('source', 'vecmeitu'); fd.append('gift', 'vecmeitu'); fd.append('t', String(Math.floor(Date.now() / 1000) - 10)); fd.append('website', '');
    const r = await fetch('/wp-json/marmar/v1/jaunumi', { method: 'POST', body: fd }); return { s: r.status, j: await r.json() }; });
  console.log('gift test', t.s, t.j.ok, t.j.message, t.j.url ? 'url ok' : 'NO URL');
  if (t.j.url) { const r = await p.request.get(t.j.url, { maxRedirects: 5 }); console.log('download', r.status(), r.headers()['content-type'], (await r.body()).length, 'bytes'); }
  console.log(ssh('cd ~/public_html && wp option update mmj_dl_vecmeitu 0 && wp option get mmj_dl_vecmeitu'));

  // Preview links + mobile screenshots of drafts (admin preview).
  for (const [k, id, type] of [['page', pg.data.id, 'page_id'], ['post', po.data.id, 'p']]) {
    const u = `https://marmarcandles.com/?${type}=${id}&preview=true`;
    console.log('PREVIEW', k, u);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.goto(u, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
    console.log(k, 'h1', await p.locator('h1').first().innerText().catch(() => '?'), 'form', await p.locator('.mmj-gift').count(), 'footer form', await p.locator('.mmj:not(.mmj-gift)').count());
    const shot = await p.screenshot({ fullPage: true, type: 'jpeg', quality: 50 });
    console.log('SHOT ' + k + ' ' + shot.toString('base64'));
  }
  await b.close(); })();
