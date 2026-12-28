import { useEffect, useState } from 'react';
import { FileText, Printer, Calendar } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { Modal } from '../../components/Modal';
import { api, formatDate } from '../../api/client';
import { useToast } from '../../components/Toast';

export function PatientPrescriptions() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [selectedRx, setSelectedRx] = useState(null);
  const toast = useToast();

  useEffect(() => {
    api.getPatientPrescriptions().then(setPrescriptions).catch((err) => toast.error(err.message));
  }, []);

  return (
    <Layout
      title="My Prescriptions"
      subtitle="View and print digital prescriptions issued during your consultations."
    >
      {prescriptions.length === 0 ? (
        <div className="card empty-state">
          <FileText size={32} style={{ opacity: 0.4, marginBottom: 8 }} />
          <div>No prescriptions have been issued yet.</div>
        </div>
      ) : (
        <div className="grid-2">
          {prescriptions.map((rx) => (
            <div key={rx.id} className="card">
              <div className="flex-between">
                <span className="badge badge-indigo">Rx #{rx.id}</span>
                <span className="text-xs text-muted flex-gap">
                  <Calendar size={13} /> {formatDate(rx.appointmentDate)}
                </span>
              </div>
              <h3 className="card-title mt-2">{rx.diagnosis}</h3>
              <div className="text-sm text-muted mt-1">
                {rx.doctorName} • {rx.departmentName}
              </div>

              <div className="mt-3" style={{ borderTop: '1px solid #e2e8f0', paddingTop: 10 }}>
                <div className="text-xs font-bold text-muted" style={{ textTransform: 'uppercase', marginBottom: 6 }}>
                  Medications ({rx.medications.length})
                </div>
                {rx.medications.map((m, i) => (
                  <div key={i} className="flex-between text-sm" style={{ padding: '4px 0' }}>
                    <span className="font-semibold">{m.name} ({m.dosage})</span>
                    <span className="text-muted text-xs">{m.frequency} • {m.duration}</span>
                  </div>
                ))}
              </div>

              <div className="flex-between mt-3">
                <span className="text-xs text-muted">
                  {rx.followUpDate ? `Follow-up: ${formatDate(rx.followUpDate)}` : 'No follow-up set'}
                </span>
                <button className="btn btn-primary btn-sm" onClick={() => setSelectedRx(rx)}>
                  Open Full Rx
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={!!selectedRx}
        title={selectedRx ? `Digital Prescription #${selectedRx.id}` : ''}
        onClose={() => setSelectedRx(null)}
        size="lg"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setSelectedRx(null)}>Close</button>
            <button className="btn btn-primary" onClick={() => window.print()}>
              <Printer size={15} /> Print / Save PDF
            </button>
          </>
        }
      >
        {selectedRx && (
          <div className="rx-sheet">
            <div className="rx-header">
              <div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f766e' }}>MedNexus Medical Center</div>
                <div className="text-sm font-semibold mt-1">{selectedRx.doctorName}</div>
                <div className="text-xs text-muted">{selectedRx.doctorSpecialization} • {selectedRx.departmentName}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="font-bold">Rx #{selectedRx.id}</div>
                <div className="text-xs text-muted">Visit: {formatDate(selectedRx.appointmentDate)}</div>
                <div className="text-xs text-muted">Patient: {selectedRx.patientName}</div>
                {selectedRx.patientBloodGroup && (
                  <div className="text-xs text-muted">Blood Group: {selectedRx.patientBloodGroup}</div>
                )}
              </div>
            </div>

            <div className="mb-3">
              <div className="text-xs font-bold text-muted" style={{ textTransform: 'uppercase' }}>Diagnosis</div>
              <div className="font-bold" style={{ fontSize: '1.05rem' }}>{selectedRx.diagnosis}</div>
            </div>

            <div className="table-wrap mb-3">
              <table>
                <thead>
                  <tr>
                    <th>Medication</th>
                    <th>Dosage</th>
                    <th>Frequency</th>
                    <th>Duration</th>
                    <th>Instructions</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedRx.medications.map((m, idx) => (
                    <tr key={idx}>
                      <td className="font-semibold">{m.name}</td>
                      <td>{m.dosage}</td>
                      <td>{m.frequency}</td>
                      <td>{m.duration}</td>
                      <td className="text-muted text-sm">{m.instructions || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selectedRx.clinicalNotes && (
              <div className="alert alert-info mb-2">
                <div>
                  <strong>Clinical Notes:</strong> {selectedRx.clinicalNotes}
                </div>
              </div>
            )}

            {selectedRx.followUpDate && (
              <div className="text-sm mt-2">
                <strong>Recommended Follow-Up:</strong> {formatDate(selectedRx.followUpDate)}
              </div>
            )}
          </div>
        )}
      </Modal>
    </Layout>
  );
}
