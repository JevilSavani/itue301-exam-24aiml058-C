const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');

function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: 'Invalid doctorId' });
  }

  if (!date) {
    return res.status(400).json({ success: false, message: 'Date is required' });
  }

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({ success: false, message: 'Invalid date format' });
  }

  const appointmentUtcMidnight = Date.UTC(
    parsedDate.getUTCFullYear(),
    parsedDate.getUTCMonth(),
    parsedDate.getUTCDate()
  );
  const now = new Date();
  const todayUtcMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );

  if (appointmentUtcMidnight <= todayUtcMidnight) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date must be after today (past and today dates are not allowed)'
    });
  }

  if (!timeSlot || !Appointment.ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${Appointment.ALLOWED_SLOTS.join(', ')}`
    });
  }

  if (visitType !== undefined && !['in-person', 'video'].includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: 'visitType must be in-person or video'
    });
  }

  next();
}

module.exports = validateAppointment;
