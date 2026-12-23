// Read-only: is the bestseller recount (all orders of a year) running on every page, are cron events overdue,
// was the cache purged today, and who still gets 5xx. Aggregates only, no customer data.
const ssh = require('../ssh'), zlib = require('zlib');
const sleep = s => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, s * 1000);
const get = (c, t) => { for (let i = 0; i < 3; i++) { try { return ssh(c, t); } catch (e) { console.log('retry', e.message.slice(0, 40)); } } return ''; };
const d = `~/mm-botguard/diag-${Date.now()}`;
const sql = [
  "SELECT 'best', REPLACE(option_value,'\\n',' ') FROM wp3d_options WHERE option_name='marmar_bestsellers'",
  "SELECT 'purge', option_value FROM wp3d_options WHERE option_name='mmd_last_purge'",
  "SELECT 'cron', TO_BASE64(option_value) FROM wp3d_options WHERE option_name='cron'",
  "SELECT 'cronlock', option_value FROM wp3d_options WHERE option_name='_transient_doing_cron'",
  "SELECT 'orders365', COUNT(*) FROM wp3d_wc_orders WHERE type='shop_order' AND date_created_gmt > NOW() - INTERVAL 365 DAY",
  "SELECT 'as_status', status, COUNT(*) FROM wp3d_actionscheduler_actions GROUP BY status",
  "SELECT 'as_overdue', hook, COUNT(*) c FROM wp3d_actionscheduler_actions WHERE status IN ('pending','in-progress') AND scheduled_date_gmt < UTC_TIMESTAMP() GROUP BY hook ORDER BY c DESC LIMIT 15",
  "SELECT 'dbproc', COMMAND, STATE, COUNT(*), MAX(TIME) FROM information_schema.PROCESSLIST GROUP BY COMMAND, STATE",
].join('; ') + ';';
const script = `cd ~/public_html
(ps -u $(whoami) -o pid=,ppid=,etimes=,cputimes=,stat=,rss=,args= --sort=-etimes | cut -c1-110; cat /proc/loadavg) > ${d}/ps 2>&1
s=$(date +%s.%N); timeout 170 wp db query --skip-column-names < ${d}/q.sql > ${d}/db 2>&1; echo "db took $(echo "$(date +%s.%N) - $s" | bc 2>/dev/null) s" >> ${d}/db
tail -n 5000 ~/access-logs/marmarcandles.area.lv-ssl_log | gzip -1c | base64 -w0 > ${d}/log
echo done > ${d}/ok`;
const b64 = s => Buffer.from(s).toString('base64');
console.log(get(`mkdir -p ${d} && if mkdir ${d}/lock 2>/dev/null; then echo ${b64(sql)} | base64 -d > ${d}/q.sql; echo ${b64(script)} | base64 -d > ${d}/run.sh; nohup bash ${d}/run.sh >/dev/null 2>&1 </dev/null & fi; echo started`, 60000));
for (let i = 0; i < 18; i++) { sleep(12); if (get(`cat ${d}/ok 2>/dev/null; true`, 40000).includes('done')) break; }
console.log('== processes: pid ppid elapsed_s cpu_s stat rss_kb\n' + get(`cat ${d}/ps`, 60000).slice(0, 8000));
const now = Date.now() / 1000, db = get(`cat ${d}/db`, 60000);
console.log('== db, now=' + Math.round(now));
for (const line of db.split('\n')) {
  if (line.startsWith('cron\t')) {
    const c = Buffer.from(line.slice(5).replace(/\\n/g, ''), 'base64').toString(), due = [];
    for (const m of c.matchAll(/i:(\d{10});a:\d+:\{((?:(?!i:\d{10};a:).)*)/gs)) for (const h of m[2].matchAll(/s:\d+:"([a-z][\w\/-]{3,})";a:\d+:\{s:32:/g)) if (+m[1] < now) due.push([Math.round((now - m[1]) / 60), h[1]]);
    console.log(`overdue wp-cron events: ${due.length}\n` + due.sort((a, b) => b[0] - a[0]).slice(0, 40).map(x => `  ${x[0]} min  ${x[1]}`).join('\n'));
  } else console.log(line.slice(0, 400));
}
const best = /"time";i:(\d+)/.exec(db); console.log('bestsellers age, hours:', best ? ((now - best[1]) / 3600).toFixed(1) + ' (over 48 = recount on page views)' : 'NOT FOUND');
const txt = zlib.gunzipSync(Buffer.from(get(`cat ${d}/log; rm -rf ${d}`, 90000), 'base64')).toString();
const re = /^(\S+) \S+ \S+ \[([^\]]+)\] "(\S+) (\S+)[^"]*" (\d+) \S+(?: "([^"]*)" "([^"]*)")?/;
const M = {}, add = (g, k) => { (M[g] ??= new Map()).set(k, (M[g].get(k) || 0) + 1); };
for (const line of txt.split('\n')) { const x = re.exec(line); if (!x) continue; const [, ip, ts, m, u, st, , ua = '-'] = x;
  const p = u.split('?')[0], q = u.split('?')[1] || '';
  if (/\.(css|js|mjs|png|jpe?g|webp|avif|svg|woff2?|ttf|ico|gif|mp4|webm|map)$/i.test(p) || ts.slice(12, 17) < '13:57') continue;
  add('per 10 min: status', ts.slice(12, 16) + '0 ' + st);
  if (st === '302' && /filter_|query_type_|price=|mm_ready/.test(q)) { add('guard 302 UA', ua.slice(0, 90)); continue; }
  add('not guarded: status path?keys', `${st} ${m} ${p.slice(0, 70)}${q ? '?' + [...new Set(q.split('&').map(k => k.split('=')[0].slice(0, 25)))].sort().join('&') : ''}`);
  add('not guarded: UA', ua.slice(0, 110)); add('not guarded: net', ip.includes(':') ? ip.split(':').slice(0, 3).join(':') : ip.replace(/\.\d+$/, '.0')); }
for (const g in M) console.log(`-- ${g} (${M[g].size})\n` + (/10 min/.test(g) ? [...M[g]].sort() : [...M[g]].sort((a, b) => b[1] - a[1]).slice(0, 28)).map(([k, v]) => String(v).padStart(6) + '  ' + k).join('\n'));
