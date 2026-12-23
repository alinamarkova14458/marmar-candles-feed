// Read-only 23.12: (a) category 306 texts, post 28422 SEO description; (b) where "Omniva" still appears in site texts;
// (c) konditor price meta of 8 cm cake candles. No customer data.
const ssh = require('../ssh');
const php = `<?php
global $wpdb;
$t = get_term(306, 'product_cat');
echo "== 306 description:\\n", $t ? $t->description : '-', "\\n";
foreach (array('rank_math_title','rank_math_description') as $k) echo "== 306 $k: ", get_term_meta(306, $k, true), "\\n";
echo "== 28422 rank_math_description: ", get_post_meta(28422, 'rank_math_description', true), "\\n";
echo "== OMNIVA in posts (published/private):\\n";
foreach ($wpdb->get_results("SELECT ID, post_type, post_status, post_title FROM {$wpdb->posts} WHERE post_status IN ('publish','private','future') AND post_type NOT IN ('revision','shop_order','shop_order_placehold','nav_menu_item') AND (post_content LIKE '%mniva%' OR post_excerpt LIKE '%mniva%')") as $r) {
  $p = get_post($r->ID); preg_match_all('/.{0,90}mniva.{0,90}/su', wp_strip_all_tags($p->post_content . ' ' . $p->post_excerpt), $m);
  echo "  $r->ID [$r->post_type/$r->post_status] $r->post_title\\n"; foreach (array_slice($m[0], 0, 4) as $s) echo "     … ", preg_replace('/\\s+/', ' ', $s), " …\\n"; }
echo "== OMNIVA in postmeta (not orders):\\n";
foreach ($wpdb->get_results("SELECT pm.post_id, pm.meta_key, LEFT(pm.meta_value, 300) v FROM {$wpdb->postmeta} pm JOIN {$wpdb->posts} p ON p.ID = pm.post_id WHERE p.post_type NOT IN ('shop_order','shop_order_placehold','revision') AND pm.meta_value LIKE '%mniva%' AND pm.meta_key NOT LIKE '\\\\_oembed%' LIMIT 40") as $r) echo "  $r->post_id $r->meta_key: ", preg_replace('/\\s+/', ' ', wp_strip_all_tags($r->v)), "\\n";
echo "== OMNIVA in termmeta / term descriptions:\\n";
foreach ($wpdb->get_results("SELECT term_id, meta_key, LEFT(meta_value, 300) v FROM {$wpdb->termmeta} WHERE meta_value LIKE '%mniva%'") as $r) echo "  term $r->term_id $r->meta_key: $r->v\\n";
foreach ($wpdb->get_results("SELECT term_id, taxonomy FROM {$wpdb->term_taxonomy} WHERE description LIKE '%mniva%'") as $r) echo "  term $r->term_id ($r->taxonomy) description\\n";
echo "== OMNIVA in options (names only):\\n";
foreach ($wpdb->get_col("SELECT option_name FROM {$wpdb->options} WHERE option_value LIKE '%mniva%' AND option_name NOT LIKE '\\\\_transient%' AND option_name NOT LIKE '\\\\_site\\\\_transient%' LIMIT 60") as $n) echo "  $n\\n";
echo "== konditor price, cake candles 8 cm:\\n";
$id = $wpdb->get_var("SELECT ID FROM {$wpdb->posts} WHERE post_type='product' AND post_name='kuku-sveces-8-cm'");
echo "  product ", $id ?: 'NOT FOUND by slug', "\\n";
if ($id) { $p = wc_get_product($id); echo "  name: ", $p->get_name(), " | type ", $p->get_type(), " | price ", $p->get_price(), "\\n";
  foreach (array_merge(array($id), $p->get_children()) as $c) { $cp = wc_get_product($c); $kc = get_post_meta($c, '_mm_kc_price', true);
    echo "   $c ", $c == $id ? '(parent)' : wc_get_formatted_variation($cp, true, false), " | retail ", $cp->get_price(), " | _mm_kc_price ", is_array($kc) ? json_encode($kc) : $kc, "\\n"; } }
foreach ($wpdb->get_results("SELECT option_name, LEFT(option_value, 600) v FROM {$wpdb->options} WHERE option_name LIKE 'mm\\\\_kc%' OR option_name LIKE 'marmar\\\\_kc%' OR option_name LIKE 'marmar\\\\_konditor%'") as $r) echo "  option $r->option_name: $r->v\\n";`;
const cmd = `cd ~/public_html && mkdir -p ~/tmp && F=$(mktemp ~/tmp/mmread-XXXX.php) && echo ${Buffer.from(php).toString('base64')} | base64 -d > $F && timeout 240 wp eval-file $F 2>&1 | grep -v -E '^(Deprecated|Warning|Notice|PHP )' | cut -c1-400; rm -f $F`;
for (let i = 0; i < 3; i++) { try { console.log(ssh(cmd, 280000)); break; } catch (e) { console.log('retry', e.message.slice(0, 50)); } }
