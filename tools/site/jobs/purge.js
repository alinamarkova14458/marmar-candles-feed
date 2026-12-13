const login = require('../login');
(async () => { const { b, p } = await login(); await require('../deploy').purge(p); console.log('purged'); await b.close(); })();
