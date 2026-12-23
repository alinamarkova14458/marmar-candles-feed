// Кладёт файлы botguard на сервер (~/mm-botguard), запускает команду в фоне и ждёт итог в логе.
const ssh = require('../ssh'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../../..'), sleep = s => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, s * 1000);
const files = ['install.sh', 'cron.sh', 'rollback.sh', 'opcache-on.sh', 'opcache-off.sh', 'guard.htaccess'].map(f => path.join(__dirname, f))
  .concat(['marmar-filters.php', 'assets/filters.js'].map(f => path.join(root, 'wp-plugins/marmar-filters', f)));
module.exports = function (name, cmd, okMark) {
  const log = `~/mm-botguard/${name}.log`, id = Date.now(), end = `EXIT-${id}`;
  const put = files.map(f => `echo ${fs.readFileSync(f).toString('base64')} | base64 -d > ~/mm-botguard/${path.basename(f)}`).join(' && ');
  // mkdir-замок с id: повтор после обрыва SSH не запустит команду второй раз.
  const start = `mkdir -p ~/mm-botguard && ${put} && if mkdir ~/mm-botguard/run-${id} 2>/dev/null; then nohup bash -c '( ${cmd} ) > ${log} 2>&1; echo ${end}=$? >> ${log}' >/dev/null 2>&1 </dev/null & fi; echo started`;
  let ok = false;
  for (let i = 0; i < 3 && !ok; i++) { try { ok = /started/.test(ssh(start, 90000)); } catch (e) { console.log('start retry:', e.message.split('\n')[0].slice(0, 60)); sleep(10); } }
  let out = '';
  for (let i = 0; i < 16; i++) { try { out = ssh(`cat ${log}`, 60000); if (out.includes(end)) break; } catch (e) { console.log('poll retry'); } sleep(15); }
  console.log(out || 'NO OUTPUT');
  if (!out.includes(end)) console.log('NOT FINISHED: read the log again before any new run');
  if (!(out.includes(end + '=0') && out.includes(okMark))) process.exitCode = 1;
};
