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

function formatSummaryDate(isoDate) {
  if (!isoDate) return 'Not selected';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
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
    <div className="container" style={{ maxWidth: '600px' }}>
      <div className="page-header">
        <h2 className="page-title">Book a Clinic Visit</h2>
        <p className="page-subtitle">
          Select a doctor, date, and preferred time slot for your appointment.
        </p>
      </div>

      <div className="card">
        {error && <div className="error-msg">{error}</div>}
        {bookedNo && (
          <div className="success-msg">
            Booking confirmed. Your appointment number is <strong>{bookedNo}</strong>.
          </div>
        )}

        {loadingDoctors ? (
          <p>Loading available doctors...</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="section-step">
              <span className="section-label">1. Choose doctor</span>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="doctor">Doctor &amp; Speciality</label>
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
            </div>

            <div className="section-step">
              <span className="section-label">2. Choose date</span>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="date">Visit Date</label>
                <input
                  id="date"
                  type="date"
                  min={minDate}
                  value={date}
                  onChange={(e) => handleDateChange(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="section-step">
              <span className="section-label">3. Choose time</span>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="timeSlot">Morning Clinic Slot (IST)</label>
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
              {noSlotsLeftToday && (
                <div className="error-msg" style={{ marginTop: '10px', marginBottom: 0 }}>
                  No slots left for today
                </div>
              )}
            </div>

            <div className="section-step">
              <span className="section-label">4. Visit type</span>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label htmlFor="visitType">Consultation Mode (video visits are 20% less)</label>
                <select
                  id="visitType"
                  value={visitType}
                  onChange={(e) => setVisitType(e.target.value)}
                >
                  <option value="in-person">in-person</option>
                  <option value="video">video</option>
                </select>
              </div>
            </div>

            <div className="summary-box">
              <p className="summary-title">Visit Summary</p>
              <div className="summary-row">
                <span>Doctor</span>
                <strong>{selectedDoctor ? selectedDoctor.name : 'Not selected'}</strong>
              </div>
              <div className="summary-row">
                <span>Date</span>
                <strong>{formatSummaryDate(date)}</strong>
              </div>
              <div className="summary-row">
                <span>Time</span>
                <strong>{timeSlot || 'Not selected'}</strong>
              </div>
              <div className="summary-row">
                <span>Visit type</span>
                <strong>{visitType}</strong>
              </div>
              <div className="summary-fee">
                <span>Payable fee: ₹{payableFee}</span>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={submitting || noSlotsLeftToday}
            >
              {submitting ? 'Confirming booking...' : 'Confirm booking'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
