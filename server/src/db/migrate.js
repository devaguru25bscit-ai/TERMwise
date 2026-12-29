const { getDb } = require('./database');
const { migrate } = require('./schema');

const db = getDb();
migrate(db);
console.log('[Termwise DB] Migrations applied successfully.');
