import { useEffect, useState } from 'react';
import { Search, FileText } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { Badge } from '../../components/Badge';
import { api, formatDate } from '../../api/client';
import { useToast } from '../../components/Toast';

export function DoctorPatients() {
  const [patients, setPatients] = useState([]);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const toast = useToast();

  useEffect(() => {
    api.getDoctorPatients()
      .then((list) => {
        setPatients(list);
        if (list.length > 0) setSelected(list[0]);
      })
      .catch((err) => toast.error(err.message));
  }, []);

  const filtered = patients.filter(
    (p) =>
      p.fullName.toLowerCase().includes(search.toLowerCase()) ||
      p.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout
      title="Patient History Records"
      subtitle="Review consolidated visit timelines and prescriptions across departments."
    >
      <div className="grid-3" style={{ gridTemplateColumns: '320px 1fr' }}>
        <div className="card" style={{ padding: 14 }}>
          <div style={{ position: 'relative', marginBottom: 12 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: '#64748b' }} />
            <input
              style={{ paddingLeft: 32 }}
              placeholder="Search patient..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {filtered.map((p) => (
              <button
                key={p.patientId}
                onClick={() => setSelected(p)}
                style={{
                  border: selected?.patientId === p.patientId ? '1px solid #4f46e5' : '1px solid #e2e8f0',
                  background: selected?.patientId === p.patientId ? '#eef2ff' : '#fff',
                  borderRadius: 10,
                  padding: 12,
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <div className="font-bold text-sm">{p.fullName}</div>
                <div className="text-xs text-muted">{p.bloodGroup || 'Unknown'} • {p.appointments.length} visit(s)</div>
              </button>
            ))}
            {filtered.length === 0 && <div className="empty-state text-sm">No patients found.</div>}
          </div>
        </div>

        <div className="card">
          {!selected ? (
            <div className="empty-state">Select a patient to view medical history.</div>
          ) : (
            <div>
              <div className="flex-between mb-3" style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: 14 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.25rem' }}>{selected.fullName}</h2>
                  <div className="text-sm text-muted">{selected.email} • {selected.phone || 'No phone'}</div>
                </div>
                <div className="flex-gap">
                  <Badge status="INFO">Blood: {selected.bloodGroup || '—'}</Badge>
                  <Badge status="NEUTRAL">{selected.gender || '—'}</Badge>
                </div>
              </div>

              <h3 className="card-title mb-2 flex-gap"><FileText size={16} /> Prescriptions ({selected.prescriptions.length})</h3>
              {selected.prescriptions.length === 0 ? (
                <div className="text-sm text-muted mb-3">No prescriptions on file.</div>
              ) : (
                <div className="grid-2 mb-3">
                  {selected.prescriptions.map((rx) => (
                    <div key={rx.id} className="card" style={{ padding: 14, background: '#f8fafc' }}>
                      <div className="flex-between">
                        <span className="font-bold">{rx.diagnosis}</span>
                        <span className="text-xs text-muted">{formatDate(rx.appointmentDate)}</span>
                      </div>
                      <div className="text-xs text-muted mt-1">{rx.doctorName} • {rx.departmentName}</div>
                      <ul className="text-sm" style={{ margin: '8px 0 0', paddingLeft: 18 }}>
                        {rx.medications.map((m, i) => (
                          <li key={i}><strong>{m.name}</strong> {m.dosage} ({m.frequency}, {m.duration})</li>
                        ))}
                      </ul>
                      {rx.clinicalNotes && <div className="text-xs text-muted mt-2">Note: {rx.clinicalNotes}</div>}
                    </div>
                  ))}
                </div>
              )}

              <h3 className="card-title mb-2">Appointment Timeline ({selected.appointments.length})</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Date</th><th>Doctor & Dept</th><th>Treatment</th><th>Reason</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {selected.appointments.map((a) => (
                      <tr key={a.id}>
                        <td>{formatDate(a.appointmentDate)}</td>
                        <td>
                          <div className="font-semibold">{a.doctorName}</div>
                          <div className="text-xs text-muted">{a.departmentName}</div>
                        </td>
                        <td>{a.treatmentName}</td>
                        <td className="text-sm text-muted">{a.reason || '—'}</td>
                        <td><Badge status={a.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
