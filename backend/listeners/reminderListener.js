const appointmentEvents = require('../events/appointmentEvents');

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const startTs = new Date().toISOString();
    console.log(
      `[REMINDER] start ${startTs} | Appointment ${payload.appointmentNo} | ${payload.doctorName} | ${new Date(payload.date).toISOString().slice(0, 10)} ${payload.timeSlot}`
    );

    // Simulate 2-second SMS reminder without blocking HTTP response
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const doneTs = new Date().toISOString();
    console.log(
      `[REMINDER] done ${doneTs} | SMS reminder sent for ${payload.appointmentNo}`
    );
  } catch (err) {
    console.error('[REMINDER] error:', err.message);
  }
});

appointmentEvents.on('error', (err) => {
  console.error('[REMINDER] event error:', err.message);
});
