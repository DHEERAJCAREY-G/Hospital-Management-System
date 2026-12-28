import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { api } from '../../api/client';
import { useToast } from '../../components/Toast';

const DAY_ORDER = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

export function DoctorSchedule() {
  const [schedules, setSchedules] = useState([]);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    api.getDoctorSchedule()
      .then((list) => {
        const sorted = [...list].sort(
          (a, b) => DAY_ORDER.indexOf(a.dayOfWeek) - DAY_ORDER.indexOf(b.dayOfWeek)
        );
        setSchedules(
          sorted.map((s) => ({
            ...s,
            startTime: s.startTime.slice(0, 5),
            endTime: s.endTime.slice(0, 5),
          }))
        );
      })
      .catch((err) => toast.error(err.message));
  }, []);

  const updateRow = (day, field, value) => {
    setSchedules((prev) =>
      prev.map((s) => (s.dayOfWeek === day ? { ...s, [field]: value } : s))
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = schedules.map((s) => ({
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
        slotDurationMinutes: Number(s.slotDurationMinutes),
        working: s.working,
      }));
      await api.updateDoctorSchedule(payload);
      toast.success('Weekly working hours updated! New booking slots reflect immediately.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout
      title="Working Hours & Slot Rules"
      subtitle="Configure your weekly availability and consultation slot length."
      actions={
        <button className="btn btn-indigo" disabled={saving} onClick={handleSave}>
          <Save size={16} /> {saving ? 'Saving...' : 'Save Schedule'}
        </button>
      }
    >
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Day</th>
                <th>Status</th>
                <th>Start Time</th>
                <th>End Time</th>
                <th>Slot Duration</th>
              </tr>
            </thead>
            <tbody>
              {schedules.map((s) => (
                <tr key={s.dayOfWeek}>
                  <td className="font-bold">{s.dayOfWeek}</td>
                  <td>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', margin: 0 }}>
                      <input
                        type="checkbox"
                        style={{ width: 'auto' }}
                        checked={s.working}
                        onChange={(e) => updateRow(s.dayOfWeek, 'working', e.target.checked)}
                      />
                      <span>{s.working ? 'Working' : 'Day Off'}</span>
                    </label>
                  </td>
                  <td>
                    <input
                      type="time"
                      disabled={!s.working}
                      value={s.startTime}
                      onChange={(e) => updateRow(s.dayOfWeek, 'startTime', e.target.value)}
                      style={{ maxWidth: 150 }}
                    />
                  </td>
                  <td>
                    <input
                      type="time"
                      disabled={!s.working}
                      value={s.endTime}
                      onChange={(e) => updateRow(s.dayOfWeek, 'endTime', e.target.value)}
                      style={{ maxWidth: 150 }}
                    />
                  </td>
                  <td>
                    <select
                      disabled={!s.working}
                      value={s.slotDurationMinutes}
                      onChange={(e) => updateRow(s.dayOfWeek, 'slotDurationMinutes', e.target.value)}
                      style={{ maxWidth: 140 }}
                    >
                      <option value={15}>15 min</option>
                      <option value={20}>20 min</option>
                      <option value={30}>30 min</option>
                      <option value={45}>45 min</option>
                      <option value={60}>60 min</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
