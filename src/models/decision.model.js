const pool = require('../config/db');

async function createDecision(data, db = pool) {
  const result = await db.query(
    `INSERT INTO decisions (
       request_id,
       principal_id,
       outcome,
       note
     )
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [
      data.requestId,
      data.principalId,
      data.outcome,
      data.note || null
    ]
  );

  return result.rows[0];
}

module.exports = { createDecision };