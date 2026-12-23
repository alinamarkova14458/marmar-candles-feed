// Stops hung PHP workers of our account (lsphp index.php running > 300 s). Approved by Alina 23.12.2026.
// Only our own processes; LiteSpeed starts new workers by itself.
const ssh = require('../ssh');
const sleep = s => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, s * 1000);
const get = (c, t) => { for (let i = 0; i < 4; i++) { try { return ssh(c, t); } catch (e) { console.log('retry', e.message.slice(0, 40)); sleep(5); } } return ''; };
const list = `ps -u $(whoami) -o pid=,etimes=,args= | awk '$2>300 && $3 ~ /^lsphp:.*index\\.php/ {print $1}'`;
console.log(get(`P=$(${list}); echo "old workers: $(echo $P | wc -w)"; [ -n "$P" ] && kill $P 2>/dev/null; sleep 5; P2=$(${list}); echo "still alive after TERM: $(echo $P2 | wc -w)"; [ -n "$P2" ] && kill -9 $P2 2>/dev/null; sleep 2; echo "left: $(${list} | wc -l)"; echo "all lsphp now: $(ps -u $(whoami) -o args= | grep -c '^lsphp')"; cat /proc/loadavg`, 90000));
