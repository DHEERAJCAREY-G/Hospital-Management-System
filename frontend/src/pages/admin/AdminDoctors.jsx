import { useEffect, useState } from 'react';
import { Plus, Edit3, Power } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { Badge } from '../../components/Badge';
import { Modal } from '../../components/Modal';
import { api, formatCurrency } from '../../api/client';
import { useToast } from '../../components/Toast';

const initialCreate = {
  fullName: '',
  email: '',
  password: '',
  phone: '',
  departmentId: '',
  specialization: '',
  qualification: '',
  experienceYears: 5,
  consultationFee: 120,
  roomNumber: '',
  bio: '',
  annualLeaveLimit: 15,
  monthlyLeaveLimit: 3,
};

export function AdminDoctors() {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(initialCreate);
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  const load = () => {
    Promise.all([api.getAdminDoctors(), api.getDepartments()])
      .then(([docs, depts]) => {
        setDoctors(docs);
        setDepartments(depts);
      })
      .catch((err) => toast.error(err.message));
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...initialCreate, departmentId: departments[0]?.id || '' });
    setModalOpen(true);
  };

  const openEdit = (doc) => {
    setEditing(doc);
    setForm({
      fullName: doc.fullName,
      phone: doc.phone || '',
      departmentId: doc.departmentId,
      specialization: doc.specialization,
      qualification: doc.qualification || '',
      experienceYears: doc.experienceYears,
      consultationFee: doc.consultationFee,
      roomNumber: doc.roomNumber || '',
      bio: doc.bio || '',
      annualLeaveLimit: doc.annualLeaveLimit,
      monthlyLeaveLimit: doc.monthlyLeaveLimit,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        departmentId: Number(form.departmentId),
        experienceYears: Number(form.experienceYears),
        consultationFee: Number(form.consultationFee),
        annualLeaveLimit: Number(form.annualLeaveLimit),
        monthlyLeaveLimit: Number(form.monthlyLeaveLimit),
      };
      if (editing) {
        await api.updateDoctor(editing.id, payload);
        toast.success('Doctor profile updated');
      } else {
        await api.createDoctor(payload);
        toast.success('Doctor added with default weekly schedule!');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAvailability = async (doc) => {
    try {
      await api.updateDoctor(doc.id, { available: !doc.available });
      toast.success(`${doc.fullName} marked ${!doc.available ? 'available' : 'unavailable'}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <Layout
      title="Manage Doctors"
      subtitle="Add specialists, edit consultation fees, and set individual leave limits."
      actions={
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Add Doctor
        </button>
      }
    >
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Doctor</th>
                <th>Department</th>
                <th>Specialty</th>
                <th>Room</th>
                <th>Fee</th>
                <th>Leave Limits</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((d) => (
                <tr key={d.id}>
                  <td>
                    <div className="font-semibold">{d.fullName}</div>
                    <div className="text-xs text-muted">{d.email}</div>
                  </td>
                  <td><Badge status="INFO">{d.departmentName}</Badge></td>
                  <td>
                    <div>{d.specialization}</div>
                    <div className="text-xs text-muted">{d.qualification} • {d.experienceYears} yrs</div>
                  </td>
                  <td>{d.roomNumber || '—'}</td>
                  <td className="font-bold">{formatCurrency(d.consultationFee)}</td>
                  <td className="text-xs">
                    {d.annualLeaveLimit}d / yr<br />
                    <span className="text-muted">{d.monthlyLeaveLimit}d / mo</span>
                  </td>
                  <td><Badge status={d.available ? 'AVAILABLE' : 'UNAVAILABLE'} /></td>
                  <td>
                    <div className="flex-gap">
                      <button className="btn btn-secondary btn-sm" onClick={() => openEdit(d)}>
                        <Edit3 size={13} /> Edit
                      </button>
                      <button className="btn btn-ghost btn-sm" onClick={() => toggleAvailability(d)}>
                        <Power size={13} /> {d.available ? 'Pause' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? `Edit ${editing.fullName}` : 'Add New Doctor'}
        onClose={() => setModalOpen(false)}
        size="lg"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" form="doctor-form" type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : editing ? 'Save Changes' : 'Create Doctor'}
            </button>
          </>
        }
      >
        <form id="doctor-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>Full Name</label>
              <input required placeholder="Dr. Maya Lin" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </div>
            {!editing && (
              <>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Temporary Password</label>
                  <input type="password" minLength={6} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                </div>
              </>
            )}
            <div className="form-group">
              <label>Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Department</label>
              <select required value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Specialization</label>
              <input required value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Qualification</label>
              <input placeholder="MD, DM" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Experience (Years)</label>
              <input type="number" min={0} required value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Consultation Fee ($)</label>
              <input type="number" step="0.01" min={1} required value={form.consultationFee} onChange={(e) => setForm({ ...form, consultationFee: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Room Number</label>
              <input value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Annual Leave Limit (days)</label>
              <input type="number" min={1} max={60} required value={form.annualLeaveLimit} onChange={(e) => setForm({ ...form, annualLeaveLimit: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Monthly Leave Limit (days)</label>
              <input type="number" min={1} max={15} required value={form.monthlyLeaveLimit} onChange={(e) => setForm({ ...form, monthlyLeaveLimit: e.target.value })} />
            </div>
            <div className="form-group full" style={{ marginBottom: 0 }}>
              <label>Short Bio</label>
              <textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
            </div>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
