const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

export const api = {
  getHealth: () => request('/health'),
  getActivities: () => request('/activities'),
  getDashboard: () => request('/dashboard'),
  getLogs: () => request('/logs'),
  createLog: (payload) =>
    request('/logs', { method: 'POST', body: JSON.stringify(payload) }),
  deleteLog: (id) => request(`/logs/${id}`, { method: 'DELETE' }),
  getRecommendations: () => request('/recommendations'),
  updateProfile: (payload) =>
    request('/profile', { method: 'PUT', body: JSON.stringify(payload) }),
};
