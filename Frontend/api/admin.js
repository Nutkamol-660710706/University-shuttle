async function request(path, { method = "GET", body } = {}) {
  const response = await fetch(path, {
    method,
    credentials: "same-origin",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || "คำขอไม่สำเร็จ กรุณาลองใหม่");
  }
  return result;
}

export function getCurrentAdmin() {
  return request("/api/admin/me");
}

export function loginAdmin(credentials) {
  return request("/api/admin/login", { method: "POST", body: credentials });
}

export function logoutAdmin() {
  return request("/api/admin/logout", { method: "POST", body: {} });
}

export function getAdminDashboard() {
  return request("/api/admin/dashboard");
}
