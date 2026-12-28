import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Users, Stethoscope, Calendar, CalendarOff, DollarSign, AlertTriangle, ArrowRight } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { StatCard } from '../../components/StatCard';
import { api, formatCurrency } from '../../api/client';
import { useToast } from '../../components/Toast';

const PIE_COLORS = ['#0f766e', '#059669', '#dc2626', '#4f46e5', '#d97706'];

export function AdminDashboard() {
  const [data, setData] = useState(null);
  const toast = useToast();

  useEffect(() => {
    api.getAdminDashboard().then(setData).catch((err) => toast.error(err.message));
  }, []);

  if (!data) {
    return (
      <Layout title="Super Admin Analytics" subtitle="Loading live hospital metrics...">
        <div className="card empty-state">Loading dashboard analytics...</div>
      </Layout>
    );
  }

  const pieData = Object.entries(data.appointmentsByStatus || {})
    .filter(([, count]) => count > 0)
    .map(([status, value]) => ({ name: status.replace(/_/g, ' '), value }));

  return (
    <Layout
      title="Hospital Operations Dashboard"
      subtitle="Live department visits, doctor workload, revenue, and leave approvals."
      actions={
        <Link to="/admin/leaves" className="btn btn-primary btn-sm">
          <CalendarOff size={15} /> Review Leaves ({data.pendingLeaves})
        </Link>
      }
    >
      {(data.pendingLeaves > 0 || data.needsRescheduleCount > 0) && (
        <div className="alert alert-warning mb-3" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="flex-gap">
            <AlertTriangle size={18} />
            <span>
              <strong>Action Required:</strong> {data.pendingLeaves} pending leave request(s) and{' '}
              {data.needsRescheduleCount} appointment(s) flagged for rescheduling.
            </span>
          </div>
          <div className="flex-gap">
            {data.pendingLeaves > 0 && (
              <Link to="/admin/leaves" className="btn btn-secondary btn-sm">Leaves Queue</Link>
            )}
            {data.needsRescheduleCount > 0 && (
              <Link to="/admin/appointments" className="btn btn-secondary btn-sm">Reschedule Visits</Link>
            )}
          </div>
        </div>
      )}

      <div className="grid-4 mb-3">
        <StatCard
          label="Total Revenue"
          value={formatCurrency(data.totalRevenue)}
          hint={`${formatCurrency(data.pendingRevenue)} pending`}
          icon={DollarSign}
          iconBg="#ecfdf5"
          iconColor="#059669"
        />
        <StatCard
          label="Total Visits"
          value={data.totalAppointments}
          hint={`${data.todayAppointments} scheduled today`}
          icon={Calendar}
          iconBg="#f0f9ff"
          iconColor="#0284c7"
        />
        <StatCard
          label="Active Doctors"
          value={data.totalDoctors}
          hint={`${data.totalPatients} registered patients`}
          icon={Stethoscope}
          iconBg="#eef2ff"
          iconColor="#4f46e5"
        />
        <StatCard
          label="Pending Leaves"
          value={data.pendingLeaves}
          hint={`${data.needsRescheduleCount} visit(s) need reschedule`}
          icon={CalendarOff}
          iconBg="#fffbeb"
          iconColor="#b45309"
        />
      </div>

      <div className="grid-2 mb-3">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Visits by Department</h3>
              <p className="card-subtitle">Total vs completed appointments per clinical unit</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 280 }}>
            <ResponsiveContainer>
              <BarChart data={data.departmentStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="departmentName" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="totalAppointments" name="Total Visits" fill="#0f766e" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completedAppointments" name="Completed" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Appointment Status Breakdown</h3>
              <p className="card-subtitle">Distribution across lifecycle stages</p>
            </div>
          </div>
          <div style={{ width: '100%', height: 280, display: 'flex', alignItems: 'center' }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={95}
                  innerRadius={52}
                  label={({ name, value }) => `${name} (${value})`}
                >
                  {pieData.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card mb-3">
        <div className="card-header">
          <div>
            <h3 className="card-title">Doctor Visits & Performance</h3>
            <p className="card-subtitle">Per-clinician visit volume, leave usage, and generated revenue</p>
          </div>
          <Link to="/admin/doctors" className="btn btn-ghost btn-sm">
            Manage Doctors <ArrowRight size={14} />
          </Link>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Doctor</th>
                <th>Department</th>
                <th>Total Visits</th>
                <th>Completed</th>
                <th>Upcoming</th>
                <th>Leave Days Used</th>
                <th>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {data.doctorStats.map((doc) => (
                <tr key={doc.doctorId}>
                  <td className="font-semibold">{doc.doctorName}</td>
                  <td>{doc.departmentName}</td>
                  <td>{doc.totalAppointments}</td>
                  <td>{doc.completedAppointments}</td>
                  <td>{doc.upcomingAppointments}</td>
                  <td>{doc.leaveDaysUsed}</td>
                  <td className="font-bold">{formatCurrency(doc.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Department Revenue Summary</h3>
        </div>
        <div style={{ width: '100%', height: 240 }}>
          <ResponsiveContainer>
            <BarChart data={data.departmentStats}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="departmentName" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v) => formatCurrency(v)} />
              <Bar dataKey="revenue" name="Revenue ($)" fill="#059669" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Layout>
  );
}
