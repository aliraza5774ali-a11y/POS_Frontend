
import axiosClient from "../../api/axiosClient";

// ── Groups ─────────────────────────────────────────────────────────────
export async function fetchGroupsRequest() {
  const { data } = await axiosClient.get("/access-control/groups");
  return data.data;
}

export async function createGroupRequest({ name, description }) {
  const { data } = await axiosClient.post("/access-control/groups", { name, description });
  return data.data;
}

export async function updateGroupRequest({ id, name, description, isActive }) {
  const { data } = await axiosClient.put(`/access-control/groups/${id}`, {
    name,
    description,
    isActive,
  });
  return data.data;
}

export async function deleteGroupRequest(id) {
  await axiosClient.delete(`/access-control/groups/${id}`);
  return id;
}

// ── Catalog (permission list, for building the tree/checklist UI) ──────
export async function fetchCatalogRequest() {
  const { data } = await axiosClient.get("/access-control/catalog");
  return data.data.permissions;
}

// ── Group <-> Permission ──────────────────────────────────────────────
export async function fetchGroupPermissionsRequest(groupId) {
  const { data } = await axiosClient.get(`/access-control/groups/${groupId}/permissions`);
  return data.data; // [{ permission_id, permission_key, module, effect }]
}

// permissions: [{ permission_id, effect }]  — always the full desired state,
// same "submit everything, backend replaces" pattern as groups membership.
export async function updateGroupPermissionsRequest(groupId, permissions) {
  const { data } = await axiosClient.put(`/access-control/groups/${groupId}/permissions`, {
    permissions,
  });
  return data;
}

// ── Users <-> Group assignment (thin — full user CRUD is in features/users) ──
export async function fetchAssignableUsersRequest() {
  const { data } = await axiosClient.get("/access-control/users");
  return data.data; // [{ id, username, name, email, group_id }]
}

export async function assignUserGroupRequest(userId, groupId) {
  const { data } = await axiosClient.put(`/access-control/users/${userId}/group`, {
    group_id: groupId,
  });
  return data;
}

// ── IP tracking ─────────────────────────────────────────────────────────
export async function fetchIpLogsRequest({ page = 1, limit = 20, search = "" } = {}) {
  const { data } = await axiosClient.get("/access-control/ip-logs", {
    params: { page, limit, search: search || undefined },
  });
  return { rows: data.data, total: data.total };
}

// ── Settings ────────────────────────────────────────────────────────────
export async function fetchSettingsRequest() {
  const { data } = await axiosClient.get("/access-control/settings");
  return data.data;
}

export async function updateSettingsRequest(fields) {
  const { data } = await axiosClient.put("/access-control/settings", fields);
  return data.data;
}

// ── Current user's own permissions (refresh without full re-login) ─────
export async function fetchMyPermissionsRequest() {
  const { data } = await axiosClient.get("/access-control/me/permissions");
  return data.data; // flat array of permission_key strings
}