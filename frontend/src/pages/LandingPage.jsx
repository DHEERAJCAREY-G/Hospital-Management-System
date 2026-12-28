import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  HeartPulse,
  Brain,
  Bone,
  Baby,
  Sparkles,
  CalendarCheck,
  ShieldCheck,
  FileText,
  ArrowRight,
  Stethoscope,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

const ICON_MAP = {
  HeartPulse,
  Brain,
  Bone,
  Baby,
  Sparkles,
  Stethoscope,
};

const DEMO_ACCOUNTS = [
  { role: 'Patient', email: 'patient@mednexus.com', pass: 'patient123', color: '#5eead4', desc: 'Book visits, pay bills, view prescriptions' },
  { role: 'Doctor', email: 'dr.sharma@mednexus.com', pass: 'doctor123', color: '#a5b4fc', desc: 'Schedule, leave requests, write Rx' },
  { role: 'Super Admin', email: 'admin@mednexus.com', pass: 'admin123', color: '#fcd34d', desc: 'Manage doctors, approve leaves, analytics' },
];

export function LandingPage() {
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [loadingRole, setLoadingRole] = useState(null);

  useEffect(() => {
    api.getDepartments().then(setDepartments).catch(() => {});
    api.getDoctors().then(setDoctors).catch(() => {});
  }, []);

  const handleQuickDemo = async (acc) => {
    setLoadingRole(acc.role);
    try {
      const logged = await login(acc.email, acc.pass);
      toast.success(`Signed in as ${logged.fullName}`);
      navigate(logged.role === 'ADMIN' ? '/admin' : logged.role === 'DOCTOR' ? '/doctor' : '/patient');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoadingRole(null);
    }
  };

  const portalLink = user
    ? user.role === 'ADMIN' ? '/admin' : user.role === 'DOCTOR' ? '/doctor' : '/patient'
    : '/login';

  return (
    <div>
      <nav className="landing-nav">
        <div className="landing-nav-inner">
          <Link to="/" className="flex-gap" style={{ gap: 10 }}>
            <div className="brand-mark"><Activity size={20} /></div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.08rem', lineHeight: 1.1 }}>MedNexus</div>
              <div className="text-xs text-muted">Smart Hospital Platform</div>
            </div>
          </Link>
          <div className="flex-gap">
            {user ? (
              <Link to={portalLink} className="btn btn-primary btn-sm">
                Open My Portal <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">Sign In</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Patient Sign Up</Link>
              </>
            )}
          </div>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-inner">
          <div>
            <span className="badge" style={{ background: 'rgba(20,184,166,0.2)', color: '#5eead4', border: '1px solid rgba(94,234,212,0.3)' }}>
              Unified Healthcare Operations
            </span>
            <h1>One connected hospital platform for patients, doctors & admins.</h1>
            <p>
              Eliminate scheduling conflicts, slow leave approvals, and scattered records. Book smart
              time slots, manage digital prescriptions, enforce leave quotas, and monitor live
              hospital analytics from one sleek workspace.
            </p>
            <div className="flex-gap" style={{ gap: 12 }}>
              <Link to="/register" className="btn btn-lg" style={{ background: '#14b8a6', color: '#042f2e' }}>
                Book an Appointment <ArrowRight size={17} />
              </Link>
              <Link to="/login" className="btn btn-lg" style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', border: '1px solid rgba(255,255,255,0.2)' }}>
                Portal Login
              </Link>
            </div>
          </div>

          <div className="demo-card">
            <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>Instant Role-Based Demo Access</div>
            <div style={{ fontSize: '0.8rem', color: '#cbd5e1', marginTop: 4 }}>
              Jump straight into any portal with pre-seeded clinical data:
            </div>
            {DEMO_ACCOUNTS.map((acc) => (
              <div key={acc.role} className="demo-row">
                <div>
                  <div style={{ fontWeight: 700, color: acc.color, fontSize: '0.88rem' }}>{acc.role} Portal</div>
                  <div style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>{acc.desc}</div>
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: 2 }}>{acc.email}</div>
                </div>
                <button
                  className="btn btn-sm"
                  style={{ background: '#fff', color: '#0f172a' }}
                  disabled={loadingRole !== null}
                  onClick={() => handleQuickDemo(acc)}
                >
                  {loadingRole === acc.role ? 'Opening...' : 'Try Demo'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="grid-3">
          <div className="card">
            <div className="stat-icon" style={{ background: '#f0fdfa', color: '#0f766e', marginBottom: 12 }}>
              <CalendarCheck size={22} />
            </div>
            <h3 className="card-title">Conflict-Free Scheduling</h3>
            <p className="text-sm text-muted mt-1">
              Live slot availability automatically honors doctor working hours, existing bookings,
              patient overlaps, and approved leaves.
            </p>
          </div>
          <div className="card">
            <div className="stat-icon" style={{ background: '#eef2ff', color: '#4f46e5', marginBottom: 12 }}>
              <FileText size={22} />
            </div>
            <h3 className="card-title">Digital Prescriptions</h3>
            <p className="text-sm text-muted mt-1">
              Doctors issue structured medication regimens connected directly to patient history,
              ready for clean print or PDF export.
            </p>
          </div>
          <div className="card">
            <div className="stat-icon" style={{ background: '#fffbeb', color: '#b45309', marginBottom: 12 }}>
              <ShieldCheck size={22} />
            </div>
            <h3 className="card-title">Smart Leave Governance</h3>
            <p className="text-sm text-muted mt-1">
              Annual/monthly quotas and department coverage limits prevent understaffing and flag
              affected visits for rapid admin rescheduling.
            </p>
          </div>
        </div>
      </section>

      {departments.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <h2 className="section-title">Clinical Departments</h2>
          <p className="section-sub">Explore specialized care teams across MedNexus Medical Center.</p>
          <div className="grid-3">
            {departments.map((d) => {
              const Icon = ICON_MAP[d.icon] || Stethoscope;
              return (
                <div key={d.id} className="card">
                  <div className="flex-between">
                    <div className="stat-icon" style={{ background: '#f0fdfa', color: '#0f766e' }}>
                      <Icon size={20} />
                    </div>
                    <span className="badge badge-neutral">{d.doctorCount} Specialists</span>
                  </div>
                  <h3 className="card-title mt-2">{d.name}</h3>
                  <p className="text-sm text-muted mt-1">{d.description}</p>
                  <div className="text-xs text-muted mt-2">{d.floor}</div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {doctors.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <h2 className="section-title">Featured Specialists</h2>
          <p className="section-sub">Experienced clinicians ready for in-person and preventive consultations.</p>
          <div className="grid-3">
            {doctors.slice(0, 6).map((doc) => (
              <div key={doc.id} className="card">
                <div className="flex-gap">
                  <div className="avatar avatar-light" style={{ width: 44, height: 44 }}>
                    {doc.fullName.replace('Dr. ', '').split(' ').map((n) => n[0]).join('').slice(0, 2)}
                  </div>
                  <div>
                    <div className="font-bold">{doc.fullName}</div>
                    <div className="text-xs text-muted">{doc.departmentName} • {doc.experienceYears} yrs exp</div>
                  </div>
                </div>
                <p className="text-sm text-muted mt-2">{doc.bio}</p>
                <div className="flex-between mt-3">
                  <span className="font-bold" style={{ color: '#0f766e' }}>${Number(doc.consultationFee).toFixed(2)}</span>
                  <Link to="/login" className="btn btn-secondary btn-sm">Book Visit</Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <footer style={{ borderTop: '1px solid #e2e8f0', padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '0.84rem' }}>
        © 2026 MedNexus Smart Hospital Management System — End-to-End Prototype
      </footer>
    </div>
  );
}
