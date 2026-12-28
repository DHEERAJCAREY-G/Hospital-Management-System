const API_BASE = import.meta.env.VITE_API_URL || '/api';

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('mednexus_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.message || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const api = {
  // Auth
  login: (email, password) =>
    apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (payload) =>
    apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => apiRequest('/auth/me'),

  // Public
  getDepartments: () => apiRequest('/public/departments'),
  getTreatments: (departmentId) =>
    apiRequest(`/public/treatments${departmentId ? `?departmentId=${departmentId}` : ''}`),
  getDoctors: (departmentId) =>
    apiRequest(`/public/doctors${departmentId ? `?departmentId=${departmentId}` : ''}`),
  getAvailability: (doctorId, date) =>
    apiRequest(`/public/doctors/${doctorId}/availability?date=${date}`),

  // Patient
  getPatientAppointments: () => apiRequest('/patient/appointments'),
  bookAppointment: (payload) =>
    apiRequest('/patient/appointments', { method: 'POST', body: JSON.stringify(payload) }),
  cancelPatientAppointment: (id) =>
    apiRequest(`/patient/appointments/${id}/cancel`, { method: 'POST' }),
  getPatientPrescriptions: () => apiRequest('/patient/prescriptions'),
  getPatientPayments: () => apiRequest('/patient/payments'),
  payInvoice: (id, paymentMethod) =>
    apiRequest(`/patient/payments/${id}/pay`, {
      method: 'POST',
      body: JSON.stringify({ paymentMethod }),
    }),

  // Doctor
  getDoctorProfile: () => apiRequest('/doctor/profile'),
  getDoctorSchedule: () => apiRequest('/doctor/schedule'),
  updateDoctorSchedule: (schedules) =>
    apiRequest('/doctor/schedule', { method: 'PUT', body: JSON.stringify({ schedules }) }),
  getDoctorAppointments: (date) =>
    apiRequest(`/doctor/appointments${date ? `?date=${date}` : ''}`),
  completeAppointment: (id) =>
    apiRequest(`/doctor/appointments/${id}/complete`, { method: 'POST' }),
  getDoctorPatients: () => apiRequest('/doctor/patients'),
  getPatientHistory: (patientId) => apiRequest(`/doctor/patients/${patientId}/history`),
  getDoctorPrescriptions: () => apiRequest('/doctor/prescriptions'),
  writePrescription: (payload) =>
    apiRequest('/doctor/prescriptions', { method: 'POST', body: JSON.stringify(payload) }),
  getDoctorLeaves: () => apiRequest('/doctor/leaves'),
  getDoctorLeaveQuota: () => apiRequest('/doctor/leaves/quota'),
  requestLeave: (payload) =>
    apiRequest('/doctor/leaves', { method: 'POST', body: JSON.stringify(payload) }),

  // Admin
  getAdminDashboard: () => apiRequest('/admin/dashboard'),
  getAdminDoctors: () => apiRequest('/admin/doctors'),
  createDoctor: (payload) =>
    apiRequest('/admin/doctors', { method: 'POST', body: JSON.stringify(payload) }),
  updateDoctor: (id, payload) =>
    apiRequest(`/admin/doctors/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  createDepartment: (payload) =>
    apiRequest('/admin/departments', { method: 'POST', body: JSON.stringify(payload) }),
  createTreatment: (payload) =>
    apiRequest('/admin/treatments', { method: 'POST', body: JSON.stringify(payload) }),
  deleteTreatment: (id) => apiRequest(`/admin/treatments/${id}`, { method: 'DELETE' }),
  getAdminLeaves: () => apiRequest('/admin/leaves'),
  reviewLeave: (id, status, adminComment) =>
    apiRequest(`/admin/leaves/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({ status, adminComment }),
    }),
  getAdminAppointments: () => apiRequest('/admin/appointments'),
  rescheduleAppointment: (id, payload) =>
    apiRequest(`/admin/appointments/${id}/reschedule`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  cancelAdminAppointment: (id) =>
    apiRequest(`/admin/appointments/${id}/cancel`, { method: 'POST' }),
  getAdminPayments: () => apiRequest('/admin/payments'),
};

export const formatCurrency = (val) => {
  const num = Number(val || 0);
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(num);
};

export const formatTime = (timeStr) => {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};
