// Read-only: dump raw content of 4 wedding posts via REST (public content; for backup + merge).
const login = require('../login');
(async () => { const { b, api } = await login();
  for (const id of [24503,24329,23874,23918]) {
    const r = await api(`wp/v2/posts/${id}?context=edit&_fields=id,slug,featured_media,excerpt,content,categories,tags`);
    const x = r.data; console.log(`=====POST ${id} | ${x.slug} | thumb ${x.featured_media} | cats ${x.categories} | excerpt: ${x.excerpt.raw}`); console.log(x.content.raw);
  }
  await b.close(); })();
