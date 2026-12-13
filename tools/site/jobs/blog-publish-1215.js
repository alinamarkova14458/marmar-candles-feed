// Schedule blog posts 15.12 and 18.12 (author 1, future, Rank Math SEO). Checks products and free dates.
const login = require('../login'); const fs = require('fs'); const path = require('path');
const POSTS = [
  { file: '2026-12-15-ziemassvetku-davanas-draugiem.html', date: '2026-12-15T10:00:00', slug: 'ziemassvetku-davanas-draugiem', catFrom: 28422,
    title: 'Ziemassvētku dāvanas draugiem: idejas, ko vēl var paspēt pasūtīt',
    excerpt: 'Ko uzdāvināt draugiem Ziemassvētkos pēdējā brīdī? Sveces no 5 €, kartiņa ar jūsu tekstu un steidzamais pasūtījums līdz 17.12.',
    kw: 'ziemassvētku dāvanas draugiem,dāvana draugam ziemassvētkos,dāvanas pēdējā brīdī', seoTitle: 'Ziemassvētku dāvanas draugiem — idejas pēdējā brīdī | MarMar Candles',
    seoDesc: 'Ziemassvētku dāvanas draugiem no 5 €: bumbas sveces, piparkūku cilvēciņš, galda sveces un kartiņa ar jūsu tekstu. Steidzami pasūtījumi līdz 17.12, piegāde uz pakomātu.', feat: 24565 },
  { file: '2026-12-18-dzimsanas-dienas-torte-pieaugusajiem.html', date: '2026-12-18T10:00:00', slug: 'dzimsanas-dienas-torte-pieaugusajiem', catFrom: 28315,
    title: 'Dzimšanas dienas torte pieaugušajiem: idejas un sveces, kas to padara īpašu',
    excerpt: 'Idejas dzimšanas dienas tortei pieaugušajiem: eleganti dekori, ciparu sveces jubilejām un cik sveču likt. Dabīgā vaska sveces, darinātas Rīgā.',
    kw: 'tortes dzimšanas dienā,dzimšanas dienas torte,torte pieaugušajiem', seoTitle: 'Dzimšanas dienas torte pieaugušajiem — idejas un sveces | MarMar Candles',
    seoDesc: 'Kā padarīt dzimšanas dienas torti pieaugušajiem īpašu: eleganti dekori, melnās sveces ar foliju, ciparu sveces jubilejām un drošības padomi. Piegāde visā Latvijā.', feat: 25256 },
];
(async () => { const { b, api } = await login();
  const ids = [24565, 24921, 14592, 28448, 24903, 15442, 25256, 27801, 26388, 24752, 11038, 18802];
  const P = {};
  for (const id of ids) { const x = (await api('wc/v3/products/' + id + '?_fields=id,status,permalink,images,stock_status')).data; P[id] = x; console.log('product', id, x.status, x.stock_status, x.permalink); }
  const fut = (await api('wp/v2/posts?status=future,publish&after=2026-12-12T00:00:00&per_page=20&_fields=id,date,slug')).data;
  console.log('existing', JSON.stringify(fut.map(x => [x.id, x.date, x.slug])));
  for (const p of POSTS) {
    if (fut.some(x => x.date.slice(0, 10) === p.date.slice(0, 10) || x.slug === p.slug)) { console.log('SKIP busy', p.date); continue; }
    let html = fs.readFileSync(path.join(__dirname, '../../../site-content/blog', p.file), 'utf8');
    const ok = ids.filter(i => P[i] && P[i].status === 'publish');
    html = html.replace(/\[products ids="([^"]+)"/g, (m, l) => `[products ids="${l.split(',').filter(i => ok.includes(+i)).join(',')}"`);
    const cats = (await api('wp/v2/posts/' + p.catFrom + '?_fields=categories')).data.categories;
    const feat = P[p.feat] && P[p.feat].images && P[p.feat].images[0] ? P[p.feat].images[0].id : undefined;
    const r = await api('wp/v2/posts', { method: 'POST', data: { title: p.title, slug: p.slug, content: html, excerpt: p.excerpt, status: 'future', date: p.date, author: 1, categories: cats, featured_media: feat } });
    console.log('post', r.status, r.data.id, r.data.status, r.data.date, 'author', r.data.author, r.data.link);
    if (r.data.id) { const m = await api('rankmath/v1/updateMeta', { method: 'POST', data: { objectType: 'post', objectID: r.data.id, meta: { rank_math_focus_keyword: p.kw, rank_math_title: p.seoTitle, rank_math_description: p.seoDesc } } }); console.log('seo', m.status); }
  }
  const all = (await api('wp/v2/posts?status=future,publish&per_page=15&_fields=id,date,status,author,title')).data;
  for (const x of all) console.log(x.id, x.date, x.status, 'author', x.author, x.title.rendered);
  await b.close(); })();
