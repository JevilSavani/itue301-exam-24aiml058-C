import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const NEXT_STEP = {
  booked: { nextStatus: 'checked-in', label: 'Mark checked-in' },
  'checked-in': { nextStatus: 'in-consultation', label: 'Start consultation' },
  'in-consultation': { nextStatus: 'completed', label: 'Mark completed' }
};

function formatDate(dateValue) {
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return String(dateValue);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function DoctorPanel() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchDoctorAppointments() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/api/v1/appointments/doctor`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (res.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Unable to load doctor appointments.');
        }

        setAppointments(data.appointments || []);
      } catch (err) {
        setError(err.message || 'Unable to load doctor appointments.');
      } finally {
        setLoading(false);
      }
    }

    fetchDoctorAppointments();
  }, [token, logout, navigate]);

  async function handleStatusUpdate(appointmentId, nextStatus) {
    setError('');
    setUpdatingId(appointmentId);
    try {
      const res = await fetch(`${API_URL}/api/v1/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus })
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to update appointment status.');
        return;
      }

      setAppointments((prev) =>
        prev.map((item) => (item._id === data.appointment._id ? data.appointment : item))
      );
    } catch (err) {
      setError('Unable to update appointment status.');
    } finally {
      setUpdatingId('');
    }
  }

  return (
    <div className="container">
      <div className="page-header">
        <h2 className="page-title">Doctor Panel</h2>
        <p className="page-subtitle">Patient queue and visit status updates.</p>
      </div>

      {loading && <p>Loading scheduled appointments...</p>}
      {error && <div className="error-msg">{error}</div>}

      {!loading && !error && appointments.length === 0 && (
        <div className="card empty-state">No appointments scheduled for you right now.</div>
      )}

      {!loading &&
        appointments.map((appt) => {
          const step = NEXT_STEP[appt.status];
          return (
            <div key={appt._id} className="card">
              <div className="doctor-row">
                <div className="doctor-row-details">
                  <p>
                    <strong>#{appt.appointmentNo}</strong> &nbsp;·&nbsp;{' '}
                    <strong>Status:</strong> {appt.status}
                  </p>
                  <p>
                    <strong>Patient:</strong> {appt.patientId?.name || 'Unknown'} &nbsp;|&nbsp;{' '}
                    <strong>Phone:</strong> {appt.patientId?.phone || 'N/A'}
                  </p>
                  <p>
                    <strong>Date:</strong> {formatDate(appt.date)} &nbsp;|&nbsp;{' '}
                    <strong>Slot:</strong> {appt.timeSlot} &nbsp;|&nbsp;{' '}
                    <strong>Visit Type:</strong> {appt.visitType}
                  </p>
                </div>

                <div>
                  {step && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={updatingId === appt._id}
                      onClick={() => handleStatusUpdate(appt._id, step.nextStatus)}
                    >
                      {updatingId === appt._id ? 'Updating...' : step.label}
                    </button>
                  )}

                  {appt.status === 'completed' && (
                    <span className="locked-label">Completed (locked)</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
    </div>
  );
}
