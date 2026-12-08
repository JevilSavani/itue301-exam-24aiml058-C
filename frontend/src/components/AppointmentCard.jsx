const STATUS_COLORS = {
  booked: '#2563eb',
  'checked-in': '#0d9488',
  'in-consultation': '#ea580c',
  completed: '#16a34a',
  cancelled: '#6b7280'
};

function formatDate(dateValue) {
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return String(dateValue);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel
}) {
  const badgeColor = STATUS_COLORS[status] || '#6b7280';

  return (
    <div className="card">
      <div className="card-top">
        <div>
          <strong style={{ fontSize: '15px', color: '#102a43' }}>#{appointmentNo}</strong>
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
        </div>
        <span className="pill" style={{ backgroundColor: badgeColor }}>
          {status}
        </span>
      </div>

      <div className="card-datetime">
        Date: {formatDate(date)} &nbsp;|&nbsp; Time: {timeSlot}
      </div>

      <div className="card-meta">
        <span>
          <strong>Doctor:</strong> {doctorName}
        </span>
        <span>
          <strong>Visit Type:</strong> {visitType}
        </span>
        <span>
          <strong>Fee:</strong> ₹{fee}
        </span>
      </div>

      {status === 'booked' && (
        <div style={{ marginTop: '14px' }}>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
