// Read-only diagnosis of 503 (23.12.2026, v4): who is hitting PHP. Changes nothing. Output is encrypted.
const ssh = require('../ssh');
const cmd = `set +e
uptime
echo "== lsphp"; ps -u $(whoami) -o cmd= | grep -c lsphp
L=$(ls -t ~/access-logs/marmarcandles.com* ~/logs/marmarcandles.com* 2>/dev/null | head -1); echo "== log $L"; ls -la ~/access-logs/ 2>/dev/null | head; 
if [ -n "$L" ]; then
 T=$(mktemp); (zcat -f "$L" 2>/dev/null) | tail -n 40000 > $T; wc -l < $T
 echo "== time span"; head -1 $T | cut -c1-120; tail -1 $T | cut -c1-120
 echo "== top IPs (last 40k)"; awk '{print $1}' $T | sort | uniq -c | sort -rn | head -15
 echo "== top UA"; awk -F'"' '{print $6}' $T | sort | uniq -c | sort -rn | head -12
 echo "== top paths (no static)"; awk '{print $7}' $T | grep -v -E '\\.(css|js|png|jpe?g|webp|svg|woff2?|ico|gif)' | sed -E 's/\\?.*/?Q/' | sort | uniq -c | sort -rn | head -20
 echo "== query-string requests"; awk '{print $7}' $T | grep -c '?'
 echo "== per-minute last 30"; awk '{print substr($4,2,17)}' $T | uniq -c | tail -30
 rm -f $T
fi
`;
try { console.log(ssh(cmd, 240000)); } catch (e) { console.log('SSH ERROR', e.message, (e.stderr||'').toString().slice(0,800), (e.stdout||'').toString().slice(0,12000)); process.exit(1); }
