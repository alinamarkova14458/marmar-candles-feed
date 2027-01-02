// Read-only (2.01.2027): Christmas products still published, vintage cup, broken links on /lv/tortes-sveces/, home page Christmas blocks, menu, crontab line.
const ssh = require('../ssh');
const php = `<?php
$cat = get_term_by('slug','ziemassvetku-sveces','product_cat'); $ids = array_merge(array($cat->term_id), get_term_children($cat->term_id,'product_cat'));
echo "cat306 id {$cat->term_id} children ", implode(',', $ids), "\\n";
$q = get_posts(array('post_type'=>'product','post_status'=>array('publish','private','draft'),'numberposts'=>-1,'tax_query'=>array(array('taxonomy'=>'product_cat','terms'=>$ids))));
foreach ($q as $p) { $pr = wc_get_product($p->ID); $cats = wp_get_post_terms($p->ID,'product_cat',array('fields'=>'slugs'));
  echo "P {$p->ID} {$p->post_status} {$p->post_name} | {$p->post_title} | price ", $pr->get_price(), " stock ", var_export($pr->get_stock_quantity(),true), " bo ", $pr->get_backorders(), " unique ", get_post_meta($p->ID,'_mm_unique',true), " | ", implode(',', $cats), "\\n";
  if ($pr->is_type('variable')) foreach ($pr->get_children() as $v) { $vp = wc_get_product($v); echo "   V $v ", implode('/', $vp->get_attributes()), " stock ", var_export($vp->get_stock_quantity(),true), "\\n"; } }
foreach (get_posts(array('post_type'=>'product','post_status'=>'publish','numberposts'=>-1,'s'=>'krūzīt')) as $p) echo "VINTAGE {$p->ID} {$p->post_name} | ", implode(',', wp_get_post_terms($p->ID,'product_cat',array('fields'=>'slugs'))), " stock ", var_export(wc_get_product($p->ID)->get_stock_quantity(),true), "\\n";
$pg = get_page_by_path('tortes-sveces', OBJECT, array('page','post')); if ($pg) { echo "TORTES page {$pg->ID} {$pg->post_type}\\n"; preg_match_all('/.{0,160}(dzimsanas-dienas-tortes-sveces|ciparu-svecites).{0,80}/su', $pg->post_content, $m); foreach ($m[0] as $s) echo "  LINK ", preg_replace('/\\s+/',' ',$s), "\\n"; }
$h = get_post(452)->post_content; preg_match_all('/.{0,100}(ziemassv|bumb).{0,100}/isu', $h, $m); foreach ($m[0] as $s) echo "HOME ", preg_replace('/\\s+/',' ',$s), "\\n";
foreach (wp_get_nav_menus() as $mn) foreach ((array)wp_get_nav_menu_items($mn->term_id) as $it) if (stripos($it->url,'ziemassv')!==false || stripos($it->title,'Ziemassv')!==false) echo "MENU {$mn->name} {$it->ID} {$it->title} {$it->url}\\n";
echo "term306 desc len ", strlen($cat->description), " rm_title ", get_term_meta($cat->term_id,'rank_math_title',true), "\\n";
`;
const cmd = `cd ~/public_html; mkdir -p ~/tmp; F=$(mktemp ~/tmp/mmx-XXXX.php); echo ${Buffer.from(php).toString('base64')} | base64 -d > $F; timeout 200 wp eval-file $F 2>&1 | grep -v -E 'Deprecated' | tail -120; rm -f $F; echo CRON; crontab -l 2>/dev/null | grep -n marmar; true`;
for (let i = 0; i < 3; i++) { try { console.log(ssh(cmd, 240000)); break; } catch (e) { console.log('SSH ERROR', e.message.split('\n')[0]); } }
