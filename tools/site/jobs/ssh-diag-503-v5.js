// Read-only 503 diagnosis v5: server only streams the log (nice/ionice), all parsing happens on the runner.
const ssh = require('../ssh'), zlib = require('zlib');
const run = (name, cmd, t = 60000) => { try { console.log(`== ${name}\n` + ssh(cmd, t).slice(0, 5000)); } catch (e) { console.log(`== ${name} ERROR`, e.message.slice(0, 200), (e.stdout || '').toString().slice(0, 3000)); } };
run('server', 'nproc; cat /proc/loadavg; ls -la ~/access-logs/ ~/logs/ 2>/dev/null | tail -25');
run('my processes', 'ps -u $(whoami) -o pid=,etimes=,stat=,time=,rss=,args= --sort=-etimes | cut -c1-200 | head -60');
function top(m, n) { return [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => String(v).padStart(7) + '  ' + k).join('\n'); }
function analyse(label, text) {
  const M = {}; const add = (g, k) => { (M[g] ??= new Map()).set(k, (M[g].get(k) || 0) + 1); };
  const re = /^(\S+) \S+ \S+ \[([^\]]+)\] "(\S+) (\S+)[^"]*" (\d+) \S+(?: "([^"]*)" "([^"]*)")?/;
  let n = 0, dyn = 0, first, last;
  for (const line of text.split('\n')) {
    const x = re.exec(line); if (!x) continue;
    const [, ip, ts, method, url, st, , ua = '-'] = x; n++; first ??= ts; last = ts;
    const path = url.split('?')[0];
    if (/\.(css|js|mjs|png|jpe?g|webp|avif|svg|woff2?|ttf|ico|gif|mp4|webm|map)$/i.test(path)) continue;
    dyn++;
    const hour = ts.slice(0, 14), net = ip.includes(':') ? ip.split(':').slice(0, 3).join(':') + '::/48' : ip.replace(/\.\d+$/, '.0/24');
    add('dynamic per hour', hour); add('5xx per hour', /^5/.test(st) ? hour : '(not 5xx)');
    add('network', net); add('user agent', ua.slice(0, 130)); add('status', st);
    add('path', method + ' ' + path.slice(0, 90));
    if (url.includes('?')) add('query keys', path.slice(0, 50) + '?' + [...new Set(url.split('?')[1].split('&').map(p => p.split('=')[0].slice(0, 30)))].sort().join('&'));
    if (/^5/.test(st)) { add('5xx path', path.slice(0, 90)); add('5xx UA', ua.slice(0, 110)); }
  }
  console.log(`\n######## ${label}: ${n} lines, ${dyn} dynamic, ${first} .. ${last}`);
  for (const g in M) console.log(`-- ${g} (${M[g].size} distinct)\n` + (g.endsWith('per hour') ? [...M[g]].map(([k, v]) => `${k} ${v}`).join('\n') : top(M[g], 20)));
}
function log(label, cmd) { try { analyse(label, zlib.gunzipSync(Buffer.from(ssh(cmd, 240000), 'base64')).toString('utf8')); } catch (e) { console.log(`${label} ERROR`, e.message.slice(0, 300)); } }
log('current log', 'nice -n 19 gzip -1c ~/access-logs/marmarcandles.area.lv-ssl_log | base64 -w0');
if (require.main) process.exitCode = 0;
