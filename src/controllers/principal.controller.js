const correctionRequestModel = require('../models/correctionRequest.model');
const correctionRequestService = require('../services/attendanceCorrection.service');

async function showDashboard(req, res, next) {
  try {
    const schoolId = req.session.user.school_id;

    const [requests, history] = await Promise.all([
      correctionRequestModel.findPendingBySchool(schoolId),
      correctionRequestModel.findHistoryBySchool(schoolId)
    ]);

    res.render('principal', {
      requests,
      history: history.slice(0, 8)
    });
  } catch (error) {
    next(error);
  }
}

async function decideRequest(req, res, next) {
  try {
    const outcome = req.body.outcome;

    await correctionRequestService.decideCorrection({
      requestId: Number(req.params.id),
      outcome,
      note: req.body.note,
      principalId: req.session.user.id,
      schoolId: req.session.user.school_id
    });

    req.session.flash = {
      type: 'success',
      message: `Request #${req.params.id} ${outcome}.`
    };

    res.redirect('/principal');
  } catch (error) {
    if (error.statusCode) {
      req.session.flash = {
        type: 'error',
        message: error.message
      };
      return res.redirect('/principal');
    }

    next(error);
  }
}

module.exports = {
  showDashboard,
  decideRequest
};