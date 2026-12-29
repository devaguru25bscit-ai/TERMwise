const { getDb } = require('../db/database');
const { makeId } = require('../utils/security');

function logAudit({ userId = null, action, entityType = '', entityId = '', ipAddress = '', details = {} }) {
  try {
    const db = getDb();
    db.prepare(`
      INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id, ip_address, details_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(makeId(), userId, action, entityType, entityId, ipAddress || '', JSON.stringify(details || {}));
  } catch (err) {
    console.error('[Audit Log Error]', err.message);
  }
}

module.exports = { logAudit };
