import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Star, MapPin, Calendar, Clock } from 'lucide-react';
import { Layout } from '../../components/Layout';
import { Modal } from '../../components/Modal';
import { Badge } from '../../components/Badge';
import { api, formatCurrency, formatTime } from '../../api/client';
import { useToast } from '../../components/Toast';

export function BrowseDoctors() {
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [treatments, setTreatments] = useState([]);
  const [selectedDept, setSelectedDept] = useState('');
  const [search, setSearch] = useState('');

  // Booking Modal state
  const [bookingDoc, setBookingDoc] = useState(null);
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [availability, setAvailability] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [selectedTreatment, setSelectedTreatment] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([api.getDepartments(), api.getDoctors(), api.getTreatments()])
      .then(([depts, docs, treats]) => {
        setDepartments(depts);
        setDoctors(docs);
        setTreatments(treats);
      })
      .catch((err) => toast.error(err.message));
  }, []);

  useEffect(() => {
    if (!bookingDoc || !date) return;
    setLoadingSlots(true);
    setSelectedSlot('');
    api.getAvailability(bookingDoc.id, date)
      .then(setAvailability)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoadingSlots(false));
  }, [bookingDoc, date]);

  const filteredDoctors = doctors.filter((d) => {
    if (selectedDept && String(d.departmentId) !== selectedDept) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        d.fullName.toLowerCase().includes(q) ||
        d.specialization.toLowerCase().includes(q) ||
        d.departmentName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const docTreatments = bookingDoc
    ? treatments.filter((t) => t.departmentId === bookingDoc.departmentId)
    : [];

  const chosenTreatmentObj = docTreatments.find((t) => String(t.id) === selectedTreatment);
  const estimatedFee = chosenTreatmentObj ? chosenTreatmentObj.baseCost : bookingDoc?.consultationFee;

  const openBooking = (doc) => {
    setBookingDoc(doc);
    setSelectedTreatment('');
    setReason('');
    setSelectedSlot('');
  };

  const handleConfirmBooking = async () => {
    if (!selectedSlot) {
      toast.error('Please select an available time slot');
      return;
    }
    setSubmitting(true);
    try {
      await api.bookAppointment({
        doctorId: bookingDoc.id,
        treatmentId: selectedTreatment ? Number(selectedTreatment) : null,
        appointmentDate: date,
        startTime: selectedSlot,
        reason: reason.trim() || 'Consultation',
      });
      toast.success('Appointment booked! Invoice added to Payments.');
      setBookingDoc(null);
      navigate('/patient/appointments');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout
      title="Browse Doctors & Treatments"
      subtitle="Select a specialist and book a real-time conflict-free slot."
    >
      <div className="card mb-3">
        <div className="flex-between">
          <div className="flex-gap" style={{ flex: 1, minWidth: 240 }}>
            <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
              <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: '#64748b' }} />
              <input
                style={{ paddingLeft: 36 }}
                placeholder="Search doctor, specialty, or department..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              style={{ maxWidth: 220 }}
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <span className="text-sm text-muted">{filteredDoctors.length} doctor(s) available</span>
        </div>
      </div>

      <div className="grid-3">
        {filteredDoctors.map((doc) => (
          <div key={doc.id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="flex-between">
              <div className="flex-gap">
                <div className="avatar avatar-light" style={{ width: 46, height: 46, fontSize: '0.95rem' }}>
                  {doc.fullName.replace('Dr. ', '').split(' ').map((n) => n[0]).join('').slice(0, 2)}
                </div>
                <div>
                  <div className="font-bold">{doc.fullName}</div>
                  <div className="text-xs text-muted">{doc.qualification}</div>
                </div>
              </div>
              <span className="badge badge-warning">
                <Star size={11} /> {doc.rating}
              </span>
            </div>

            <div className="mt-2 flex-gap">
              <Badge status="INFO">{doc.departmentName}</Badge>
              <span className="text-xs text-muted">{doc.experienceYears} yrs exp</span>
            </div>

            <div className="text-sm font-semibold mt-2">{doc.specialization}</div>
            <p className="text-sm text-muted mt-1" style={{ flex: 1 }}>{doc.bio}</p>

            <div className="text-xs text-muted flex-gap mt-2">
              <MapPin size={13} /> Room {doc.roomNumber || 'TBD'}
            </div>

            <div className="flex-between mt-3" style={{ borderTop: '1px solid #e2e8f0', paddingTop: 12 }}>
              <div>
                <div className="text-xs text-muted">Consultation</div>
                <div className="font-bold" style={{ fontSize: '1.05rem', color: '#0f766e' }}>
                  {formatCurrency(doc.consultationFee)}
                </div>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => openBooking(doc)}>
                <Calendar size={14} /> Book Slot
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Treatments Catalog Preview */}
      <div className="card mt-4">
        <div className="card-header">
          <div>
            <h3 className="card-title">Available Treatments & Pricing</h3>
            <p className="card-subtitle">Transparent pricing across all hospital departments</p>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Treatment</th>
                <th>Department</th>
                <th>Duration</th>
                <th>Description</th>
                <th>Cost</th>
              </tr>
            </thead>
            <tbody>
              {treatments
                .filter((t) => !selectedDept || String(t.departmentId) === selectedDept)
                .map((t) => (
                  <tr key={t.id}>
                    <td className="font-semibold">{t.name}</td>
                    <td><Badge status="INFO">{t.departmentName}</Badge></td>
                    <td>{t.durationMinutes} min</td>
                    <td className="text-muted text-sm">{t.description}</td>
                    <td className="font-bold">{formatCurrency(t.baseCost)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Booking Modal */}
      <Modal
        open={!!bookingDoc}
        title={bookingDoc ? `Book Appointment with ${bookingDoc.fullName}` : ''}
        onClose={() => setBookingDoc(null)}
        size="lg"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setBookingDoc(null)}>Cancel</button>
            <button
              className="btn btn-primary"
              disabled={!selectedSlot || submitting}
              onClick={handleConfirmBooking}
            >
              {submitting ? 'Booking...' : `Confirm Booking • ${formatCurrency(estimatedFee)}`}
            </button>
          </>
        }
      >
        {bookingDoc && (
          <div>
            <div className="alert alert-info mb-3">
              <Clock size={17} style={{ flexShrink: 0 }} />
              <div>
                <strong>{bookingDoc.departmentName}</strong> — {bookingDoc.specialization} (Room {bookingDoc.roomNumber}).
                Slots automatically reflect doctor working hours and approved leaves.
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label>Treatment / Service</label>
                <select value={selectedTreatment} onChange={(e) => setSelectedTreatment(e.target.value)}>
                  <option value="">General Consultation ({formatCurrency(bookingDoc.consultationFee)})</option>
                  {docTreatments.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({formatCurrency(t.baseCost)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Preferred Date</label>
                <input
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Available Time Slots</label>
              {loadingSlots ? (
                <div className="text-sm text-muted">Checking real-time availability...</div>
              ) : availability?.onLeave ? (
                <div className="alert alert-warning">Doctor is on approved leave on this date. Please pick another day.</div>
              ) : !availability?.workingDay ? (
                <div className="alert alert-info">{availability?.message || 'Doctor does not work on this day.'}</div>
              ) : (
                <div className="slots-grid">
                  {availability.slots.map((s) => (
                    <button
                      key={s.startTime}
                      type="button"
                      disabled={!s.available}
                      className={`slot-btn ${selectedSlot === s.startTime ? 'selected' : ''}`}
                      onClick={() => setSelectedSlot(s.startTime)}
                      title={s.unavailableReason || 'Available'}
                    >
                      {formatTime(s.startTime)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Reason / Symptoms</label>
              <textarea
                placeholder="Briefly describe your symptoms or reason for visiting..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
}
