// После botguard-1: очистка кэша LiteSpeed, чтобы страницы получили новый filters.js. Запускать, когда корзина снова отвечает 200.
require('../botguard/remote')('purge', 'cd ~/public_html && timeout 200 wp litespeed-purge all && echo PURGED', 'PURGED');
