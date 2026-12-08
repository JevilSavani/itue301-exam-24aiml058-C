import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

function getIndiaNow() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(new Date());

  const map = {};
  for (const part of parts) {
    map[part.type] = part.value;
  }

  const hour = Number(map.hour) % 24;
  const minute = Number(map.minute);

  return {
    dateStr: `${map.year}-${map.month}-${map.day}`,
    minutes: hour * 60 + minute
  };
}

function isSlotPassed(slot, selectedDate, indiaNow) {
  if (!selectedDate || selectedDate !== indiaNow.dateStr) {
    return false;
  }
  const [slotHour, slotMinute] = slot.split(':').map(Number);
  return slotHour * 60 + slotMinute <= indiaNow.minutes;
}

export default function BookAppointmentPage() {
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');
  const [error, setError] = useState('');
  const [bookedNo, setBookedNo] = useState('');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const indiaNow = getIndiaNow();
  const minDate = indiaNow.dateStr;

  useEffect(() => {
    async function loadDoctors() {
      setLoadingDoctors(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/api/v1/doctors`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Unable to load doctors');
        }
        const list = data.doctors || [];
        setDoctors(list);
        const firstAvailable = list.find((d) => d.isAvailable) || list[0];
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        }
      } catch (err) {
        setError(err.message || 'Unable to load doctors');
      } finally {
        setLoadingDoctors(false);
      }
    }
    loadDoctors();
  }, []);

  useEffect(() => {
    if (timeSlot && isSlotPassed(timeSlot, date, indiaNow)) {
      setTimeSlot('');
    }
  }, [date, timeSlot, indiaNow.dateStr, indiaNow.minutes]);

  // Derive payable fee during render (never stored in state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const noSlotsLeftToday =
    date === indiaNow.dateStr && TIME_SLOTS.every((slot) => isSlotPassed(slot, date, indiaNow));

  function handleDateChange(newDate) {
    setDate(newDate);
    if (timeSlot && isSlotPassed(timeSlot, newDate, indiaNow)) {
      setTimeSlot('');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBookedNo('');

    if (date < minDate) {
      setError('Appointment date cannot be in the past.');
      return;
    }

    if (!timeSlot || isSlotPassed(timeSlot, date, indiaNow)) {
      setTimeSlot('');
      setError('Please select a valid upcoming time slot.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          doctorId,
          date,
          timeSlot,
          visitType
        })
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Booking failed');
        return;
      }

      setBookedNo(data.appointment?.appointmentNo || '');
    } catch (err) {
      setError('Unable to submit booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container" style={{ maxWidth: '540px' }}>
      <div className="card">
        <h2>Book Appointment</h2>
        {error && <div className="error-msg">{error}</div>}
        {bookedNo && (
          <div className="success-msg">
            Appointment booked successfully! Appointment No: <strong>{bookedNo}</strong>
          </div>
        )}

        {loadingDoctors ? (
          <p>Loading doctors...</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="doctor">Doctor</label>
              <select
                id="doctor"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name} ({doc.specialization}) - ₹{doc.consultationFee}
                    {!doc.isAvailable ? ' [Unavailable]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="date">Date</label>
              <input
                id="date"
                type="date"
                min={minDate}
                value={date}
                onChange={(e) => handleDateChange(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="timeSlot">Time Slot</label>
              <select
                id="timeSlot"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                required
              >
                <option value="">-- Select a time slot --</option>
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot} disabled={isSlotPassed(slot, date, indiaNow)}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            {noSlotsLeftToday && <div className="error-msg">No slots left for today</div>}

            <div className="form-group">
              <label htmlFor="visitType">Visit Type</label>
              <select
                id="visitType"
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
              >
                <option value="in-person">in-person</option>
                <option value="video">video</option>
              </select>
            </div>

            <p style={{ fontSize: '16px', fontWeight: 'bold' }}>
              Payable fee: ₹{payableFee}
            </p>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || noSlotsLeftToday}
            >
              {submitting ? 'Booking...' : 'Book Appointment'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
