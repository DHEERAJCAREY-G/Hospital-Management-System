import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

const DEMOS = [
  { label: 'Patient', email: 'patient@mednexus.com', pass: 'patient123' },
  { label: 'Doctor', email: 'dr.sharma@mednexus.com', pass: 'doctor123' },
  { label: 'Admin', email: 'admin@mednexus.com', pass: 'admin123' },
];

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const submitCredentials = async (em, pw) => {
    setError('');
    setSubmitting(true);
    try {
      const user = await login(em, pw);
      toast.success(`Welcome back, ${user.fullName}`);
      navigate(user.role === 'ADMIN' ? '/admin' : user.role === 'DOCTOR' ? '/doctor' : '/patient');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitCredentials(email, password);
  };

  return (
    <div className="auth-page">
      <div className="auth-side">
        <Link to="/" className="flex-gap" style={{ gap: 10 }}>
          <div className="brand-mark"><Activity size={21} /></div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.15rem' }}>MedNexus</div>
            <div style={{ fontSize: '0.72rem', color: '#99f6e4', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Smart Hospital System
            </div>
          </div>
        </Link>
        <div>
          <h1 style={{ fontSize: '2.2rem', lineHeight: 1.2, marginBottom: 14 }}>
            Seamless care coordination across every portal.
          </h1>
          <p style={{ color: '#cbd5e1', maxWidth: 420 }}>
            Sign in with your Patient, Doctor, or Super Admin credentials to manage appointments,
            working schedules, leave approvals, prescriptions, and billing.
          </p>
        </div>
        <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
          Secured with JWT Role-Based Access Control (RBAC)
        </div>
      </div>

      <div className="auth-form-wrap">
        <div className="auth-card">
          <h2 style={{ margin: '0 0 6px', fontSize: '1.5rem', fontWeight: 800 }}>Sign in to MedNexus</h2>
          <p className="text-sm text-muted" style={{ marginTop: 0, marginBottom: 22 }}>
            Enter your account credentials or pick a quick demo role below.
          </p>

          {error && <div className="alert alert-danger mb-3">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                required
                placeholder="you@mednexus.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
              <LogIn size={16} /> {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-4" style={{ borderTop: '1px solid #e2e8f0', paddingTop: 16 }}>
            <div className="text-xs font-bold text-muted" style={{ textTransform: 'uppercase', marginBottom: 10 }}>
              Quick Demo Sign-In
            </div>
            <div className="grid-3" style={{ gap: 8 }}>
              {DEMOS.map((d) => (
                <button
                  key={d.label}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={submitting}
                  onClick={() => submitCredentials(d.email, d.pass)}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-sm text-muted mt-4" style={{ textAlign: 'center', marginBottom: 0 }}>
            New patient?{' '}
            <Link to="/register" style={{ color: '#0f766e', fontWeight: 600 }}>
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
