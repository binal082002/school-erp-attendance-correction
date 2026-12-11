const pool = require('../config/db');

async function createRequest(data, db = pool) {
  const result = await db.query(
    `INSERT INTO correction_requests (
       school_id,
       attendance_id,
       teacher_id,
       original_status,
       proposed_status,
       reason
     )
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      data.schoolId,
      data.attendanceId,
      data.teacherId,
      data.originalStatus,
      data.proposedStatus,
      data.reason
    ]
  );

  return result.rows[0];
}

async function findPendingBySchool(schoolId) {
  const result = await pool.query(
    `SELECT
       cr.*,
       s.name AS student_name,
       c.name AS class_name,
       a.attendance_date,
       u.name AS teacher_name
     FROM correction_requests cr
     JOIN attendance a ON a.id = cr.attendance_id
     JOIN students s ON s.id = a.student_id
     JOIN classes c ON c.id = a.class_id
     JOIN users u ON u.id = cr.teacher_id
     WHERE cr.school_id = $1
       AND cr.status = 'pending'
     ORDER BY cr.requested_at DESC`,
    [schoolId]
  );

  return result.rows;
}

async function findHistoryBySchool(schoolId) {
  const result = await pool.query(
    `SELECT
       cr.*,
       s.name AS student_name,
       c.name AS class_name,
       a.attendance_date,
       teacher.name AS teacher_name,
       principal.name AS principal_name,
       d.outcome,
       d.note AS decision_note,
       d.decided_at
     FROM correction_requests cr
     JOIN attendance a ON a.id = cr.attendance_id
     JOIN students s ON s.id = a.student_id
     JOIN classes c ON c.id = a.class_id
     JOIN users teacher ON teacher.id = cr.teacher_id
     LEFT JOIN decisions d ON d.request_id = cr.id
     LEFT JOIN users principal ON principal.id = d.principal_id
     WHERE cr.school_id = $1
       AND cr.status IN ('approved', 'rejected')
     ORDER BY d.decided_at DESC`,
    [schoolId]
  );

  return result.rows;
}

async function findByIdForUpdate(requestId, schoolId, db = pool) {
    const result = await db.query(
      `SELECT *
       FROM correction_requests
       WHERE id = $1
         AND school_id = $2
       FOR UPDATE`,
      [requestId, schoolId]
    );
  
    return result.rows[0] || null;
  }
  
  async function updateStatus(requestId, status, db = pool) {
    const result = await db.query(
      `UPDATE correction_requests
       SET status = $2
       WHERE id = $1
         AND status = 'pending'
       RETURNING *`,
      [requestId, status]
    );
  
    return result.rows[0] || null;
  }

module.exports = {
  createRequest,
  findPendingBySchool,
  findHistoryBySchool,
  findByIdForUpdate,
  updateStatus
};