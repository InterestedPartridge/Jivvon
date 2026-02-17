import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth APIs - Uses /api/auth endpoints for login/register
export const authAPI = {
  login: (credentials) => {
    console.log('🟢 authAPI.login() -> POST /api/v1/auth/login');
    return api.post('/auth/login', credentials);
  },
  register: (data) => {
    console.log('🔵 authAPI.register() -> POST /api/v1/auth/register');
    return api.post('/auth/register', data);
  },
};

// Google Auth - Uses /api/auth endpoint
export const googleAuthAPI = {
  login: (data) => axios.post(`${API_BASE_URL}/api/auth/google`, data),
};

// Patient APIs
export const patientAPI = {
  getMyProfile: () => api.get('/patients/me'),
  getPatient: (id) => api.get(`/patients/${id}`),
};

// Medication APIs
export const medicationAPI = {
  listMy: (status, date) => 
    api.get('/medications/my', { params: { status, date } }),
  list: (patientId, status, date) => 
    api.get(`/medications/patients/${patientId}`, { params: { status, date } }),
  get: (id) => api.get(`/medications/${id}`),
  create: (data) => api.post('/medications', data),
  update: (id, data) => api.put(`/medications/${id}`, data),
  stop: (id) => api.patch(`/medications/${id}/stop`),
  delete: (id) => api.delete(`/medications/${id}`),
  markDose: (id, data) => api.post(`/medications/${id}/doses`, data),
  deleteDose: (doseId) => api.delete(`/medications/doses/${doseId}`),
  doseHistory: (id, from, to) => api.get(`/medications/${id}/doses`, { params: { from, to } }),
  getReminders: (date) => api.get('/medications/reminders', { params: { date } }),
  allDoseHistory: (from, to) => api.get('/medications/dose-history', { params: { from, to } }),
};

// Search API
export const searchAPI = {
  search: (q) => api.get('/search', { params: { q } }),
};

// Prescription APIs
export const prescriptionAPI = {
  list: (patientId) => api.get(`/prescriptions/patients/${patientId}`),
  get: (id) => api.get(`/prescriptions/${id}`),
  upload: (formData) => api.post('/prescriptions', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  delete: (id) => api.delete(`/prescriptions/${id}`),
};

// Family APIs
export const familyAPI = {
  create: (data) => api.post('/families', data),
  join: (data) => api.post('/families/join', data),
  getMyFamily: () => api.get('/families/me'),
  getMembers: () => api.get('/families/members'),
};

// User APIs
export const userAPI = {
  updateProfile: (data) => api.put('/users/profile', data),
  getProfile: () => api.get('/users/me'),
};

// Vitals APIs
export const vitalsAPI = {
  list: () => api.get('/vitals'),
  getByType: (vitalType) => api.get(`/vitals/type/${vitalType}`),
  getLatest: () => api.get('/vitals/latest'),
  getByDateRange: (startDate, endDate) => api.get('/vitals/range', { params: { startDate, endDate } }),
  add: (data) => api.post('/vitals', data),
  delete: (id) => api.delete(`/vitals/${id}`),
};

// Appointments APIs
export const appointmentsAPI = {
  list: () => api.get('/appointments'),
  getUpcoming: () => api.get('/appointments/upcoming'),
  getPast: () => api.get('/appointments/past'),
  getByStatus: (status) => api.get(`/appointments/status/${status}`),
  create: (data) => api.post('/appointments', data),
  update: (id, data) => api.put(`/appointments/${id}`, data),
  cancel: (id) => api.patch(`/appointments/${id}/cancel`),
  delete: (id) => api.delete(`/appointments/${id}`),
};

// Lab Reports APIs (for actual lab tests: blood tests, urine tests, imaging, etc.)
export const labReportsAPI = {
  list: (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.startDate) queryParams.append('startDate', params.startDate);
    if (params.endDate) queryParams.append('endDate', params.endDate);
    const queryString = queryParams.toString();
    return api.get(`/lab-reports${queryString ? `?${queryString}` : ''}`);
  },
  getByCategory: (category) => api.get(`/lab-reports/category/${category}`),
  get: (id) => api.get(`/lab-reports/${id}`),
  upload: (formData) => api.post('/lab-reports', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  download: (id) => api.get(`/lab-reports/${id}/download`, {
    responseType: 'blob',
  }),
  view: (id) => api.get(`/lab-reports/${id}/view`, {
    responseType: 'blob',
  }),
  update: (id, data) => api.put(`/lab-reports/${id}`, data),
  delete: (id) => api.delete(`/lab-reports/${id}`),
};

// Prescriptions APIs
export const prescriptionsAPI = {
  list: (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.startDate) queryParams.append('startDate', params.startDate);
    if (params.endDate) queryParams.append('endDate', params.endDate);
    const queryString = queryParams.toString();
    return api.get(`/patients/prescriptions${queryString ? `?${queryString}` : ''}`);
  },
  get: (id) => api.get(`/patients/prescriptions/${id}`),
  upload: (formData) => api.post('/patients/prescriptions/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  download: (id) => api.get(`/patients/prescriptions/${id}/download`, {
    responseType: 'blob',
  }),
  view: (id) => api.get(`/patients/prescriptions/${id}/view`, {
    responseType: 'blob',
  }),
  update: (id, data) => api.put(`/patients/prescriptions/${id}`, data),
  delete: (id) => api.delete(`/patients/prescriptions/${id}`),
};

// Vaccination Records APIs
export const vaccinationsAPI = {
  list: (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.startDate) queryParams.append('startDate', params.startDate);
    if (params.endDate) queryParams.append('endDate', params.endDate);
    const queryString = queryParams.toString();
    return api.get(`/vaccinations${queryString ? `?${queryString}` : ''}`);
  },
  get: (id) => api.get(`/vaccinations/${id}`),
  upload: (formData) => api.post('/vaccinations', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  download: (id) => api.get(`/vaccinations/${id}/download`, {
    responseType: 'blob',
  }),
  view: (id) => api.get(`/vaccinations/${id}/view`, {
    responseType: 'blob',
  }),
  delete: (id) => api.delete(`/vaccinations/${id}`),
};

// Insurance Cards APIs
export const insuranceCardsAPI = {
  list: (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.startDate) queryParams.append('startDate', params.startDate);
    if (params.endDate) queryParams.append('endDate', params.endDate);
    const queryString = queryParams.toString();
    return api.get(`/insurance-cards${queryString ? `?${queryString}` : ''}`);
  },
  get: (id) => api.get(`/insurance-cards/${id}`),
  upload: (formData) => api.post('/insurance-cards', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  download: (id) => api.get(`/insurance-cards/${id}/download`, {
    responseType: 'blob',
  }),
  view: (id) => api.get(`/insurance-cards/${id}/view`, {
    responseType: 'blob',
  }),
  delete: (id) => api.delete(`/insurance-cards/${id}`),
};

// Discharge Summaries APIs
export const dischargeSummariesAPI = {
  list: (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.startDate) queryParams.append('startDate', params.startDate);
    if (params.endDate) queryParams.append('endDate', params.endDate);
    const queryString = queryParams.toString();
    return api.get(`/discharge-summaries${queryString ? `?${queryString}` : ''}`);
  },
  get: (id) => api.get(`/discharge-summaries/${id}`),
  upload: (formData) => api.post('/discharge-summaries', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  download: (id) => api.get(`/discharge-summaries/${id}/download`, {
    responseType: 'blob',
  }),
  view: (id) => api.get(`/discharge-summaries/${id}/view`, {
    responseType: 'blob',
  }),
  delete: (id) => api.delete(`/discharge-summaries/${id}`),
};

// Other Documents APIs
export const otherDocumentsAPI = {
  list: (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.startDate) queryParams.append('startDate', params.startDate);
    if (params.endDate) queryParams.append('endDate', params.endDate);
    const queryString = queryParams.toString();
    return api.get(`/other-documents${queryString ? `?${queryString}` : ''}`);
  },
  get: (id) => api.get(`/other-documents/${id}`),
  upload: (formData) => api.post('/other-documents', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  download: (id) => api.get(`/other-documents/${id}/download`, {
    responseType: 'blob',
  }),
  view: (id) => api.get(`/other-documents/${id}/view`, {
    responseType: 'blob',
  }),
  delete: (id) => api.delete(`/other-documents/${id}`),
};

export default api;
