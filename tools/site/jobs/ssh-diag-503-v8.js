// Read-only, light version of v7: no wp-cli. Nothing is deleted while the server part may still be running.
const ssh = require('../ssh'), fs = require('fs'), path = require('path');
const sleep = s => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, s * 1000);
const get = (c, t) => { for (let i = 0; i < 4; i++) { try { return ssh(c, t); } catch (e) { console.log('retry', e.message.slice(0, 40)); sleep(5); } } return ''; };
const d = `~/mm-botguard/diag8-${Date.now()}`, b64 = s => Buffer.from(s).toString('base64');
const php = fs.readFileSync(path.join(__dirname, '../botguard/diag8.php'));
const run = `L=~/access-logs/marmarcandles.area.lv-ssl_log
tail -n 5000 $L | grep -vE '\\.(css|js|png|jpe?g|webp|avif|svg|woff2?|ico|gif|mp4)[? ]' | awk '{split($4,t,":"); m=t[2] ":" substr(t[3],1,1) "0"; f=($7 ~ /filter_|query_type_|_price=|mm_ready/)?"filter":"page"; k[m " " f " " $9]++; if(f=="page"){split($7,p,"?"); u[$9 " " $6 " " substr(p[1],1,70)]++}} END{for(i in k)print "T " i " " k[i]; for(i in u)print "U " u[i] " " i}' > ${d}/log 2>&1
php ${d}/diag8.php ~/public_html > ${d}/db 2>&1
echo done > ${d}/ok`;
console.log(get(`mkdir -p ${d} && if mkdir ${d}/lock 2>/dev/null; then echo ${b64(php)} | base64 -d > ${d}/diag8.php; echo ${b64(run)} | base64 -d > ${d}/run.sh; nohup bash ${d}/run.sh >/dev/null 2>&1 </dev/null & fi; echo started`, 60000));
let ok = false;
for (let i = 0; i < 24 && !ok; i++) { sleep(15); ok = get(`cat ${d}/ok 2>/dev/null; true`, 40000).includes('done'); }
console.log(ok ? '== finished' : '== NOT FINISHED, partial output, folder kept: ' + d);
console.log(get(`cat ${d}/db`, 60000));
const log = get(`cat ${d}/log`, 60000).split('\n');
console.log('== log: hour filter/page status count\n' + log.filter(l => l.startsWith('T ')).sort().slice(-60).join('\n'));
console.log('== pages: count status path\n' + log.filter(l => l.startsWith('U ')).sort((a, b) => b.split(' ')[1] - a.split(' ')[1]).slice(0, 40).join('\n'));
if (ok) get(`rm -rf ${d}`, 40000); else process.exitCode = 1;
