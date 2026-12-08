import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled'
];

const VISIT_TYPE_OPTIONS = ['All', 'in-person', 'video'];

export default function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchAppointments() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/api/v1/appointments/my`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (res.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        if (!res.ok) {
          throw new Error('Fetch failed');
        }

        const data = await res.json();
        setAppointments(data.appointments || []);
      } catch (err) {
        setError('Unable to load your appointments. Please try again.');
      } finally {
        setLoading(false);
      }
    }

    fetchAppointments();
  }, [token, logout, navigate]);

  async function handleCancel(appointmentNo) {
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/appointments/${target._id}/cancel`, {
        method: 'PATCH',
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
        setError(data.message || 'Could not cancel appointment.');
        return;
      }

      setAppointments((prev) =>
        prev.map((item) => (item._id === data.appointment._id ? data.appointment : item))
      );
    } catch (err) {
      setError('Unable to cancel appointment. Please try again.');
    }
  }

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

  return (
    <div className="container">
      <div className="page-header">
        <h2 className="page-title">My Appointments</h2>
        <p className="page-subtitle">View your upcoming and past clinic visits.</p>
      </div>

      <div className="filters-row">
        <div className="form-group">
          <label htmlFor="statusFilter">Filter by Status</label>
          <select
            id="statusFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="visitTypeFilter">Filter by Visit Type</label>
          <select
            id="visitTypeFilter"
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            {VISIT_TYPE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && <p>Loading your appointments...</p>}
      {error && <div className="error-msg">{error}</div>}

      {!loading && !error && filteredAppointments.length === 0 && (
        <div className="card empty-state">
          You have no appointments to show right now. Please book a visit or adjust your filters.
        </div>
      )}

      {!loading &&
        filteredAppointments.map((appt) => (
          <AppointmentCard
            key={appt._id}
            appointmentNo={appt.appointmentNo}
            doctorName={appt.doctorId?.name || 'Unknown Doctor'}
            date={appt.date}
            timeSlot={appt.timeSlot}
            visitType={appt.visitType}
            status={appt.status}
            fee={appt.fee}
            onCancel={handleCancel}
          />
        ))}
    </div>
  );
}
