// Blog week 28.12–3.01 (scheduled task): wedding table (Tue 29.12) + birthday decorations (Fri 1.01), 10:00 Riga.
const fs = require('fs'), path = require('path');
const login = require('../login');
const dir = path.join(__dirname, '../../../site-content/blog');
(async () => { const { b, api } = await login();
  const fut = (await api('wp/v2/posts?status=future&per_page=20&_fields=id,date')).data || [];
  console.log('future:', fut.map(x => x.date).join(', ') || 'none');
  const pub = (await api('wp/v2/posts?status=publish,future&per_page=100&_fields=id,title,slug')).data || [];
  const clash = re => pub.filter(x => re.test(x.title.rendered + ' ' + x.slug)).map(x => x.id + ' ' + x.title.rendered);
  for (const s of ['garas-galda-sveces-svetku-galdam', 'saderinasanas-kazu-planosana-pirmie-soli', 'davanas-kazu-viesiem-personalizetas-sveces'])
    console.log('link post', s, pub.some(x => x.slug === s) ? 'ok' : 'MISSING');
  const prods = {};
  for (const id of [15442, 15441, 15443, 25078, 19481, 22274, 24559, 26097, 28359]) { const r = await api(`wc/v3/products/${id}?_fields=id,status,name,images`); console.log('product', id, r.status, r.data && r.data.status, r.data && r.data.name); if (r.data && r.data.status === 'publish') prods[id] = r.data; }
  const grid = ids => { const ok = ids.filter(i => prods[i]); return ok.length ? `<!-- wp:shortcode -->\n[products ids="${ok.join(',')}" orderby="post__in" columns="${Math.min(4, ok.length)}" class="mm-post-grid"]\n<!-- /wp:shortcode -->\n\n` : ''; };
  const img = (...ids) => { for (const i of ids) if (prods[i] && prods[i].images[0]) return prods[i].images[0].id; return 0; };
  const posts = [
    { file: '2026-12-29-kazu-galda-noformejums-ar-svecem.html', slug: 'kazu-galda-noformejums-ar-svecem', date: '2026-12-29T10:00:00', cat: 284,
      clash: /galda noformēj|galda-noformej/i, grid: [15442, 15441, 15443, 25078], media: img(15442, 15441, 25078),
      title: 'Kāzu galda noformējums ar svecēm: idejas, krāsas un padomi',
      excerpt: 'Kā noformēt kāzu galdu ar svecēm: populārākie stili, krāsu izvēle, cik sveču vajag, personalizētas svecītes viesiem un drošības padomi.',
      kw: 'kāzu galda noformējums,kāzu galds,sveces kāzām,kāzu dekorācijas',
      seoTitle: 'Kāzu galda noformējums ar svecēm: idejas un padomi | MarMar Candles',
      seoDesc: 'Idejas kāzu galda noformējumam ar svecēm: garās sveces, ziedi un svecītes viesiem, krāsu izvēle, cik sveču vajag un kā tās lietot droši.' },
    { file: '2027-01-01-dzimsanas-dienas-dekoracijas-maja.html', slug: 'dzimsanas-dienas-dekoracijas-maja', date: '2027-01-01T10:00:00', cat: null,
      clash: /dekorācij|dekoracij/i, grid: [19481, 22274, 24559, 26097], media: img(19481, 26097, 22274),
      title: 'Dzimšanas dienas dekorācijas mājās: vienkāršas idejas svētku noskaņai',
      excerpt: 'Dzimšanas dienas dekorācijas mājās: tēma un krāsas, baloni, foto stūrītis, svētku galds, torte ar svecītēm un dekori, ko pagatavot pašiem.',
      kw: 'dzimšanas dienas dekorācijas,dzimšanas dienas ballīte mājās,ballītes noformējums,dzimšanas dienas idejas',
      seoTitle: 'Dzimšanas dienas dekorācijas mājās: idejas | MarMar Candles',
      seoDesc: 'Vienkāršas dzimšanas dienas dekorācijas mājās bērniem un pieaugušajiem: baloni, foto stūrītis, svētku galds un torte ar svecītēm.' },
  ];
  // category of a recent cake post for the 2nd article
  const ref = (await api('wp/v2/posts?slug=dzimsanas-dienas-torte-pieaugusajiem&_fields=categories')).data;
  posts[1].cat = (ref && ref[0] && ref[0].categories[0]) || 1;
  for (const p of posts) {
    if (fut.some(x => x.date === p.date)) { console.log('SKIP busy', p.date); continue; }
    const c = clash(p.clash); if (c.length) { console.log('SKIP clash', p.slug, c.join(' | ')); continue; }
    const content = fs.readFileSync(path.join(dir, p.file), 'utf8').replace('%%GRID%%', grid(p.grid));
    const r = await api('wp/v2/posts', { method: 'POST', data: { title: p.title, slug: p.slug, content, excerpt: p.excerpt, status: 'future', date: p.date, author: 1, categories: [p.cat], featured_media: p.media } });
    console.log('post', p.slug, r.status, r.data && r.data.id, r.data && r.data.status, r.data && r.data.date, 'author', r.data && r.data.author, 'cat', p.cat, 'media', p.media);
    if (r.data && r.data.id) { const m = await api('rankmath/v1/updateMeta', { method: 'POST', data: { objectType: 'post', objectID: r.data.id, meta: { rank_math_focus_keyword: p.kw, rank_math_title: p.seoTitle, rank_math_description: p.seoDesc } } }); console.log('seo', m.status); }
  }
  const all = (await api('wp/v2/posts?status=future,publish&per_page=10&_fields=id,date,status,author,title')).data;
  for (const x of all) console.log(x.id, x.date, x.status, 'author', x.author, x.title.rendered);
  await b.close(); })();
