import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  LayoutDashboard,
  Stethoscope,
  Calendar,
  FileText,
  CreditCard,
  Clock,
  CalendarOff,
  Users,
  BarChart3,
  ClipboardList,
  Layers,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const MENUS = {
  PATIENT: {
    label: 'Patient Portal',
    activeClass: 'active',
    items: [
      { to: '/patient', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/patient/doctors', label: 'Doctors & Booking', icon: Stethoscope },
      { to: '/patient/appointments', label: 'My Appointments', icon: Calendar },
      { to: '/patient/prescriptions', label: 'Prescriptions', icon: FileText },
      { to: '/patient/payments', label: 'Payments & Bills', icon: CreditCard },
    ],
  },
  DOCTOR: {
    label: 'Doctor Portal',
    activeClass: 'active-doctor',
    items: [
      { to: '/doctor', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/doctor/appointments', label: 'Appointments & Rx', icon: Calendar },
      { to: '/doctor/patients', label: 'Patient History', icon: Users },
      { to: '/doctor/schedule', label: 'Working Hours', icon: Clock },
      { to: '/doctor/leaves', label: 'Leave Requests', icon: CalendarOff },
    ],
  },
  ADMIN: {
    label: 'Super Admin',
    activeClass: 'active-admin',
    items: [
      { to: '/admin', label: 'Analytics Dashboard', icon: BarChart3, end: true },
      { to: '/admin/doctors', label: 'Manage Doctors', icon: Stethoscope },
      { to: '/admin/leaves', label: 'Leave Approvals', icon: CalendarOff },
      { to: '/admin/appointments', label: 'Reschedule & Visits', icon: ClipboardList },
      { to: '/admin/catalog', label: 'Depts & Treatments', icon: Layers },
    ],
  },
};

export function Layout({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const menu = MENUS[user?.role] || MENUS.PATIENT;
  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">
            <Activity size={21} />
          </div>
          <div style={{ flex: 1 }}>
            <div className="brand-name">MedNexus</div>
            <div className="brand-sub">{menu.label}</div>
          </div>
          <button
            className="mobile-menu-btn btn btn-ghost btn-sm"
            style={{ color: '#fff' }}
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {menu.items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `nav-item ${isActive ? menu.activeClass : ''}`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="avatar">{initials}</div>
            <div className="user-chip-info">
              <div className="user-chip-name">{user?.fullName}</div>
              <div className="user-chip-role">
                {user?.departmentName || user?.role}
              </div>
            </div>
          </div>
          <button className="btn btn-sm btn-sidebar-logout" onClick={handleLogout}>
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="flex-gap">
            <button
              className="mobile-menu-btn btn btn-secondary btn-sm"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={18} />
            </button>
            <div>
              <h1 className="topbar-title">{title}</h1>
              {subtitle && <p className="topbar-subtitle">{subtitle}</p>}
            </div>
          </div>
          <div className="flex-gap">{actions}</div>
        </header>
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
