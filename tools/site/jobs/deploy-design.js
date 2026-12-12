// Deploy MarMar Design (1.15.7: smaller gap under short description).
const login = require('../login');
(async () => { const { b, p, api } = await login(); await require('../deploy')(p, api, 'marmar-design', 'marmar-design.php'); await b.close(); })();
