import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { Badge } from '../../components/Badge';
import { Modal } from '../../components/Modal';
import { api, formatDate } from '../../api/client';
import { useToast } from '../../components/Toast';

export function AdminLeaves() {
  const [leaves, setLeaves] = useState([]);
  const [filter, setFilter] = useState('PENDING');
  const [reviewing, setReviewing] = useState(null);
  const [decision, setDecision] = useState('APPROVED');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  const load = () => {
    api.getAdminLeaves().then(setLeaves).catch((err) => toast.error(err.message));
  };

  useEffect(() => { load(); }, []);

  const filtered = leaves.filter((l) => filter === 'ALL' || l.status === filter);

  const openReview = (leave, dec) => {
    setReviewing(leave);
    setDecision(dec);
    setComment('');
  };

  const handleReview = async () => {
    setSubmitting(true);
    try {
      await api.reviewLeave(reviewing.id, decision, comment);
      toast.success(
        decision === 'APPROVED'
          ? 'Leave approved. Any overlapping visits were flagged for rescheduling.'
          : 'Leave request rejected.'
      );
      setReviewing(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout
      title="Leave Approvals & Limits"
      subtitle="Enforce annual/monthly quotas and department coverage before approving time off."
    >
      <div className="mb-3">
        <div className="tabs">
          {['PENDING', 'APPROVED', 'REJECTED', 'ALL'].map((t) => (
            <button key={t} className={`tab-btn ${filter === t ? 'active' : ''}`} onClick={() => setFilter(t)}>
              {t} ({t === 'ALL' ? leaves.length : leaves.filter((l) => l.status === t).length})
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">No leave requests in this queue.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Doctor & Dept</th>
                  <th>Dates & Days</th>
                  <th>Type / Reason</th>
                  <th>Quota Used</th>
                  <th>Impacted Visits</th>
                  <th>Dept Overlap</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <div className="font-semibold">{l.doctorName}</div>
                      <div className="text-xs text-muted">{l.departmentName}</div>
                    </td>
                    <td>
                      <div className="font-semibold">{formatDate(l.startDate)} → {formatDate(l.endDate)}</div>
                      <div className="text-xs text-muted">{l.totalDays} day(s)</div>
                    </td>
                    <td>
                      <Badge status="NEUTRAL">{l.leaveType}</Badge>
                      <div className="text-xs text-muted mt-1">{l.reason}</div>
                    </td>
                    <td className="text-xs">
                      Annual: <strong>{l.doctorAnnualUsed}/{l.doctorAnnualLimit}</strong><br />
                      Month: <strong>{l.doctorMonthlyUsed}/{l.doctorMonthlyLimit}</strong>
                    </td>
                    <td>
                      {l.impactedAppointmentsCount > 0 ? (
                        <Badge status="PENDING">{l.impactedAppointmentsCount} visit(s)</Badge>
                      ) : (
                        <span className="text-xs text-muted">0 visits</span>
                      )}
                    </td>
                    <td>
                      {l.concurrentDeptLeaves > 0 ? (
                        <Badge status="REJECTED">{l.concurrentDeptLeaves} overlapping</Badge>
                      ) : (
                        <Badge status="APPROVED">Clear</Badge>
                      )}
                    </td>
                    <td><Badge status={l.status} /></td>
                    <td>
                      {l.status === 'PENDING' ? (
                        <div className="flex-gap">
                          <button className="btn btn-success btn-sm" onClick={() => openReview(l, 'APPROVED')}>
                            <CheckCircle2 size={13} /> Approve
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => openReview(l, 'REJECTED')}>
                            <XCircle size={13} /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted">{l.adminComment || `Reviewed by ${l.reviewedByName || 'Admin'}`}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={!!reviewing}
        title={reviewing ? `${decision === 'APPROVED' ? 'Approve' : 'Reject'} Leave — ${reviewing.doctorName}` : ''}
        onClose={() => setReviewing(null)}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setReviewing(null)}>Cancel</button>
            <button
              className={`btn ${decision === 'APPROVED' ? 'btn-success' : 'btn-danger'}`}
              disabled={submitting}
              onClick={handleReview}
            >
              {submitting ? 'Submitting...' : decision === 'APPROVED' ? 'Confirm Approval' : 'Confirm Rejection'}
            </button>
          </>
        }
      >
        {reviewing && (
          <div>
            {decision === 'APPROVED' && reviewing.impactedAppointmentsCount > 0 && (
              <div className="alert alert-warning mb-3">
                <AlertTriangle size={17} style={{ flexShrink: 0 }} />
                <div>
                  Approving will automatically flag <strong>{reviewing.impactedAppointmentsCount} booked appointment(s)</strong> as{' '}
                  <strong>NEEDS RESCHEDULE</strong> so you can reassign them immediately.
                </div>
              </div>
            )}
            <div className="text-sm mb-3">
              <strong>Dates:</strong> {formatDate(reviewing.startDate)} → {formatDate(reviewing.endDate)} ({reviewing.totalDays} days)<br />
              <strong>Reason:</strong> {reviewing.reason}
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Admin Comment / Coverage Plan</label>
              <textarea
                placeholder={decision === 'APPROVED' ? 'e.g. Approved. Dr. Rao covering OPD.' : 'e.g. Coverage limit exceeded during requested window.'}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
}
