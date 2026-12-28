import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Users, CalendarOff, CheckCircle2, ArrowRight, Clock } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { StatCard } from '../../components/StatCard';
import { Badge } from '../../components/Badge';
import { api, formatDate, formatTime } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export function DoctorDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [quota, setQuota] = useState(null);
  const [patients, setPatients] = useState([]);

  useEffect(() => {
    Promise.all([
      api.getDoctorAppointments(),
      api.getDoctorLeaveQuota(),
      api.getDoctorPatients(),
    ]).then(([a, q, p]) => {
      setAppointments(a);
      setQuota(q);
      setPatients(p);
    }).catch(() => {});
  }, []);

  const todayStr = new Date().toISOString().split('T')[0];
  const todayAppts = appointments.filter(
    (a) => a.appointmentDate === todayStr && a.status !== 'CANCELLED'
  );
  const completedCount = appointments.filter((a) => a.status === 'COMPLETED').length;
  const upcoming = appointments.filter(
    (a) => a.appointmentDate >= todayStr && ['BOOKED', 'RESCHEDULED'].includes(a.status)
  );

  return (
    <Layout
      title={`Welcome, ${user?.fullName}`}
      subtitle={`${user?.departmentName || 'Clinical'} Portal — Today's schedule, patients & leave quota.`}
      actions={
        <Link to="/doctor/appointments" className="btn btn-indigo">
          <Calendar size={16} /> View Appointments
        </Link>
      }
    >
      <div className="grid-4 mb-3">
        <StatCard label="Today's Visits" value={todayAppts.length} hint="Active consultations today" icon={Clock} iconBg="#eef2ff" iconColor="#4f46e5" />
        <StatCard label="Upcoming Visits" value={upcoming.length} hint={`${completedCount} completed overall`} icon={CheckCircle2} iconBg="#ecfdf5" iconColor="#059669" />
        <StatCard label="My Patients" value={patients.length} hint="Records with history" icon={Users} iconBg="#f0f9ff" iconColor="#0284c7" />
        <StatCard
          label="Annual Leave Left"
          value={quota ? `${quota.annualRemaining}d` : '—'}
          hint={quota ? `${quota.monthlyRemaining}d left this month • ${quota.pendingRequests} pending` : ''}
          icon={CalendarOff}
          iconBg="#fffbeb"
          iconColor="#b45309"
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Upcoming Schedule</h3>
              <p className="card-subtitle">Next scheduled patient consultations</p>
            </div>
            <Link to="/doctor/appointments" className="btn btn-ghost btn-sm">
              Manage <ArrowRight size={14} />
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <div className="empty-state">No upcoming appointments scheduled.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {upcoming.slice(0, 5).map((a) => (
                <div
                  key={a.id}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 10,
                    padding: 13,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div className="font-bold">{a.patientName}</div>
                    <div className="text-xs text-muted">{a.treatmentName} • {a.reason || 'Consultation'}</div>
                    <div className="text-sm font-semibold mt-1" style={{ color: '#4f46e5' }}>
                      {formatDate(a.appointmentDate)} • {formatTime(a.startTime)}
                    </div>
                  </div>
                  <Badge status={a.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Leave Quota Snapshot</h3>
              <p className="card-subtitle">Enforced automatically by hospital policy</p>
            </div>
            <Link to="/doctor/leaves" className="btn btn-ghost btn-sm">
              Request <ArrowRight size={14} />
            </Link>
          </div>
          {quota ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <div className="flex-between text-sm mb-2">
                  <span className="font-semibold">Annual Leave Usage</span>
                  <span className="text-muted">{quota.annualUsed} / {quota.annualLimit} days</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${Math.min(100, (quota.annualUsed / Math.max(1, quota.annualLimit)) * 100)}%`,
                      background: '#4f46e5',
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="flex-between text-sm mb-2">
                  <span className="font-semibold">Monthly Leave Usage</span>
                  <span className="text-muted">{quota.monthlyUsed} / {quota.monthlyLimit} days</span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${Math.min(100, (quota.monthlyUsed / Math.max(1, quota.monthlyLimit)) * 100)}%`,
                      background: '#0f766e',
                    }}
                  />
                </div>
              </div>
              <div className="alert alert-info">
                <div>
                  <strong>{quota.pendingRequests}</strong> leave request(s) currently awaiting Super Admin review.
                </div>
              </div>
            </div>
          ) : (
            <div className="empty-state">Loading quota...</div>
          )}
        </div>
      </div>
    </Layout>
  );
}
