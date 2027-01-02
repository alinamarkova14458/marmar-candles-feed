// Alina 2.01.2027 «1 да, 2 да, 4 да, 6 да»: Christmas products -> draft (+301 in qa-fixes 1.9.44), category 306 text «returns in November»,
// 2 broken links on page 23384 (/lv/tortes-sveces/), remove unused system-cron line. Backups in meta _mm_backup_0201 and ~/mm-botguard.
const ssh = require('../ssh'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../../..');
const data = {
  drafts: [14592, 24565, 24921, 24907, 24903, 24911, 28448, 28456],
  term306: fs.readFileSync(path.join(root, 'site-content/cat-306-ziemassvetku-sveces.html'), 'utf8').trim(),
  term306_rm_desc: 'Ziemassvētku bumbu sveces no dabīgā vaska ar zelta dekoru — kolekcija atgriezīsies 2027. gada novembrī. Pa to laiku: sveces tortēm, ciparu sveces un galda sveces.',
};
const php = `<?php
ini_set('display_errors','stderr'); error_reporting(E_ALL & ~E_DEPRECATED);
$d = json_decode(<<<'MMJSON'
${JSON.stringify(data)}
MMJSON
, true); echo 'data ', is_array($d) ? 'ok' : 'BAD', "\\n";
foreach ($d['drafts'] as $id) { $p = get_post($id); if (!$p) { echo "P $id NOT FOUND\\n"; continue; }
  if ($p->post_status !== 'publish') { echo "P $id already {$p->post_status}\\n"; continue; }
  update_post_meta($id, '_mm_backup_0201', 'publish');
  $r = wp_update_post(array('ID'=>$id, 'post_status'=>'draft'), true); echo "P $id ", is_wp_error($r) ? 'ERROR '.$r->get_error_message() : 'draft', " ({$p->post_name})\\n"; }
$t = get_term(306,'product_cat');
if (!get_term_meta(306,'_mm_backup_0201',true)) add_term_meta(306,'_mm_backup_0201', wp_slash($t->description));
if (!get_term_meta(306,'_mm_backup_0201_rmdesc',true)) add_term_meta(306,'_mm_backup_0201_rmdesc', get_term_meta(306,'rank_math_description',true));
update_term_meta(306,'rank_math_description',$d['term306_rm_desc']);
$r = wp_update_term(306,'product_cat',array('description'=>$d['term306'])); echo 'term 306 ', is_wp_error($r) ? 'ERROR' : 'updated', "\\n";
$pg = get_post(23384); $c = $pg->post_content; $new = $c;
foreach (array(22=>'https://marmarcandles.com/product-category/tortes-sveces-un-kukam/ciparu-svecites/', 24=>'https://marmarcandles.com/product-category/%f0%9f%8e%82dzimsanas-dienas-tortes-sveces/') as $tid=>$old) {
  $l = get_term_link((int)$tid,'product_cat'); if (is_wp_error($l)) { echo "term $tid link ERROR\\n"; continue; }
  $l = str_replace('https://marmarcandles.com/product-category/','https://marmarcandles.com/lv/product-category/',$l);
  echo "term $tid -> $l (", substr_count($new,$old), " times)\\n"; $new = str_replace('href="'.$old.'"','href="'.$l.'"',$new); }
if ($new !== $c) { if (!get_post_meta(23384,'_mm_backup_0201',true)) add_post_meta(23384,'_mm_backup_0201', wp_slash($c));
  global $wpdb; $wpdb->update($wpdb->posts, array('post_content'=>$new), array('ID'=>23384)); clean_post_cache(23384); do_action('litespeed_purge_post',23384); echo "page 23384 updated\\n"; } else echo "page 23384 unchanged\\n";
delete_transient('marmar_llms_full2');
`;
const qa = fs.readFileSync(path.join(root, 'wp-plugins/marmar-qa-fixes/marmar-qa-fixes.php'));
const P = '~/public_html/wp-content/plugins/marmar-qa-fixes/marmar-qa-fixes.php';
const steps = [
  ['qa-fixes 1.9.44', `cur=$(md5sum ${P} | cut -d' ' -f1); if [ "$cur" != "8370cb71f7808451ee1ee011fe3cde7e" ]; then echo "SKIP qa-fixes: server differs ($cur)"; else cp -p ${P} ${P}.bak-0201 && echo ${qa.toString('base64')} | base64 -d > ${P}.new && php -l ${P}.new >/dev/null && mv ${P}.new ${P} && echo "OK qa-fixes" || echo "FAIL qa-fixes"; fi`],
  ['site changes', `cd ~/public_html; mkdir -p ~/tmp; F=$(mktemp ~/tmp/mmx-XXXX.php); echo ${Buffer.from(php).toString('base64')} | base64 -d > $F; timeout 250 wp eval-file $F 2>&1 | grep -v Deprecated | tail -40; rm -f $F; true`],
  ['crontab', `mkdir -p ~/mm-botguard; crontab -l 2>/dev/null | grep -v '^Backup of' > ~/mm-botguard/crontab-before-0201.txt; grep -c marmar-wpcron ~/mm-botguard/crontab-before-0201.txt; grep -v 'marmar-wpcron' ~/mm-botguard/crontab-before-0201.txt | crontab - && echo "crontab updated"; crontab -l 2>/dev/null | grep -v '^Backup of' | grep -c marmar; true`],
];
for (const [n, c] of steps) { let ok = false; for (let i = 0; i < 3 && !ok; i++) { try { console.log(`== ${n}\n` + ssh(c, 280000).trim()); ok = true; } catch (e) { console.log(`retry ${n}`, e.message.split('\n')[0]); } } }
