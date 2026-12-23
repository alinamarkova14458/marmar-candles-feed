// Включить OPcache (только после согласия Алины). Копия настроек и автооткат внутри opcache-on.sh.
require('../botguard/remote')('opcache-on', 'bash ~/mm-botguard/opcache-on.sh ~/public_html', 'OPCACHE ENABLED');
