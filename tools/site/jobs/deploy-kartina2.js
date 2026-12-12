// 12.12: MarMar Kartiņa 1.0.1 — text in "we" form (Alina).
const login = require('../login');
(async () => { const { b, p, api } = await login(); await require('../deploy')(p, api, 'marmar-kartina', 'marmar-kartina.php'); await b.close(); })();
