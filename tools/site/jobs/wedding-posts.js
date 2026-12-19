// Read-only: list wedding-related posts (category kazas or wedding slugs) with words, focus kw, title.
const ssh = require('../ssh');
const php = `<?php
$q = new WP_Query(['post_type'=>['post','page'],'post_status'=>['publish','draft'],'posts_per_page'=>-1]);
foreach ($q->posts as $p) {
  $cats = wp_list_pluck(get_the_category($p->ID),'slug');
  $hit = in_array('kazas',$cats) || preg_match('/kaz|viesiem|ligav|vecmeit|kristib/',$p->post_name);
  if (!$hit) continue;
  $w = str_word_count(wp_strip_all_tags($p->post_content));
  echo implode(' | ', [$p->ID,$p->post_type,$p->post_status,substr($p->post_date,0,10),$p->post_name,$w.'w', get_post_meta($p->ID,'rank_math_focus_keyword',true), get_post_meta($p->ID,'rank_math_title',true), $p->post_title, implode(',',$cats)]), "\\n";
}
// redirects touching wedding slugs
global $wpdb; $t=$wpdb->prefix.'rank_math_redirections';
foreach ($wpdb->get_results("SELECT id,sources,url_to,status FROM $t WHERE sources LIKE '%kaz%' OR url_to LIKE '%kaz%'") as $r) echo "REDIR {$r->id} {$r->status} -> {$r->url_to} :: ".substr($r->sources,0,300)."\\n";
`;
const b64 = Buffer.from(php).toString('base64');
console.log(ssh(`cd ~/public_html && F=$(mktemp /tmp/mmXXXX.php) && echo ${b64} | base64 -d > $F && wp eval-file $F 2>&1 | head -120; rm -f $F`));
