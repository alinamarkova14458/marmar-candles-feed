// 20.12.2026 (Alina «Да»): merge wedding articles into 24503; 24329/23874/23918 -> draft + 301 (qa-fixes 1.9.43).
const fs = require('fs'), path = require('path');
const login = require('../login'); const deploy = require('../deploy');
(async () => { const { b, p, api } = await login();
  await deploy(p, api, 'marmar-qa-fixes', 'marmar-qa-fixes.php');
  const content = fs.readFileSync(path.join(__dirname, '../../../site-content/blog/davanas-kazu-viesiem-personalizetas-sveces.html'), 'utf8');
  const r = await api('wp/v2/posts/24503', { method: 'POST', data: {
    title: 'Dāvanas kāzu viesiem: personalizētas sveces — cenas, idejas un padomi',
    content, author: 1, categories: [284, 286],
    excerpt: 'Viss par dāvanām kāzu viesiem: kāpēc svece, kā to personalizēt un saskaņot ar kāzu stilu, cenas no 3 € par gabalu, cik iepriekš pasūtīt un kā notiek pasūtījums.' } });
  console.log('24503', r.status, r.data && r.data.modified, 'author', r.data && r.data.author);
  const m = await api('rankmath/v1/updateMeta', { method: 'POST', data: { objectType: 'post', objectID: 24503, meta: {
    rank_math_focus_keyword: 'dāvanas kāzu viesiem,kāzu dāvanas viesiem,personalizētas sveces kāzu viesiem,kāzu sveces viesiem',
    rank_math_title: 'Dāvanas kāzu viesiem — personalizētas sveces no 3 € | MarMar Candles',
    rank_math_description: 'Personalizētas sveces kāzu viesiem ar jūsu vārdiem un datumu: cenas no 3 €/gab., makets 3 darba dienās, izgatavošana līdz 2 nedēļām, piegāde visā Latvijā.' } } });
  console.log('seo', m.status);
  for (const id of [24329, 23874, 23918]) { const d = await api(`wp/v2/posts/${id}`, { method: 'POST', data: { status: 'draft' } }); console.log('draft', id, d.status, d.data && d.data.status); }
  await deploy.purge(p);
  for (const u of ['/lv/davanas-kazu-viesiem/', '/kazu-davanas-viesiem-ko-izveleties-2026-gada/', '/lv/kazu-sveces-viesiem-ka-izveleties-elegantu-un-personalizetu-davanu/', '/lv/davanas-kazu-viesiem-personalizetas-sveces/']) {
    const ctx = await b.newContext(); const pg = await ctx.newPage(); const resp = await pg.goto('https://marmarcandles.com' + u, { waitUntil: 'domcontentloaded' }).catch(e => null);
    console.log(u, '->', pg.url(), resp && resp.status(), (await pg.title()).slice(0, 80)); await ctx.close();
  }
  await b.close(); })();
