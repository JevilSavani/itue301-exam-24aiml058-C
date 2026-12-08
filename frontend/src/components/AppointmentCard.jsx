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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <strong>#{appointmentNo}</strong>
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
        </div>
        <span className="pill" style={{ backgroundColor: badgeColor }}>
          {status}
        </span>
      </div>

      <p style={{ margin: '10px 0 4px' }}>
        <strong>Doctor:</strong> {doctorName}
      </p>
      <p style={{ margin: '4px 0' }}>
        <strong>Date:</strong> {formatDate(date)} | <strong>Slot:</strong> {timeSlot}
      </p>
      <p style={{ margin: '4px 0' }}>
        <strong>Visit Type:</strong> {visitType} | <strong>Fee:</strong> ₹{fee}
      </p>

      {status === 'booked' && (
        <div style={{ marginTop: '12px' }}>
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
