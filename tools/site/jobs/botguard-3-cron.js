// После botguard-2: системный cron раз в 5 минут вместо ~3200 запусков wp-cron в сутки.
// НЕ ЗАПУСКАТЬ (25.12.2026): в окружении cron wp идёт через php-cgi, события не выполняются. См. CLAUDE.md.
require('../botguard/remote')('cron', 'bash ~/mm-botguard/cron.sh ~/public_html', 'CRON OK');
