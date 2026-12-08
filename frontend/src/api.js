const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api").replace(/\/$/, "");

const modulePaths = {
  Residents: "residents",
  "Buildings & Flats": "buildings-flats",
  "Maintenance Bills": "maintenance-bills",
  Payments: "payments",
  Complaints: "complaints",
  Visitors: "visitors",
  Notices: "notices",
  Staff: "staff",
};

async function request(path, options = {}) {
  const headers = new Headers(options.headers);
  if (options.body !== undefined) headers.set("Content-Type", "application/json");

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  if (response.status === 204) return null;
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(body?.error || `Request failed (${response.status})`);
  }
  return body;
}

export function getRecords(moduleName) {
  const path = modulePaths[moduleName];
  if (!path) throw new Error(`Unknown module: ${moduleName}`);
  return request(`/records/${path}`);
}

export function createRecord(moduleName, record) {
  return request(`/records/${modulePaths[moduleName]}`, {
    method: "POST",
    body: JSON.stringify(record),
  });
}

export function updateRecord(moduleName, id, record) {
  return request(`/records/${modulePaths[moduleName]}/${id}`, {
    method: "PUT",
    body: JSON.stringify(record),
  });
}

export function deleteRecord(moduleName, id) {
  return request(`/records/${modulePaths[moduleName]}/${id}`, { method: "DELETE" });
}
