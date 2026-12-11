
CREATE TABLE IF NOT EXISTS schools (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES schools(id),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('teacher', 'principal'))
);

CREATE TABLE IF NOT EXISTS classes (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES schools(id),
  name VARCHAR(100) NOT NULL,
  UNIQUE (school_id, name)
);

CREATE TABLE IF NOT EXISTS teacher_classes (
  teacher_id BIGINT NOT NULL REFERENCES users(id),
  class_id BIGINT NOT NULL REFERENCES classes(id),
  PRIMARY KEY (teacher_id, class_id)
);

CREATE TABLE IF NOT EXISTS students (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES schools(id),
  class_id BIGINT NOT NULL REFERENCES classes(id),
  name VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS attendance (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES schools(id),
  class_id BIGINT NOT NULL REFERENCES classes(id),
  student_id BIGINT NOT NULL REFERENCES students(id),
  attendance_date DATE NOT NULL,
  status VARCHAR(20) NOT NULL CHECK (status IN ('present', 'absent', 'late')),
  submitted_by BIGINT NOT NULL REFERENCES users(id),
  UNIQUE (student_id, attendance_date)
);

CREATE TABLE IF NOT EXISTS correction_requests (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES schools(id),
  attendance_id BIGINT NOT NULL REFERENCES attendance(id),
  teacher_id BIGINT NOT NULL REFERENCES users(id),
  original_status VARCHAR(20) NOT NULL CHECK (original_status IN ('present', 'absent', 'late')),
  proposed_status VARCHAR(20) NOT NULL CHECK (proposed_status IN ('present', 'absent', 'late')),
  reason VARCHAR(500) NOT NULL CHECK (LENGTH(reason) BETWEEN 10 AND 500),
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS decisions (
  id BIGSERIAL PRIMARY KEY,
  request_id BIGINT NOT NULL UNIQUE REFERENCES correction_requests(id),
  principal_id BIGINT NOT NULL REFERENCES users(id),
  outcome VARCHAR(20) NOT NULL CHECK (outcome IN ('approved', 'rejected')),
  note VARCHAR(500),
  decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  school_id BIGINT NOT NULL REFERENCES schools(id),
  actor_id BIGINT NOT NULL REFERENCES users(id),
  entity_type VARCHAR(100) NOT NULL,
  entity_id BIGINT NOT NULL,
  action VARCHAR(100) NOT NULL,
  details JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_school ON users(school_id);
CREATE INDEX IF NOT EXISTS idx_students_class ON students(class_id);
CREATE INDEX IF NOT EXISTS idx_attendance_school_date ON attendance(school_id, attendance_date);
CREATE INDEX IF NOT EXISTS idx_correction_school_status ON correction_requests(school_id, status);
