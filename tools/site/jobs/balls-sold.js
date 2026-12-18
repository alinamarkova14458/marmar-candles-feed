// Read-only: how many Christmas balls sold (all ball-shaped products), by status, variation and month; charity window 17.11–15.12.
const ssh = require('../ssh');
const sql = `SELECT l.product_id pid, p.post_title t, l.variation_id vid, s.status st, DATE(l.date_created) d, SUM(l.product_qty) q
FROM wp3d_wc_order_product_lookup l JOIN wp3d_wc_order_stats s ON s.order_id=l.order_id JOIN wp3d_posts p ON p.ID=l.product_id
WHERE l.date_created>='2026-09-01' AND (p.post_title LIKE '%bumb%' OR p.post_title LIKE '%lodveid%')
GROUP BY pid,t,vid,st,d ORDER BY d`;
console.log(ssh(`cd ~/public_html && wp db query "${sql.replace(/\n/g,' ')}" --skip-column-names 2>&1 | head -200`));
