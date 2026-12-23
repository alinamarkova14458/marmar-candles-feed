// Read-only: who still occupies PHP after the bot guard (installed 23.12 13:56 Riga). Aggregates only.
const ssh = require('../ssh'), zlib = require('zlib');
const get = (c, t) => { for (let i = 0; i < 3; i++) { try { return ssh(c, t); } catch (e) { console.log('retry', e.message.slice(0, 40)); } } return ''; };
const id = Date.now(), d = `~/mm-botguard/diag-${id}`;
// One background run on the server; the runner only polls a small file.
console.log(get(`mkdir -p ${d} && if mkdir ${d}/lock 2>/dev/null; then nohup sh -c '(ps -u $(whoami) -o pid=,ppid=,etimes=,cputimes=,stat=,rss=,args= --sort=-etimes | cut -c1-160; echo; cat /proc/loadavg; nproc) > ${d}/ps 2>&1; tail -n 6000 ~/access-logs/marmarcandles.area.lv-ssl_log | gzip -1c | base64 -w0 > ${d}/log; echo done > ${d}/ok' >/dev/null 2>&1 </dev/null & fi; echo started`, 60000));
for (let i = 0; i < 14; i++) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 12000); if (get(`cat ${d}/ok 2>/dev/null; true`, 40000).includes('done')) break; }
console.log('== processes: pid ppid elapsed_s cpu_s stat rss_kb\n' + get(`cat ${d}/ps`, 60000).slice(0, 9000));
const txt = zlib.gunzipSync(Buffer.from(get(`cat ${d}/log; rm -rf ${d}`, 90000), 'base64')).toString();
const re = /^(\S+) \S+ \S+ \[([^\]]+)\] "(\S+) (\S+)[^"]*" (\d+) \S+(?: "([^"]*)" "([^"]*)")?/;
const M = {}, add = (g, k) => { (M[g] ??= new Map()).set(k, (M[g].get(k) || 0) + 1); };
const cls = (m, u) => { const p = u.split('?')[0], q = u.split('?')[1] || '';
  if (/\.(css|js|mjs|png|jpe?g|webp|avif|svg|woff2?|ttf|ico|gif|mp4|webm|map)$/i.test(p)) return 'static';
  if (/(^|&)(filter_|query_type_|min_price=|max_price=|mm_ready=)/.test(q)) return 'filter';
  if (/filter|price|query_type/i.test(q)) return 'filter-other-form';
  return m + ' ' + p.slice(0, 80) + (q ? '?' + [...new Set(q.split('&').map(x => x.split('=')[0].slice(0, 25)))].sort().join('&') : ''); };
let f, l;
for (const line of txt.split('\n')) { const x = re.exec(line); if (!x) continue; const [, ip, ts, m, u, st, , ua = '-'] = x; f ??= ts; l = ts;
  const after = ts.slice(12, 17) >= '13:57' ? 'AFTER' : 'before', c = cls(m, u); if (c === 'static') continue;
  add(after + ' per 5 min', ts.slice(12, 16) + (ts[16] < '5' ? '0' : '5'));
  add(after + ' class+status', (c.startsWith('filter') ? c : 'other') + ' ' + st);
  if (after === 'AFTER') { if (!(c === 'filter' && st === '302')) { add('AFTER not-302 path', st + ' ' + c); add('AFTER not-302 UA', ua.slice(0, 140)); add('AFTER not-302 net', ip.includes(':') ? ip.split(':').slice(0, 3).join(':') : ip.replace(/\.\d+$/, '.0')); } } }
console.log(`== log ${f} .. ${l}`);
for (const g in M) console.log(`-- ${g} (${M[g].size})\n` + (/5 min/.test(g) ? [...M[g]] : [...M[g]].sort((a, b) => b[1] - a[1]).slice(0, 30)).map(([k, v]) => String(v).padStart(6) + '  ' + k).join('\n'));
