const STATUS_STYLES = {
  BOOKED: 'badge-info',
  RESCHEDULED: 'badge-indigo',
  COMPLETED: 'badge-success',
  CANCELLED: 'badge-danger',
  NEEDS_RESCHEDULE: 'badge-warning',

  PAID: 'badge-success',
  PENDING: 'badge-warning',
  REFUNDED: 'badge-neutral',

  APPROVED: 'badge-success',
  REJECTED: 'badge-danger',

  AVAILABLE: 'badge-success',
  UNAVAILABLE: 'badge-danger',
};

export function Badge({ status, children }) {
  const key = String(status || children || '').toUpperCase();
  const cls = STATUS_STYLES[key] || 'badge-neutral';
  const label = children || key.replace(/_/g, ' ');
  return <span className={`badge ${cls}`}>{label}</span>;
}
