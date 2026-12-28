import { useEffect, useState } from 'react';
import { FilePlus2, CheckCircle2, History, Plus, Trash2 } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { Badge } from '../../components/Badge';
import { Modal } from '../../components/Modal';
import { api, formatDate, formatTime } from '../../api/client';
import { useToast } from '../../components/Toast';

const emptyMed = () => ({ name: '', dosage: '', frequency: '', duration: '', instructions: '' });

export function DoctorAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [rxAppt, setRxAppt] = useState(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [medications, setMedications] = useState([emptyMed()]);
  const [submitting, setSubmitting] = useState(false);

  const [historyPatient, setHistoryPatient] = useState(null);
  const toast = useToast();

  const load = () => {
    api.getDoctorAppointments().then(setAppointments).catch((err) => toast.error(err.message));
  };

  useEffect(() => { load(); }, []);

  const todayStr = new Date().toISOString().split('T')[0];

  const filtered = appointments.filter((a) => {
    if (filter === 'TODAY') return a.appointmentDate === todayStr;
    if (filter === 'UPCOMING') return a.appointmentDate >= todayStr && ['BOOKED', 'RESCHEDULED', 'NEEDS_RESCHEDULE'].includes(a.status);
    if (filter === 'COMPLETED') return a.status === 'COMPLETED';
    return true;
  });

  const openRxModal = (appt) => {
    setRxAppt(appt);
    setDiagnosis('');
    setClinicalNotes('');
    setFollowUpDate('');
    setMedications([emptyMed()]);
  };

  const updateMed = (idx, field, val) => {
    setMedications((prev) => prev.map((m, i) => (i === idx ? { ...m, [field]: val } : m)));
  };

  const handleWriteRx = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.writePrescription({
        appointmentId: rxAppt.id,
        diagnosis,
        clinicalNotes,
        followUpDate: followUpDate || null,
        medications,
      });
      toast.success('Prescription issued and visit marked completed!');
      setRxAppt(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleComplete = async (id) => {
    try {
      await api.completeAppointment(id);
      toast.success('Appointment marked completed');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openHistory = async (patientId) => {
    try {
      const h = await api.getPatientHistory(patientId);
      setHistoryPatient(h);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <Layout
      title="Appointments & Prescriptions"
      subtitle="View daily and past visits, inspect patient history, and issue digital prescriptions."
    >
      <div className="mb-3">
        <div className="tabs">
          {['ALL', 'TODAY', 'UPCOMING', 'COMPLETED'].map((t) => (
            <button
              key={t}
              className={`tab-btn ${filter === t ? 'active' : ''}`}
              onClick={() => setFilter(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">No appointments found for this filter.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Patient</th>
                  <th>Treatment / Reason</th>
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
                      <div className="font-semibold">{a.patientName}</div>
                      <div className="text-xs text-muted">{a.patientBloodGroup ? `Blood: ${a.patientBloodGroup} • ` : ''}{a.patientPhone || a.patientEmail}</div>
                    </td>
                    <td>
                      <div className="font-semibold">{a.treatmentName}</div>
                      <div className="text-xs text-muted">{a.reason || 'General checkup'}</div>
                    </td>
                    <td><Badge status={a.status} /></td>
                    <td><Badge status={a.paymentStatus} /></td>
                    <td>
                      <div className="flex-gap">
                        <button className="btn btn-secondary btn-sm" onClick={() => openHistory(a.patientId)}>
                          <History size={13} /> History
                        </button>
                        {!a.hasPrescription && a.status !== 'CANCELLED' && (
                          <button className="btn btn-indigo btn-sm" onClick={() => openRxModal(a)}>
                            <FilePlus2 size={13} /> Write Rx
                          </button>
                        )}
                        {a.hasPrescription && <Badge status="APPROVED">Rx Issued</Badge>}
                        {['BOOKED', 'RESCHEDULED'].includes(a.status) && (
                          <button className="btn btn-success btn-sm" onClick={() => handleComplete(a.id)}>
                            <CheckCircle2 size={13} /> Complete
                          </button>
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

      {/* Write Prescription Modal */}
      <Modal
        open={!!rxAppt}
        title={rxAppt ? `Write Prescription for ${rxAppt.patientName}` : ''}
        onClose={() => setRxAppt(null)}
        size="lg"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setRxAppt(null)}>Cancel</button>
            <button className="btn btn-indigo" form="rx-form" type="submit" disabled={submitting}>
              {submitting ? 'Issuing Rx...' : 'Issue Prescription & Complete Visit'}
            </button>
          </>
        }
      >
        <form id="rx-form" onSubmit={handleWriteRx}>
          <div className="form-group">
            <label>Primary Diagnosis</label>
            <input required placeholder="e.g. Acute Viral Pharyngitis" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />
          </div>

          <div className="flex-between mb-2">
            <label style={{ margin: 0 }}>Medications</label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMedications((p) => [...p, emptyMed()])}>
              <Plus size={13} /> Add Medication
            </button>
          </div>

          {medications.map((m, i) => (
            <div key={i} className="card mb-2" style={{ padding: 12, background: '#f8fafc' }}>
              <div className="form-grid" style={{ gap: 8 }}>
                <input required placeholder="Medicine name" value={m.name} onChange={(e) => updateMed(i, 'name', e.target.value)} />
                <input required placeholder="Dosage (e.g. 500 mg)" value={m.dosage} onChange={(e) => updateMed(i, 'dosage', e.target.value)} />
                <input required placeholder="Frequency (e.g. Twice daily)" value={m.frequency} onChange={(e) => updateMed(i, 'frequency', e.target.value)} />
                <input required placeholder="Duration (e.g. 7 days)" value={m.duration} onChange={(e) => updateMed(i, 'duration', e.target.value)} />
              </div>
              <div className="flex-gap mt-2">
                <input placeholder="Instructions (e.g. Take after meals)" value={m.instructions} onChange={(e) => updateMed(i, 'instructions', e.target.value)} />
                {medications.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ color: '#dc2626' }}
                    onClick={() => setMedications((p) => p.filter((_, idx) => idx !== i))}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            </div>
          ))}

          <div className="form-grid mt-2">
            <div className="form-group">
              <label>Clinical Notes & Lifestyle Advice</label>
              <textarea placeholder="Rest, hydration, warning signs..." value={clinicalNotes} onChange={(e) => setClinicalNotes(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Follow-up Date (optional)</label>
              <input type="date" min={todayStr} value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} />
            </div>
          </div>
        </form>
      </Modal>

      {/* Patient History Modal */}
      <Modal
        open={!!historyPatient}
        title={historyPatient ? `Medical History — ${historyPatient.fullName}` : ''}
        onClose={() => setHistoryPatient(null)}
        size="lg"
        footer={<button className="btn btn-secondary" onClick={() => setHistoryPatient(null)}>Close</button>}
      >
        {historyPatient && (
          <div>
            <div className="card mb-3" style={{ background: '#f8fafc' }}>
              <div className="grid-3 text-sm">
                <div><strong>Email:</strong> {historyPatient.email}</div>
                <div><strong>Phone:</strong> {historyPatient.phone || '—'}</div>
                <div><strong>Blood Group:</strong> {historyPatient.bloodGroup || '—'}</div>
              </div>
            </div>
            <h4 className="card-title mb-2">Past Prescriptions ({historyPatient.prescriptions.length})</h4>
            {historyPatient.prescriptions.length === 0 ? (
              <div className="text-sm text-muted mb-3">No previous prescriptions on record.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} className="mb-3">
                {historyPatient.prescriptions.map((rx) => (
                  <div key={rx.id} className="card" style={{ padding: 14 }}>
                    <div className="flex-between">
                      <span className="font-bold">{rx.diagnosis}</span>
                      <span className="text-xs text-muted">{formatDate(rx.appointmentDate)}</span>
                    </div>
                    <div className="text-xs text-muted">{rx.doctorName} ({rx.departmentName})</div>
                    <ul style={{ margin: '8px 0 0', paddingLeft: 18 }} className="text-sm">
                      {rx.medications.map((m, idx) => (
                        <li key={idx}><strong>{m.name}</strong> {m.dosage} — {m.frequency} ({m.duration})</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
            <h4 className="card-title mb-2">All Visits ({historyPatient.appointments.length})</h4>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Date</th><th>Doctor</th><th>Treatment</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {historyPatient.appointments.map((a) => (
                    <tr key={a.id}>
                      <td>{formatDate(a.appointmentDate)}</td>
                      <td>{a.doctorName}</td>
                      <td>{a.treatmentName}</td>
                      <td><Badge status={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
}
