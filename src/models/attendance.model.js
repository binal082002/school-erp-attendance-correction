const pool = require("../config/db");

async function findClassesByTeacher(teacherId, schoolId) {
  const result = await pool.query(
    `SELECT c.id, c.name
     FROM classes c
     JOIN teacher_classes tc ON tc.class_id = c.id
     WHERE tc.teacher_id = $1
       AND c.school_id = $2
     ORDER BY c.name`,
    [teacherId, schoolId]
  );

  return result.rows;
}

async function findAttendanceByTeacher(teacherId, schoolId) {
  const result = await pool.query(
    `SELECT
         a.id,
         a.attendance_date,
         a.status,
         s.name AS student_name,
         c.name AS class_name,
         cr.id AS request_id,
         cr.original_status,
         cr.proposed_status,
         cr.reason AS request_reason,
         cr.status AS request_status,
         cr.requested_at,
         d.outcome AS decision_outcome,
         d.note AS decision_note,
         d.decided_at
       FROM attendance a
       JOIN students s ON s.id = a.student_id
       JOIN classes c ON c.id = a.class_id
       JOIN teacher_classes tc
         ON tc.class_id = a.class_id
         AND tc.teacher_id = $1
       LEFT JOIN LATERAL (
         SELECT *
         FROM correction_requests
         WHERE attendance_id = a.id
           AND teacher_id = $1
         ORDER BY requested_at DESC, id DESC
         LIMIT 1
       ) cr ON true
       LEFT JOIN decisions d ON d.request_id = cr.id
       WHERE a.school_id = $2
       ORDER BY a.attendance_date DESC, a.id`,
    [teacherId, schoolId]
  );

  return result.rows;
}

async function findByIdForTeacher(attendanceId, teacherId, schoolId) {
  const result = await pool.query(
    `SELECT a.*
     FROM attendance a
     JOIN teacher_classes tc
       ON tc.class_id = a.class_id
       AND tc.teacher_id = $2
     WHERE a.id = $1
       AND a.school_id = $3`,
    [attendanceId, teacherId, schoolId]
  );

  return result.rows[0] || null;
}

module.exports = {
  findClassesByTeacher,
  findAttendanceByTeacher,
  findByIdForTeacher,
};
