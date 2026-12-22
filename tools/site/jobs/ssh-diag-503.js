// Read-only diagnosis of 503 on dynamic pages (22.12.2026, v2: each step with timeout). Changes nothing.
const ssh = require('../ssh');
const cmd = `set +e
cd ~/public_html
echo "== uptime"; uptime
echo "== lsphp count"; ps -u $(whoami) -o cmd= | grep -c lsphp
echo "== oldest lsphp"; ps -u $(whoami) -o pid=,etime=,stat=,wchan:30=,cmd= --sort=start_time | grep lsphp | head -8
P=$(ps -u $(whoami) -o pid=,cmd= --sort=start_time | grep lsphp | head -1 | awk '{print $1}')
echo "== sockets of $P"; ls -l /proc/$P/fd 2>/dev/null | grep -c socket; cat /proc/$P/net/tcp 2>/dev/null | awk 'NR>1{print $3, $4}' | sort | uniq -c | sort -rn | head -8
echo "== mysqladmin ping"; DBH=$(grep DB_HOST wp-config.php | cut -d"'" -f4); echo host=$DBH; timeout 15 mysqladmin -h "$DBH" -u "$(grep DB_USER wp-config.php | cut -d"'" -f4)" -p"$(grep DB_PASSWORD wp-config.php | cut -d"'" -f4)" ping 2>&1 | head -3
echo "== mysql select1"; timeout 15 mysql -h "$DBH" -u "$(grep DB_USER wp-config.php | cut -d"'" -f4)" -p"$(grep DB_PASSWORD wp-config.php | cut -d"'" -f4)" -e "SELECT 1; SHOW PROCESSLIST;" "$(grep DB_NAME wp-config.php | cut -d"'" -f4)" 2>&1 | cut -c1-200 | head -25
echo "== error_log recent"; ls -l error_log; tail -c 6000 error_log | grep -v -i expresspasts | tail -15 | cut -c1-300
echo "== php cli wp"; timeout 40 wp option get blogname 2>&1 | tail -3
echo "== cron lock"; timeout 20 wp option get cron --format=json 2>/dev/null | head -c 0; ls -la wp-content/ | grep -i -E "maintenance|lock" 
ls -la .maintenance 2>/dev/null
echo "== disk quota"; quota -s 2>/dev/null | tail -2; df -h ~ | tail -1
`;
try { console.log(ssh(cmd, 240000)); } catch (e) { console.log('SSH ERROR', e.message, (e.stderr||'').toString().slice(0,800), (e.stdout||'').toString().slice(0,8000)); process.exit(1); }
