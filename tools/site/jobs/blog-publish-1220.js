// Blog week 21–27.12 (scheduled task): 2 wedding articles, Tue 22.12 & Fri 25.12 10:00 Riga.
const fs = require('fs'), path = require('path');
const login = require('../login');
const dir = path.join(__dirname, '../../../site-content/blog');
(async () => { const { b, api } = await login();
  const fut = (await api('wp/v2/posts?status=future&per_page=20&_fields=id,date')).data || [];
  console.log('future:', fut.map(x => x.date).join(', ') || 'none');
  const ok = [];
  for (const id of [11045, 22782, 26097, 25282, 25078]) { const r = await api(`wc/v3/products/${id}?_fields=id,status,name,images`); console.log('product', id, r.status, r.data && r.data.status, r.data && r.data.name); if (r.data && r.data.status === 'publish') ok.push(r.data); }
  const cake = ok.filter(x => x.id !== 25078).map(x => x.id);
  const grid = cake.length ? `<!-- wp:shortcode -->\n[products ids="${cake.join(',')}" orderby="post__in" columns="${Math.min(4, cake.length)}" class="mm-post-grid"]\n<!-- /wp:shortcode -->\n\n` : '';
  const p11045 = ok.find(x => x.id === 11045);
  const posts = [
    { file: '2026-12-22-saderinasanas-kazu-planosana.html', slug: 'saderinasanas-kazu-planosana-pirmie-soli', date: '2026-12-22T10:00:00', media: 24505,
      title: 'Saderinājāties? Kāzu plānošana: pirmie soļi un kalendārs',
      excerpt: 'Ar ko sākt kāzu plānošanu pēc saderināšanās: trīs galvenie lēmumi, vieta un datums, kāzu stils un plānošanas kalendārs mēnesi pa mēnesim.',
      kw: 'kāzu plānošana,saderināšanās,kāzu plānošanas kalendārs,kā plānot kāzas',
      seoTitle: 'Kāzu plānošana pēc saderināšanās: pirmie soļi un kalendārs | MarMar Candles',
      seoDesc: 'Saderinājāties? Ar ko sākt kāzu plānošanu: datums, viesi, budžets, vieta un ērts kāzu plānošanas kalendārs 12 mēnešiem.' },
    { file: '2026-12-25-kazu-torte-sveces-topperi.html', slug: 'kazu-torte-sveces-topperi', date: '2026-12-25T10:00:00', media: (p11045 && p11045.images[0] && p11045.images[0].id) || 24399,
      title: 'Kāzu torte: sveces, topperi un dekori, kas padara to personisku',
      excerpt: 'Kāzu tortes idejas: populārākie stili, personalizēts topperis, sveces uz kāzu tortes un kā torti saskaņot ar pārējo kāzu noformējumu.',
      kw: 'kāzu torte,kāzu tortes dekori,topperis kāzu tortei,sveces kāzu tortei',
      seoTitle: 'Kāzu torte: sveces, topperi un dekoru idejas | MarMar Candles',
      seoDesc: 'Kā padarīt kāzu torti personisku: topperis ar vārdiem, sveces kāzu krāsā, populārākie kāzu tortu stili un padomi noformējumam.' },
  ];
  for (const p of posts) {
    if (fut.some(x => x.date === p.date)) { console.log('SKIP busy', p.date); continue; }
    const content = fs.readFileSync(path.join(dir, p.file), 'utf8').replace('%%GRID%%', grid);
    const r = await api('wp/v2/posts', { method: 'POST', data: { title: p.title, slug: p.slug, content, excerpt: p.excerpt, status: 'future', date: p.date, author: 1, categories: [284], featured_media: p.media } });
    console.log('post', p.slug, r.status, r.data && r.data.id, r.data && r.data.status, r.data && r.data.date, 'author', r.data && r.data.author);
    if (r.data && r.data.id) { const m = await api('rankmath/v1/updateMeta', { method: 'POST', data: { objectType: 'post', objectID: r.data.id, meta: { rank_math_focus_keyword: p.kw, rank_math_title: p.seoTitle, rank_math_description: p.seoDesc } } }); console.log('seo', m.status); }
  }
  const all = (await api('wp/v2/posts?status=future,publish&per_page=15&_fields=id,date,status,author,title')).data;
  for (const x of all) console.log(x.id, x.date, x.status, 'author', x.author, x.title.rendered);
  await b.close(); })();
