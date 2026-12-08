const EventEmitter = require('events');

class AppointmentEvents extends EventEmitter {}

// Export one shared instance across the backend process
module.exports = new AppointmentEvents();
