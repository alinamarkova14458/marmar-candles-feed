// 23.12.2026, по просьбе Алины «убери Омниву вообще с сайта»: отключить плагин Omniva переименованием папки (обратимо: mv обратно).
const ssh = require('../ssh');
const cmd = `set +e
cd ~/public_html/wp-content/plugins || exit 1
echo "== before"; ls -d *omniva* *Omniva* 2>/dev/null
for d in $(ls -d *omniva* *Omniva* 2>/dev/null | grep -v '\\.off-'); do mv "$d" "$d.off-2312" && echo "OFF $d"; done
echo "== after"; ls -d *omniva* *Omniva* 2>/dev/null
echo "== mentions in mu/our plugins"; grep -ril omniva ~/public_html/wp-content/plugins/marmar-* 2>/dev/null | head -20
`;
try { console.log(ssh(cmd, 120000)); } catch (e) { console.log('SSH ERROR', e.message, (e.stdout||'').toString().slice(0,6000)); process.exit(1); }
