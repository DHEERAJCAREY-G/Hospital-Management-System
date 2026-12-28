import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, XCircle, Stethoscope } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { Badge } from '../../components/Badge';
import { api, formatCurrency, formatDate, formatTime } from '../../api/client';
import { useToast } from '../../components/Toast';

export function PatientAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const toast = useToast();

  const load = () => {
    api.getPatientAppointments().then(setAppointments).catch((err) => toast.error(err.message));
  };

  useEffect(() => { load(); }, []);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this appointment? Paid invoices will be automatically refunded.')) return;
    try {
      await api.cancelPatientAppointment(id);
      toast.success('Appointment cancelled');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const filtered = appointments.filter((a) => {
    if (filter === 'UPCOMING') return ['BOOKED', 'RESCHEDULED', 'NEEDS_RESCHEDULE'].includes(a.status);
    if (filter === 'COMPLETED') return a.status === 'COMPLETED';
    if (filter === 'CANCELLED') return a.status === 'CANCELLED';
    return true;
  });

  return (
    <Layout
      title="My Appointments"
      subtitle="Track upcoming consultations, status changes, and past visits."
      actions={
        <Link to="/patient/doctors" className="btn btn-primary btn-sm">
          <Stethoscope size={15} /> Book New Visit
        </Link>
      }
    >
      <div className="mb-3">
        <div className="tabs">
          {['ALL', 'UPCOMING', 'COMPLETED', 'CANCELLED'].map((tab) => (
            <button
              key={tab}
              className={`tab-btn ${filter === tab ? 'active' : ''}`}
              onClick={() => setFilter(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">No appointments match this filter.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Doctor & Dept</th>
                  <th>Treatment</th>
                  <th>Fee</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <div className="font-semibold">{formatDate(a.appointmentDate)}</div>
                      <div className="text-xs text-muted">{formatTime(a.startTime)} – {formatTime(a.endTime)}</div>
                    </td>
                    <td>
                      <div className="font-semibold">{a.doctorName}</div>
                      <div className="text-xs text-muted">{a.departmentName} • Room {a.roomNumber}</div>
                    </td>
                    <td>
                      <div>{a.treatmentName}</div>
                      {a.notes && <div className="text-xs" style={{ color: '#b45309' }}>{a.notes}</div>}
                    </td>
                    <td className="font-semibold">{formatCurrency(a.fee)}</td>
                    <td><Badge status={a.status} /></td>
                    <td><Badge status={a.paymentStatus} /></td>
                    <td>
                      <div className="flex-gap">
                        {a.paymentStatus === 'PENDING' && a.status !== 'CANCELLED' && (
                          <Link to="/patient/payments" className="btn btn-primary btn-sm">
                            <CreditCard size={13} /> Pay
                          </Link>
                        )}
                        {['BOOKED', 'RESCHEDULED', 'NEEDS_RESCHEDULE'].includes(a.status) && (
                          <button className="btn btn-secondary btn-sm" onClick={() => handleCancel(a.id)}>
                            <XCircle size={13} /> Cancel
                          </button>
                        )}
                        {a.hasPrescription && (
                          <Link to="/patient/prescriptions" className="btn btn-ghost btn-sm">
                            View Rx
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
