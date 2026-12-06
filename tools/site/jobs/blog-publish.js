// Schedule blog posts from site-content/blog (author 1, future, SEO via Rank Math). Checks products and free dates.
const login = require('../login'); const fs = require('fs'); const path = require('path');
const POSTS = [
  { file: '2026-12-08-garas-galda-sveces.html', date: '2026-12-08T10:00:00', slug: 'garas-galda-sveces-svetku-galdam',
    title: 'Garās galda sveces svētku galdam: kā izvēlēties, cik vajag un kā droši dedzināt',
    excerpt: 'Kā izvēlēties garās galda sveces Ziemassvētku un Vecgada galdam: krāsas, skaits, drošība un dekora idejas. Sveces no dabīga vaska, ar rokām darinātas Rīgā.',
    kw: 'garās galda sveces,galda sveces,svētku galds', seoTitle: 'Garās galda sveces svētku galdam — kā izvēlēties un droši dedzināt | MarMar Candles',
    seoDesc: 'Garās rievotās galda sveces no dabīga vaska Ziemassvētku un Vecgada galdam: krāsas, cik sveču vajag, drošības padomi un dekora idejas. Piegāde uz pakomātu visā Latvijā.', feat: 15442 },
  { file: '2026-12-11-davana-mammai-ziemassvetkos.html', date: '2026-12-11T10:00:00', slug: 'davana-mammai-ziemassvetkos-sveces',
    title: 'Dāvana mammai un vecmāmiņai Ziemassvētkos: sveces ar nozīmi',
    excerpt: 'Ko uzdāvināt mammai vai vecmāmiņai Ziemassvētkos? Sveces, kas tiek izmantotas, un idejas, kā tām piešķirt nozīmi. Pasūtiet līdz 13.12.',
    kw: 'dāvana mammai ziemassvētkos,dāvana vecmāmiņai ziemassvētkos,ziemassvētku dāvanas', seoTitle: 'Dāvana mammai Ziemassvētkos — sveces ar nozīmi | MarMar Candles',
    seoDesc: 'Idejas dāvanai mammai un vecmāmiņai Ziemassvētkos: Ziemassvētku bumbas, galda sveces un komplekti no dabīga vaska. Ar rokām darināts Rīgā, pasūtiet līdz 13.12.', feat: 24565 },
];
(async () => { const { b, api } = await login();
  // products used
  const ids = [15442, 15441, 15443, 13397, 11045, 24565];
  const pr = (await api('wc/v3/products?include=' + ids.join(',') + '&per_page=20&_fields=id,status,permalink,images')).data;
  const P = {}; for (const x of pr) { P[x.id] = x; console.log('product', x.id, x.status, x.permalink); }
  const fut = (await api('wp/v2/posts?status=future,publish&after=2026-12-05T00:00:00&per_page=20&_fields=id,date,slug')).data;
  console.log('existing', JSON.stringify(fut.map(x => [x.id, x.date, x.slug])));
  const cats = (await api('wp/v2/posts/28324?_fields=categories')).data.categories;
  for (const p of POSTS) {
    if (fut.some(x => x.date.slice(0, 10) === p.date.slice(0, 10) || x.slug === p.slug)) { console.log('SKIP busy', p.date); continue; }
    let html = fs.readFileSync(path.join(__dirname, '../../../site-content/blog', p.file), 'utf8');
    const okIds = ids.filter(i => P[i] && P[i].status === 'publish');
    html = html.replace(/\[products ids="([^"]+)"/g, (m, l) => `[products ids="${l.split(',').filter(i => okIds.includes(+i)).join(',')}"`);
    if (P[11045]) html = html.replace('https://marmarcandles.com/lv/product/sojas-vaska-svecu-komplekts-vins-un-vina/', P[11045].permalink);
    const feat = P[p.feat] && P[p.feat].images[0] ? P[p.feat].images[0].id : undefined;
    const r = await api('wp/v2/posts', { method: 'POST', data: { title: p.title, slug: p.slug, content: html, excerpt: p.excerpt, status: 'future', date: p.date, author: 1, categories: cats, featured_media: feat } });
    console.log('post', r.status, r.data.id, r.data.status, r.data.date, r.data.author, r.data.link);
    if (r.data.id) { const m = await api('rankmath/v1/updateMeta', { method: 'POST', data: { objectType: 'post', objectID: r.data.id, meta: { rank_math_focus_keyword: p.kw, rank_math_title: p.seoTitle, rank_math_description: p.seoDesc } } }); console.log('seo', m.status); }
  }
  const all = (await api('wp/v2/posts?status=future,publish&per_page=15&_fields=id,date,status,author,title')).data;
  for (const x of all) console.log(x.id, x.date, x.status, 'author', x.author, x.title.rendered);
  await b.close(); })();
