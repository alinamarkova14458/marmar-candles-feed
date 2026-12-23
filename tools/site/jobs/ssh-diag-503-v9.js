// Read-only: builds the category page and the cart once from the command line and shows which plugin/function eats the CPU.
// Output has function names and numbers only. Folder is removed only after the server part has finished.
const ssh = require('../ssh'), fs = require('fs'), path = require('path');
const sleep = s => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, s * 1000);
const get = (c, t) => { for (let i = 0; i < 4; i++) { try { return ssh(c, t); } catch (e) { sleep(5); } } return ''; };
const d = `~/mm-botguard/diag9-${Date.now()}`, b64 = s => Buffer.from(s).toString('base64');
const run = `D=${d}
{ php -v | head -1; php -r 'echo "opcache cli module: ", extension_loaded("Zend OPcache")?"yes":"no", " enable=", ini_get("opcache.enable"), " mem=", ini_get("opcache.memory_consumption"), " files=", ini_get("opcache.max_accelerated_files"), " jit=", ini_get("opcache.jit"), "\\n";'
  grep -hiE '^ *(zend_extension|opcache\\.)' ~/public_html/.user.ini ~/public_html/php.ini 2>/dev/null; find ~/public_html -name '*.php' -path '*/plugins/*' | wc -l; cat /proc/loadavg; } > $D/env 2>&1
for p in galda:/lv/product-category/galda-sveces/ cart:/lv/cart/; do timeout 330 php $D/prof9.php $HOME/public_html "\${p#*:}" $D/rep-\${p%%:*} > /dev/null 2>&1; done
cat /proc/loadavg >> $D/env; echo done > $D/ok`;
console.log(get(`mkdir -p ${d} && if mkdir ${d}/lock 2>/dev/null; then echo ${b64(fs.readFileSync(path.join(__dirname, '../botguard/prof9.php')))} | base64 -d > ${d}/prof9.php; echo ${b64(run)} | base64 -d > ${d}/run.sh; nohup bash ${d}/run.sh >/dev/null 2>&1 </dev/null & fi; echo started`, 60000));
let ok = false;
for (let i = 0; i < 40 && !ok; i++) { sleep(15); ok = get(`cat ${d}/ok 2>/dev/null; true`, 40000).includes('done'); }
console.log(ok ? '== finished' : '== NOT FINISHED, partial output, folder kept: ' + d);
for (const f of ['env', 'rep-galda', 'rep-cart']) console.log(`######## ${f}\n` + get(`cat ${d}/${f}`, 60000));
if (ok) get(`rm -rf ${d}`, 40000); else process.exitCode = 1;
