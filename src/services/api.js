const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.message || "Request failed";
    throw new Error(message);
  }
  return data;
}

export const authApi = {
  login: (email, password, userType) =>
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, userType }),
    }),
  register: (payload) =>
    request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  me: () => request("/api/auth/me"),
  logout: () => request("/api/auth/logout", { method: "POST" }),
};

export const chatApi = {
  getRoomMessages: (room, limit = 50) =>
    request(`/api/chat/room/${encodeURIComponent(room)}?limit=${limit}`),
  getDirectMessages: (userId, limit = 50) =>
    request(`/api/chat/direct/${encodeURIComponent(userId)}?limit=${limit}`),
};

export default { authApi, chatApi };
