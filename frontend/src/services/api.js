const API_BASE = import.meta.env.VITE_API_URL || '';

function getStoredToken() {
  try {
    return localStorage.getItem('chest_rush_token');
  } catch {
    return null;
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  getApiBase: () => API_BASE,
  getAuthConfig: () => request('/api/auth/config'),
  guestLogin: (payload) =>
    request('/api/auth/guest', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  verifyGoogleCredential: (credential) =>
    request('/api/auth/google/token', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    }),
  getMyProfile: () => request('/api/profile/me'),
  updateMyProfile: (payload) =>
    request('/api/profile/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  saveOfflineMatch: (payload) =>
    request('/api/profile/matches', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  checkRoom: (roomCode) => request(`/api/rooms/${encodeURIComponent(roomCode)}`),
};
