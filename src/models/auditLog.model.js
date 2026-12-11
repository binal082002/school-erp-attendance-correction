const pool = require('../config/db');

async function createLog(data, db = pool) {
  const result = await db.query(
    `INSERT INTO audit_logs (
       school_id,
       actor_id,
       entity_type,
       entity_id,
       action,
       details
     )
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      data.schoolId,
      data.actorId,
      data.entityType,
      data.entityId,
      data.action,
      JSON.stringify(data.details)
    ]
  );

  return result.rows[0];
}

module.exports = { createLog };