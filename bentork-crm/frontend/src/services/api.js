import axios from 'axios';

const BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({ baseURL: BASE, timeout: 60_000 });

api.interceptors.response.use(
  (r) => r,
  (e) => {
    const msg = e.response?.data?.message || e.message || 'Request failed';
    return Promise.reject(new Error(msg));
  }
);

/* ── Upload / Batches ───────────────────────────────── */
export const uploadAPI = {
  preview:       (form)         => api.post('/upload/preview', form, { headers: { 'Content-Type': 'multipart/form-data' } }),
  confirm:       (body)         => api.post('/upload/confirm', body),
  batches:       ()             => api.get('/upload/batches'),
  batchLeads:    (id, params)   => api.get(`/upload/batches/${id}/leads`, { params }),
  deleteBatch:   (id)           => api.delete(`/upload/batches/${id}`),
};

/* ── Leads ──────────────────────────────────────────── */
export const leadsAPI = {
  list:          (params)       => api.get('/leads', { params }),
  updateStatus:  (id, status)   => api.put(`/leads/${id}/status`, { status }),
  delete:        (id)           => api.delete(`/leads/${id}`),
};

/* ── Campaigns ──────────────────────────────────────── */
export const campaignsAPI = {
  create:        (body)         => api.post('/campaigns', body),
  list:          (params)       => api.get('/campaigns', { params }),
  get:           (id)           => api.get(`/campaigns/${id}`),
  launch:        (id)           => api.post(`/campaigns/${id}/launch`),
  delete:        (id)           => api.delete(`/campaigns/${id}`),
};

/* ── Dashboard ──────────────────────────────────────── */
export const dashboardAPI = {
  stats:         ()             => api.get('/dashboard/stats'),
  activity:      ()             => api.get('/dashboard/activity'),
};

export default api;
