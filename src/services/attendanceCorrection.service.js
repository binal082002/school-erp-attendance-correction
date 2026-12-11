const pool = require("../config/db");
const attendanceModel = require("../models/attendance.model");
const correctionRequestModel = require("../models/correctionRequest.model");
const auditLogModel = require("../models/auditLog.model");
const decisionModel = require("../models/decision.model");

async function requestCorrection(data, dependencies = {}) {
  const db = dependencies.pool || pool;
  const attendanceRepo = dependencies.attendanceModel || attendanceModel;
  const correctionRequests =
    dependencies.correctionRequestModel || correctionRequestModel;
  const auditLogs = dependencies.auditLogModel || auditLogModel;
  const decisions = dependencies.decisionModel || decisionModel;
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    // Verify that this attendance belongs to a class assigned to the teacher.
    const attendanceRecord = await attendanceRepo.findByIdForTeacher(
      data.attendanceId,
      data.teacherId,
      data.schoolId
    );

    if (!attendanceRecord) {
      const error = new Error("Attendance record not found or access denied.");
      error.statusCode = 404;
      throw error;
    }

    if (!["present", "absent", "late"].includes(data.proposedStatus)) {
      const error = new Error("Invalid proposed attendance status.");
      error.statusCode = 400;
      throw error;
    }

    if (
      typeof data.reason !== "string" ||
      data.reason.trim().length < 10 ||
      data.reason.trim().length > 500
    ) {
      const error = new Error("Reason must be between 10 and 500 characters.");
      error.statusCode = 400;
      throw error;
    }

    if (attendanceRecord.status === data.proposedStatus) {
      const error = new Error(
        "Proposed status must differ from the current status."
      );
      error.statusCode = 400;
      throw error;
    }

    const existingRequest = await client.query(
      `SELECT id
         FROM correction_requests
         WHERE attendance_id = $1
           AND status = 'pending'
         LIMIT 1`,
      [data.attendanceId]
    );

    if (existingRequest.rowCount > 0) {
      const error = new Error(
        "A correction request is already pending for this attendance record."
      );
      error.statusCode = 409;
      throw error;
    }

    const request = await correctionRequests.createRequest(
      {
        schoolId: data.schoolId,
        attendanceId: data.attendanceId,
        teacherId: data.teacherId,
        originalStatus: attendanceRecord.status,
        proposedStatus: data.proposedStatus,
        reason: data.reason.trim(),
      },
      client
    );

    await auditLogs.createLog(
      {
        schoolId: data.schoolId,
        actorId: data.teacherId,
        entityType: "correction_request",
        entityId: request.id,
        action: "correction_requested",
        details: {
          attendanceId: data.attendanceId,
          originalStatus: attendanceRecord.status,
          proposedStatus: data.proposedStatus,
          reason: data.reason.trim(),
        },
      },
      client
    );

    await client.query("COMMIT");

    return request;
  } catch (error) {
    await client.query("ROLLBACK");

    if (error.code === "23505") {
      const conflictError = new Error(
        "A correction request is already pending for this attendance record."
      );
      conflictError.statusCode = 409;
      throw conflictError;
    }

    throw error;
  } finally {
    client.release();
  }
}

async function decideCorrection(data, dependencies = {}) {
  const db = dependencies.pool || pool;
  const correctionRequests =
    dependencies.correctionRequestModel || correctionRequestModel;
  const auditLogs = dependencies.auditLogModel || auditLogModel;
  const decisions = dependencies.decisionModel || decisionModel;
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    // Lock the request and verify it belongs to the principal's school.
    const request = await correctionRequests.findByIdForUpdate(
      data.requestId,
      data.schoolId,
      client
    );

    if (!request) {
      const error = new Error("Correction request not found.");
      error.statusCode = 404;
      throw error;
    }

    if (request.status !== "pending") {
      const error = new Error(
        "This correction request has already been decided."
      );
      error.statusCode = 409;
      throw error;
    }

    if (!["approved", "rejected"].includes(data.outcome)) {
      const error = new Error("Invalid decision.");
      error.statusCode = 400;
      throw error;
    }

    // Update attendance only when the principal approves.
    if (data.outcome === "approved") {
      await client.query(
        `UPDATE attendance
           SET status = $1
           WHERE id = $2
             AND school_id = $3`,
        [request.proposed_status, request.attendance_id, data.schoolId]
      );
    }

    const updatedRequest = await correctionRequests.updateStatus(
      request.id,
      data.outcome,
      client
    );

    if (!updatedRequest) {
      const error = new Error(
        "This correction request has already been decided."
      );
      error.statusCode = 409;
      throw error;
    }

    const decision = await decisions.createDecision(
      {
        requestId: request.id,
        principalId: data.principalId,
        outcome: data.outcome,
        note: data.note,
      },
      client
    );

    await auditLogs.createLog(
      {
        schoolId: data.schoolId,
        actorId: data.principalId,
        entityType: "correction_request",
        entityId: request.id,
        action: `correction_${data.outcome}`,
        details: {
          attendanceId: request.attendance_id,
          originalStatus: request.original_status,
          proposedStatus: request.proposed_status,
          outcome: data.outcome,
          note: data.note || null,
        },
      },
      client
    );

    await client.query("COMMIT");

    return { request: updatedRequest, decision };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { requestCorrection, decideCorrection };
