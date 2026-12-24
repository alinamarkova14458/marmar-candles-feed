// Read-only: konditor prices of cake candles 8/10 cm (meta _mm_kc_price) and retail prices.
const ssh = require('../ssh');
const php = `<?php
global $wpdb;
foreach ($wpdb->get_results("SELECT ID, post_title, post_name FROM {$wpdb->posts} WHERE post_type='product' AND post_status='publish' AND (post_title LIKE '%8 cm%' OR post_title LIKE '%8cm%' OR post_name LIKE '%8-cm%')") as $r) {
  $p = wc_get_product($r->ID); echo "$r->ID $r->post_title [$r->post_name] type ", $p->get_type(), " retail ", $p->get_price(), " kc ", json_encode(get_post_meta($r->ID, '_mm_kc_price', true)), "\\n";
  foreach ($p->get_children() as $c) { $v = wc_get_product($c); echo "   $c ", wc_get_formatted_variation($v, true, false), " | retail ", $v->get_price(), " | kc ", json_encode(get_post_meta($c, '_mm_kc_price', true)), "\\n"; } }`;
const cmd = `cd ~/public_html; mkdir -p ~/tmp; F=$(mktemp ~/tmp/mmkc-XXXX.php); echo ${Buffer.from(php).toString('base64')} | base64 -d > $F; timeout 200 wp eval-file $F 2>&1 | grep -v -i deprecated | cut -c1-300 | head -60; rm -f $F`;
for (let i = 0; i < 3; i++) { try { console.log(ssh(cmd, 240000)); break; } catch (e) { console.log('retry', e.message.slice(0, 40)); } }
