// List scheduled/recent posts with dates and authors (blog task check).
const login = require('../login');
(async () => { const { b, api } = await login();
  const r = await api('wp/v2/posts?status=future,publish&per_page=12&orderby=date&order=desc&_fields=id,date,status,author,title');
  for (const x of r.data || []) console.log(x.id, x.date, x.status, 'author', x.author, x.title.rendered);
  await b.close(); })();
