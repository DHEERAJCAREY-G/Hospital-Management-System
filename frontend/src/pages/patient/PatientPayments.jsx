import { useEffect, useState } from 'react';
import { CreditCard, CheckCircle2, Smartphone, Landmark } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { StatCard } from '../../components/StatCard';
import { Badge } from '../../components/Badge';
import { Modal } from '../../components/Modal';
import { api, formatCurrency, formatDate, formatTime } from '../../api/client';
import { useToast } from '../../components/Toast';

const METHODS = [
  { id: 'CARD', label: 'Credit / Debit Card', icon: CreditCard, desc: 'Visa, Mastercard, RuPay' },
  { id: 'UPI', label: 'UPI / Instant Pay', icon: Smartphone, desc: 'PhonePe, GPay, BHIM' },
  { id: 'NETBANKING', label: 'Net Banking', icon: Landmark, desc: 'All major banks supported' },
];

export function PatientPayments() {
  const [payments, setPayments] = useState([]);
  const [paying, setPaying] = useState(null);
  const [method, setMethod] = useState('CARD');
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  const load = () => {
    api.getPatientPayments().then(setPayments).catch((err) => toast.error(err.message));
  };

  useEffect(() => { load(); }, []);

  const totalPaid = payments.filter((p) => p.status === 'PAID').reduce((s, p) => s + Number(p.amount), 0);
  const totalPending = payments.filter((p) => p.status === 'PENDING').reduce((s, p) => s + Number(p.amount), 0);

  const handlePay = async () => {
    setSubmitting(true);
    try {
      const updated = await api.payInvoice(paying.id, method);
      toast.success(`Payment successful! Ref: ${updated.transactionRef}`);
      setPaying(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout
      title="Payments & Invoices"
      subtitle="Settle consultation invoices and download payment references."
    >
      <div className="grid-3 mb-3">
        <StatCard label="Pending Balance" value={formatCurrency(totalPending)} icon={CreditCard} iconBg="#fffbeb" iconColor="#b45309" />
        <StatCard label="Total Paid" value={formatCurrency(totalPaid)} icon={CheckCircle2} iconBg="#ecfdf5" iconColor="#059669" />
        <StatCard label="Total Invoices" value={payments.length} icon={Landmark} iconBg="#f0f9ff" iconColor="#0284c7" />
      </div>

      <div className="card">
        {payments.length === 0 ? (
          <div className="empty-state">No invoices found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Doctor / Service</th>
                  <th>Visit Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Method / Ref</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="font-semibold">INV-{String(p.id).padStart(4, '0')}</td>
                    <td>
                      <div className="font-semibold">{p.doctorName}</div>
                      <div className="text-xs text-muted">{p.departmentName} • {p.treatmentName}</div>
                    </td>
                    <td>
                      <div>{formatDate(p.appointmentDate)}</div>
                      <div className="text-xs text-muted">{formatTime(p.startTime)}</div>
                    </td>
                    <td className="font-bold">{formatCurrency(p.amount)}</td>
                    <td><Badge status={p.status} /></td>
                    <td>
                      {p.transactionRef ? (
                        <div>
                          <div className="text-xs font-semibold">{p.paymentMethod}</div>
                          <div className="text-xs text-muted">{p.transactionRef}</div>
                        </div>
                      ) : '—'}
                    </td>
                    <td>
                      {p.status === 'PENDING' ? (
                        <button className="btn btn-primary btn-sm" onClick={() => setPaying(p)}>
                          Pay Now
                        </button>
                      ) : (
                        <span className="text-xs text-muted">{p.status === 'REFUNDED' ? 'Refunded' : 'Settled'}</span>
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
        open={!!paying}
        title="Simulated Checkout"
        onClose={() => setPaying(null)}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setPaying(null)}>Cancel</button>
            <button className="btn btn-success" disabled={submitting} onClick={handlePay}>
              {submitting ? 'Processing...' : `Pay ${paying ? formatCurrency(paying.amount) : ''}`}
            </button>
          </>
        }
      >
        {paying && (
          <div>
            <div className="alert alert-info mb-3">
              <div>
                <strong>Demo Payment Mode:</strong> No real card or bank credentials are charged.
                Selecting a method simulates instant confirmation with a transaction receipt.
              </div>
            </div>
            <div className="card mb-3" style={{ background: '#f8fafc' }}>
              <div className="flex-between">
                <div>
                  <div className="font-bold">{paying.treatmentName}</div>
                  <div className="text-xs text-muted">{paying.doctorName} • {formatDate(paying.appointmentDate)}</div>
                </div>
                <div className="font-bold" style={{ fontSize: '1.2rem', color: '#0f766e' }}>
                  {formatCurrency(paying.amount)}
                </div>
              </div>
            </div>
            <label style={{ display: 'block', marginBottom: 8 }}>Select Payment Method</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {METHODS.map(({ id, label, icon: Icon, desc }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMethod(id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: 12,
                    borderRadius: 10,
                    border: method === id ? '2px solid #0f766e' : '1px solid #cbd5e1',
                    background: method === id ? '#f0fdfa' : '#fff',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <Icon size={20} color={method === id ? '#0f766e' : '#475569'} />
                  <div>
                    <div className="font-semibold text-sm">{label}</div>
                    <div className="text-xs text-muted">{desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
}
