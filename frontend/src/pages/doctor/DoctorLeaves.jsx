import { useEffect, useState } from 'react';
import { CalendarOff, Plus, AlertTriangle } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { StatCard } from '../../components/StatCard';
import { Badge } from '../../components/Badge';
import { Modal } from '../../components/Modal';
import { api, formatDate } from '../../api/client';
import { useToast } from '../../components/Toast';

export function DoctorLeaves() {
  const [leaves, setLeaves] = useState([]);
  const [quota, setQuota] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    startDate: '',
    endDate: '',
    leaveType: 'CASUAL',
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  const load = () => {
    Promise.all([api.getDoctorLeaves(), api.getDoctorLeaveQuota()])
      .then(([l, q]) => {
        setLeaves(l);
        setQuota(q);
      })
      .catch((err) => toast.error(err.message));
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.requestLeave(form);
      toast.success('Leave request submitted for Super Admin approval');
      setModalOpen(false);
      setForm({ startDate: '', endDate: '', leaveType: 'CASUAL', reason: '' });
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <Layout
      title="Leave Requests & Quotas"
      subtitle="Apply for time off while monitoring annual and monthly limits."
      actions={
        <button className="btn btn-indigo" onClick={() => setModalOpen(true)}>
          <Plus size={16} /> Apply for Leave
        </button>
      }
    >
      {quota && (
        <div className="grid-3 mb-3">
          <StatCard
            label="Annual Quota"
            value={`${quota.annualRemaining} / ${quota.annualLimit}`}
            hint={`${quota.annualUsed} day(s) used this year`}
            icon={CalendarOff}
            iconBg="#eef2ff"
            iconColor="#4f46e5"
          />
          <StatCard
            label="Monthly Quota"
            value={`${quota.monthlyRemaining} / ${quota.monthlyLimit}`}
            hint={`${quota.monthlyUsed} day(s) used this month`}
            icon={CalendarOff}
            iconBg="#f0fdfa"
            iconColor="#0f766e"
          />
          <StatCard
            label="Pending Requests"
            value={quota.pendingRequests}
            hint="Awaiting Super Admin review"
            icon={AlertTriangle}
            iconBg="#fffbeb"
            iconColor="#b45309"
          />
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Leave Request History</h3>
        </div>
        {leaves.length === 0 ? (
          <div className="empty-state">No leave requests submitted yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Dates</th>
                  <th>Days</th>
                  <th>Type</th>
                  <th>Reason</th>
                  <th>Impacted Visits</th>
                  <th>Status</th>
                  <th>Admin Comment</th>
                </tr>
              </thead>
              <tbody>
                {leaves.map((l) => (
                  <tr key={l.id}>
                    <td className="font-semibold">
                      {formatDate(l.startDate)} → {formatDate(l.endDate)}
                    </td>
                    <td>{l.totalDays}</td>
                    <td><Badge status="NEUTRAL">{l.leaveType}</Badge></td>
                    <td className="text-sm">{l.reason}</td>
                    <td>
                      {l.impactedAppointmentsCount > 0 ? (
                        <Badge status="PENDING">{l.impactedAppointmentsCount} visit(s)</Badge>
                      ) : (
                        <span className="text-xs text-muted">None</span>
                      )}
                    </td>
                    <td><Badge status={l.status} /></td>
                    <td className="text-xs text-muted">{l.adminComment || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        title="Submit Leave Request"
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn btn-indigo" form="leave-form" type="submit" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </>
        }
      >
        <form id="leave-form" onSubmit={handleSubmit}>
          <div className="alert alert-info mb-3">
            Requests are automatically checked against your annual/monthly quota. Any overlapping
            patient appointments are flagged for admin rescheduling once approved.
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>Start Date</label>
              <input type="date" required min={todayStr} value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div className="form-group">
              <label>End Date</label>
              <input type="date" required min={form.startDate || todayStr} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label>Leave Type</label>
            <select value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })}>
              <option value="CASUAL">Casual Leave</option>
              <option value="SICK">Sick Leave</option>
              <option value="ANNUAL">Annual Leave</option>
              <option value="EMERGENCY">Emergency Leave (bypasses monthly cap)</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Reason</label>
            <textarea required placeholder="Provide brief details for admin review..." value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
