// После botguard-2: системный cron раз в 5 минут вместо ~3200 запусков wp-cron в сутки.
require('../botguard/remote')('cron', 'bash ~/mm-botguard/cron.sh ~/public_html', 'CRON OK');
