// Read-only: where "13.12" still appears in titles/SEO meta (posts, products, terms, options).
const ssh = require('../ssh');
const q = (s) => `wp db query ${JSON.stringify(s)} --skip-column-names 2>&1 | head -40`;
const cmd = `cd ~/public_html; P=$(wp db prefix)
echo "== post titles"; ${q("SELECT ID,post_type,post_status,post_title FROM ${P}posts WHERE post_status IN ('publish','future') AND post_title LIKE '%13.12%'")}
echo "== postmeta (seo)"; ${q("SELECT m.post_id,p.post_type,m.meta_key,LEFT(m.meta_value,200) FROM ${P}postmeta m JOIN ${P}posts p ON p.ID=m.post_id WHERE p.post_status IN ('publish','future') AND m.meta_key LIKE 'rank_math%' AND m.meta_value LIKE '%13.12%'")}
echo "== termmeta"; ${q("SELECT term_id,meta_key,LEFT(meta_value,300) FROM ${P}termmeta WHERE meta_value LIKE '%13.12%'")}
echo "== term descriptions"; ${q("SELECT term_id,LEFT(description,120) FROM ${P}term_taxonomy WHERE description LIKE '%13.12%'")}
echo "== short descriptions (products)"; ${q("SELECT ID,post_title FROM ${P}posts WHERE post_type='product' AND post_status='publish' AND (post_excerpt LIKE '%13.12%' OR post_content LIKE '%13.12%')")}
echo "== pages/posts content"; ${q("SELECT ID,post_type,post_title FROM ${P}posts WHERE post_type IN ('page','post','wp_block') AND post_status='publish' AND post_content LIKE '%13.12%'")}
echo "== options"; ${q("SELECT option_name FROM ${P}options WHERE option_value LIKE '%līdz 13.12%' LIMIT 20")}
`;
try { console.log(ssh(cmd, 300000)); } catch (e) { console.log('SSH ERROR', e.message.split('\n')[0], (e.stdout || '').toString().slice(-6000)); process.exit(1); }
