import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, FileText, CreditCard, Stethoscope, ArrowRight, AlertTriangle } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { StatCard } from '../../components/StatCard';
import { Badge } from '../../components/Badge';
import { api, formatCurrency, formatDate, formatTime } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export function PatientDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    Promise.all([
      api.getPatientAppointments(),
      api.getPatientPrescriptions(),
      api.getPatientPayments(),
    ]).then(([a, rx, p]) => {
      setAppointments(a);
      setPrescriptions(rx);
      setPayments(p);
    }).catch(() => {});
  }, []);

  const upcoming = appointments.filter(
    (a) => a.status === 'BOOKED' || a.status === 'RESCHEDULED' || a.status === 'NEEDS_RESCHEDULE'
  );
  const needsReschedule = appointments.filter((a) => a.status === 'NEEDS_RESCHEDULE');
  const pendingBills = payments.filter((p) => p.status === 'PENDING');
  const pendingAmount = pendingBills.reduce((sum, p) => sum + Number(p.amount), 0);

  return (
    <Layout
      title={`Welcome, ${user?.fullName}`}
      subtitle="Manage your appointments, medical prescriptions, and consultation bills."
      actions={
        <Link to="/patient/doctors" className="btn btn-primary">
          <Stethoscope size={16} /> Book Appointment
        </Link>
      }
    >
      {needsReschedule.length > 0 && (
        <div className="alert alert-warning mb-3">
          <AlertTriangle size={18} style={{ flexShrink: 0 }} />
          <div>
            <strong>Action notice:</strong> {needsReschedule.length} appointment(s) are flagged for
            rescheduling due to doctor leave. Our admin team is updating your slot.
          </div>
        </div>
      )}

      <div className="grid-4 mb-3">
        <StatCard
          label="Upcoming Visits"
          value={upcoming.length}
          hint={`${appointments.length} total visits`}
          icon={Calendar}
          iconBg="#f0fdfa"
          iconColor="#0f766e"
        />
        <StatCard
          label="Prescriptions"
          value={prescriptions.length}
          hint="Available to view & print"
          icon={FileText}
          iconBg="#eef2ff"
          iconColor="#4f46e5"
        />
        <StatCard
          label="Pending Balance"
          value={formatCurrency(pendingAmount)}
          hint={`${pendingBills.length} unpaid invoice(s)`}
          icon={CreditCard}
          iconBg="#fffbeb"
          iconColor="#b45309"
        />
        <StatCard
          label="Blood Group"
          value={user?.bloodGroup || '—'}
          hint={user?.phone || 'Profile active'}
          icon={Stethoscope}
          iconBg="#f0f9ff"
          iconColor="#0284c7"
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Upcoming Appointments</h3>
              <p className="card-subtitle">Your scheduled consultations</p>
            </div>
            <Link to="/patient/appointments" className="btn btn-ghost btn-sm">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <div className="empty-state">
              No upcoming appointments. <Link to="/patient/doctors" style={{ color: '#0f766e', fontWeight: 600 }}>Book one now.</Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {upcoming.slice(0, 4).map((a) => (
                <div
                  key={a.id}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 10,
                    padding: 14,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div>
                    <div className="font-bold">{a.doctorName}</div>
                    <div className="text-xs text-muted">
                      {a.departmentName} • {a.treatmentName}
                    </div>
                    <div className="text-sm font-semibold mt-1" style={{ color: '#0f766e' }}>
                      {formatDate(a.appointmentDate)} at {formatTime(a.startTime)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 5, alignItems: 'flex-end' }}>
                    <Badge status={a.status} />
                    <Badge status={a.paymentStatus} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Prescriptions</h3>
              <p className="card-subtitle">Issued by your attending doctors</p>
            </div>
            <Link to="/patient/prescriptions" className="btn btn-ghost btn-sm">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          {prescriptions.length === 0 ? (
            <div className="empty-state">No prescriptions issued yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {prescriptions.slice(0, 4).map((rx) => (
                <div
                  key={rx.id}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 10,
                    padding: 14,
                  }}
                >
                  <div className="flex-between">
                    <span className="font-bold">{rx.diagnosis}</span>
                    <span className="text-xs text-muted">{formatDate(rx.appointmentDate)}</span>
                  </div>
                  <div className="text-xs text-muted mt-1">
                    {rx.doctorName} • {rx.departmentName} • {rx.medications.length} medication(s)
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
