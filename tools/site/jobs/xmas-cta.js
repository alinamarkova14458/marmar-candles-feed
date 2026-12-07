// 7.12: deadline block in the teacher-gift article (25166) + SEO title/description for category "Ziemassvētku sveces" (306).
const login = require('../login');
const fs = require('fs');
const BLOCK = `<!-- wp:html -->
<div class="mm-deadline" style="background:#FAF3F0;border:1px solid #D68684;border-radius:16px;padding:18px 20px;margin:24px 0;text-align:center">
<p style="margin:0 0 6px;font-weight:600;color:#735360">🎄 Pasūtiet līdz 13. decembrim, un sveces būs pie jums vēl pirms Ziemassvētkiem</p>
<p style="margin:0 0 12px;font-size:.95em">Steidzams pasūtījums (+5 €) līdz 17.12. Uz Jauno gadu līdz 18.12.</p>
<a href="/lv/product/ziemassvetku-bumbas-formas-svece/" style="display:inline-block;background:#B9605F;color:#fff;border-radius:999px;padding:10px 22px;text-decoration:none">Skatīt Ziemassvētku bumbas →</a>
</div>
<script>(function(){if(new Date()>new Date('2026-12-18T00:00:00+02:00')){document.querySelectorAll('.mm-deadline').forEach(function(e){e.remove();});}})();</script>
<!-- /wp:html -->`;
(async () => { const { b, api } = await login();
  const r = await api('wp/v2/posts/25166?context=edit'); const raw = r.data.content.raw;
  console.log('post', r.status, r.data.link, 'len', raw.length);
  if (raw.includes('mm-deadline')) console.log('block already there');
  else {
    fs.writeFileSync('/tmp/post-25166-before.html', raw);
    const marks = []; let i = -1; while ((i = raw.indexOf('<!-- /wp:paragraph -->', i + 1)) !== -1) marks.push(i);
    const at = marks[0] + '<!-- /wp:paragraph -->'.length;  // after the intro paragraph
    const endAt = raw.length;
    const html = raw.slice(0, at) + '\n\n' + BLOCK + '\n\n' + raw.slice(at, endAt).trimEnd() + '\n\n' + BLOCK + '\n';
    const u = await api('wp/v2/posts/25166', { method: 'POST', data: { content: html } });
    console.log('update', u.status, (u.data.content && u.data.content.raw || '').split('mm-deadline').length - 1, 'blocks');
  }
  const t = await api('wp/v2/product_cat/306'); console.log('cat', t.status, t.data && t.data.name, t.data && t.data.link);
  const m = await api('rankmath/v1/updateMeta', { method: 'POST', data: { objectType: 'term', objectID: 306, meta: {
    rank_math_title: 'Ziemassvētku sveces — bumbas no dabīgā vaska | Pasūti līdz 13.12',
    rank_math_description: 'Ar rokām lietas Ziemassvētku bumbu sveces no dabīgā vaska ar zelta dekoru, 9 €. Pasūtiet līdz 13.12 — paspēsim līdz Ziemassvētkiem. Piegāde uz pakomātu visā Latvijā.' } } });
  console.log('seo term', m.status, JSON.stringify(m.data).slice(0, 200));
  await b.close(); })();
