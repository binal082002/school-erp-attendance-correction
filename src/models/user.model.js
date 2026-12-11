
const pool = require('../config/db');

async function findByEmail(email) {
  const result = await pool.query(
    `SELECT id, school_id, name, email, password_hash, role
     FROM users
     WHERE email = $1`,
    [email]
  );

  return result.rows[0] || null;
}

async function findById(id) {
  const result = await pool.query(
    `SELECT id, school_id, name, email, role
     FROM users
     WHERE id = $1`,
    [id]
  );

  return result.rows[0] || null;
}

module.exports = {
  findByEmail,
  findById
};
