-- Remove duplicate audit entries for redundant pending requests.
-- Keep the earliest pending request for each attendance record.

WITH ranked_requests AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY attendance_id
      ORDER BY requested_at ASC, id ASC
    ) AS row_num
  FROM correction_requests
  WHERE status = 'pending'
),
duplicate_requests AS (
  SELECT id
  FROM ranked_requests
  WHERE row_num > 1
)
DELETE FROM audit_logs
WHERE entity_type = 'correction_request'
  AND entity_id IN (
    SELECT id FROM duplicate_requests
  );

-- Remove redundant pending requests, retaining the earliest one.
WITH ranked_requests AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY attendance_id
      ORDER BY requested_at ASC, id ASC
    ) AS row_num
  FROM correction_requests
  WHERE status = 'pending'
)
DELETE FROM correction_requests
WHERE id IN (
  SELECT id
  FROM ranked_requests
  WHERE row_num > 1
);

-- Enforce one pending request per attendance record.
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_pending_request_per_attendance
ON correction_requests (attendance_id)
WHERE status = 'pending';