import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

export function RegisterPage() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    dateOfBirth: '',
    gender: 'Male',
    bloodGroup: 'O+',
    address: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const update = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        dateOfBirth: form.dateOfBirth || null,
      };
      await register(payload);
      toast.success('Patient account created successfully!');
      navigate('/patient');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-side">
        <Link to="/" className="flex-gap" style={{ gap: 10 }}>
          <div className="brand-mark"><Activity size={21} /></div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.15rem' }}>MedNexus</div>
            <div style={{ fontSize: '0.72rem', color: '#99f6e4', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Patient Registration
            </div>
          </div>
        </Link>
        <div>
          <h1 style={{ fontSize: '2.2rem', lineHeight: 1.2, marginBottom: 14 }}>
            Your health records and appointments, always in one place.
          </h1>
          <p style={{ color: '#cbd5e1', maxWidth: 420 }}>
            Register as a patient to browse specialists, book conflict-free slots, access digital
            prescriptions, and manage consultation payments effortlessly.
          </p>
        </div>
        <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
          Instant access — no approval wait required
        </div>
      </div>

      <div className="auth-form-wrap">
        <div className="auth-card" style={{ maxWidth: 540 }}>
          <h2 style={{ margin: '0 0 6px', fontSize: '1.5rem', fontWeight: 800 }}>Create Patient Account</h2>
          <p className="text-sm text-muted" style={{ marginTop: 0, marginBottom: 20 }}>
            Join MedNexus to book doctors and manage your medical history.
          </p>

          {error && <div className="alert alert-danger mb-3">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group full">
                <label>Full Name</label>
                <input required placeholder="Jordan Lee" value={form.fullName} onChange={(e) => update('fullName', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Email Address</label>
                <input type="email" required placeholder="jordan@example.com" value={form.email} onChange={(e) => update('email', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Password (min 6 chars)</label>
                <input type="password" minLength={6} required placeholder="••••••" value={form.password} onChange={(e) => update('password', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Phone Number</label>
                <input placeholder="+1-555-0199" value={form.phone} onChange={(e) => update('phone', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Date of Birth</label>
                <input type="date" value={form.dateOfBirth} onChange={(e) => update('dateOfBirth', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Gender</label>
                <select value={form.gender} onChange={(e) => update('gender', e.target.value)}>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="form-group">
                <label>Blood Group</label>
                <select value={form.bloodGroup} onChange={(e) => update('bloodGroup', e.target.value)}>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div className="form-group full">
                <label>Address</label>
                <input placeholder="Street, City, ZIP" value={form.address} onChange={(e) => update('address', e.target.value)} />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
              <UserPlus size={16} /> {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-sm text-muted mt-4" style={{ textAlign: 'center', marginBottom: 0 }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: '#0f766e', fontWeight: 600 }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
