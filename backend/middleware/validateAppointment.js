const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');

function getIndiaNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(now);

  const map = {};
  for (const part of parts) {
    map[part.type] = part.value;
  }

  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  const hour = Number(map.hour) % 24;
  const minute = Number(map.minute);

  return {
    todayUtcMidnight: Date.UTC(year, month - 1, day),
    minutes: hour * 60 + minute
  };
}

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

  if (!timeSlot || !Appointment.ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${Appointment.ALLOWED_SLOTS.join(', ')}`
    });
  }

  const appointmentUtcMidnight = Date.UTC(
    parsedDate.getUTCFullYear(),
    parsedDate.getUTCMonth(),
    parsedDate.getUTCDate()
  );
  const indiaNow = getIndiaNow();

  if (appointmentUtcMidnight < indiaNow.todayUtcMidnight) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past'
    });
  }

  if (appointmentUtcMidnight === indiaNow.todayUtcMidnight) {
    const [slotHour, slotMinute] = timeSlot.split(':').map(Number);
    const slotTotalMinutes = slotHour * 60 + slotMinute;
    if (slotTotalMinutes <= indiaNow.minutes) {
      return res.status(400).json({
        success: false,
        message: 'Selected time slot has already passed for today'
      });
    }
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
