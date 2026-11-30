async function request(path, options = {}) {
  const headers = { ...options.headers };
  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || `Request failed (${res.status})`);
    error.status = res.status;
    error.errors = data.errors;
    throw error;
  }
  return data;
}

export const api = {
  list: () => request("/api/students"),
  create: (body) =>
    request("/api/students", { method: "POST", body: JSON.stringify(body) }),
  update: (roll, body) =>
    request(`/api/students/${encodeURIComponent(roll)}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  remove: (roll) =>
    request(`/api/students/${encodeURIComponent(roll)}`, { method: "DELETE" }),
  stats: (from, to, mode) =>
    request(
      `/api/stats?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&mode=${encodeURIComponent(mode)}`
    ),
  seed: () => request("/api/seed", { method: "POST" }),
  clear: () => request("/api/clear", { method: "POST" }),
};
