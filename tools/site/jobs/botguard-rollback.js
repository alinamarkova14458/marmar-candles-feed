// Полный откат: .htaccess (только наш блок), плагин, wp-config и crontab (только наши строки).
require('../botguard/remote')('rollback', 'bash ~/mm-botguard/rollback.sh ~/public_html', 'ROLLBACK OK');
