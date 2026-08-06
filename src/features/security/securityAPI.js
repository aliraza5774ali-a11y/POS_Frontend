import axiosClient from "../../api/axiosClient";

export async function fetchModulesRequest() {
  const { data } = await axiosClient.get("/rbac/modules");
  return data.data;
}
export async function createModuleRequest(payload) {
  const { data } = await axiosClient.post("/rbac/modules", payload);
  return data.data;
}

export async function fetchResourcesRequest() {
  const { data } = await axiosClient.get("/rbac/resources");
  return data.data;
}
export async function createResourceRequest(payload) {
  const { data } = await axiosClient.post("/rbac/resources", payload);
  return data.data;
}

export async function fetchActionsRequest() {
  const { data } = await axiosClient.get("/rbac/actions");
  return data.data;
}
export async function createActionRequest(payload) {
  const { data } = await axiosClient.post("/rbac/actions", payload);
  return data.data;
}

export async function fetchPermissionsRequest() {
  const { data } = await axiosClient.get("/rbac/permissions");
  return data.data;
}

export async function fetchGroupPermissionsRequest(groupId) {
  const { data } = await axiosClient.get(`/rbac/groups/${groupId}/permissions`);
  return data.data; // array of permission ids
}
export async function setGroupPermissionsRequest(groupId, permissionIds) {
  const { data } = await axiosClient.put(`/rbac/groups/${groupId}/permissions`, { permissionIds });
  return data.data;
}
