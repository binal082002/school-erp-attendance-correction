const attendanceModel = require('../models/attendance.model');
const correctionRequestService = require('../services/attendanceCorrection.service');

async function showDashboard(req, res, next) {
  try {
    const { id, school_id } = req.session.user;

    const [classes, attendance] = await Promise.all([
      attendanceModel.findClassesByTeacher(id, school_id),
      attendanceModel.findAttendanceByTeacher(id, school_id)
    ]);

    res.render('teacher', { classes, attendance });
  } catch (error) {
    next(error);
  }
}

async function submitCorrection(req, res, next) {
  try {
    await correctionRequestService.requestCorrection({
      attendanceId: Number(req.body.attendance_id),
      proposedStatus: req.body.proposed_status,
      reason: req.body.reason,
      teacherId: req.session.user.id,
      schoolId: req.session.user.school_id
    });

    req.session.flash = {
      type: 'success',
      message: 'Correction request submitted to your principal.'
    };

    res.redirect('/teacher');
  } catch (error) {
    if (error.statusCode) {
      req.session.flash = {
        type: 'error',
        message: error.message
      };
      return res.redirect('/teacher');
    }

    next(error);
  }
}

module.exports = {
  showDashboard,
  submitCorrection
};