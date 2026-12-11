
require('dotenv').config();

const bcrypt = require('bcryptjs');
const pool = require('../../src/config/db');

async function seedDatabase() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Create the two schools.
    const schoolA = await client.query(
      `INSERT INTO schools (name)
       VALUES ($1)
       ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      ['Maple Grove School']
    );

    const schoolB = await client.query(
      `INSERT INTO schools (name)
       VALUES ($1)
       ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      ['Riverdale Academy']
    );

    const mapleId = schoolA.rows[0].id;
    const riverdaleId = schoolB.rows[0].id;

    // 2. Create demo users.
    const passwordHash = bcrypt.hashSync('SchoolERP123!', 10);

    async function addUser(schoolId, name, email, role) {
      const result = await client.query(
        `INSERT INTO users (school_id, name, email, password_hash, role)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (email) DO UPDATE
         SET name = EXCLUDED.name
         RETURNING id`,
        [schoolId, name, email, passwordHash, role]
      );

      return result.rows[0].id;
    }

    const teacherA = await addUser(
      mapleId, 'Aarav Shah', 'teacher.maple@example.com', 'teacher'
    );

    await addUser(
      mapleId, 'Maya Mehta', 'principal.maple@example.com', 'principal'
    );

    const teacherB = await addUser(
      riverdaleId, 'Riya Patel', 'teacher.riverdale@example.com', 'teacher'
    );

    await addUser(
      riverdaleId, 'Kabir Desai', 'principal.riverdale@example.com', 'principal'
    );

    // 3. Create classes.
    async function addClass(schoolId) {
      const result = await client.query(
        `INSERT INTO classes (school_id, name)
         VALUES ($1, 'Grade 7-A')
         ON CONFLICT (school_id, name) DO UPDATE
         SET name = EXCLUDED.name
         RETURNING id`,
        [schoolId]
      );

      return result.rows[0].id;
    }

    const classA = await addClass(mapleId);
    const classB = await addClass(riverdaleId);

    // 4. Assign teachers to their classes.
    await client.query(
      `INSERT INTO teacher_classes (teacher_id, class_id)
       VALUES ($1, $2), ($3, $4)
       ON CONFLICT DO NOTHING`,
      [teacherA, classA, teacherB, classB]
    );

    // 5. Create students without duplicates.
    async function addStudent(schoolId, classId, name) {
      const result = await client.query(
        `SELECT id FROM students
         WHERE school_id = $1 AND class_id = $2 AND name = $3`,
        [schoolId, classId, name]
      );

      if (result.rowCount > 0) return result.rows[0].id;

      const inserted = await client.query(
        `INSERT INTO students (school_id, class_id, name)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [schoolId, classId, name]
      );

      return inserted.rows[0].id;
    }

    const studentA = await addStudent(mapleId, classA, 'Anaya Joshi');
    const studentB = await addStudent(mapleId, classA, 'Vivaan Rao');
    const studentC = await addStudent(riverdaleId, classB, 'Ishita Shah');

    // 6. Create today's attendance records.
    const attendanceDate = new Date().toISOString().slice(0, 10);

    await client.query(
      `INSERT INTO attendance
       (school_id, class_id, student_id, attendance_date, status, submitted_by)
       VALUES
       ($1, $2, $3, $4, 'absent', $5),
       ($1, $2, $6, $4, 'present', $5),
       ($7, $8, $9, $4, 'late', $10)
       ON CONFLICT (student_id, attendance_date) DO NOTHING`,
      [
        mapleId, classA, studentA, attendanceDate, teacherA,
        studentB, riverdaleId, classB, studentC, teacherB
      ]
    );

    await client.query('COMMIT');
    console.log('Neon database seeded successfully!');
    console.log('Two schools, four users, two classes, three students and attendance records are ready.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seedDatabase().catch(error => {
  console.error('Seeding failed:', error.message);
  process.exitCode = 1;
});
