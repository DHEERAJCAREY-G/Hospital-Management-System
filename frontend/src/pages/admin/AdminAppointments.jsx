import { useEffect, useState } from 'react';
import { CalendarClock, XCircle } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { Badge } from '../../components/Badge';
import { Modal } from '../../components/Modal';
import { api, formatCurrency, formatDate, formatTime } from '../../api/client';
import { useToast } from '../../components/Toast';

export function AdminAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [filter, setFilter] = useState('ALL');

  const [reschedAppt, setReschedAppt] = useState(null);
  const [targetDocId, setTargetDocId] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [availability, setAvailability] = useState(null);
  const [targetSlot, setTargetSlot] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toast = useToast();

  const load = () => {
    Promise.all([api.getAdminAppointments(), api.getAdminDoctors()])
      .then(([a, d]) => {
        setAppointments(a);
        setDoctors(d);
      })
      .catch((err) => toast.error(err.message));
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!reschedAppt || !targetDocId || !targetDate) return;
    setTargetSlot('');
    api.getAvailability(targetDocId, targetDate)
      .then(setAvailability)
      .catch(() => setAvailability(null));
  }, [reschedAppt, targetDocId, targetDate]);

  const openReschedule = (a) => {
    setReschedAppt(a);
    setTargetDocId(String(a.doctorId));
    setTargetDate(a.appointmentDate);
    setTargetSlot('');
    setNotes('Rescheduled by hospital administration');
  };

  const handleReschedule = async () => {
    if (!targetSlot) {
      toast.error('Please pick an available slot');
      return;
    }
    setSubmitting(true);
    try {
      await api.rescheduleAppointment(reschedAppt.id, {
        doctorId: Number(targetDocId),
        appointmentDate: targetDate,
        startTime: targetSlot,
        notes,
      });
      toast.success('Appointment rescheduled successfully!');
      setReschedAppt(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this appointment? Paid invoices will be refunded.')) return;
    try {
      await api.cancelAdminAppointment(id);
      toast.success('Appointment cancelled');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const filtered = appointments.filter((a) => filter === 'ALL' || a.status === filter);

  return (
    <Layout
      title="Reschedule & All Visits"
      subtitle="Reassign visits affected by doctor leave or adjust schedules across departments."
    >
      <div className="mb-3">
        <div className="tabs">
          {['ALL', 'NEEDS_RESCHEDULE', 'BOOKED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED'].map((t) => (
            <button key={t} className={`tab-btn ${filter === t ? 'active' : ''}`} onClick={() => setFilter(t)}>
              {t.replace(/_/g, ' ')} ({t === 'ALL' ? appointments.length : appointments.filter((a) => a.status === t).length})
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">No appointments match this status.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Patient</th>
                  <th>Doctor & Dept</th>
                  <th>Treatment</th>
                  <th>Fee / Pay</th>
                  <th>Status</th>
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
                      <div className="font-semibold">{a.patientName}</div>
                      <div className="text-xs text-muted">{a.patientEmail}</div>
                    </td>
                    <td>
                      <div className="font-semibold">{a.doctorName}</div>
                      <div className="text-xs text-muted">{a.departmentName}</div>
                    </td>
                    <td>
                      <div>{a.treatmentName}</div>
                      {a.notes && <div className="text-xs" style={{ color: '#b45309' }}>{a.notes}</div>}
                    </td>
                    <td>
                      <div className="font-semibold">{formatCurrency(a.fee)}</div>
                      <Badge status={a.paymentStatus} />
                    </td>
                    <td><Badge status={a.status} /></td>
                    <td>
                      <div className="flex-gap">
                        {!['COMPLETED', 'CANCELLED'].includes(a.status) && (
                          <>
                            <button className="btn btn-primary btn-sm" onClick={() => openReschedule(a)}>
                              <CalendarClock size={13} /> Reschedule
                            </button>
                            <button className="btn btn-ghost btn-sm" onClick={() => handleCancel(a.id)}>
                              <XCircle size={13} />
                            </button>
                          </>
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

      <Modal
        open={!!reschedAppt}
        title={reschedAppt ? `Reschedule Visit — ${reschedAppt.patientName}` : ''}
        onClose={() => setReschedAppt(null)}
        size="lg"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setReschedAppt(null)}>Cancel</button>
            <button className="btn btn-primary" disabled={!targetSlot || submitting} onClick={handleReschedule}>
              {submitting ? 'Updating...' : 'Confirm Reschedule'}
            </button>
          </>
        }
      >
        {reschedAppt && (
          <div>
            <div className="form-grid">
              <div className="form-group">
                <label>Assign Doctor</label>
                <select value={targetDocId} onChange={(e) => setTargetDocId(e.target.value)}>
                  {doctors.filter((d) => d.available).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName} ({d.departmentName})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>New Date</label>
                <input
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Select Available Time Slot</label>
              {availability?.onLeave ? (
                <div className="alert alert-warning">Selected doctor is on leave on this date. Pick another doctor or date.</div>
              ) : !availability?.workingDay ? (
                <div className="alert alert-info">{availability?.message || 'Doctor does not work on this day.'}</div>
              ) : (
                <div className="slots-grid">
                  {availability.slots.map((s) => (
                    <button
                      key={s.startTime}
                      type="button"
                      disabled={!s.available}
                      className={`slot-btn ${targetSlot === s.startTime ? 'selected' : ''}`}
                      onClick={() => setTargetSlot(s.startTime)}
                    >
                      {formatTime(s.startTime)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Admin Note (visible to patient & doctor)</label>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
}
