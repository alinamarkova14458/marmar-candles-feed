// 23.12.2026, «Внедряй план» (Алина): защита фильтров от ботов. Копия, проверка и автооткат внутри install.sh.
// Работает на сервере в фоне (nohup): обрыв SSH не прервёт её на середине.
require('../botguard/remote')('install', 'bash ~/mm-botguard/install.sh ~/mm-botguard ~/public_html https://marmarcandles.com', 'INSTALLED');
