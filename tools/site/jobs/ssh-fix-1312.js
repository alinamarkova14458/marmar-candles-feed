// Alina 14.12: stale "līdz 13.12" in SEO texts → current deadlines. Term 306 title without date.
const ssh = require('../ssh');
const data = {
  term: { 306: {
    rank_math_title: 'Ziemassvētku un Jaunā gada sveces — bumbas no dabīgā vaska',
    rank_math_description: 'Ar rokām darinātas Ziemassvētku bumbu sveces no dabīgā vaska ar zelta dekoru, 9 €. Ziemassvētkiem — steidzami līdz 17.12, Jaunajam gadam — līdz 18.12 (steidzami līdz 22.12). Piegāde uz pakomātu visā Latvijā.' } },
  post: { 28422: {
    rank_math_description: 'Idejas dāvanai mammai un vecmāmiņai Ziemassvētkos: Ziemassvētku bumbas, galda sveces un komplekti no dabīga vaska. Ar rokām darināts Rīgā, steidzams pasūtījums līdz 17.12.' } },
};
const php = `<?php
$d=json_decode(base64_decode('${Buffer.from(JSON.stringify(data)).toString('base64')}'),true);
foreach($d['term'] as $id=>$m) foreach($m as $k=>$v){ echo "term $id $k: ".get_term_meta($id,$k,true)."\\n  -> "; update_term_meta($id,$k,$v); echo get_term_meta($id,$k,true)."\\n"; }
foreach($d['post'] as $id=>$m) foreach($m as $k=>$v){ echo "post $id $k: ".get_post_meta($id,$k,true)."\\n  -> "; update_post_meta($id,$k,$v); echo get_post_meta($id,$k,true)."\\n"; }`;
const cmd = `cd ~/public_html && F=$(mktemp ~/tmp/mmfix-XXXX.php) && echo ${Buffer.from(php).toString('base64')} | base64 -d > $F && wp eval-file $F; rm -f $F; wp litespeed-purge all 2>&1 | tail -2`;
try { console.log(ssh(cmd, 300000)); } catch (e) { console.log('SSH ERROR', e.message.split('\n')[0], (e.stdout || '').toString().slice(-4000), (e.stderr||'').toString().slice(-1500)); process.exit(1); }
