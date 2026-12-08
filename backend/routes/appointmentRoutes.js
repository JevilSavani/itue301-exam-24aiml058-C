const express = require('express');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed'
};

// POST /api/v1/appointments
router.post('/', authGuard, authorize('patient'), validateAppointment, async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.body;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(400).json({ success: false, message: 'Doctor not found' });
    }
    if (!doctor.isAvailable) {
      return res.status(400).json({ success: false, message: 'Doctor is currently unavailable' });
    }

    const parsed = new Date(date);
    const appointmentDate = new Date(
      Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate())
    );

    const clash = await Appointment.findOne({
      doctorId,
      date: appointmentDate,
      timeSlot,
      status: { $ne: 'cancelled' }
    });
    if (clash) {
      return res.status(409).json({
        success: false,
        message: 'This doctor already has an appointment in the selected date and time slot'
      });
    }

    const resolvedVisitType = visitType || 'in-person';
    const fee =
      resolvedVisitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointmentNo = 'MS' + Date.now() + Math.floor(100 + Math.random() * 900);

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date: appointmentDate,
      timeSlot,
      visitType: resolvedVisitType,
      fee,
      status: 'booked'
    });

    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot
    });

    res.status(201).json({ success: true, appointment });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/appointments/my
router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    res.status(200).json({ success: true, appointments });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/appointments/doctor
router.get('/doctor', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }

    const doctor = await Doctor.findOne({ name: user.name });
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }

    const appointments = await Appointment.find({ doctorId: doctor._id })
      .sort({ date: 1, timeSlot: 1 })
      .populate('patientId', 'name phone');

    res.status(200).json({ success: true, appointments });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/cancel
router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments'
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only booked appointments can be cancelled'
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    res.status(200).json({ success: true, appointment });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/appointments/:id/status
router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    const expectedNext = NEXT_STATUS[appointment.status];
    if (!expectedNext) {
      return res.status(400).json({
        success: false,
        message: `Cannot move appointment forward from ${appointment.status}`
      });
    }

    const { status } = req.body;
    if (!status || status !== expectedNext) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from ${appointment.status} to ${status || 'none'}. Next status must be ${expectedNext}`
      });
    }

    appointment.status = expectedNext;
    await appointment.save();
    await appointment.populate('patientId', 'name phone');

    res.status(200).json({ success: true, appointment });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
