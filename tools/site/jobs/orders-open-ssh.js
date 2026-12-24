// Same output as orders-open.js, but over SSH + wp-cli (no browser login; used when Imunify blocks the runner).
// Output is encrypted (customer names), like every job.
const ssh = require('../ssh');
const php = `<?php
wp_set_current_user(1); $all = array();
foreach (array('processing', 'on-hold') as $st) {
  $q = new WP_REST_Request('GET', '/wc/v3/orders'); $q->set_query_params(array('per_page' => 100, 'status' => $st, 'orderby' => 'date', 'order' => 'asc'));
  $r = rest_do_request($q); $d = rest_get_server()->response_to_data($r, false);
  foreach ((array) $d as $o) { $o['_st'] = $st; $all[] = $o; } }
echo 'RAW_ORDERS ', base64_encode(wp_json_encode($all)), "\\n";`;
const cmd = `cd ~/public_html && mkdir -p ~/tmp && F=$(mktemp ~/tmp/mmord-XXXX.php) && echo ${Buffer.from(php).toString('base64')} | base64 -d > $F && timeout 240 wp eval-file $F 2>/dev/null | grep '^RAW_ORDERS'; rm -f $F`;
let raw = '';
for (let i = 0; i < 3 && !raw; i++) { try { raw = ssh(cmd, 280000); } catch (e) { console.log('retry', e.message.slice(0, 50)); } }
const m = /RAW_ORDERS (\S+)/.exec(raw);
if (!m) { console.log('NO DATA'); process.exit(1); }
const out = [];
for (const o of JSON.parse(Buffer.from(m[1], 'base64').toString())) if (!(o.meta_data || []).some(x => x.key === '_marmar_no_production')) out.push({ id: o.id, status: o._st, created: o.date_created, paid: o.date_paid, total: o.total,
  first: o.billing.first_name, last: o.billing.last_name, ship: (o.shipping_lines[0] || {}).method_title || '',
  fees: (o.fee_lines || []).map(f => f.name), note: (o.customer_note || '').replace(/\s+/g, ' ').slice(0, 160),
  items: o.line_items.map(i => ({ qty: i.quantity, name: i.name, pid: i.product_id, vid: i.variation_id,
    meta: i.meta_data.filter(x => !/^_/.test(x.key)).map(x => [x.display_key || x.key, String(x.display_value || x.value).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').slice(0, 160)]) })) });
console.log('PRODUCTION_JSON ' + JSON.stringify(out));
