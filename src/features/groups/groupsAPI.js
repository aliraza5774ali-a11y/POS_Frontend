import axiosClient from "../../api/axiosClient";

export async function fetchGroupsRequest() {
  const { data } = await axiosClient.get("/groups");
  return data.data;
}

export async function createGroupRequest({ name, description }) {
  const { data } = await axiosClient.post("/groups", { name, description });
  return data.data;
}

export async function updateGroupRequest({ id, name, description, isActive }) {
  const { data } = await axiosClient.put(`/groups/${id}`, {
    name,
    description,
    isActive,
  });
  return data.data;
}

export async function deleteGroupRequest(id) {
  await axiosClient.delete(`/groups/${id}`);
  return id;
}

// Replaces the full member list for a group. Send [] to clear all members.
export async function setGroupUsersRequest({ id, userIds }) {
  const { data } = await axiosClient.put(`/groups/${id}/users`, { userIds });
  return data.data; // updated group, including refreshed member_count
}