import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { Badge } from '../../components/Badge';
import { Modal } from '../../components/Modal';
import { api, formatCurrency } from '../../api/client';
import { useToast } from '../../components/Toast';

export function AdminCatalog() {
  const [departments, setDepartments] = useState([]);
  const [treatments, setTreatments] = useState([]);
  const [deptModal, setDeptModal] = useState(false);
  const [treatModal, setTreatModal] = useState(false);

  const [deptForm, setDeptForm] = useState({ name: '', description: '', floor: 'Floor 1 - Wing A', icon: 'Stethoscope' });
  const [treatForm, setTreatForm] = useState({ departmentId: '', name: '', description: '', baseCost: 120, durationMinutes: 30 });
  const toast = useToast();

  const load = () => {
    Promise.all([api.getDepartments(), api.getTreatments()])
      .then(([d, t]) => {
        setDepartments(d);
        setTreatments(t);
      })
      .catch((err) => toast.error(err.message));
  };

  useEffect(() => { load(); }, []);

  const handleCreateDept = async (e) => {
    e.preventDefault();
    try {
      await api.createDepartment(deptForm);
      toast.success('Department created');
      setDeptModal(false);
      setDeptForm({ name: '', description: '', floor: 'Floor 1 - Wing A', icon: 'Stethoscope' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCreateTreat = async (e) => {
    e.preventDefault();
    try {
      await api.createTreatment({
        ...treatForm,
        departmentId: Number(treatForm.departmentId),
        baseCost: Number(treatForm.baseCost),
        durationMinutes: Number(treatForm.durationMinutes),
      });
      toast.success('Treatment added');
      setTreatModal(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteTreat = async (id) => {
    if (!window.confirm('Delete this treatment from catalog?')) return;
    try {
      await api.deleteTreatment(id);
      toast.success('Treatment deleted');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <Layout
      title="Departments & Treatment Catalog"
      subtitle="Manage clinical units and standardized procedure pricing."
      actions={
        <div className="flex-gap">
          <button className="btn btn-secondary btn-sm" onClick={() => setDeptModal(true)}>
            <Plus size={14} /> Add Department
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => {
              setTreatForm({ departmentId: departments[0]?.id || '', name: '', description: '', baseCost: 120, durationMinutes: 30 });
              setTreatModal(true);
            }}
          >
            <Plus size={14} /> Add Treatment
          </button>
        </div>
      }
    >
      <div className="grid-3 mb-3">
        {departments.map((d) => (
          <div key={d.id} className="card">
            <div className="flex-between">
              <div className="font-bold">{d.name}</div>
              <Badge status="INFO">{d.doctorCount} doctors</Badge>
            </div>
            <p className="text-sm text-muted mt-1">{d.description}</p>
            <div className="text-xs text-muted mt-2">{d.floor}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Treatments ({treatments.length})</h3>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Treatment</th>
                <th>Department</th>
                <th>Duration</th>
                <th>Cost</th>
                <th>Description</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {treatments.map((t) => (
                <tr key={t.id}>
                  <td className="font-semibold">{t.name}</td>
                  <td><Badge status="INFO">{t.departmentName}</Badge></td>
                  <td>{t.durationMinutes} min</td>
                  <td className="font-bold">{formatCurrency(t.baseCost)}</td>
                  <td className="text-sm text-muted">{t.description}</td>
                  <td>
                    <button className="btn btn-ghost btn-sm" style={{ color: '#dc2626' }} onClick={() => handleDeleteTreat(t.id)}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={deptModal}
        title="Add Department"
        onClose={() => setDeptModal(false)}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setDeptModal(false)}>Cancel</button>
            <button className="btn btn-primary" form="dept-form" type="submit">Create Department</button>
          </>
        }
      >
        <form id="dept-form" onSubmit={handleCreateDept}>
          <div className="form-group">
            <label>Department Name</label>
            <input required value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Floor / Location</label>
            <input value={deptForm.floor} onChange={(e) => setDeptForm({ ...deptForm, floor: e.target.value })} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Description</label>
            <textarea value={deptForm.description} onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })} />
          </div>
        </form>
      </Modal>

      <Modal
        open={treatModal}
        title="Add Treatment"
        onClose={() => setTreatModal(false)}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setTreatModal(false)}>Cancel</button>
            <button className="btn btn-primary" form="treat-form" type="submit">Add Treatment</button>
          </>
        }
      >
        <form id="treat-form" onSubmit={handleCreateTreat}>
          <div className="form-group">
            <label>Department</label>
            <select required value={treatForm.departmentId} onChange={(e) => setTreatForm({ ...treatForm, departmentId: e.target.value })}>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Treatment Name</label>
            <input required value={treatForm.name} onChange={(e) => setTreatForm({ ...treatForm, name: e.target.value })} />
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>Cost ($)</label>
              <input type="number" step="0.01" min={1} required value={treatForm.baseCost} onChange={(e) => setTreatForm({ ...treatForm, baseCost: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Duration (min)</label>
              <input type="number" min={10} max={240} required value={treatForm.durationMinutes} onChange={(e) => setTreatForm({ ...treatForm, durationMinutes: e.target.value })} />
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Description</label>
            <textarea value={treatForm.description} onChange={(e) => setTreatForm({ ...treatForm, description: e.target.value })} />
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
