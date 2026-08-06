
import axiosClient from "../../api/axiosClient";

export async function fetchUsersRequest() {
  const { data } = await axiosClient.get("/users");
  return data.data;
}

export async function createUserRequest(payload) {
  const { data } = await axiosClient.post("/users", payload);
  return data.data;
}

export async function updateUserRequest({ id, ...payload }) {
  const { data } = await axiosClient.put(`/users/${id}`, payload);
  return data.data;
}

export async function deleteUserRequest(id) {
  await axiosClient.delete(`/users/${id}`);
  return id;
}
